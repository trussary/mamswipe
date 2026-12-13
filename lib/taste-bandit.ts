import {
  BUDGET_OPTIONS,
  getMealSlotLabel,
  haversineMeters,
  isSpotOpenNow,
} from './context-engine';
import { getDishDiningStyle } from './dishes-db';
import { eloToDisplayScore } from './pairwise-elo';
import type {
  AllergenId,
  AppContextState,
  Dish,
  MealSlot,
  RankedDish,
  TasteDimension,
  TasteProfileState,
} from './types';

export const TASTE_STORAGE_KEY = 'mamswipe_taste_profile_v1';

export const TASTE_DIMENSION_META: Record<
  TasteDimension,
  { label: string; shortLabel: string; description: string }
> = {
  hot_soup: {
    label: 'Món nước nóng hổi',
    shortLabel: 'Món nước',
    description: 'Phở, bún bò, cháo, canh nóng, lẩu ấm bụng',
  },
  dry_rice: {
    label: 'Cơm & Đồ trộn chắc bụng',
    shortLabel: 'Cơm / Khô',
    description: 'Cơm tấm, bún chả, bánh mì chảo, cơm thố',
  },
  spicy_bold: {
    label: 'Cay nồng & Đậm vị',
    shortLabel: 'Cay đậm',
    description: 'Bún bò Huế, mì cay, lẩu Thái, bún cá cay',
  },
  fresh_light: {
    label: 'Thanh mát & Healthy',
    shortLabel: 'Thanh mát',
    description: 'Phở cuốn, gỏi cuốn, poke cá hồi, salad ức gà',
  },
  group_grill: {
    label: 'Lẩu & Nướng tụ tập',
    shortLabel: 'Lẩu / Nướng',
    description: 'Thịt nướng than hoa, lẩu bò, lẩu gà lá é, ốc xào',
  },
  sweet_snack: {
    label: 'Ăn vặt & Tráng miệng',
    shortLabel: 'Ăn vặt',
    description: 'Chè bưởi, tàu hũ đá, bánh tráng trộn, trà trái cây',
  },
};

export const ALLERGEN_OPTIONS: Array<{ id: AllergenId; label: string }> = [
  { id: 'mam_tom', label: 'Không mắm tôm' },
  { id: 'seafood', label: 'Không hải sản / cua cá' },
  { id: 'spicy', label: 'Không ăn cay' },
  { id: 'offal', label: 'Không nội tạng' },
  { id: 'high_carb', label: 'Ít tinh bột' },
  { id: 'peanut', label: 'Dị ứng đậu phộng' },
];

export const DEFAULT_TASTE_PROFILE: TasteProfileState = {
  vectors: {
    hot_soup: 58,
    dry_rice: 56,
    spicy_bold: 50,
    fresh_light: 52,
    group_grill: 48,
    sweet_snack: 46,
  },
  slotBonuses: {},
  cooldowns: [],
  blockedAllergens: [],
  blockedDishIds: [],
  likedDishIds: [],
  recentMealsCount: 0,
  foodResume: [
    {
      dishId: 'pho-bo-tai-lan',
      dishName: 'Phở Bò Tái Lăn',
      spotName: 'Phở Thìn Bờ Hồ Cơ Sở 2',
      elo: 1542,
      comparisons: 2,
      note: 'Nước trong thơm tỏi, quẩy giòn',
      lastEatenAt: 1730000000000,
    },
    {
      dishId: 'bun-cha-ha-noi',
      dishName: 'Bún Chả Than Hoa',
      spotName: 'Bún Chả Tuyết Hàng Than',
      elo: 1515,
      comparisons: 1,
      note: 'Chả nướng xém cạnh, nem cua bể ngon',
      lastEatenAt: 1729900000000,
    },
  ],
};

export function loadTasteProfile(): TasteProfileState {
  if (typeof window === 'undefined') return DEFAULT_TASTE_PROFILE;
  try {
    const raw = window.localStorage.getItem(TASTE_STORAGE_KEY);
    if (!raw) return DEFAULT_TASTE_PROFILE;
    const parsed = JSON.parse(raw) as Partial<TasteProfileState>;
    const now = Date.now();
    const activeCooldowns = (parsed.cooldowns || []).filter((c) => c.expiresAt > now);

    return {
      vectors: {
        ...DEFAULT_TASTE_PROFILE.vectors,
        ...(parsed.vectors || {}),
      },
      slotBonuses: parsed.slotBonuses || {},
      cooldowns: activeCooldowns,
      blockedAllergens: Array.isArray(parsed.blockedAllergens) ? parsed.blockedAllergens : [],
      blockedDishIds: Array.isArray(parsed.blockedDishIds) ? parsed.blockedDishIds : [],
      likedDishIds: Array.isArray(parsed.likedDishIds) ? parsed.likedDishIds : [],
      recentMealsCount: typeof parsed.recentMealsCount === 'number' ? parsed.recentMealsCount : 0,
      foodResume: Array.isArray(parsed.foodResume)
        ? parsed.foodResume
        : DEFAULT_TASTE_PROFILE.foodResume,
    };
  } catch {
    return DEFAULT_TASTE_PROFILE;
  }
}

