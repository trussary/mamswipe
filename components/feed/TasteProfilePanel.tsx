'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  Award,
  Ban,
  Clock,
  LayoutDashboard,
  RotateCcw,
  Scale,
  Store,
  X,
} from 'lucide-react';
import { eloToDisplayScore } from '@/lib/pairwise-elo';
import {
  ALLERGEN_OPTIONS,
  TASTE_DIMENSION_META,
} from '@/lib/taste-bandit';
import type {
  AllergenId,
  TasteDimension,
  TasteLogEntry,
  TasteProfileState,
} from '@/lib/types';

interface TasteProfilePanelProps {
  profile: TasteProfileState;
  logs: TasteLogEntry[];
  onToggleAllergen: (id: AllergenId) => void;
  onRestoreCooldown: (dishId: string) => void;
  onRestoreBlockedDish: (dishId: string) => void;
  onStartPairwiseDuel: (dishId: string) => void;
  onResetProfile: () => void;
  onOpenMerchantModal: () => void;
}

export function TasteProfilePanel({
  profile,
  logs,
  onToggleAllergen,
  onRestoreCooldown,
  onRestoreBlockedDish,
  onStartPairwiseDuel,
  onResetProfile,
  onOpenMerchantModal,
}: TasteProfilePanelProps) {
  const now = Date.now();
  const activeCooldowns = profile.cooldowns.filter((c) => c.expiresAt > now);

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F7F6F2] px-4 pt-safe pb-6 text-[#141517]">
      {/* Implicit Taste Affinity Card */}
      <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#EA580C]">
              <Activity className="h-3 w-3" />
              HỌC KHẨU VỊ NGẦM
            </span>
            <h2 className="mt-1 text-lg font-extrabold tracking-tight">
              Hồ Sơ Khẩu Vị Của Bạn
            </h2>
            <p className="mt-0.5 text-xs text-[#61646B]">
              Dừng xem &gt;3.2s tự cộng điểm • Lướt nhanh &lt;1.2s tự hạ ưu tiên món tương tự.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetProfile}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-1.5 text-[11px] font-bold text-[#61646B] hover:text-[#141517]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {(Object.keys(TASTE_DIMENSION_META) as TasteDimension[]).map((key) => {
            const meta = TASTE_DIMENSION_META[key];
            const score = profile.vectors[key] ?? 50;
            return (
              <div key={key}>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{meta.label}</span>
                  <span className="font-mono text-[#141517] tabular-nums">
                    {score}/100
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F7F6F2]">
                  <div
                    style={{ width: `${score}%` }}
                    className={`h-full rounded-full transition-all duration-500 ${
                      score >= 66
                        ? 'bg-[#10B981]'
                        : score <= 38
                        ? 'bg-[#A1A5AE]'
                        : 'bg-[#F97316]'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Beli-style Personal Food Resume (Pairwise Elo Leaderboard) */}
      <div className="mt-3 rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#141517]">
            <Award className="h-4 w-4 text-[#10B981]" />
            <span>Quán Ruột Của Bạn (Pairwise Elo)</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#61646B] tabular-nums">
            {profile.foodResume.length} món
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[#61646B]">
          Xếp hạng bằng so sánh cặp thật sự (không review ảo) — món điểm cao sẽ được ưu tiên gợi ý lại.
        </p>

        {profile.foodResume.length === 0 ? (
          <p className="mt-2.5 text-xs text-[#61646B]">
            Bấm &quot;Chốt món này&quot; trên Feed để bắt đầu xây dựng danh sách Quán Ruột của riêng bạn.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {profile.foodResume.slice(0, 6).map((entry, idx) => {
              const displayScore = eloToDisplayScore(entry.elo);
              return (
                <div
                  key={entry.dishId}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-extrabold text-[#61646B] tabular-nums">
                        #{idx + 1}
                      </span>
                      <p className="truncate text-xs font-extrabold text-[#141517]">
                        {entry.dishName}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#61646B]">
                      {entry.spotName}
                      {entry.note ? ` • "${entry.note}"` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-xl bg-emerald-50 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-700 tabular-nums">
                      {displayScore}
                    </span>
                    {profile.foodResume.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => onStartPairwiseDuel(entry.dishId)}
                        title="So sánh cặp nâng hạng"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E6E4DD] bg-white text-[#141517] transition hover:bg-[#ECEAE3] active:scale-95"
                      >
                        <Scale className="h-3.5 w-3.5 text-[#EA580C]" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dietary Blacklist */}
      <div className="mt-3 rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#141517]">
          <Ban className="h-3.5 w-3.5 text-rose-600" />
          <span>Dị ứng & Né vĩnh viễn</span>
        </div>
        <p className="mt-0.5 text-xs text-[#61646B]">
          Bật mục nào là MămSwipe tự động ẩn toàn bộ món chứa thành phần đó.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {ALLERGEN_OPTIONS.map((al) => {
            const active = profile.blockedAllergens.includes(al.id);
            return (
              <button
                key={al.id}
                type="button"
                onClick={() => onToggleAllergen(al.id)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
                  active
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] hover:bg-[#ECEAE3]'
                }`}
              >
                {active ? '✕ ' : '+ '}
                {al.label}
              </button>
            );
          })}
        </div>

        {profile.blockedDishIds.length > 0 && (
          <div className="mt-3 border-t border-[#E6E4DD] pt-3">
            <p className="text-[11px] font-bold text-[#61646B]">
              Món đã ẩn vĩnh viễn ({profile.blockedDishIds.length}):
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {profile.blockedDishIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onRestoreBlockedDish(id)}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                >
                  <span>{id}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 48h Anti-Boredom Cooldown */}
      <div className="mt-3 rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#141517]">
            <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
            <span>Chống ngán 48h / 3 ngày</span>
          </div>
          <span className="font-mono text-xs font-bold text-[#61646B] tabular-nums">
            {activeCooldowns.length} món
          </span>
        </div>

        {activeCooldowns.length === 0 ? (
          <p className="mt-2 text-xs text-[#61646B]">
            Chưa có món nào đang tạm ẩn. Khi bạn bấm &quot;Chốt món này&quot;, MămSwipe tự động giãn cách món đó 48 giờ để đỡ ngán.
          </p>
        ) : (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {activeCooldowns.map((entry) => {
              const hoursLeft = Math.max(
                1,
                Math.round((entry.expiresAt - now) / (1000 * 60 * 60))
              );
              return (
                <button
                  key={entry.dishId}
                  type="button"
                  onClick={() => onRestoreCooldown(entry.dishId)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-[#141517] hover:bg-[#ECEAE3]"
                >
                  <span>{entry.dishName}</span>
                  <span className="font-mono text-[10px] text-[#61646B] tabular-nums">
                    {hoursLeft}h
                  </span>
                  <X className="h-3 w-3 text-[#61646B]" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Implicit Signal Log */}
      {logs.length > 0 && (
        <div className="mt-3 rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
            Nhật ký tín hiệu vừa học
          </p>
          <div className="mt-2.5 space-y-2">
            {logs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className={`rounded-xl border px-3 py-2 text-xs leading-snug ${
                  log.type === 'boost'
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                    : log.type === 'skip'
                    ? 'border-orange-200 bg-orange-50/70 text-orange-950'
                    : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517]'
                }`}
              >
                {log.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* B2B Local Merchant & Admin Portal Links */}
      <button
        type="button"
        onClick={onOpenMerchantModal}
        className="mt-3 flex items-center justify-between gap-3 rounded-3xl border border-[#E6E4DD] bg-[#141517] p-4 text-left text-white transition hover:bg-black active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EA580C]/20 text-[#F97316]">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold">Dành cho chủ quán quanh đây</p>
            <p className="mt-0.5 text-[11px] text-white/70">
              Đưa món lên MămSwipe đúng giờ đói bán kính 1.5km • 299k/tháng
            </p>
          </div>
        </div>
        <span className="shrink-0 text-xs font-bold text-[#F97316]">Mở →</span>
      </button>

      <Link
        href="/admin"
        className="mt-2.5 flex items-center justify-between rounded-2xl border border-[#E6E4DD] bg-white px-4 py-3 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
      >
        <span className="flex items-center gap-2">
          <LayoutDashboard className="h-4 w-4 text-[#EA580C]" />
          <span>Chuyển sang Cổng Quản Trị (/admin)</span>
        </span>
        <span className="text-[#61646B]">Mở →</span>
      </Link>
    </div>
  );
}
