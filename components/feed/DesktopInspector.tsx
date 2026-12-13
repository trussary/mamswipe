'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ChevronRight,
  Clock,
  Compass,
  Smartphone,
  Store,
  Timer,
  Zap,
} from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { ProgressRing } from '@/components/ui/ProgressRing';
import {
  BUDGET_OPTIONS,
  CITY_PRESETS,
  COMPANION_OPTIONS,
  DEMO_PRESETS,
  MEAL_SLOT_OPTIONS,
  MODE_OPTIONS,
  MOOD_OPTIONS,
  type DemoPreset,
} from '@/lib/context-engine';
import { TASTE_DIMENSION_META } from '@/lib/taste-bandit';
import type {
  AppContextState,
  BudgetTier,
  CompanionType,
  DiningMode,
  MealSlot,
  MoodType,
  RankedDish,
  TasteDimension,
  TasteLogEntry,
  TasteProfileState,
} from '@/lib/types';

interface DesktopInspectorProps {
  open: boolean;
  onToggleOpen: () => void;
  context: AppContextState;
  profile: TasteProfileState;
  logs: TasteLogEntry[];
  rankedDishes: RankedDish[];
  activeIndex: number;
  dwellSeconds: number;
  isLocating: boolean;
  showSponsored: boolean;
  onToggleSponsored: (val: boolean) => void;
  onRequestGps: () => void;
  onSelectCity: (cityId: 'hanoi' | 'hcm' | 'danang') => void;
  onChangeBudget: (budget: BudgetTier) => void;
  onChangeCompanion: (companion: CompanionType) => void;
  onChangeMood: (mood: MoodType) => void;
  onChangeMode: (mode: DiningMode) => void;
  onChangeMealSlot: (slot: MealSlot) => void;
  onToggleOpenNowStrict: (val: boolean) => void;
  onApplyPreset: (preset: DemoPreset) => void;
  onJumpToCard: (index: number) => void;
  onOpenMerchantModal: () => void;
}

