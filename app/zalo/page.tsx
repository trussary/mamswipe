'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  EyeOff,
  Flame,
  QrCode,
  RefreshCw,
  Users,
} from 'lucide-react';
import { createInitialContext, getBudgetLabel, getMealSlotLabel } from '@/lib/context-engine';
import { DISHES_DB } from '@/lib/dishes-db';
import { DEFAULT_TASTE_PROFILE, rankDishes } from '@/lib/taste-bandit';

export default function ZaloMiniAppPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [blindMode, setBlindMode] = useState(true);
  const [creating, setCreating] = useState(false);

  const handleQuickCreateRoom = async () => {
    if (creating) return;
    setCreating(true);
    try {
      const ctx = createInitialContext();
      const top8 = rankDishes(DISHES_DB, ctx, DEFAULT_TASTE_PROFILE, {}, false)
        .slice(0, 8)
        .map((d) => d.id);

      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Kèo ${getMealSlotLabel(ctx.mealSlot)} nhóm Zalo`,
          contextSummary: `${ctx.weather.shortLabel} ${ctx.weather.temp}°C • ${getMealSlotLabel(
            ctx.mealSlot
          )} • ${getBudgetLabel(ctx.budget)}`,
          weatherLabel: `${ctx.weather.shortLabel} ${ctx.weather.temp}°C`,
          budgetLabel: getBudgetLabel(ctx.budget),
          cityLabel: ctx.location.cityName,
          dishIds: top8,
          blindMode,
          createdBy: 'Trưởng kèo Zalo',
        }),
      });
      if (!res.ok) throw new Error('create failed');
      const data = (await res.json()) as { room: { code: string } };
      router.push(`/room/${data.room.code}`);
    } catch {
      setCreating(false);
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.toUpperCase().replace(/[^A-Z0-9-]/g, '').trim();
    if (!cleaned) return;
    router.push(`/room/${cleaned}`);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#F7F6F2] text-[#141517] lg:flex lg:items-center lg:justify-center lg:p-6">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[440px] flex-col justify-between bg-[#F7F6F2] px-4 pt-safe pb-safe lg:min-h-0 lg:rounded-3xl lg:border lg:border-[#E6E4DD] lg:bg-white lg:p-5 lg:shadow-xl">
        <div className="space-y-4 py-4">
          {/* Compact Zalo Mini App Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0C0E] text-base font-extrabold text-white">
                M
              </span>
              <div>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  ZALO MINI APP READY
                </span>
                <h1 className="text-lg font-extrabold tracking-tight">
                  MămSwipe • Kèo Nhanh Zalo
                </h1>
              </div>
            </div>
          </div>

          {/* Primary Action: Instant Blind Group Room */}
          <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#EA580C]">
              <Users className="h-4 w-4" />
              <span>CHỐT KÈO NHÓM TRONG 30 GIÂY</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#61646B]">
              Tạo phòng 8 món hợp thời tiết, gửi thẳng vào nhóm chat Zalo. Bạn bè bấm link là quẹt ngay không cần cài app.
            </p>

            <label className="mt-3 flex cursor-pointer items-center justify-between rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5">
              <span className="flex items-center gap-2 text-xs font-bold text-[#141517]">
                <EyeOff className="h-4 w-4 text-[#EA580C]" />
                <span>Chế độ Quẹt Mù (Ẩn phiếu tới khi xong)</span>
              </span>
              <input
                type="checkbox"
                checked={blindMode}
                onChange={(e) => setBlindMode(e.target.checked)}
                className="h-4 w-4 accent-[#EA580C]"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleQuickCreateRoom()}
              disabled={creating}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EA580C] px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#DC4F08] active:scale-[0.98] disabled:opacity-60"
            >
              {creating ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Flame className="h-4 w-4 fill-current" />
              )}
              <span>{creating ? 'Đang mở phòng...' : 'Tạo phòng chốt kèo ngay'}</span>
            </button>
          </div>

          {/* Join Existing Room by 6-char Code */}
          <form
            onSubmit={handleJoinByCode}
            className="rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs"
          >
            <label className="text-xs font-extrabold text-[#141517]">
              Có sẵn mã phòng từ nhóm Zalo?
            </label>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Nhập mã (VD: A8K2P9)"
                className="w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3.5 py-2.5 font-mono text-base font-bold uppercase text-[#141517] outline-none focus:border-[#141517] sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#141517] px-4 py-2.5 text-xs font-bold text-white"
              >
                <span>Vào</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {/* Direct Shortcuts */}
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/"
              className="flex flex-col gap-1.5 rounded-2xl border border-[#E6E4DD] bg-white p-4 transition hover:bg-[#ECEAE3]"
            >
              <Flame className="h-5 w-5 text-[#EA580C]" />
              <span className="text-sm font-extrabold">Lướt Món 1 Mình</span>
              <span className="text-[11px] text-[#61646B]">
                48 món theo thời tiết & gu cá nhân
              </span>
            </Link>

            <Link
              href="/?tab=bill"
              className="flex flex-col gap-1.5 rounded-2xl border border-[#E6E4DD] bg-white p-4 transition hover:bg-[#ECEAE3]"
            >
              <QrCode className="h-5 w-5 text-[#10B981]" />
              <span className="text-sm font-extrabold">Chia Bill VietQR</span>
              <span className="text-[11px] text-[#61646B]">
                Chia đều / gọi thêm & copy tin nhắn Zalo
              </span>
            </Link>
          </div>
        </div>

        <p className="py-2 text-center text-[11px] text-[#61646B]">
          MămSwipe (ĂnGìNay) • Chốt món trong 20 giây • Không cần đăng nhập
        </p>
      </div>
    </div>
  );
}
