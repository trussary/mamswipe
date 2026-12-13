'use client';

import React, { useState } from 'react';
import { Award, Dices } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import type { Dish } from '@/lib/types';

interface TieBreakerWheelProps {
  open: boolean;
  onClose: () => void;
  candidates: Dish[];
  isTie?: boolean;
  onWinnerPicked: (dish: Dish) => void;
}

const SLICE_PALETTE = [
  '#EA580C',
  '#141517',
  '#10B981',
  '#D97706',
  '#272930',
  '#059669',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function TieBreakerWheel({
  open,
  onClose,
  candidates,
  isTie = true,
  onWinnerPicked,
}: TieBreakerWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pickedDish, setPickedDish] = useState<Dish | null>(null);

  const items = candidates.slice(0, 6);
  const sliceCount = Math.max(2, items.length);
  const sliceAngle = 360 / sliceCount;

  const handleSpin = () => {
    if (spinning || items.length < 2) return;
    setSpinning(true);
    setPickedDish(null);

    const winnerIdx = Math.floor(Math.random() * items.length);
    // Align center of winnerIdx slice with top pointer (0 deg)
    const sliceCenter = winnerIdx * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - sliceCenter + 360) % 360;
    const currentMod = rotation % 360;
    const delta = ((targetMod - currentMod) + 360) % 360;
    const extraSpins = 360 * 5; // 5 full crisp spins in 3 seconds
    const nextRotation = rotation + extraSpins + delta;

    setRotation(nextRotation);

    window.setTimeout(() => {
      const winner = items[winnerIdx];
      setSpinning(false);
      setPickedDish(winner);
      onWinnerPicked(winner);
    }, 3100);
  };

  return (
    <BottomSheet
      open={open}
      onClose={spinning ? () => {} : onClose}
      badge="PHÂN THẮNG BẠI TRONG 3 GIÂY"
      title={isTie ? 'Vòng Quay Chốt Kèo Hòa Phiếu' : 'Vòng Quay Chốt Món Nhanh'}
      subtitle={
        isTie
          ? `${items.length} món đang đồng hạng cao nhất — để vòng quay quyết định dứt khoát!`
          : `Khó chọn trong Top ${items.length}? Để vòng quay chọn ngẫu nhiên dứt khoát!`
      }
    >
      <div className="flex flex-col items-center">
        {/* Pointer triangle */}
        <div className="relative flex flex-col items-center">
          <div
            className="z-20 -mb-2.5 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-[#141517] drop-shadow-sm"
            aria-hidden="true"
          />

          {/* SVG Wheel */}
          <div className="relative h-64 w-64 rounded-full border-4 border-[#141517] bg-[#141517] p-1 shadow-xl">
            <svg
              viewBox="0 0 240 240"
              className="h-full w-full"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning
                  ? 'transform 3s cubic-bezier(0.15, 0.85, 0.22, 1)'
                  : 'none',
              }}
            >
              {items.map((dish, idx) => {
                const startAngle = idx * sliceAngle;
                const endAngle = startAngle + sliceAngle;
                const midAngle = startAngle + sliceAngle / 2;
                const labelPos = polarToCartesian(120, 120, 74, midAngle);
                const fill = SLICE_PALETTE[idx % SLICE_PALETTE.length];
                const shortLabel =
                  dish.shortName.length > 14
                    ? `${dish.shortName.slice(0, 13)}…`
                    : dish.shortName;

                return (
                  <g key={dish.id}>
                    <path
                      d={describeSlice(120, 120, 114, startAngle, endAngle)}
                      fill={fill}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}

              {/* Center hub */}
              <circle cx="120" cy="120" r="22" fill="#FFFFFF" stroke="#141517" strokeWidth="4" />
              <text
                x="120"
                y="121"
                fill="#141517"
                fontSize="11"
                fontWeight="800"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                MĂM
              </text>
            </svg>
          </div>
        </div>

        {/* Result Banner */}
        {pickedDish && (
          <div className="mt-4 w-full rounded-2xl border-2 border-[#10B981] bg-emerald-50 p-3.5 text-center">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700">
              <Award className="h-4 w-4 text-[#10B981]" />
              VŨ TRỤ ĐÃ CHỐT KÈO!
            </span>
            <p className="mt-1 text-base font-extrabold text-[#141517]">
              {pickedDish.name}
            </p>
            <p className="mt-0.5 text-xs text-[#61646B] tabular-nums">
              {pickedDish.priceText} • {pickedDish.spots[0]?.name}
            </p>
          </div>
        )}

        {/* Spin / Confirm CTA */}
        <div className="mt-4 flex w-full gap-2">
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#EA580C] px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#DC4F08] active:scale-[0.98] disabled:opacity-60"
          >
            <Dices className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
            <span>
              {spinning
                ? 'Đang quay 3 giây...'
                : pickedDish
                ? 'Quay lại lần nữa'
                : 'Quay phân thắng bại (3s)'}
            </span>
          </button>

          {pickedDish && !spinning && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl bg-[#10B981] px-4 py-3.5 text-sm font-extrabold text-white"
            >
              Chốt luôn
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