export function DesktopInspector({
  open,
  onToggleOpen,
  context,
  profile,
  logs,
  rankedDishes,
  activeIndex,
  dwellSeconds,
  isLocating,
  showSponsored,
  onToggleSponsored,
  onRequestGps,
  onSelectCity,
  onChangeBudget,
  onChangeCompanion,
  onChangeMood,
  onChangeMode,
  onChangeMealSlot,
  onToggleOpenNowStrict,
  onApplyPreset,
  onJumpToCard,
  onOpenMerchantModal,
}: DesktopInspectorProps) {
  const [mobileUrl, setMobileUrl] = useState('https://mamswipe.vercel.app');
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setMobileUrl(window.location.href);
    }
  }, []);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&data=${encodeURIComponent(
    mobileUrl
  )}`;

  if (!open) {
    return (
      <div className="hidden lg:flex lg:flex-col lg:items-start lg:gap-3">
        <button
          type="button"
          onClick={onToggleOpen}
          className="inline-flex items-center gap-2 rounded-2xl border border-[#E6E4DD] bg-white px-4 py-3 text-xs font-bold text-[#141517] shadow-xs transition hover:bg-[#ECEAE3]"
        >
          <Activity className="h-4 w-4 text-[#EA580C]" />
          <span>Mở Context & Taste Inspector</span>
        </button>
      </div>
    );
  }

  return (
    <aside className="hidden h-[92vh] w-full max-w-[600px] flex-col gap-3.5 overflow-y-auto pr-1 lg:flex">
      {/* Header */}
      <div className="flex items-center justify-between rounded-3xl border border-[#E6E4DD] bg-white px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#61646B]">
              Context & Taste Engine Inspector
            </span>
          </div>
          <h1 className="mt-0.5 text-base font-extrabold tracking-tight text-[#141517]">
            MămSwipe (ĂnGìNay) • Xếp hạng thời gian thực
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-[#E6E4DD] bg-[#141517] px-3 py-1.5 text-white">
            <ProgressRing
              value={Math.min(1, dwellSeconds / 3.2)}
              size={30}
              strokeWidth={3}
              activeColor={dwellSeconds >= 3.2 ? '#10B981' : '#F97316'}
            />
            <div className="text-left">
              <p className="text-[10px] text-white/60">Dwell-time</p>
              <p className="font-mono text-xs font-bold tabular-nums">
                {dwellSeconds.toFixed(1)}s
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleOpen}
            title="Thu gọn bảng điều khiển"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] text-[#61646B] hover:text-[#141517]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Block 1: Real-time Context Controls & Pitch Presets */}
      <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
              1. Ngữ cảnh & Demo Presets
            </span>
            <span className="rounded-full bg-[#F7F6F2] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#141517] tabular-nums">
              {rankedDishes.length} món
            </span>
          </div>

          <button
            type="button"
            onClick={onRequestGps}
            disabled={isLocating}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-1.5 text-[11px] font-bold text-[#141517] hover:bg-[#ECEAE3]"
          >
            <Compass className="h-3.5 w-3.5 text-[#10B981]" />
            <span>
              {isLocating
                ? 'Đang định vị...'
                : `${context.location.districtName}, ${context.location.cityName}`}
            </span>
          </button>
        </div>

        {/* Pitching Presets */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {DEMO_PRESETS.map((preset) => {
            const active = context.activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`flex items-start gap-2 rounded-2xl border p-2.5 text-left transition ${
                  active
                    ? 'border-[#EA580C] bg-[#EA580C] text-white'
                    : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] hover:bg-[#ECEAE3]'
                }`}
              >
                <Zap
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-white' : 'text-[#EA580C]'
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{preset.label}</p>
                  <p
                    className={`truncate text-[10px] ${
                      active ? 'text-white/80' : 'text-[#61646B]'
                    }`}
                  >
                    {preset.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* City + Budget + Companion */}
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#E6E4DD] pt-3">
          {CITY_PRESETS.map((c) => (
            <Chip
              key={c.id}
              label={c.cityName}
              active={context.location.cityId === c.id}
              onClick={() => onSelectCity(c.id)}
              className="py-1.5"
            />
          ))}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <div>
            <p className="mb-1 text-[11px] font-bold text-[#61646B]">Ngân sách</p>
            <div className="grid grid-cols-3 gap-1">
              {BUDGET_OPTIONS.map((b) => (
                <Chip
                  key={b.id}
                  label={b.shortLabel}
                  active={context.budget === b.id}
                  onClick={() => onChangeBudget(b.id)}
                  className="px-1.5 py-1.5 text-[11px] tabular-nums"
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-bold text-[#61646B]">Đi cùng ai</p>
            <div className="grid grid-cols-3 gap-1">
              {COMPANION_OPTIONS.map((c) => (
                <Chip
                  key={c.id}
                  label={c.shortLabel}
                  active={context.companion === c.id}
                  accent="flame"
                  onClick={() => onChangeCompanion(c.id)}
                  className="px-1.5 py-1.5 text-[11px]"
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {MOOD_OPTIONS.map((m) => (
            <Chip
              key={m.id}
              label={m.shortLabel}
              active={context.mood === m.id}
              accent="emerald"
              onClick={() => onChangeMood(m.id)}
              className="px-2.5 py-1 text-[11px]"
            />
          ))}
          {MODE_OPTIONS.filter((m) => m.id !== 'all').map((m) => (
            <Chip
              key={m.id}
              label={m.shortLabel}
              active={context.mode === m.id}
              onClick={() => onChangeMode(context.mode === m.id ? 'all' : m.id)}
              className="px-2.5 py-1 text-[11px]"
            />
          ))}
        </div>

        <div className="mt-2.5 grid grid-cols-5 gap-1">
          {MEAL_SLOT_OPTIONS.map((s) => (
            <Chip
              key={s.id}
              label={s.shortLabel}
              active={context.mealSlot === s.id}
              onClick={() => onChangeMealSlot(s.id)}
              className="px-1.5 py-1.5 text-[11px]"
            />
          ))}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E6E4DD] pt-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#141517]">
            <input
              type="checkbox"
              checked={context.openNowStrict}
              onChange={(e) => onToggleOpenNowStrict(e.target.checked)}
              className="h-4 w-4 accent-[#10B981]"
            />
            <Clock className="h-3.5 w-3.5 text-[#10B981]" />
            <span className="tabular-nums">
              Chỉ hiện quán đang mở ({context.clockText})
            </span>
          </label>

          <Link
            href="/zalo"
            className="rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-bold text-[#EA580C] hover:bg-[#ECEAE3]"
          >
            Zalo Mini App →
          </Link>
        </div>
      </div>

      {/* Block 2: Live Taste Bandit + Queue + Mobile QR */}
      <div className="grid grid-cols-12 gap-3.5">
        <div className="col-span-7 rounded-3xl border border-[#E6E4DD] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
              2. Taste Bandit Vectors
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#10B981]">
              <Timer className="h-3 w-3" />
              &gt;3.2s (+3) • &lt;1.2s (-2)
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {(Object.keys(TASTE_DIMENSION_META) as TasteDimension[]).map((k) => {
              const score = profile.vectors[k] ?? 50;
              return (
                <div key={k}>
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span>{TASTE_DIMENSION_META[k].label}</span>
                    <span className="font-mono font-bold tabular-nums">{score}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#F7F6F2]">
                    <div
                      style={{ width: `${score}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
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

          {logs.length > 0 && (
            <div className="mt-3 border-t border-[#E6E4DD] pt-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#61646B]">
                Tín hiệu gần nhất
              </p>
              <div className="mt-1.5 space-y-1">
                {logs.slice(0, 3).map((log) => (
                  <p
                    key={log.id}
                    className="truncate rounded-lg bg-[#F7F6F2] px-2.5 py-1 text-[11px] text-[#141517]"
                  >
                    {log.text}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Continue on Mobile QR + Next Queue */}
        <div className="col-span-5 flex flex-col gap-3.5">
          <div className="flex flex-col items-center rounded-3xl border border-[#E6E4DD] bg-white p-4 text-center">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141517]">
              <Smartphone className="h-4 w-4 text-[#EA580C]" />
              <span>Lướt tiếp trên điện thoại</span>
            </div>
            <div className="mt-2.5 flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-1.5">
              {!qrFailed ? (
                <img
                  src={qrImageUrl}
                  alt="Quét QR mở MămSwipe trên điện thoại"
                  onError={() => setQrFailed(true)}
                  className="h-full w-full rounded-lg object-contain"
                />
              ) : (
                <div className="text-[10px] font-mono text-[#61646B]">
                  {mobileUrl.replace(/^https?:\/\//, '')}
                </div>
              )}
            </div>
            <p className="mt-2 text-[10px] leading-snug text-[#61646B]">
              Quét bằng camera iPhone / Zalo để trải nghiệm vuốt dọc toàn màn hình.
            </p>
          </div>

          <div className="flex-1 rounded-3xl border border-[#E6E4DD] bg-white p-3.5">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#61646B]">
              Hàng đợi Top 4
            </p>
            <div className="mt-2 space-y-1">
              {rankedDishes.slice(0, 4).map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onJumpToCard(i)}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] transition ${
                    i === activeIndex
                      ? 'bg-[#141517] font-bold text-white'
                      : 'bg-[#F7F6F2] font-medium text-[#141517] hover:bg-[#ECEAE3]'
                  }`}
                >
                  <span className="truncate">
                    #{i + 1} {d.shortName}
                  </span>
                  <span className="ml-1 shrink-0 font-mono text-[10px] tabular-nums opacity-80">
                    {d.matchPercent}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Block 3: Subtle B2B Merchant Monetization Strip */}
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-[#E6E4DD] bg-white px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
            <Store className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#141517]">
              Quán đề xuất quanh bạn (299k/tháng)
            </p>
            <label className="mt-0.5 flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#61646B]">
              <input
                type="checkbox"
                checked={showSponsored}
                onChange={(e) => onToggleSponsored(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#EA580C]"
              />
              <span>Hiển thị thẻ quán địa phương trong Feed</span>
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenMerchantModal}
          className="shrink-0 rounded-xl bg-[#141517] px-3 py-2 text-xs font-bold text-white transition hover:bg-black"
        >
          Đăng ký quán
        </button>
      </div>
    </aside>
  );
}
