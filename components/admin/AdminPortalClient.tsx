'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BadgePercent,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  LayoutDashboard,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Store,
  Trash2,
  TrendingUp,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';
import { Toast } from '@/components/ui/Toast';
import { Chip } from '@/components/ui/Chip';
import {
  BUDGET_OPTIONS,
  CITY_PRESETS,
  COMPANION_OPTIONS,
  createInitialContext,
  DEMO_PRESETS,
  formatDistanceLabel,
  formatVND,
  getBudgetLabel,
  getMealSlotLabel,
  MEAL_SLOT_OPTIONS,
  MODE_OPTIONS,
  MOOD_OPTIONS,
  type DemoPreset,
} from '@/lib/context-engine';
import { DISHES_DB, getDishById } from '@/lib/dishes-db';
import {
  DEFAULT_TASTE_PROFILE,
  rankDishes,
  TASTE_DIMENSION_META,
} from '@/lib/taste-bandit';
import type { AdminOverviewData, MerchantCampaign } from '@/lib/room-store';
import type {
  AppContextState,
  DishRegion,
  TasteDimension,
} from '@/lib/types';

type AdminTab = 'pitch' | 'merchants' | 'catalog' | 'rooms';

interface AdminPortalClientProps {
  initialOverview: AdminOverviewData;
}

