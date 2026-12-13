'use client';

import React from 'react';
import {
  Clock,
  CloudRain,
  Compass,
  MapPin,
  RefreshCw,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Chip } from '@/components/ui/Chip';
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
import type {
  AppContextState,
  BudgetTier,
  CompanionType,
  DiningMode,
  MealSlot,
  MoodType,
} from '@/lib/types';

interface ContextOverrideSheetProps {
  open: boolean;
  onClose: () => void;
  context: AppContextState;
  isLocating: boolean;
  onRequestGps: () => void;
  onSelectCity: (cityId: 'hanoi' | 'hcm' | 'danang') => void;
  onChangeBudget: (budget: BudgetTier) => void;
  onChangeCompanion: (companion: CompanionType) => void;
  onChangeMood: (mood: MoodType) => void;
  onChangeMode: (mode: DiningMode) => void;
  onChangeMealSlot: (slot: MealSlot) => void;
  onToggleOpenNowStrict: (val: boolean) => void;
  onApplyPreset: (preset: DemoPreset) => void;
}

export function ContextOverrideSheet({
  open,
  onClose,
  context,
  isLocating,
  onRequestGps,
  onSelectCity,
  onChangeBudget,
  onChangeCompanion,
  onChangeMood,
  onChangeMode,
  onChangeMealSlot,
  onToggleOpenNowStrict,
  onApplyPreset,
}: ContextOverrideSheetProps) {
  const WeatherIcon =
    context.weather.condition === 'hot_sunny'
      ? Sun
      : context.weather.condition === 'cool_breeze'
      ? Wind
      : CloudRain;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      badge="NGỮ CẢNH THỜI GIAN THỰC"
      title="Chỉnh nhanh trong 1 chạm"
      subtitle="Đổi mục nào là luồng món ăn tự xếp hạng lại ngay lập tức."
    >
      <div className="space-y-5">
        {/* Live Weather & Location card */}
        <div className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141517] text-white">
                <WeatherIcon className="h-5 w-5 text-[#F97316]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#141517] tabular-nums">
                  {context.weather.temp}°C • {context.weather.label}
                </p>
                <p className="flex items-center gap-1 text-xs text-[#61646B]">
                  <MapPin className="h-3 w-3 text-[#10B981]" />
                  <span>
                    {context.location.districtName}, {context.location.cityName}
                  </span>
                  <span>•</span>
                  <span className="tabular-nums">
                    {context.weather.source === 'open-meteo'
                      ? `Open-Meteo ${context.weather.updatedAt}`
                      : context.weather.source === 'preset'
                      ? 'Chế độ giả lập'
                      : 'Tự động'}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRequestGps}
              disabled={isLocating}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3] active:scale-95 disabled:opacity-60"
            >
              {isLocating ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#EA580C]" />
              ) : (
                <Compass className="h-3.5 w-3.5 text-[#10B981]" />
              )}
              <span>Định vị GPS</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {CITY_PRESETS.map((city) => (
              <Chip
                key={city.id}
                label={city.cityName}
                active={context.location.cityId === city.id}
                onClick={() => onSelectCity(city.id)}
                className="w-full py-1.5"
              />
            ))}
          </div>

          {/* Open Now Strict Toggle */}
          <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-[#E6E4DD] bg-white px-3 py-2.5">
            <span className="flex items-center gap-2 text-xs font-bold text-[#141517]">
              <Clock className="h-3.5 w-3.5 text-[#10B981]" />
              <span>
                Chỉ hiện quán đang mở ({context.clockText})
              </span>
            </span>
            <input
              type="checkbox"
              checked={context.openNowStrict}
              onChange={(e) => onToggleOpenNowStrict(e.target.checked)}
              className="h-4 w-4 accent-[#10B981]"
            />
          </label>
        </div>

        {/* 1. Budget */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#61646B]">
            1. Ngân sách bữa này
          </p>
          <div className="grid grid-cols-3 gap-2">
            {BUDGET_OPTIONS.map((b) => {
              const active = context.budget === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChangeBudget(b.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition active:scale-[0.97] ${
                    active
                      ? 'border-[#141517] bg-[#141517] text-white'
                      : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] hover:bg-[#ECEAE3]'
                  }`}
                >
                  <span className="text-[11px] font-semibold">
                    {b.id === 'low' ? 'Cứu đói' : b.id === 'mid' ? 'Thường ngày' : 'Tự thưởng'}
                  </span>
                  <span className="mt-0.5 whitespace-nowrap font-mono text-xs font-extrabold tabular-nums">
                    {b.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Companion */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#61646B]">
            2. Đi cùng ai?
          </p>
          <div className="grid grid-cols-3 gap-2">
            {COMPANION_OPTIONS.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                active={context.companion === c.id}
                accent="flame"
                onClick={() => onChangeCompanion(c.id)}
                className="py-2.5"
              />
            ))}
          </div>
        </div>

        {/* 3. Mood */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#61646B]">
            3. Mood & Cơ thể hôm nay
          </p>
          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((m) => (
              <Chip
                key={m.id}
                label={m.label}
                active={context.mood === m.id}
                accent="emerald"
                onClick={() => onChangeMood(m.id)}
              />
            ))}
          </div>
        </div>

        {/* 4. Dining Mode */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#61646B]">
            4. Hình thức ăn
          </p>
          <div className="grid grid-cols-2 gap-2">
            {MODE_OPTIONS.map((m) => (
              <Chip
                key={m.id}
                label={m.label}
                active={context.mode === m.id}
                onClick={() => onChangeMode(m.id)}
                className="py-2.5"
              />
            ))}
          </div>
        </div>

        {/* Khung giờ */}
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#61646B]">
            Khung giờ bữa ăn
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {MEAL_SLOT_OPTIONS.map((slot) => (
              <Chip
                key={slot.id}
                label={slot.label}
                active={context.mealSlot === slot.id}
                onClick={() => onChangeMealSlot(slot.id)}
                className="px-2 py-2 text-[11px]"
              />
            ))}
          </div>
        </div>

        {/* 5. Pitching / Demo Presets */}
        <div className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#141517]">
            <Zap className="h-3.5 w-3.5 text-[#EA580C]" />
            <span>5. Giả lập kịch bản nhanh (Demo Preset)</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#61646B]">
            Thử ngay phản ứng xếp hạng món khi thời tiết, giờ giấc thay đổi đột ngột.
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEMO_PRESETS.map((preset) => {
              const active = context.activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onApplyPreset(preset);
                    onClose();
                  }}
                  className={`rounded-xl border p-2.5 text-left transition active:scale-[0.98] ${
                    active
                      ? 'border-[#EA580C] bg-[#EA580C] text-white'
                      : 'border-[#E6E4DD] bg-white text-[#141517] hover:bg-[#ECEAE3]'
                  }`}
                >
                  <p className="text-xs font-bold">{preset.label}</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      active ? 'text-white/85' : 'text-[#61646B]'
                    }`}
                  >
                    {preset.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
