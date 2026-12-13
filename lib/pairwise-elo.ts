import type { PersonalFoodRankEntry } from './types';

const K_FACTOR = 32;

export function eloToDisplayScore(elo: number): number {
  // Map Elo ~1320..1680 smoothly into 6.0..9.9 (Beli-style human-friendly scale)
  const normalized = 8.0 + (elo - 1500) / 95;
  const clamped = Math.max(5.2, Math.min(9.9, normalized));
  return Number(clamped.toFixed(1));
}

export function sortFoodResume(entries: PersonalFoodRankEntry[]): PersonalFoodRankEntry[] {
  return [...entries].sort((a, b) => {
    if (b.elo !== a.elo) return b.elo - a.elo;
    return b.lastEatenAt - a.lastEatenAt;
  });
}

export function upsertMealIntoResume(
  entries: PersonalFoodRankEntry[],
  dishId: string,
  dishName: string,
  spotName: string,
  note = ''
): PersonalFoodRankEntry[] {
  const existing = entries.find((e) => e.dishId === dishId);
  const now = Date.now();

  if (existing) {
    return sortFoodResume(
      entries.map((e) =>
        e.dishId === dishId
          ? {
              ...e,
              spotName: spotName || e.spotName,
              note: note || e.note,
              lastEatenAt: now,
            }
          : e
      )
    );
  }

  return sortFoodResume([
    ...entries,
    {
      dishId,
      dishName,
      spotName,
      elo: 1500,
      comparisons: 0,
      note,
      lastEatenAt: now,
    },
  ]);
}

/**
 * Picks the most informative opponent for a Beli-style pairwise comparison
 * (closest in Elo to calibrate rank quickly in 1-2 taps).
 */
export function pickPairwiseOpponent(
  entries: PersonalFoodRankEntry[],
  targetDishId: string,
  excludeDishIds: string[] = []
): PersonalFoodRankEntry | null {
  const target = entries.find((e) => e.dishId === targetDishId);
  const targetElo = target?.elo ?? 1500;
  const excluded = new Set([targetDishId, ...excludeDishIds]);

  const candidates = entries.filter((e) => !excluded.has(e.dishId));
  if (candidates.length === 0) return null;

  return candidates.sort((a, b) => {
    const diffA = Math.abs(a.elo - targetElo);
    const diffB = Math.abs(b.elo - targetElo);
    return diffA - diffB;
  })[0];
}

export function applyPairwiseDuel(
  entries: PersonalFoodRankEntry[],
  challengerDishId: string,
  opponentDishId: string,
  outcome: 'better' | 'tie' | 'worse'
): PersonalFoodRankEntry[] {
  const challenger = entries.find((e) => e.dishId === challengerDishId);
  const opponent = entries.find((e) => e.dishId === opponentDishId);
  if (!challenger || !opponent) return entries;

  const expectedChallenger =
    1 / (1 + Math.pow(10, (opponent.elo - challenger.elo) / 400));
  const actualChallenger = outcome === 'better' ? 1 : outcome === 'tie' ? 0.5 : 0;

  const delta = Math.round(K_FACTOR * (actualChallenger - expectedChallenger));

  return sortFoodResume(
    entries.map((entry) => {
      if (entry.dishId === challengerDishId) {
        return {
          ...entry,
          elo: Math.max(1200, Math.min(1850, entry.elo + delta)),
          comparisons: entry.comparisons + 1,
        };
      }
      if (entry.dishId === opponentDishId) {
        return {
          ...entry,
          elo: Math.max(1200, Math.min(1850, entry.elo - delta)),
          comparisons: entry.comparisons + 1,
        };
      }
      return entry;
    })
  );
}
