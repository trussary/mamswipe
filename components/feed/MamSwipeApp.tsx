'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, QrCode, SlidersHorizontal, Users } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { VerticalDishFeed } from '@/components/feed/VerticalDishFeed';
import { GroupVotePanel } from '@/components/feed/GroupVotePanel';
import { BillSplitterPanel } from '@/components/feed/BillSplitterPanel';
import { TasteProfilePanel } from '@/components/feed/TasteProfilePanel';
import { ConsumerDesktopAside } from '@/components/feed/ConsumerDesktopAside';
import { ContextOverrideSheet } from '@/components/sheets/ContextOverrideSheet';
import { ChotMonSheet } from '@/components/sheets/ChotMonSheet';
import { AvoidDishSheet } from '@/components/sheets/AvoidDishSheet';
import { MerchantLeadModal } from '@/components/sheets/MerchantLeadModal';
import { PairwiseCheckinSheet } from '@/components/sheets/PairwiseCheckinSheet';
import {
  applyPairwiseDuel,
  upsertMealIntoResume,
} from '@/lib/pairwise-elo';
import {
  CITY_PRESETS,
  COMPANION_OPTIONS,
  createInitialContext,
  detectMealSlotFromDate,
  DINING_STYLE_OPTIONS,
  fetchOpenMeteoWeather,
  getMealSlotLabel,
  MEAL_SLOT_OPTIONS,
  reverseGeocodeDistrict,
  type DemoPreset,
} from '@/lib/context-engine';
import { DISHES_DB, getDishById } from '@/lib/dishes-db';
import {
  addDishCooldown,
  applyTasteSignal,
  DEFAULT_TASTE_PROFILE,
  loadTasteProfile,
  rankDishes,
  saveTasteProfile,
  scoreSingleDish,
  softReorderBelowIndex,
  TASTE_DIMENSION_META,
} from '@/lib/taste-bandit';
import type {
  AllergenId,
  AppContextState,
  GroupRoom,
  RankedDish,
  TasteDimension,
  TasteLogEntry,
  TasteProfileState,
} from '@/lib/types';

type NavTab = 'feed' | 'group' | 'bill' | 'taste';