export function saveTasteProfile(profile: TasteProfileState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TASTE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyTasteSignal(
  profile: TasteProfileState,
  dish: Dish,
  delta: number,
  mealSlot: MealSlot,
  persistSlotWeight: boolean
): TasteProfileState {
  const nextVectors = { ...profile.vectors };
  dish.tasteTags.forEach((tag) => {
    const curr = nextVectors[tag] ?? 50;
    nextVectors[tag] = Math.min(98, Math.max(12, Math.round(curr + delta)));
  });

  const nextSlotBonuses = { ...profile.slotBonuses };
  if (persistSlotWeight) {
    const currentSlot = { ...(nextSlotBonuses[mealSlot] || {}) };
    dish.tasteTags.forEach((tag) => {
      const prevBonus = currentSlot[tag] ?? 0;
      currentSlot[tag] = Math.min(18, Math.max(-14, Math.round(prevBonus + delta * 0.5)));
    });
    nextSlotBonuses[mealSlot] = currentSlot;
  }

  return {
    ...profile,
    vectors: nextVectors,
    slotBonuses: nextSlotBonuses,
  };
}

export function addDishCooldown(
  profile: TasteProfileState,
  dish: Dish,
  hours: number,
  reason: 'eaten' | 'hidden_3d'
): TasteProfileState {
  const now = Date.now();
  const expiresAt = now + hours * 60 * 60 * 1000;
  const filtered = profile.cooldowns.filter(
    (entry) => entry.dishId !== dish.id && entry.expiresAt > now
  );

  return {
    ...profile,
    cooldowns: [
      {
        dishId: dish.id,
        dishName: dish.shortName,
        categoryTag: dish.tasteTags[0] || 'dry_rice',
        expiresAt,
        reason,
      },
      ...filtered,
    ],
    recentMealsCount:
      reason === 'eaten' ? profile.recentMealsCount + 1 : profile.recentMealsCount,
  };
}

export function computeDishNearestDistance(
  dish: Dish,
  ctx: AppContextState
): number {
  const firstSpot = dish.spots[0];
  if (!firstSpot) return 450;
  if (ctx.location.source === 'gps') {
    const spotLat = ctx.location.lat + firstSpot.latOffset;
    const spotLng = ctx.location.lng + firstSpot.lngOffset;
    const realDist = haversineMeters(ctx.location.lat, ctx.location.lng, spotLat, spotLng);
    return Math.max(120, Math.min(2400, realDist));
  }
  return firstSpot.distMeters;
}

export function scoreSingleDish(
  dish: Dish,
  ctx: AppContextState,
  profile: TasteProfileState,
  sessionDeltas: Partial<Record<TasteDimension, number>>
): RankedDish {
  let score = 52;
  const reasons: string[] = [];
  const budgetMeta = BUDGET_OPTIONS.find((b) => b.id === ctx.budget) || BUDGET_OPTIONS[1];
  const nearestDistanceMeters = computeDishNearestDistance(dish, ctx);
  const hasOpenSpotNow =
    Boolean(dish.isHomeCook) ||
    dish.spots.some((s) => isSpotOpenNow(s.openUntil, ctx.clockText, s.openFrom));

  const resumeEntry = profile.foodResume.find((f) => f.dishId === dish.id);
  const personalEloScore = resumeEntry ? eloToDisplayScore(resumeEntry.elo) : undefined;

  // 1. Weather match
  if (dish.weathers.includes(ctx.weather.condition)) {
    score += 17;
    if (ctx.weather.condition === 'rain_cold' && dish.temp === 'hot' && dish.broth === 'soup') {
      score += 11;
      reasons.push(`Ấm bụng mưa ${ctx.weather.temp}°C`);
    } else if (ctx.weather.condition === 'hot_sunny' && dish.temp === 'cool') {
      score += 11;
      reasons.push(`Giải nhiệt ${ctx.weather.temp}°C`);
    } else if (ctx.weather.condition === 'rain_warm' && dish.temp === 'hot') {
      score += 6;
      reasons.push(`Hợp mưa ${ctx.weather.temp}°C`);
    } else {
      reasons.push(`${ctx.weather.shortLabel} ${ctx.weather.temp}°C`);
    }
  } else {
    score -= 13;
  }

  // 2. Meal slot match
  if (dish.mealSlots.includes(ctx.mealSlot)) {
    score += 15;
    if (ctx.mealSlot === 'lunch' && dish.prepMinutes <= 6) {
      score += 5;
      reasons.push(`Ra món ${dish.prepMinutes}p`);
    } else if (ctx.mealSlot === 'latenight') {
      score += 5;
      reasons.push('Mở khuya êm bụng');
    } else {
      reasons.push(`Chuẩn bữa ${getMealSlotLabel(ctx.mealSlot).toLowerCase()}`);
    }
  } else {
    score -= 17;
  }

  // 3. Budget fit (relaxed when user explicitly browses Hotpot/BBQ or Multi-Dish Restaurants)
  const explicitGroupStyle =
    ctx.diningStyle === 'hotpot_bbq' || ctx.diningStyle === 'feast';
  const dishStyle = getDishDiningStyle(dish);

  if (explicitGroupStyle && dishStyle === ctx.diningStyle) {
    score += 14;
    if (dishStyle === 'hotpot_bbq') {
      reasons.unshift('Lẩu & Nướng');
    } else if (dishStyle === 'feast') {
      reasons.unshift('Nhà hàng nhiều món');
    }
  } else if (dish.priceTier === ctx.budget) {
    score += 12;
    reasons.push('Vừa tầm ví');
  } else if (dish.price <= budgetMeta.max) {
    score += 5;
  } else if ((ctx.mealSlot === 'dinner' || ctx.isWeekend) && dishStyle !== 'quick') {
    score -= 6;
  } else {
    score -= 16;
  }

  // 4. Companion fit
  if (dish.groupFit.includes(ctx.companion)) {
    score += 9;
    if (ctx.companion === 'group' && dish.tasteTags.includes('group_grill')) {
      score += 10;
      reasons.push('Đỉnh cho team đông');
    } else if (ctx.companion === 'couple' && dish.priceTier !== 'low') {
      score += 4;
    }
  } else if (explicitGroupStyle && dishStyle === ctx.diningStyle) {
    score += 4;
  } else if ((ctx.mealSlot === 'dinner' || ctx.isWeekend) && dishStyle !== 'quick') {
    score -= 6;
  } else {
    score -= 18;
  }

  // 5. Mood filter boost
  if (ctx.mood !== 'all') {
    if (dish.moods.includes(ctx.mood)) {
      score += 14;
      const moodBadge: Record<string, string> = {
        healthy: 'Ít tinh bột • Healthy',
        warm: 'Ấm bụng giải cảm',
        spicy: 'Cay đã cơn thèm',
        nhau: 'Cực bén lai rai',
      };
      if (moodBadge[ctx.mood]) reasons.unshift(moodBadge[ctx.mood]);
    } else {
      score -= 15;
    }
  }

  // 6. Mode bonus
  if (ctx.mode === 'cook' && dish.isHomeCook) {
    score += 14;
    reasons.unshift(`Tự nấu ${dish.cookRecipe15m.minutes}p`);
  }

  // 7. Implicit taste vectors + time-slot preference + current session dwell/skip deltas
  let tasteBonus = 0;
  const slotMap = profile.slotBonuses[ctx.mealSlot] || {};
  dish.tasteTags.forEach((tag) => {
    const baseVec = profile.vectors[tag] ?? 50;
    const slotAdj = slotMap[tag] ?? 0;
    const sessionAdj = sessionDeltas[tag] ?? 0;
    tasteBonus += (baseVec - 50) * 0.4 + slotAdj * 0.6 + sessionAdj * 2.2;
  });
  score += tasteBonus;

  // 8. Soft 48h anti-boredom cooldown on same category (if user recently ate same category)
  const now = Date.now();
  const sameCategoryRecent = profile.cooldowns.some(
    (c) =>
      c.reason === 'eaten' &&
      c.expiresAt > now &&
      c.dishId !== dish.id &&
      dish.tasteTags.includes(c.categoryTag)
  );
  if (sameCategoryRecent) {
    score -= 9;
  }

  // 9. Regional affinity subtle nudge
  if (
    (ctx.location.cityId === 'hanoi' && dish.region === 'bac') ||
    (ctx.location.cityId === 'hcm' && dish.region === 'nam') ||
    (ctx.location.cityId === 'danang' && dish.region === 'trung')
  ) {
    score += 3;
  }

  // 10. Subtle native hyper-local sponsored boost (only when contextually compatible)
  if (dish.isSponsored && dish.mealSlots.includes(ctx.mealSlot)) {
    score += 10;
  }

  // 11. Personal Beli-style Elo boost ("Quán ruột")
  if (personalEloScore && personalEloScore >= 8.3) {
    score += 6;
    reasons.unshift(`Quán ruột ${personalEloScore}/10`);
  }

  // 12. Open Now Strict penalty when all spots are currently closed
  if (!hasOpenSpotNow) {
    score -= ctx.openNowStrict ? 35 : 8;
  } else if (ctx.mealSlot === 'latenight' && !dish.isHomeCook) {
    reasons.push('Đang mở khuya');
  }

  const matchPercent = Math.min(99, Math.max(62, Math.round(score)));
  const uniqueReasons = Array.from(new Set(reasons)).slice(0, 3);

  return {
    ...dish,
    computedScore: Number(score.toFixed(2)),
    matchPercent,
    matchReasons: uniqueReasons,
    nearestDistanceMeters,
    hasOpenSpotNow,
    personalEloScore,
  };
}

export function rankDishes(
  dishes: Dish[],
  ctx: AppContextState,
  profile: TasteProfileState,
  sessionDeltas: Partial<Record<TasteDimension, number>>,
  showSponsored: boolean
): RankedDish[] {
  const now = Date.now();
  const activeCooldownDishIds = new Set(
    profile.cooldowns.filter((c) => c.expiresAt > now).map((c) => c.dishId)
  );

  const ranked = dishes
    .filter((dish) => {
      if (dish.isSponsored && !showSponsored) return false;
      if (activeCooldownDishIds.has(dish.id)) return false;
      if (profile.blockedDishIds.includes(dish.id)) return false;
      if (dish.allergens.some((a) => profile.blockedAllergens.includes(a))) return false;
      if (ctx.mode !== 'all' && !dish.modes.includes(ctx.mode)) return false;
      if (ctx.diningStyle !== 'all' && getDishDiningStyle(dish) !== ctx.diningStyle) {
        return false;
      }
      if (ctx.openNowStrict && !dish.isHomeCook) {
        const anyOpen = dish.spots.some((s) =>
          isSpotOpenNow(s.openUntil, ctx.clockText, s.openFrom)
        );
        if (!anyOpen) return false;
      }
      return true;
    })
    .map((dish) => scoreSingleDish(dish, ctx, profile, sessionDeltas))
    .sort((a, b) => b.computedScore - a.computedScore);

  // When browsing "Tất cả", interleave Hotpot/BBQ and Multi-Dish Restaurants into the feed
  // so users naturally discover diverse dining styles instead of seeing 25 quick bowls in a row.
  if (ctx.diningStyle === 'all' && ctx.mode !== 'cook' && ranked.length >= 6) {
    const quickPool: RankedDish[] = [];
    const hotpotPool: RankedDish[] = [];
    const feastPool: RankedDish[] = [];

    for (const item of ranked) {
      const style = getDishDiningStyle(item);
      if (style === 'hotpot_bbq') hotpotPool.push(item);
      else if (style === 'feast') feastPool.push(item);
      else quickPool.push(item);
    }

    if (hotpotPool.length > 0 || feastPool.length > 0) {
      const pattern: Array<'quick' | 'hotpot_bbq' | 'feast'> =
        ctx.mealSlot === 'dinner' || ctx.companion !== 'solo'
          ? ['quick', 'hotpot_bbq', 'feast', 'quick', 'hotpot_bbq', 'feast']
          : ['quick', 'quick', 'hotpot_bbq', 'quick', 'feast'];

      const mixed: RankedDish[] = [];
      let pIdx = 0;

      while (quickPool.length > 0 || hotpotPool.length > 0 || feastPool.length > 0) {
        const want = pattern[pIdx % pattern.length];
        pIdx++;

        let next: RankedDish | undefined;
        if (want === 'hotpot_bbq') next = hotpotPool.shift();
        else if (want === 'feast') next = feastPool.shift();
        else next = quickPool.shift();

        if (!next) {
          next = quickPool.shift() || hotpotPool.shift() || feastPool.shift();
        }
        if (next) mixed.push(next);
      }

      return mixed;
    }
  }

  return ranked;
}

/**
 * Softly reorders ONLY unseen cards strictly below `currentIndex` so
 * live session bandit updates never cause jarring scroll jumps.
 */
export function softReorderBelowIndex(
  currentFeed: RankedDish[],
  currentIndex: number,
  ctx: AppContextState,
  profile: TasteProfileState,
  sessionDeltas: Partial<Record<TasteDimension, number>>
): RankedDish[] {
  if (currentIndex < 0 || currentIndex >= currentFeed.length - 1) {
    return currentFeed.map((item) => scoreSingleDish(item, ctx, profile, sessionDeltas));
  }

  const lockedPrefix = currentFeed
    .slice(0, currentIndex + 1)
    .map((item) => scoreSingleDish(item, ctx, profile, sessionDeltas));

  const reorderedTail = currentFeed
    .slice(currentIndex + 1)
    .map((item) => scoreSingleDish(item, ctx, profile, sessionDeltas))
    .sort((a, b) => b.computedScore - a.computedScore);

  return [...lockedPrefix, ...reorderedTail];
}
