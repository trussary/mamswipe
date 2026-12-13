'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Scale, ThumbsDown, ThumbsUp } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { getDishById } from '@/lib/dishes-db';
import { eloToDisplayScore, pickPairwiseOpponent } from '@/lib/pairwise-elo';
import type { PersonalFoodRankEntry } from '@/lib/types';

interface PairwiseCheckinSheetProps {
  open: boolean;
  onClose: () => void;
  targetDishId: string | null;
  foodResume: PersonalFoodRankEntry[];
  onDuelOutcome: (
    challengerDishId: string,
    opponentDishId: string,
    outcome: 'better' | 'tie' | 'worse',
    note?: string
  ) => void;
}

export function PairwiseCheckinSheet({
  open,
  onClose,
  targetDishId,
  foodResume,
  onDuelOutcome,
}: PairwiseCheckinSheetProps) {
  const [comparedIds, setComparedIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open || !targetDishId) return;
    setComparedIds([]);
    setDone(false);
    const entry = foodResume.find((e) => e.dishId === targetDishId);
    setNote(entry?.note || '');
    // Only reset duel state when opening a new target dish, NOT on Elo score updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, targetDishId]);

  const targetEntry = useMemo(
    () => foodResume.find((e) => e.dishId === targetDishId) || null,
    [foodResume, targetDishId]
  );

  const opponentEntry = useMemo(() => {
    if (!targetDishId || done) return null;
    return pickPairwiseOpponent(foodResume, targetDishId, comparedIds);
  }, [foodResume, targetDishId, comparedIds, done]);

  const targetDish = targetDishId ? getDishById(targetDishId) : null;
  const opponentDish = opponentEntry ? getDishById(opponentEntry.dishId) : null;

  const rankIndex = useMemo(() => {
    if (!targetDishId) return -1;
    return foodResume.findIndex((e) => e.dishId === targetDishId);
  }, [foodResume, targetDishId]);

  if (!open || !targetEntry || !targetDish) return null;

  const handleChoose = (outcome: 'better' | 'tie' | 'worse') => {
    if (!opponentEntry) return;
    onDuelOutcome(targetEntry.dishId, opponentEntry.dishId, outcome, note.trim());
    const nextCompared = [...comparedIds, opponentEntry.dishId];
    setComparedIds(nextCompared);
    // Max 2 quick duels so it always takes < 6 seconds
    if (nextCompared.length >= 2 || foodResume.length <= nextCompared.length + 1) {
      setDone(true);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      badge="CHẤM ĐIỂM QUÁN RUỘT • KHÔNG CHẤM SAO ẢO"
      title={
        done || !opponentEntry
          ? 'Đã cập nhật Bảng Xếp Hạng Quán Ruột!'
          : 'So nhanh 1 chạm theo gu của bạn'
      }
      subtitle={
        done || !opponentEntry
          ? 'MămSwipe sẽ ưu tiên quán/món điểm cao và nhớ khẩu vị thật của bạn.'
          : `So sánh cặp (${comparedIds.length + 1}/2) — chính xác hơn chấm 5 sao thông thường.`
      }
    >
      {done || !opponentEntry || !opponentDish ? (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-[#10B981] bg-emerald-50 p-4 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#10B981] text-white">
              <Award className="h-6 w-6" />
            </div>
            <p className="mt-2 text-base font-extrabold text-[#141517]">
              {targetEntry.dishName}
            </p>
            <p className="text-xs text-[#61646B]">{targetEntry.spotName}</p>
            <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-extrabold text-emerald-700 shadow-xs tabular-nums">
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
              <span>{eloToDisplayScore(targetEntry.elo)} / 10</span>
              {rankIndex >= 0 && (
                <span className="text-xs font-bold text-[#61646B]">
                  • Hạng #{rankIndex + 1}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-[#141517] py-3.5 text-xs font-extrabold text-white transition hover:bg-black"
          >
            Xong • Quay lại MămSwipe
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Head-to-Head Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="overflow-hidden rounded-2xl border-2 border-[#EA580C] bg-[#F7F6F2]">
              <img
                src={targetDish.image}
                alt={targetEntry.dishName}
                className="h-24 w-full object-cover"
              />
              <div className="p-2.5">
                <span className="rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-bold text-white">
                  Món vừa chốt
                </span>
                <p className="mt-1 line-clamp-2 text-xs font-extrabold text-[#141517]">
                  {targetEntry.dishName}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[#61646B]">
                  {targetEntry.spotName}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2]">
              <img
                src={opponentDish.image}
                alt={opponentEntry.dishName}
                className="h-24 w-full object-cover"
              />
              <div className="p-2.5">
                <span className="rounded-full bg-[#141517] px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                  {eloToDisplayScore(opponentEntry.elo)} / 10
                </span>
                <p className="mt-1 line-clamp-2 text-xs font-extrabold text-[#141517]">
                  {opponentEntry.dishName}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[#61646B]">
                  {opponentEntry.spotName}
                </p>
              </div>
            </div>
          </div>

          <p className="text-center text-xs font-bold text-[#141517]">
            Theo bạn, <span className="text-[#EA580C]">{targetEntry.dishName}</span> ngon hơn hay kém hơn{' '}
            <span>{opponentEntry.dishName}</span>?
          </p>

          {/* 3 Tactile Pairwise Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleChoose('better')}
              className="flex flex-col items-center gap-1 rounded-2xl bg-[#10B981] px-2 py-3 text-xs font-extrabold text-white transition hover:bg-emerald-600 active:scale-95"
            >
              <ThumbsUp className="h-4 w-4" />
              <span>Ngon hơn</span>
            </button>
            <button
              type="button"
              onClick={() => handleChoose('tie')}
              className="flex flex-col items-center gap-1 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-2 py-3 text-xs font-extrabold text-[#141517] transition hover:bg-[#ECEAE3] active:scale-95"
            >
              <Scale className="h-4 w-4 text-[#EA580C]" />
              <span>Ngang nhau</span>
            </button>
            <button
              type="button"
              onClick={() => handleChoose('worse')}
              className="flex flex-col items-center gap-1 rounded-2xl border border-[#E6E4DD] bg-white px-2 py-3 text-xs font-extrabold text-[#61646B] transition hover:bg-[#F7F6F2] active:scale-95"
            >
              <ThumbsDown className="h-4 w-4" />
              <span>Kém hơn</span>
            </button>
          </div>

          {/* Optional Personal Note */}
          <div>
            <label className="text-[11px] font-bold text-[#61646B]">
              Ghi chú nhỏ cho lần sau (tùy chọn)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Gọi ít hành, thêm quẩy giòn cực hợp..."
              className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2 text-base font-medium text-[#141517] outline-none focus:border-[#141517] sm:text-xs"
            />
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
