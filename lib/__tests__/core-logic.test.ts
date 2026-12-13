import { describe, expect, it } from 'vitest';
import { createInitialContext } from '@/lib/context-engine';
import { DISHES_DB } from '@/lib/dishes-db';
import { createGroupRoom, getGroupRoom, normalizeRoomCode } from '@/lib/room-store';
import { DEFAULT_TASTE_PROFILE, rankDishes } from '@/lib/taste-bandit';
import { sanitizeAccountNo } from '@/lib/vietqr';

describe('MămSwipe core logic', () => {
  it('ranks dishes deterministically for initial context', () => {
    const ctx = createInitialContext();
    const ranked = rankDishes(DISHES_DB, ctx, DEFAULT_TASTE_PROFILE, {}, false);
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked.length).toBeLessThanOrEqual(DISHES_DB.length);
  });

  it('normalizes room codes and stores in-memory rooms', async () => {
    expect(normalizeRoomCode(' mam-868! ')).toBe('MAM-868');
    const room = await createGroupRoom({
      preferredCode: 'SIMTEST1',
      title: 'Kèo test Vitest',
      contextSummary: 'Trưa • Mưa nhẹ • 50k',
    });
    const fetched = await getGroupRoom(room.code);
    expect(fetched?.code).toBe(room.code);
    expect(fetched?.title).toBe('Kèo test Vitest');
  });

  it('sanitizes VietQR account numbers', () => {
    expect(sanitizeAccountNo('0988-686 868!')).toBe('0988686868');
  });
});