export function AdminPortalClient({ initialOverview }: AdminPortalClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('pitch');
  const [overview, setOverview] = useState<AdminOverviewData>(initialOverview);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Live Pitch Simulator state (does not pollute End-User UI)
  const [simContext, setSimContext] = useState<AppContextState>(() => createInitialContext());
  const [simVectors, setSimVectors] = useState<Record<TasteDimension, number>>({
    ...DEFAULT_TASTE_PROFILE.vectors,
  });
  const [simShowSponsored, setSimShowSponsored] = useState(true);

  // Add Merchant Form state
  const [showAddMerchant, setShowAddMerchant] = useState(false);
  const [newMerchantName, setNewMerchantName] = useState('');
  const [newDishTitle, setNewDishTitle] = useState('');
  const [newDistrict, setNewDistrict] = useState('Cầu Giấy');
  const [newCity, setNewCity] = useState('Hà Nội');
  const [newPhone, setNewPhone] = useState('');
  const [newPromoPrice, setNewPromoPrice] = useState(45000);
  const [newOrigPrice, setNewOrigPrice] = useState(65000);
  const [submittingMerchant, setSubmittingMerchant] = useState(false);

  // Catalog filter state
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogRegion, setCatalogRegion] = useState<'all' | DishRegion>('all');
  const [catalogTemp, setCatalogTemp] = useState<'all' | 'hot' | 'cool' | 'cook'>('all');

  // Room creator & per-room action state
  const [creatingDemoRoom, setCreatingDemoRoom] = useState(false);
  const [busyRoomCode, setBusyRoomCode] = useState<string | null>(null);

  const triggerToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const refreshOverview = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as AdminOverviewData;
      setOverview(data);
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Simulated Live Ranked Output for Pitching
  const simRankedDishes = useMemo(() => {
    const profile = {
      ...DEFAULT_TASTE_PROFILE,
      vectors: simVectors,
    };
    return rankDishes(DISHES_DB, simContext, profile, {}, simShowSponsored);
  }, [simContext, simVectors, simShowSponsored]);

  const handleApplyPitchPreset = (preset: DemoPreset) => {
    const city = CITY_PRESETS.find((c) => c.id === preset.cityId) || CITY_PRESETS[0];
    setSimContext((prev) => ({
      ...prev,
      activePresetId: preset.id,
      location: {
        lat: city.lat,
        lng: city.lng,
        cityId: city.id,
        cityName: city.cityName,
        districtName: preset.districtName,
        source: 'preset',
      },
      weather: {
        temp: preset.temp,
        apparentTemp: preset.temp,
        weatherCode: preset.condition === 'rain_cold' ? 61 : 0,
        precipitation: preset.condition === 'rain_cold' ? 1.2 : 0,
        condition: preset.condition,
        label: preset.weatherLabel,
        shortLabel: preset.weatherLabel,
        source: 'preset',
        updatedAt: preset.clockText,
      },
      mealSlot: preset.mealSlot,
      clockText: preset.clockText,
      budget: preset.budget,
      companion: preset.companion,
      mood: preset.mood,
      mode: preset.mode,
    }));
    triggerToast(`Mô phỏng kịch bản: ${preset.label}`);
  };

  const handleCreateMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMerchantName.trim() || submittingMerchant) return;
    setSubmittingMerchant(true);
    try {
      const res = await fetch('/api/admin/merchants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantName: newMerchantName.trim(),
          dishTitle: newDishTitle.trim() || 'Combo Đặc Biệt Giờ Trưa',
          district: newDistrict.trim() || 'Trung tâm',
          city: newCity.trim() || 'Hà Nội',
          phone: newPhone.trim(),
          promoPrice: newPromoPrice,
          originalPrice: newOrigPrice,
          status: 'active',
        }),
      });
      if (!res.ok) throw new Error('failed');
      setNewMerchantName('');
      setNewDishTitle('');
      setNewPhone('');
      setShowAddMerchant(false);
      await refreshOverview();
      triggerToast('Đã kích hoạt quán tài trợ mới — hiển thị ngay trên giao diện Người Dùng!');
    } catch {
      triggerToast('Không thể thêm quán lúc này.');
    } finally {
      setSubmittingMerchant(false);
    }
  };

  const handleToggleMerchantStatus = async (merchant: MerchantCampaign) => {
    const nextStatus = merchant.status === 'active' ? 'paused' : 'active';
    try {
      const res = await fetch('/api/admin/merchants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: merchant.id, status: nextStatus }),
      });
      if (!res.ok) return;
      await refreshOverview();
      triggerToast(
        nextStatus === 'active'
          ? `Đã bật hiển thị "${merchant.merchantName}" trên Feed`
          : `Đã tạm dừng chiến dịch "${merchant.merchantName}"`
      );
    } catch {
      triggerToast('Lỗi cập nhật trạng thái.');
    }
  };

  const handleCreatePitchRoom = async () => {
    if (creatingDemoRoom) return;
    setCreatingDemoRoom(true);
    try {
      const top8 = simRankedDishes
        .filter((d) => !d.isSponsored)
        .slice(0, 8)
        .map((d) => d.id);
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `Phòng Pitch Demo • ${getMealSlotLabel(simContext.mealSlot)}`,
          contextSummary: `${simContext.weather.shortLabel} ${simContext.weather.temp}°C • ${getMealSlotLabel(
            simContext.mealSlot
          )} • ${getBudgetLabel(simContext.budget)}`,
          weatherLabel: `${simContext.weather.shortLabel} ${simContext.weather.temp}°C`,
          budgetLabel: getBudgetLabel(simContext.budget),
          cityLabel: simContext.location.cityName,
          dishIds: top8,
          blindMode: true,
          createdBy: 'Admin Pitch',
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: { code: string } };
      await refreshOverview();
      triggerToast(`Đã tạo phòng mẫu Quẹt Mù #${data.room.code}!`);
    } finally {
      setCreatingDemoRoom(false);
    }
  };

  const handleAdminSimulateRoom = async (code: string) => {
    setBusyRoomCode(code);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'simulate' }),
      });
      if (!res.ok) return;
      await refreshOverview();
      triggerToast(`Đã giả lập 4 đồng nghiệp vote vào phòng #${code}!`);
    } finally {
      setBusyRoomCode(null);
    }
  };

  const handleAdminToggleRoomBlind = async (code: string, currentBlind: boolean) => {
    setBusyRoomCode(code);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_blind', blindMode: !currentBlind }),
      });
      if (!res.ok) return;
      await refreshOverview();
      triggerToast(
        !currentBlind
          ? `Đã bật Quẹt Mù cho phòng #${code}`
          : `Đã tắt Quẹt Mù cho phòng #${code}`
      );
    } finally {
      setBusyRoomCode(null);
    }
  };

  const handleAdminDeleteRoom = async (code: string) => {
    setBusyRoomCode(code);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}`, {
        method: 'DELETE',
      });
      if (!res.ok) return;
      await refreshOverview();
      triggerToast(`Đã đóng và xóa phòng #${code}`);
    } finally {
      setBusyRoomCode(null);
    }
  };

  const handleCopyRoomInvite = (code: string, summary: string) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://mamswipe.vercel.app';
    const url = `${origin}/room/${code}`;
    const msg = `🔥 Chốt kèo ăn gì trong 30 giây anh em ơi! (${summary})\n👉 Vào phòng #${code} chọn món ngay:\n${url}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
    triggerToast(`Đã copy link mời phòng #${code} gửi Zalo!`);
  };

  const filteredCatalog = useMemo(() => {
    const kw = catalogSearch.trim().toLowerCase();
    return DISHES_DB.filter((d) => {
      if (catalogRegion !== 'all' && d.region !== catalogRegion) return false;
      if (catalogTemp === 'hot' && d.temp !== 'hot') return false;
      if (catalogTemp === 'cool' && d.temp !== 'cool') return false;
      if (catalogTemp === 'cook' && !d.isHomeCook) return false;
      if (
        kw &&
        !d.name.toLowerCase().includes(kw) &&
        !d.shortName.toLowerCase().includes(kw) &&
        !d.categoryBadge.toLowerCase().includes(kw)
      ) {
        return false;
      }
      return true;
    });
  }, [catalogSearch, catalogRegion, catalogTemp]);

  return (
    <div className="min-h-[100dvh] bg-[#F7F6F2] text-[#141517]">
      <Toast message={toastMsg} />

      {/* TOP ADMIN HEADER BAR */}
      <header className="sticky top-0 z-30 border-b border-[#E6E4DD] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#141517] text-sm font-extrabold text-white">
              M
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-[#141517]">
                  MămSwipe Admin & Pitch Studio
                </h1>
                <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 sm:inline-flex">
                  ● Live Operations
                </span>
              </div>
              <p className="text-xs text-[#61646B]">
                Quản trị thuật toán, đối tác quán 299k/tháng & mô phỏng trình chiếu khách hàng
              </p>
            </div>
          </div>

          {/* ROLE SWITCHER: 1-Click jump between Admin & End-User during live Pitch */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshOverview()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <Link
              href="/zalo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-xs font-bold text-[#141517] transition hover:bg-[#F7F6F2]"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Zalo Mini App</span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#DC4F08]"
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>Xem App Người Dùng</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT: SIDEBAR + WORKSPACE */}
      <div className="mx-auto flex max-w-[1360px] flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row">
        {/* NAVIGATION SIDEBAR */}
        <aside className="w-full shrink-0 lg:w-60">
          <nav className="grid grid-cols-2 gap-1.5 rounded-3xl border border-[#E6E4DD] bg-white p-2 sm:grid-cols-4 lg:flex lg:flex-col">
            {[
              { id: 'pitch' as const, label: 'Pitch & Thuật Toán', icon: LayoutDashboard },
              {
                id: 'merchants' as const,
                label: 'Quán Tài Trợ 299k',
                icon: Store,
                badge: overview.metrics.activeMerchants,
              },
              {
                id: 'catalog' as const,
                label: 'Thực Đơn 48 Món',
                icon: Utensils,
                badge: overview.metrics.totalDishes,
              },
              {
                id: 'rooms' as const,
                label: 'Phòng Chốt Kèo',
                icon: Users,
                badge: overview.metrics.activeRooms,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'rooms' || item.id === 'merchants') {
                      void refreshOverview();
                    }
                  }}
                  className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-left text-xs font-bold transition ${
                    active
                      ? 'bg-[#141517] text-white shadow-xs'
                      : 'text-[#4A4D55] hover:bg-[#F7F6F2] hover:text-[#141517]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-[#F97316]' : 'text-[#61646B]'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold tabular-nums ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'bg-[#F7F6F2] text-[#61646B]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Pitch Quick Guide Card */}
          <div className="mt-4 hidden rounded-3xl border border-[#E6E4DD] bg-white p-4 lg:block">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#EA580C]">
              Gợi ý kịch bản Pitching 3 phút
            </span>
            <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4A4D55]">
              <li>
                <strong className="text-[#141517]">1. Mở App Người Dùng (/):</strong> Lướt 2–3 món,
                mở Quán gần đây & Chia Bill VietQR.
              </li>
              <li>
                <strong className="text-[#141517]">2. Về Admin (/admin):</strong> Bấm preset{' '}
                <em>Hà Nội Mưa 16°C</em> → <em>Sài Gòn 35°C</em> để chứng minh xếp hạng tức thì.
              </li>
              <li>
                <strong className="text-[#141517]">3. Chốt Chủ Quán B2B:</strong> Vào tab{' '}
                <em>Quán Tài Trợ</em> thêm tên quán khách hàng → quay lại <code>/</code> thấy quán
                lên sóng ngay!
              </li>
            </ol>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <section className="min-w-0 flex-1 space-y-5">
          {/* KPI SUMMARY ROW (Visible across Overview & Merchants) */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#61646B]">
                <span>Quán tài trợ đang chạy</span>
                <Store className="h-4 w-4 text-[#EA580C]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#141517] tabular-nums">
                {overview.metrics.activeMerchants}
                <span className="ml-1 text-xs font-semibold text-[#61646B]">
                  / {overview.merchants.length} quán
                </span>
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#10B981]">
                0% hoa hồng • Phí cố định 299k/tháng
              </p>
            </div>

            <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#61646B]">
                <span>Doanh thu MRR dự kiến</span>
                <TrendingUp className="h-4 w-4 text-[#10B981]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#10B981] tabular-nums">
                {formatVND(overview.metrics.estimatedMrrVnd)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#61646B]">
                Từ các gói Hyper-local 1.5km đang bật
              </p>
            </div>

            <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#61646B]">
                <span>Lượt dẫn khách về quán</span>
                <BadgePercent className="h-4 w-4 text-[#EA580C]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#141517] tabular-nums">
                {overview.metrics.totalMerchantClicks}
              </p>
              <p className="mt-0.5 text-[11px] text-[#61646B]">
                Click Google Maps & ShopeeFood thực tế
              </p>
            </div>

            <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#61646B]">
                <span>Phòng chốt kèo & Phiếu</span>
                <Users className="h-4 w-4 text-[#141517]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#141517] tabular-nums">
                {overview.metrics.activeRooms}
                <span className="ml-1.5 text-xs font-semibold text-[#61646B]">
                  ({overview.metrics.totalVotes} phiếu)
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#61646B]">
                Hỗ trợ Quẹt Mù & Vòng quay 3s
              </p>
            </div>
          </div>

          {/* ==============================================================
              TAB 1: PITCH STUDIO & LIVE CONTEXT / TASTE BANDIT SIMULATOR
             ============================================================== */}
          {activeTab === 'pitch' && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* Left: Context Controls & Pitch Presets */}
              <div className="space-y-4 xl:col-span-7">
                <div className="rounded-3xl border border-[#E6E4DD] bg-white p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                        <Zap className="h-3.5 w-3.5" />
                        Bộ Giả Lập Kịch Bản Pitching (1-Click)
                      </span>
                      <h2 className="mt-0.5 text-base font-extrabold text-[#141517]">
                        Kiểm chứng thuật toán Context + Taste Bandit trực tiếp
                      </h2>
                    </div>
                    <span className="rounded-full bg-[#F7F6F2] px-3 py-1 font-mono text-xs font-bold text-[#141517] tabular-nums">
                      {simRankedDishes.length} món khớp
                    </span>
                  </div>

                  {/* 4 Pitching Presets */}
                  <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {DEMO_PRESETS.map((preset) => {
                      const active = simContext.activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyPitchPreset(preset)}
                          className={`rounded-2xl border p-3 text-left transition ${
                            active
                              ? 'border-[#EA580C] bg-[#EA580C] text-white'
                              : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] hover:bg-[#ECEAE3]'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{preset.label}</p>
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

                  {/* Fine-grained Context Overrides */}
                  <div className="mt-4 space-y-3 border-t border-[#E6E4DD] pt-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#61646B]">
                          Ngân sách
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {BUDGET_OPTIONS.map((b) => (
                            <Chip
                              key={b.id}
                              label={b.shortLabel}
                              active={simContext.budget === b.id}
                              onClick={() =>
                                setSimContext((p) => ({
                                  ...p,
                                  activePresetId: null,
                                  budget: b.id,
                                }))
                              }
                              className="px-2 py-1.5 text-[11px] tabular-nums"
                            />
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#61646B]">
                          Đi cùng ai
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {COMPANION_OPTIONS.map((c) => (
                            <Chip
                              key={c.id}
                              label={c.shortLabel}
                              active={simContext.companion === c.id}
                              accent="flame"
                              onClick={() =>
                                setSimContext((p) => ({
                                  ...p,
                                  activePresetId: null,
                                  companion: c.id,
                                }))
                              }
                              className="px-2 py-1.5 text-[11px]"
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#61646B]">
                        Khung giờ & Mood / Hình thức
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {MEAL_SLOT_OPTIONS.map((s) => (
                          <Chip
                            key={s.id}
                            label={`${s.shortLabel} (${s.clockHint})`}
                            active={simContext.mealSlot === s.id}
                            onClick={() =>
                              setSimContext((p) => ({
                                ...p,
                                activePresetId: null,
                                mealSlot: s.id,
                                clockText: s.clockHint,
                              }))
                            }
                            className="px-2.5 py-1.5 text-[11px] tabular-nums"
                          />
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {MOOD_OPTIONS.map((m) => (
                          <Chip
                            key={m.id}
                            label={m.shortLabel}
                            active={simContext.mood === m.id}
                            accent="emerald"
                            onClick={() =>
                              setSimContext((p) => ({
                                ...p,
                                activePresetId: null,
                                mood: m.id,
                              }))
                            }
                            className="px-2.5 py-1 text-[11px]"
                          />
                        ))}
                        {MODE_OPTIONS.filter((m) => m.id !== 'all').map((m) => (
                          <Chip
                            key={m.id}
                            label={m.shortLabel}
                            active={simContext.mode === m.id}
                            onClick={() =>
                              setSimContext((p) => ({
                                ...p,
                                activePresetId: null,
                                mode: p.mode === m.id ? 'all' : m.id,
                              }))
                            }
                            className="px-2.5 py-1 text-[11px]"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-3.5 py-2.5">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#141517]">
                        <input
                          type="checkbox"
                          checked={simContext.openNowStrict}
                          onChange={(e) =>
                            setSimContext((p) => ({
                              ...p,
                              openNowStrict: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[#10B981]"
                        />
                        <Clock className="h-3.5 w-3.5 text-[#10B981]" />
                        <span>Open Now Strict ({simContext.clockText})</span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#141517]">
                        <input
                          type="checkbox"
                          checked={simShowSponsored}
                          onChange={(e) => setSimShowSponsored(e.target.checked)}
                          className="h-4 w-4 accent-[#EA580C]"
                        />
                        <span>Chèn thẻ Quán Tài Trợ</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Taste Vector Simulator Sliders */}
                <div className="rounded-3xl border border-[#E6E4DD] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
                      <Activity className="h-4 w-4 text-[#EA580C]" />
                      <span>Mô Phỏng Vector Khẩu Vị Ngầm (Bandit Weights)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSimVectors({ ...DEFAULT_TASTE_PROFILE.vectors })}
                      className="text-xs font-bold text-[#EA580C]"
                    >
                      Reset mặc định
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(Object.keys(TASTE_DIMENSION_META) as TasteDimension[]).map((dim) => (
                      <div key={dim} className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>{TASTE_DIMENSION_META[dim].label}</span>
                          <span className="font-mono text-[#EA580C] tabular-nums">
                            {simVectors[dim]}/100
                          </span>
                        </div>
                        <input
                          type="range"
                          min={15}
                          max={98}
                          value={simVectors[dim]}
                          onChange={(e) =>
                            setSimVectors((prev) => ({
                              ...prev,
                              [dim]: Number(e.target.value),
                            }))
                          }
                          className="mt-2 w-full accent-[#EA580C]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Live Ranked Preview Feed Output */}
              <div className="rounded-3xl border border-[#E6E4DD] bg-white p-5 xl:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#10B981]">
                      Kết quả xếp hạng thời gian thực
                    </span>
                    <h3 className="text-base font-extrabold text-[#141517]">
                      Top 6 thẻ đầu tiên khách hàng sẽ thấy
                    </h3>
                  </div>
                  <span className="rounded-xl bg-[#141517] px-2.5 py-1 font-mono text-[11px] font-bold text-white tabular-nums">
                    {simContext.weather.temp}°C • {simContext.clockText}
                  </span>
                </div>

                <div className="mt-3.5 space-y-2.5">
                  {simRankedDishes.slice(0, 6).map((dish, idx) => (
                    <div
                      key={dish.id}
                      className={`flex items-center gap-3 rounded-2xl border p-2.5 ${
                        dish.isSponsored
                          ? 'border-amber-300 bg-amber-50/50'
                          : 'border-[#E6E4DD] bg-[#F7F6F2]'
                      }`}
                    >
                      <img
                        src={dish.image}
                        alt={dish.shortName}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-extrabold text-[#61646B] tabular-nums">
                            #{idx + 1}
                          </span>
                          <p className="truncate text-sm font-extrabold text-[#141517]">
                            {dish.shortName}
                          </p>
                          {dish.isSponsored && (
                            <span className="shrink-0 rounded-full bg-[#EA580C] px-2 py-0.5 text-[9px] font-bold text-white">
                              TÀI TRỢ
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#61646B] tabular-nums">
                          <span className="font-bold text-[#EA580C]">{dish.priceText}</span>
                          <span>•</span>
                          <span>{formatDistanceLabel(dish.nearestDistanceMeters)}</span>
                          <span>•</span>
                          <span>Score {dish.computedScore}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {dish.matchReasons.map((r) => (
                            <span
                              key={r}
                              className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#141517]"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-xl bg-[#10B981] px-2.5 py-1 font-mono text-xs font-extrabold text-white tabular-nums">
                        {dish.matchPercent}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 2: B2B MERCHANTS & HYPER-LOCAL SPONSORED CARDS (299K/THÁNG)
             ============================================================== */}
          {activeTab === 'merchants' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E6E4DD] bg-white p-5">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#EA580C]">
                    Mô hình doanh thu B2B Hyper-Local
                  </span>
                  <h2 className="mt-0.5 text-lg font-extrabold text-[#141517]">
                    Quản Lý Đối Tác Quán Ăn Tài Trợ (299.000đ/tháng)
                  </h2>
                  <p className="text-xs text-[#61646B]">
                    Bật/tắt hoặc thêm quán đối tác mới ngay trong buổi gặp chủ quán — đồng bộ trực tiếp sang giao diện Người Dùng Cuối (`/`).
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddMerchant((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#EA580C] px-4 py-3 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#DC4F08]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{showAddMerchant ? 'Đóng biểu mẫu' : 'Thêm Quán Tài Trợ Mới'}</span>
                </button>
              </div>

              {/* Live Add Merchant Form */}
              {showAddMerchant && (
                <form
                  onSubmit={handleCreateMerchant}
                  className="rounded-3xl border-2 border-[#EA580C] bg-white p-5 shadow-xs"
                >
                  <h3 className="text-sm font-extrabold text-[#141517]">
                    Kích hoạt nhanh quán của khách hàng lên MămSwipe
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-xs font-bold text-[#61646B]">Tên quán đối tác *</label>
                      <input
                        type="text"
                        required
                        value={newMerchantName}
                        onChange={(e) => setNewMerchantName(e.target.value)}
                        placeholder="VD: Bún Bò Huế O Lan"
                        className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold outline-none focus:border-[#141517] sm:text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#61646B]">Món / Combo đẩy top</label>
                      <input
                        type="text"
                        value={newDishTitle}
                        onChange={(e) => setNewDishTitle(e.target.value)}
                        placeholder="VD: Bún Bò Đặc Biệt + Trà Tắc"
                        className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold outline-none focus:border-[#141517] sm:text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#61646B]">Số Zalo chủ quán</label>
                      <input
                        type="tel"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        placeholder="09xx xxx xxx"
                        className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold tabular-nums outline-none focus:border-[#141517] sm:text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#61646B]">Quận / Huyện</label>
                      <input
                        type="text"
                        value={newDistrict}
                        onChange={(e) => setNewDistrict(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold outline-none focus:border-[#141517] sm:text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#61646B]">Thành phố</label>
                      <select
                        value={newCity}
                        onChange={(e) => setNewCity(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold outline-none sm:text-xs"
                      >
                        <option value="Hà Nội">Hà Nội</option>
                        <option value="TP.HCM">TP.HCM</option>
                        <option value="Đà Nẵng">Đà Nẵng</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-bold text-[#61646B]">Giá ưu đãi (đ)</label>
                        <input
                          type="number"
                          value={newPromoPrice}
                          onChange={(e) => setNewPromoPrice(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-2.5 font-mono text-base font-bold tabular-nums sm:text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#61646B]">Giá gốc (đ)</label>
                        <input
                          type="number"
                          value={newOrigPrice}
                          onChange={(e) => setNewOrigPrice(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-2.5 font-mono text-base font-bold tabular-nums sm:text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddMerchant(false)}
                      className="rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-4 py-2.5 text-xs font-bold text-[#141517]"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={submittingMerchant}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {submittingMerchant ? 'Đang kích hoạt...' : 'Kích hoạt lên sóng ngay'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* Merchant Campaign Cards */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {overview.merchants.map((m) => {
                  const ctr =
                    m.impressions > 0 ? ((m.clicks / m.impressions) * 100).toFixed(1) : '0.0';
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col justify-between rounded-3xl border border-[#E6E4DD] bg-white p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                m.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : m.status === 'pending'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-stone-100 text-[#61646B]'
                              }`}
                            >
                              {m.status === 'active'
                                ? '● Đang chạy trên Feed'
                                : m.status === 'pending'
                                ? '● Chờ kích hoạt 299k'
                                : '● Tạm dừng'}
                            </span>
                            <h3 className="mt-1.5 text-base font-extrabold text-[#141517]">
                              {m.merchantName}
                            </h3>
                            <p className="text-xs font-medium text-[#61646B]">{m.dishTitle}</p>
                          </div>
                          <span className="rounded-xl bg-[#F7F6F2] px-2.5 py-1 font-mono text-xs font-extrabold text-[#EA580C] tabular-nums">
                            {formatVND(m.promoPrice)}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-[#F7F6F2] p-2.5 text-center tabular-nums">
                          <div>
                            <p className="text-[10px] font-semibold text-[#61646B]">Hiển thị</p>
                            <p className="font-mono text-sm font-extrabold">{m.impressions}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-[#61646B]">Click quán</p>
                            <p className="font-mono text-sm font-extrabold text-[#10B981]">
                              {m.clicks}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-[#61646B]">CTR</p>
                            <p className="font-mono text-sm font-extrabold text-[#EA580C]">
                              {ctr}%
                            </p>
                          </div>
                        </div>

                        <p className="mt-2.5 text-[11px] text-[#61646B] tabular-nums">
                          Khu vực: <strong className="text-[#141517]">{m.district}, {m.city}</strong>{' '}
                          • Bán kính {(m.radiusMeters / 1000).toFixed(1)}km • SĐT: {m.phone}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#E6E4DD] pt-3">
                        <span className="font-mono text-xs font-bold text-[#141517] tabular-nums">
                          {formatVND(m.monthlyFee)}/tháng
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleToggleMerchantStatus(m)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                            m.status === 'active'
                              ? 'border border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] hover:bg-[#ECEAE3]'
                              : 'bg-[#10B981] text-white hover:bg-emerald-600'
                          }`}
                        >
                          {m.status === 'active' ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5" />
                              <span>Tạm dừng</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5" />
                              <span>Kích hoạt ngay</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recent Click Conversions Log */}
              <div className="rounded-3xl border border-[#E6E4DD] bg-white p-5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
                  Nhật ký chuyển đổi khách hàng gần nhất (Maps / ShopeeFood / Đăng ký quán)
                </h3>
                <div className="mt-3 space-y-2">
                  {overview.recentClicks.map((c, idx) => (
                    <div
                      key={`${c.createdAt}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-bold text-[#141517]">{c.merchantName}</span>
                      <div className="flex items-center gap-2 text-[11px] text-[#61646B]">
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-[#EA580C]">
                          {c.actionType}
                        </span>
                        <span>{c.cityLabel}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 3: 48-DISH CURATED CATALOG MANAGER
             ============================================================== */}
          {activeTab === 'catalog' && (
            <div className="rounded-3xl border border-[#E6E4DD] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#141517]">
                    Kho Dữ Liệu 48 Món Ăn Việt & Tự Nấu 15 Phút
                  </h2>
                  <p className="text-xs text-[#61646B]">
                    Đầy đủ vector thời tiết, khung giờ, độ cay, dị ứng, công thức 3 bước và giờ mở cửa.
                  </p>
                </div>
                <span className="rounded-full bg-[#F7F6F2] px-3 py-1 font-mono text-xs font-bold tabular-nums">
                  Hiển thị {filteredCatalog.length} / {DISHES_DB.length} món
                </span>
              </div>

              {/* Search + Filters */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#61646B]" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Tìm món ăn (VD: Phở, Bún bò, Lẩu, Poke...)"
                    className="w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] py-2.5 pl-9 pr-3 text-base font-medium outline-none focus:border-[#141517] sm:text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Mọi miền' },
                      { id: 'bac', label: 'Miền Bắc' },
                      { id: 'trung', label: 'Miền Trung' },
                      { id: 'nam', label: 'Miền Nam' },
                      { id: 'fusion', label: 'Fusion' },
                    ] as const
                  ).map((r) => (
                    <Chip
                      key={r.id}
                      label={r.label}
                      active={catalogRegion === r.id}
                      onClick={() => setCatalogRegion(r.id)}
                      className="px-2.5 py-1.5 text-[11px]"
                    />
                  ))}
                  {(
                    [
                      { id: 'all', label: 'Tất cả nhiệt độ' },
                      { id: 'hot', label: 'Món nóng' },
                      { id: 'cool', label: 'Món mát' },
                      { id: 'cook', label: 'Tự nấu 15p' },
                    ] as const
                  ).map((t) => (
                    <Chip
                      key={t.id}
                      label={t.label}
                      active={catalogTemp === t.id}
                      accent="flame"
                      onClick={() => setCatalogTemp(t.id)}
                      className="px-2.5 py-1.5 text-[11px]"
                    />
                  ))}
                </div>
              </div>

              {/* Catalog Grid */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {filteredCatalog.map((dish) => (
                  <div
                    key={dish.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3"
                  >
                    <img
                      src={dish.image}
                      alt={dish.shortName}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-extrabold text-[#141517]">
                          {dish.shortName}
                        </p>
                        {dish.isSponsored && (
                          <span className="shrink-0 rounded-full bg-[#EA580C] px-2 py-0.5 text-[9px] font-bold text-white">
                            SPONSOR
                          </span>
                        )}
                        {dish.isHomeCook && (
                          <span className="shrink-0 rounded-full bg-[#10B981] px-2 py-0.5 text-[9px] font-bold text-white">
                            TỰ NẤU
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#61646B] tabular-nums">
                        <span className="text-[#EA580C]">{dish.priceText}</span> • {dish.prepMinutes}p •{' '}
                        {dish.calories} • Mở đến {dish.spots[0]?.openUntil || '22:00'}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#61646B]">
                        {dish.spots.length} điểm quán • Dị ứng:{' '}
                        {dish.allergens.length > 0 ? dish.allergens.join(', ') : 'Không'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==============================================================
              TAB 4: LIVE GROUP VOTING ROOMS MONITOR
             ============================================================== */}
          {activeTab === 'rooms' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E6E4DD] bg-white p-5">
                <div>
                  <h2 className="text-lg font-extrabold text-[#141517]">
                    Theo Dõi Phòng Chốt Kèo Nhóm Trực Tiếp
                  </h2>
                  <p className="text-xs text-[#61646B]">
                    Tạo nhanh phòng mẫu có bật Quẹt Mù để mời đối tác / khách hàng quét mã vote thử ngay trong buổi họp.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCreatePitchRoom()}
                  disabled={creatingDemoRoom}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#141517] px-4 py-3 text-xs font-extrabold text-white hover:bg-black"
                >
                  <Plus className="h-4 w-4 text-[#F97316]" />
                  <span>
                    {creatingDemoRoom ? 'Đang tạo phòng...' : 'Tạo Phòng Mẫu Pitching'}
                  </span>
                </button>
              </div>

              {overview.rooms.length === 0 ? (
                <div className="rounded-3xl border border-[#E6E4DD] bg-white p-10 text-center">
                  <Users className="mx-auto h-9 w-9 text-[#61646B]" />
                  <p className="mt-2 text-sm font-extrabold text-[#141517]">
                    Chưa có phòng nhóm nào đang mở
                  </p>
                  <p className="mt-1 text-xs text-[#61646B]">
                    Bấm &quot;Tạo Phòng Mẫu Pitching&quot; phía trên hoặc tạo từ giao diện Người Dùng Cuối.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {overview.rooms.map((room) => {
                    const voters = Array.from(new Set(room.votes.map((v) => v.voterName)));
                    const likeCounts = new Map<string, number>();
                    room.dishIds.forEach((id) => likeCounts.set(id, 0));
                    room.votes.forEach((v) => {
                      if (v.voteType === 'like') {
                        likeCounts.set(v.dishId, (likeCounts.get(v.dishId) || 0) + 1);
                      }
                    });
                    const top3Dishes = [...room.dishIds]
                      .sort((a, b) => (likeCounts.get(b) || 0) - (likeCounts.get(a) || 0))
                      .slice(0, 3)
                      .map((id) => ({
                        dish: getDishById(id),
                        likes: likeCounts.get(id) || 0,
                      }))
                      .filter((x) => Boolean(x.dish));
                    const isBusy = busyRoomCode === room.code;

                    return (
                      <div
                        key={room.code}
                        className="flex flex-col justify-between rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-extrabold text-[#10B981]">
                                  #{room.code}
                                </span>
                                {room.blindMode ? (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
                                    <EyeOff className="h-3 w-3" />
                                    Quẹt Mù
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-[#61646B]">
                                    <Eye className="h-3 w-3" />
                                    Công khai
                                  </span>
                                )}
                                {room.decidedByWheel && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    Vòng quay 3s
                                  </span>
                                )}
                              </div>
                              <h3 className="mt-1 text-sm font-extrabold text-[#141517]">
                                {room.title}
                              </h3>
                              <p className="text-xs text-[#61646B]">{room.contextSummary}</p>
                            </div>

                            <a
                              href={`/room/${room.code}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#EA580C] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#DC4F08]"
                            >
                              <span>Mở phòng</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>

                          {/* Live Top 3 Dishes Breakdown */}
                          <div className="mt-3 space-y-1.5 rounded-2xl bg-[#F7F6F2] p-2.5">
                            {top3Dishes.map((item, i) => (
                              <div
                                key={item.dish!.id}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="truncate font-semibold text-[#141517]">
                                  #{i + 1} {item.dish!.shortName}
                                </span>
                                <span className="shrink-0 font-mono text-[11px] font-extrabold text-[#EA580C] tabular-nums">
                                  {item.likes} phiếu
                                </span>
                              </div>
                            ))}
                          </div>

                          <p className="mt-2 text-[11px] text-[#61646B] tabular-nums">
                            {voters.length} người tham gia ({voters.join(', ') || 'Chưa có'}) •{' '}
                            {room.votes.length} lượt quẹt
                          </p>
                        </div>

                        {/* In-Place Admin Actions */}
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E6E4DD] pt-3">
                          <button
                            type="button"
                            onClick={() => handleCopyRoomInvite(room.code, room.contextSummary)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-1.5 text-[11px] font-bold text-[#141517] hover:bg-[#ECEAE3]"
                          >
                            <Copy className="h-3 w-3 text-[#EA580C]" />
                            <span>Copy Zalo</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminSimulateRoom(room.code)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#141517] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-black disabled:opacity-50"
                          >
                            <Zap className="h-3 w-3 text-[#F97316]" />
                            <span>Giả lập 4 bạn</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleAdminToggleRoomBlind(room.code, room.blindMode)
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#141517] hover:bg-[#F7F6F2] disabled:opacity-50"
                          >
                            <EyeOff className="h-3 w-3 text-[#61646B]" />
                            <span>{room.blindMode ? 'Tắt Quẹt Mù' : 'Bật Quẹt Mù'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminDeleteRoom(room.code)}
                            aria-label="Xóa phòng"
                            className="ml-auto inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