export function MamSwipeApp() {
  const [activeTab, setActiveTab] = useState<NavTab>('feed');
  const [context, setContext] = useState<AppContextState>(() => createInitialContext());
  const [profile, setProfile] = useState<TasteProfileState>(DEFAULT_TASTE_PROFILE);
  const [profileHydrated, setProfileHydrated] = useState(false);
  const [sessionDeltas, setSessionDeltas] = useState<Partial<Record<TasteDimension, number>>>({});
  const [showSponsored, setShowSponsored] = useState(true);
  const [customSponsorName, setCustomSponsorName] = useState<string | null>(null);

  // Feed ordering state (supports soft re-ordering below activeIndex without jarring scroll jumps)
  const [feedDishes, setFeedDishes] = useState<RankedDish[]>(() =>
    rankDishes(DISHES_DB, createInitialContext(), DEFAULT_TASTE_PROFILE, {}, true)
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [dwellSeconds, setDwellSeconds] = useState(0);
  const [isLocating, setIsLocating] = useState(false);

  // Sheets & Modals
  const [contextSheetOpen, setContextSheetOpen] = useState(false);
  const [chotDish, setChotDish] = useState<RankedDish | null>(null);
  const [avoidDish, setAvoidDish] = useState<RankedDish | null>(null);
  const [merchantModalOpen, setMerchantModalOpen] = useState(false);
  const [pairwiseTargetDishId, setPairwiseTargetDishId] = useState<string | null>(null);

  // Group Voting & Bill Splitter cross-tab state
  const [seedGroupDish, setSeedGroupDish] = useState<RankedDish | null>(null);
  const [activeRoom, setActiveRoom] = useState<GroupRoom | null>(null);
  const [billInit, setBillInit] = useState({
    dishTitle: 'Lẩu Bò Nhúng Dấm 555',
    total: 740000,
    people: 4,
  });

  // Logs & Toast
  const [logs, setLogs] = useState<TasteLogEntry[]>([
    {
      id: 'init',
      text: 'Khởi động Zero-Input Engine: Tự nhận diện khung giờ & thời tiết địa phương.',
      type: 'context',
      timestamp: 0,
    },
  ]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const feedScrollRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(0);
  activeIndexRef.current = activeIndex;

  const triggerToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const appendLog = useCallback((text: string, type: TasteLogEntry['type']) => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random()}`, text, type, timestamp: Date.now() },
      ...prev.slice(0, 11),
    ]);
  }, []);

  const handleCopyText = useCallback(
    (text: string, msg: string) => {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      triggerToast(msg);
    },
    [triggerToast]
  );

  // Sync live local time + hydrate taste profile on client mount (avoids SSR hydration mismatch)
  useEffect(() => {
    const { mealSlot, clockText, isWeekend } = detectMealSlotFromDate(new Date());
    setContext((prev) =>
      prev.activePresetId ? prev : { ...prev, mealSlot, clockText, isWeekend }
    );

    const loaded = loadTasteProfile();
    setProfile(loaded);
    setProfileHydrated(true);

    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'bill' || tabParam === 'group' || tabParam === 'taste') {
        setActiveTab(tabParam);
      }
    }

    // Sync active B2B merchant campaigns from Admin Portal so live pitch changes appear immediately
    fetch('/api/admin/merchants', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            merchants?: Array<{ merchantName: string; status: string }>;
          } | null
        ) => {
          const list = data?.merchants;
          if (!list) return;
          const activeList = list.filter((m) => m.status === 'active');
          if (activeList.length === 0) {
            setShowSponsored(false);
          } else {
            setShowSponsored(true);
            setCustomSponsorName(activeList[0].merchantName);
          }
        }
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!profileHydrated) return;
    saveTasteProfile(profile);
  }, [profile, profileHydrated]);

  // Fetch live Open-Meteo weather for initial default city (non-blocking)
  useEffect(() => {
    let cancelled = false;
    const initLoc = context.location;
    fetchOpenMeteoWeather(initLoc.lat, initLoc.lng).then((liveWeather) => {
      if (cancelled || !liveWeather) return;
      setContext((prev) => {
        if (prev.activePresetId) return prev;
        return { ...prev, weather: liveWeather };
      });
      appendLog(
        `Open-Meteo: ${liveWeather.temp}°C ${liveWeather.label} tại ${initLoc.cityName}`,
        'context'
      );
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-rank entire feed cleanly whenever explicit context, filters, cooldowns, or blacklist change
  const recomputeFullFeed = useCallback(
    (
      nextCtx: AppContextState,
      nextProfile: TasteProfileState,
      nextDeltas: Partial<Record<TasteDimension, number>>,
      nextSponsored: boolean,
      resetScroll: boolean
    ) => {
      const nextRanked = rankDishes(
        DISHES_DB,
        nextCtx,
        nextProfile,
        nextDeltas,
        nextSponsored
      );
      setFeedDishes(nextRanked);
      if (resetScroll) {
        setActiveIndex(0);
        if (feedScrollRef.current) {
          feedScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (activeIndexRef.current >= nextRanked.length && nextRanked.length > 0) {
        setActiveIndex(0);
      }
    },
    []
  );

  useEffect(() => {
    recomputeFullFeed(context, profile, sessionDeltas, showSponsored, false);
    // Only full-recompute when context, filters, cooldowns, or blacklist change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    context,
    profile.cooldowns,
    profile.blockedAllergens,
    profile.blockedDishIds,
    showSponsored,
    recomputeFullFeed,
  ]);

  // Graceful Geolocation request + Open-Meteo + Reverse Geocode
  const handleRequestGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      triggerToast('Trình duyệt không hỗ trợ GPS, hãy chọn thành phố.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const [liveWeather, geo] = await Promise.all([
          fetchOpenMeteoWeather(latitude, longitude),
          reverseGeocodeDistrict(latitude, longitude),
        ]);

        setContext((prev) => ({
          ...prev,
          activePresetId: null,
          weather: liveWeather || prev.weather,
          location: {
            lat: latitude,
            lng: longitude,
            cityId: 'gps',
            cityName: geo?.cityName || prev.location.cityName,
            districtName: geo?.districtName || 'Gần bạn',
            source: 'gps',
          },
        }));
        setIsLocating(false);
        const placeLabel = geo ? `${geo.districtName}, ${geo.cityName}` : 'vị trí của bạn';
        triggerToast(
          liveWeather
            ? `Đã cập nhật ${liveWeather.temp}°C ${liveWeather.label} tại ${placeLabel}`
            : `Đã định vị tại ${placeLabel}`
        );
        appendLog(`GPS thực tế: ${placeLabel}`, 'context');
      },
      () => {
        setIsLocating(false);
        triggerToast('Không lấy được GPS — đang dùng khu vực bạn chọn.');
      },
      { enableHighAccuracy: false, timeout: 6500, maximumAge: 300000 }
    );
  }, [appendLog, triggerToast]);

  const handleSelectCity = useCallback(
    async (cityId: 'hanoi' | 'hcm' | 'danang') => {
      const city = CITY_PRESETS.find((c) => c.id === cityId) || CITY_PRESETS[0];
      setContext((prev) => ({
        ...prev,
        activePresetId: null,
        location: {
          lat: city.lat,
          lng: city.lng,
          cityId: city.id,
          cityName: city.cityName,
          districtName: city.districtName,
          source: 'city-selector',
        },
        weather: {
          ...prev.weather,
          temp: city.defaultTemp,
          condition: city.defaultCondition,
          label: city.defaultWeatherLabel,
          shortLabel: city.defaultWeatherLabel,
          source: 'fallback',
        },
      }));
      setActiveIndex(0);
      feedScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      triggerToast(`Đã chuyển khu vực sang ${city.cityName}`);

      const liveWeather = await fetchOpenMeteoWeather(city.lat, city.lng);
      if (liveWeather) {
        setContext((prev) =>
          prev.location.cityId === city.id && !prev.activePresetId
            ? { ...prev, weather: liveWeather }
            : prev
        );
      }
    },
    [triggerToast]
  );

  const updateContextField = useCallback(
    (updater: (prev: AppContextState) => AppContextState, toastLabel: string) => {
      setContext((prev) => updater({ ...prev, activePresetId: null }));
      setActiveIndex(0);
      feedScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      appendLog(`Đổi ngữ cảnh: ${toastLabel}`, 'context');
      triggerToast(`Đã xếp hạng lại theo: ${toastLabel}`);
    },
    [appendLog, triggerToast]
  );

  const handleApplyPreset = useCallback(
    (preset: DemoPreset) => {
      const city = CITY_PRESETS.find((c) => c.id === preset.cityId) || CITY_PRESETS[0];
      setContext((prev) => ({
        ...prev,
        activePresetId: preset.id,
        location: {
          lat: city.lat,
          lng: city.lng,
          cityId: city.id,
          cityName: city.cityName,
          districtName: preset.districtName,
          source: 'preset',
        },
        weather: {
          temp: preset.temp,
          apparentTemp: preset.temp,
          weatherCode: preset.condition === 'rain_cold' ? 61 : 0,
          precipitation: preset.condition === 'rain_cold' ? 1.2 : 0,
          condition: preset.condition,
          label: preset.weatherLabel,
          shortLabel: preset.weatherLabel,
          source: 'preset',
          updatedAt: preset.clockText,
        },
        mealSlot: preset.mealSlot,
        clockText: preset.clockText,
        budget: preset.budget,
        companion: preset.companion,
        mood: preset.mood,
        mode: preset.mode,
      }));
      setActiveTab('feed');
      setActiveIndex(0);
      feedScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      appendLog(`Preset Demo: ${preset.label}`, 'context');
      triggerToast(`Đã bật kịch bản: ${preset.label}`);
    },
    [appendLog, triggerToast]
  );

  // TikTok-style implicit dwell-time bandit handlers
  const handleFastSkip = useCallback(
    (dish: RankedDish, elapsedSeconds: number, nextIndex: number) => {
      const nextDeltas = { ...sessionDeltas };
      dish.tasteTags.forEach((tag) => {
        nextDeltas[tag] = Math.max(-10, (nextDeltas[tag] ?? 0) - 2);
      });
      setSessionDeltas(nextDeltas);

      setProfile((prev) => {
        const updated = applyTasteSignal(prev, dish, -2, context.mealSlot, false);
        setFeedDishes((currFeed) =>
          softReorderBelowIndex(currFeed, nextIndex, context, updated, nextDeltas)
        );
        return updated;
      });

      const primaryTag = dish.tasteTags[0];
      const tagLabel = primaryTag ? TASTE_DIMENSION_META[primaryTag].shortLabel : 'món này';
      appendLog(
        `Lướt nhanh ${elapsedSeconds.toFixed(1)}s "${dish.shortName}" → -2 [${tagLabel}], đẩy món khác lên dưới`,
        'skip'
      );
    },
    [appendLog, context, sessionDeltas]
  );

  const handleEngagedDwell = useCallback(
    (dish: RankedDish) => {
      const nextDeltas = { ...sessionDeltas };
      dish.tasteTags.forEach((tag) => {
        nextDeltas[tag] = Math.min(10, (nextDeltas[tag] ?? 0) + 3);
      });
      setSessionDeltas(nextDeltas);

      setProfile((prev) => {
        const updated = applyTasteSignal(prev, dish, 3, context.mealSlot, true);
        setFeedDishes((currFeed) =>
          softReorderBelowIndex(currFeed, activeIndexRef.current, context, updated, nextDeltas)
        );
        return updated;
      });

      const primaryTag = dish.tasteTags[0];
      const tagLabel = primaryTag ? TASTE_DIMENSION_META[primaryTag].shortLabel : 'món này';
      appendLog(
        `Dừng xem >3.2s "${dish.shortName}" → +3 gu [${tagLabel}] (${getMealSlotLabel(context.mealSlot)})`,
        'boost'
      );
    },
    [appendLog, context, sessionDeltas]
  );

  const handleToggleLike = useCallback(
    (dish: RankedDish) => {
      const alreadyLiked = profile.likedDishIds.includes(dish.id);
      setProfile((prev) => {
        const nextLiked = alreadyLiked
          ? prev.likedDishIds.filter((id) => id !== dish.id)
          : [...prev.likedDishIds, dish.id];
        const withSignal = alreadyLiked
          ? prev
          : applyTasteSignal(prev, dish, 5, context.mealSlot, true);
        return { ...withSignal, likedDishIds: nextLiked };
      });
      if (!alreadyLiked) {
        appendLog(`Thả tim "${dish.shortName}" → +5 điểm khẩu vị`, 'boost');
        triggerToast(`Đã lưu gu: ${dish.shortName}`);
      }
    },
    [appendLog, context.mealSlot, profile.likedDishIds, triggerToast]
  );

  const handleOpenChotSheet = useCallback(
    (dish: RankedDish) => {
      setProfile((prev) => applyTasteSignal(prev, dish, 3, context.mealSlot, true));
      setChotDish(dish);
      appendLog(`Mở quán gần đây cho "${dish.shortName}" → +3 gu`, 'boost');
    },
    [appendLog, context.mealSlot]
  );

  const handleConfirmMeal = useCallback(
    (dish: RankedDish, actionLabel: string, spotName: string) => {
      setProfile((prev) => {
        const cooled = addDishCooldown(prev, dish, 48, 'eaten');
        return {
          ...cooled,
          foodResume: upsertMealIntoResume(
            cooled.foodResume,
            dish.id,
            dish.shortName,
            spotName || dish.spots[0]?.name || context.location.districtName
          ),
        };
      });
      const companionMeta =
        COMPANION_OPTIONS.find((c) => c.id === context.companion) || COMPANION_OPTIONS[0];
      const headcount = Math.max(2, companionMeta.defaultHeadcount);
      setBillInit({
        dishTitle: `${dish.shortName} (${spotName || dish.spots[0]?.name || context.location.districtName})`,
        total: dish.price * headcount,
        people: headcount,
      });
      appendLog(`Đã chốt ăn "${dish.shortName}" → Lưu Quán Ruột & chống ngán 48h`, 'cooldown');
      triggerToast(`${actionLabel} • Đã lưu vào Quán Ruột & giãn cách 48h`);
      setChotDish(null);
    },
    [appendLog, context.companion, context.location.districtName, triggerToast]
  );

  const handleOpenPairwiseCheckin = useCallback(
    (dish: RankedDish, spotName: string) => {
      setProfile((prev) => ({
        ...prev,
        foodResume: upsertMealIntoResume(
          prev.foodResume,
          dish.id,
          dish.shortName,
          spotName || dish.spots[0]?.name || context.location.districtName
        ),
      }));
      setChotDish(null);
      setPairwiseTargetDishId(dish.id);
    },
    [context.location.districtName]
  );

  const handleDuelOutcome = useCallback(
    (
      challengerDishId: string,
      opponentDishId: string,
      outcome: 'better' | 'tie' | 'worse',
      note?: string
    ) => {
      setProfile((prev) => {
        const withNote = note
          ? prev.foodResume.map((e) =>
              e.dishId === challengerDishId ? { ...e, note } : e
            )
          : prev.foodResume;
        return {
          ...prev,
          foodResume: applyPairwiseDuel(
            withNote,
            challengerDishId,
            opponentDishId,
            outcome
          ),
        };
      });
      appendLog('Cập nhật điểm Elo Quán Ruột qua so sánh cặp', 'boost');
    },
    [appendLog]
  );

  const handleHide3Days = useCallback(
    (dish: RankedDish) => {
      setProfile((prev) => addDishCooldown(prev, dish, 72, 'hidden_3d'));
      setAvoidDish(null);
      appendLog(`Ẩn 3 ngày "${dish.shortName}" (Mới ăn gần đây)`, 'cooldown');
      triggerToast(`Đã ẩn "${dish.shortName}" trong 3 ngày`);
    },
    [appendLog, triggerToast]
  );

  const handleBlockForever = useCallback(
    (dish: RankedDish, allergenIds: AllergenId[]) => {
      setProfile((prev) => {
        const penalized = applyTasteSignal(prev, dish, -8, context.mealSlot, true);
        const nextAllergens = Array.from(new Set([...penalized.blockedAllergens, ...allergenIds]));
        const nextBlockedDishes =
          allergenIds.length === 0
            ? Array.from(new Set([...penalized.blockedDishIds, dish.id]))
            : penalized.blockedDishIds;
        return {
          ...penalized,
          blockedAllergens: nextAllergens,
          blockedDishIds: nextBlockedDishes,
        };
      });
      setAvoidDish(null);
      appendLog(
        allergenIds.length > 0
          ? `Đã khóa vĩnh viễn nhóm dị ứng từ "${dish.shortName}"`
          : `Đã ẩn vĩnh viễn "${dish.shortName}"`,
        'skip'
      );
      triggerToast('Đã ghi nhớ né món này vĩnh viễn');
    },
    [appendLog, context.mealSlot, triggerToast]
  );

  const handleJumpToCard = useCallback((idx: number) => {
    setActiveTab('feed');
    setActiveIndex(idx);
    window.setTimeout(() => {
      const root = feedScrollRef.current;
      if (!root) return;
      root.scrollTo({ top: idx * root.clientHeight, behavior: 'smooth' });
    }, 60);
  }, []);

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0C0E] text-[#141517] lg:flex lg:h-screen lg:items-center lg:justify-center lg:bg-[#F7F6F2] lg:p-6">
      <Toast message={toastMsg} />

      <div className="flex h-[100dvh] w-full flex-col lg:h-[92vh] lg:w-auto lg:max-w-[1100px] lg:flex-row lg:items-center lg:gap-7">
        {/* MAIN VERTICAL APP COLUMN
            - Mobile (<1024px): 100% native full-bleed 100dvh (ZERO fake phone frame!)
            - Desktop (>=1024px): Frameless centered high-craft 430px column */}
        <main className="relative flex h-full w-full flex-col overflow-hidden bg-[#0B0C0E] lg:h-[92vh] lg:w-[430px] lg:shrink-0 lg:rounded-3xl lg:border lg:border-[#E6E4DD] lg:shadow-2xl">
          {/* ACTIVE TAB VIEWPORT */}
          <div className="relative min-h-0 flex-1 overflow-hidden">
            {activeTab === 'feed' && (
              <VerticalDishFeed
                dishes={feedDishes}
                context={context}
                activeIndex={activeIndex}
                likedDishIds={profile.likedDishIds}
                customSponsorName={customSponsorName}
                dwellSeconds={dwellSeconds}
                onActiveIndexChange={setActiveIndex}
                onDwellTick={setDwellSeconds}
                onFastSkip={handleFastSkip}
                onEngagedDwell={handleEngagedDwell}
                onToggleLike={handleToggleLike}
                onOpenChotSheet={handleOpenChotSheet}
                onOpenAvoidSheet={setAvoidDish}
                onOpenContextSheet={() => setContextSheetOpen(true)}
                onChangeDiningStyle={(diningStyle) => {
                  const meta = DINING_STYLE_OPTIONS.find((o) => o.id === diningStyle);
                  updateContextField(
                    (prev) => ({ ...prev, diningStyle }),
                    `Kiểu ăn: ${meta?.shortLabel || diningStyle}`
                  );
                }}
                onQuickGroupVote={(dish) => {
                  setSeedGroupDish(dish);
                  setActiveTab('group');
                  triggerToast(`Đã đưa "${dish.shortName}" vào Phòng Chốt Kèo!`);
                }}
                onResetFilters={() => {
                  setContext((prev) => ({
                    ...prev,
                    mode: 'all',
                    mood: 'all',
                    diningStyle: 'all',
                    openNowStrict: false,
                  }));
                  setProfile((prev) => ({
                    ...prev,
                    cooldowns: [],
                    blockedAllergens: [],
                    blockedDishIds: [],
                  }));
                  triggerToast('Đã khôi phục toàn bộ 60 món & nhà hàng');
                }}
                scrollContainerRef={feedScrollRef}
              />
            )}

            {activeTab === 'group' && (
              <GroupVotePanel
                context={context}
                rankedDishes={feedDishes}
                seedDish={seedGroupDish}
                activeRoom={activeRoom}
                onRoomChange={setActiveRoom}
                onJumpToSplitBill={(dishName, unitPrice, peopleCount) => {
                  setBillInit({
                    dishTitle: dishName,
                    total: unitPrice * peopleCount,
                    people: peopleCount,
                  });
                  setActiveTab('bill');
                }}
                onOpenDishSheet={(dishId) => {
                  const found = feedDishes.find((d) => d.id === dishId);
                  if (found) {
                    setChotDish(found);
                  } else {
                    const raw = getDishById(dishId);
                    if (raw) {
                      setChotDish(scoreSingleDish(raw, context, profile, sessionDeltas));
                    }
                  }
                }}
                onCopyText={handleCopyText}
                onToast={triggerToast}
              />
            )}

            {activeTab === 'bill' && (
              <BillSplitterPanel
                initialDishTitle={billInit.dishTitle}
                initialTotal={billInit.total}
                initialPeople={billInit.people}
                roomCode={activeRoom?.code}
                onCopyText={handleCopyText}
              />
            )}

            {activeTab === 'taste' && (
              <TasteProfilePanel
                profile={profile}
                logs={logs}
                onToggleAllergen={(id) =>
                  setProfile((prev) => ({
                    ...prev,
                    blockedAllergens: prev.blockedAllergens.includes(id)
                      ? prev.blockedAllergens.filter((x) => x !== id)
                      : [...prev.blockedAllergens, id],
                  }))
                }
                onRestoreCooldown={(dishId) => {
                  setProfile((prev) => ({
                    ...prev,
                    cooldowns: prev.cooldowns.filter((c) => c.dishId !== dishId),
                  }));
                  triggerToast('Đã bỏ tạm ẩn món khỏi danh sách chống ngán');
                }}
                onRestoreBlockedDish={(dishId) => {
                  setProfile((prev) => ({
                    ...prev,
                    blockedDishIds: prev.blockedDishIds.filter((id) => id !== dishId),
                  }));
                  triggerToast('Đã mở lại món trong thực đơn');
                }}
                onStartPairwiseDuel={(dishId) => setPairwiseTargetDishId(dishId)}
                onResetProfile={() => {
                  setProfile(DEFAULT_TASTE_PROFILE);
                  setSessionDeltas({});
                  triggerToast('Đã đặt lại hồ sơ khẩu vị về mặc định');
                }}
                onOpenMerchantModal={() => setMerchantModalOpen(true)}
              />
            )}
          </div>

          {/* SLEEK 4-TAB BOTTOM NAVIGATION BAR (Safe Area Aware) */}
          <nav
            aria-label="Điều hướng chính"
            className="z-30 grid shrink-0 grid-cols-4 border-t border-white/10 bg-[#0B0C0E] px-1.5 pt-2 pb-safe text-white"
          >
            <button
              type="button"
              onClick={() => setActiveTab('feed')}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition ${
                activeTab === 'feed'
                  ? 'text-[#F97316]'
                  : 'text-white/55 hover:text-white/85'
              }`}
            >
              <Flame className="h-[18px] w-[18px]" />
              <span>Lướt Món</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('group')}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition ${
                activeTab === 'group'
                  ? 'text-[#10B981]'
                  : 'text-white/55 hover:text-white/85'
              }`}
            >
              <Users className="h-[18px] w-[18px]" />
              <span>Chốt Kèo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bill')}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition ${
                activeTab === 'bill'
                  ? 'text-[#10B981]'
                  : 'text-white/55 hover:text-white/85'
              }`}
            >
              <QrCode className="h-[18px] w-[18px]" />
              <span>Chia Bill QR</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('taste')}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition ${
                activeTab === 'taste'
                  ? 'text-[#F97316]'
                  : 'text-white/55 hover:text-white/85'
              }`}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" />
              <span>Khẩu Vị</span>
            </button>
          </nav>
        </main>

        {/* PURE CONSUMER DESKTOP COMPANION (Mobile Handoff QR + Discreet Admin Switcher) */}
        <ConsumerDesktopAside />
      </div>

      {/* BOTTOM SHEETS & MODALS */}
      <ContextOverrideSheet
        open={contextSheetOpen}
        onClose={() => setContextSheetOpen(false)}
        context={context}
        isLocating={isLocating}
        onRequestGps={handleRequestGps}
        onSelectCity={(cityId) => void handleSelectCity(cityId)}
        onChangeBudget={(budget) =>
          updateContextField((prev) => ({ ...prev, budget }), `Ngân sách ${budget}`)
        }
        onChangeCompanion={(companion) =>
          updateContextField((prev) => ({ ...prev, companion }), `Đi cùng: ${companion}`)
        }
        onChangeMood={(mood) =>
          updateContextField((prev) => ({ ...prev, mood }), `Mood: ${mood}`)
        }
        onChangeMode={(mode) =>
          updateContextField((prev) => ({ ...prev, mode }), `Hình thức: ${mode}`)
        }
        onChangeMealSlot={(mealSlot) => {
          const slotMeta = MEAL_SLOT_OPTIONS.find((s) => s.id === mealSlot);
          updateContextField(
            (prev) => ({
              ...prev,
              mealSlot,
              clockText: slotMeta?.clockHint || prev.clockText,
            }),
            `Bữa ${getMealSlotLabel(mealSlot)}`
          );
        }}
        onToggleOpenNowStrict={(openNowStrict) =>
          updateContextField(
            (prev) => ({ ...prev, openNowStrict }),
            openNowStrict ? 'Chỉ hiện quán đang mở' : 'Hiện cả quán sắp mở'
          )
        }
        onApplyPreset={handleApplyPreset}
      />

      <ChotMonSheet
        dish={chotDish}
        context={context}
        customSponsorName={customSponsorName}
        onClose={() => setChotDish(null)}
        onConfirmMeal={handleConfirmMeal}
        onOpenPairwiseCheckin={handleOpenPairwiseCheckin}
        onJumpToSplitBill={(dish, spotName) => {
          const companionMeta =
            COMPANION_OPTIONS.find((c) => c.id === context.companion) || COMPANION_OPTIONS[0];
          const headcount = Math.max(2, companionMeta.defaultHeadcount);
          setBillInit({
            dishTitle: `${dish.shortName} (${spotName})`,
            total: dish.price * headcount,
            people: headcount,
          });
          setChotDish(null);
          setActiveTab('bill');
        }}
        onJumpToGroupVote={(dish) => {
          setSeedGroupDish(dish);
          setChotDish(null);
          setActiveTab('group');
          triggerToast(`Đã chọn "${dish.shortName}" để rủ nhóm vote!`);
        }}
        onOpenMerchantModal={() => setMerchantModalOpen(true)}
        onCopyText={handleCopyText}
      />

      <AvoidDishSheet
        dish={avoidDish}
        onClose={() => setAvoidDish(null)}
        onHide3Days={handleHide3Days}
        onBlockForever={handleBlockForever}
      />

      <PairwiseCheckinSheet
        open={Boolean(pairwiseTargetDishId)}
        onClose={() => setPairwiseTargetDishId(null)}
        targetDishId={pairwiseTargetDishId}
        foodResume={profile.foodResume}
        onDuelOutcome={handleDuelOutcome}
      />

      <MerchantLeadModal
        open={merchantModalOpen}
        onClose={() => setMerchantModalOpen(false)}
        defaultCity={`${context.location.districtName}, ${context.location.cityName}`}
        onActivateDemoSponsor={(merchantName) => {
          setCustomSponsorName(merchantName);
          setShowSponsored(true);
          setActiveTab('feed');
          const spIdx = feedDishes.findIndex((d) => d.isSponsored);
          if (spIdx >= 0) handleJumpToCard(spIdx);
          triggerToast(`Đã kích hoạt thẻ đề xuất cho "${merchantName}"!`);
        }}
      />
    </div>
  );
}
