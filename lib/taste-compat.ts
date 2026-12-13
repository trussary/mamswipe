import { getDishById } from './dishes-db';
import { TASTE_DIMENSION_META } from './taste-bandit';
import type {
  GroupRoom,
  TasteCompatibilityMatch,
  TasteDimension,
} from './types';

const ALL_DIMS: TasteDimension[] = [
  'hot_soup',
  'dry_rice',
  'spicy_bold',
  'fresh_light',
  'group_grill',
  'sweet_snack',
];

function buildVoterVector(room: GroupRoom, voterName: string): {
  vector: Record<TasteDimension, number>;
  likedIds: Set<string>;
  skippedIds: Set<string>;
} {
  const vector: Record<TasteDimension, number> = {
    hot_soup: 0,
    dry_rice: 0,
    spicy_bold: 0,
    fresh_light: 0,
    group_grill: 0,
    sweet_snack: 0,
  };
  const likedIds = new Set<string>();
  const skippedIds = new Set<string>();

  room.votes
    .filter((v) => v.voterName.toLowerCase() === voterName.toLowerCase())
    .forEach((vote) => {
      const dish = getDishById(vote.dishId);
      if (!dish) return;
      if (vote.voteType === 'like') {
        likedIds.add(dish.id);
        dish.tasteTags.forEach((tag) => {
          vector[tag] += 2;
        });
      } else {
        skippedIds.add(dish.id);
        dish.tasteTags.forEach((tag) => {
          vector[tag] -= 1;
        });
      }
    });

  return { vector, likedIds, skippedIds };
}

/**
 * Computes FeedMii-inspired Taste Compatibility % between `myName`
 * and every other participant in a Group Room.
 */
export function computeRoomTasteCompatibility(
  room: GroupRoom,
  myName: string
): TasteCompatibilityMatch[] {
  const normalizedMe = myName.trim().toLowerCase();
  if (!normalizedMe) return [];

  const uniqueVoters = Array.from(new Set(room.votes.map((v) => v.voterName)));
  const others = uniqueVoters.filter((n) => n.toLowerCase() !== normalizedMe);
  if (others.length === 0) return [];

  const me = buildVoterVector(room, myName);
  if (me.likedIds.size === 0 && me.skippedIds.size === 0) return [];

  const results: TasteCompatibilityMatch[] = others.map((otherName) => {
    const other = buildVoterVector(room, otherName);

    // 1. Direct dish overlap (Jaccard on liked dishes)
    const sharedDishIds = [...me.likedIds].filter((id) => other.likedIds.has(id));
    const unionCount = new Set([...me.likedIds, ...other.likedIds]).size;
    const dishOverlap = unionCount > 0 ? sharedDishIds.length / unionCount : 0;

    // 2. Cosine similarity on taste tag vectors
    let dot = 0;
    let normA = 0;
    let normB = 0;
    let topSharedTag: TasteDimension | null = null;
    let topSharedStrength = 0;

    for (const dim of ALL_DIMS) {
      const a = me.vector[dim];
      const b = other.vector[dim];
      dot += a * b;
      normA += a * a;
      normB += b * b;
      if (a > 0 && b > 0 && a + b > topSharedStrength) {
        topSharedStrength = a + b;
        topSharedTag = dim;
      }
    }

    const cosine =
      normA > 0 && normB > 0
        ? (dot / (Math.sqrt(normA) * Math.sqrt(normB)) + 1) / 2
        : 0.5;

    const rawPercent = Math.round((dishOverlap * 0.55 + cosine * 0.45) * 100);
    const percent = Math.max(38, Math.min(99, rawPercent));

    const sharedDishes = sharedDishIds
      .map((id) => getDishById(id)?.shortName)
      .filter((name): name is string => Boolean(name));

    let headline = 'Khẩu vị bổ trợ thú vị cho nhau';
    if (percent >= 80 && topSharedTag) {
      headline = `Cùng tần số • Đều mê ${TASTE_DIMENSION_META[topSharedTag].shortLabel.toLowerCase()}`;
    } else if (sharedDishes.length > 0) {
      headline = `Cùng chấm ${sharedDishes.slice(0, 2).join(' & ')}`;
    } else if (topSharedTag) {
      headline = `Hợp gu nhóm ${TASTE_DIMENSION_META[topSharedTag].shortLabel.toLowerCase()}`;
    }

    return {
      otherName,
      percent,
      sharedDishes,
      headline,
    };
  });

  return results.sort((a, b) => b.percent - a.percent);
}
