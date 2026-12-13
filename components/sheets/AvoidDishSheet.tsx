'use client';

import React from 'react';
import { Ban, Clock, ShieldAlert } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ALLERGEN_OPTIONS } from '@/lib/taste-bandit';
import type { AllergenId, RankedDish } from '@/lib/types';

interface AvoidDishSheetProps {
  dish: RankedDish | null;
  onClose: () => void;
  onHide3Days: (dish: RankedDish) => void;
  onBlockForever: (dish: RankedDish, allergenIds: AllergenId[]) => void;
}

export function AvoidDishSheet({
  dish,
  onClose,
  onHide3Days,
  onBlockForever,
}: AvoidDishSheetProps) {
  if (!dish) return null;

  const matchedAllergens = ALLERGEN_OPTIONS.filter((al) =>
    dish.allergens.includes(al.id)
  );

  return (
    <BottomSheet
      open={Boolean(dish)}
      onClose={onClose}
      badge="CHỐNG NGÁN & NÉ DỊ ỨNG"
      title={`Né "${dish.shortName}"`}
      subtitle="Chọn nhanh 1 chạm để MămSwipe nhớ gu của bạn cho các bữa sau."
    >
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => onHide3Days(dish)}
          className="flex w-full items-center gap-3 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-4 text-left transition hover:bg-[#ECEAE3] active:scale-[0.98]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#141517] shadow-xs">
            <Clock className="h-5 w-5 text-[#EA580C]" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#141517]">
              Mới ăn gần đây (Ẩn 3 ngày)
            </p>
            <p className="mt-0.5 text-xs text-[#61646B]">
              Tạm giấu món này trong 72 giờ để đỡ lặp, không trừ điểm nhóm khẩu vị.
            </p>
          </div>
        </button>

        {matchedAllergens.length > 0 && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-700">
              <ShieldAlert className="h-4 w-4" />
              <span>Không ăn được / Dị ứng (Ẩn vĩnh viễn nhóm liên quan)</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {matchedAllergens.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onBlockForever(dish, [al.id])}
                  className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-700 active:scale-95"
                >
                  Ẩn tất cả món: {al.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => onBlockForever(dish, [])}
          className="flex w-full items-center gap-3 rounded-2xl border border-[#E6E4DD] bg-white p-4 text-left transition hover:border-rose-300 hover:bg-rose-50/40 active:scale-[0.98]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <Ban className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-rose-700">
              Không hợp món này (Ẩn vĩnh viễn)
            </p>
            <p className="mt-0.5 text-xs text-[#61646B]">
              Không bao giờ hiện lại {dish.shortName} và giảm ưu tiên nhóm vị tương tự.
            </p>
          </div>
        </button>
      </div>
    </BottomSheet>
  );
}
