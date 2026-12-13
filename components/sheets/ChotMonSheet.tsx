'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bike,
  Check,
  ChefHat,
  Clock,
  Copy,
  MapPin,
  Navigation,
  QrCode,
  Radio,
  ShoppingBag,
  Star,
  Store,
  Users,
} from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import {
  buildDeliveryLinks,
  buildGoogleMapsUrl,
  estimateTravelText,
  formatDistanceLabel,
  haversineMeters,
  isSpotOpenNow,
} from '@/lib/context-engine';
import type { AppContextState, DishSpot, RankedDish } from '@/lib/types';

interface ChotMonSheetProps {
  dish: RankedDish | null;
  context: AppContextState;
  customSponsorName?: string | null;
  onClose: () => void;
  onConfirmMeal: (dish: RankedDish, actionLabel: string, spotName: string) => void;
  onOpenPairwiseCheckin: (dish: RankedDish, spotName: string) => void;
  onJumpToSplitBill: (dish: RankedDish, spotName: string) => void;
  onJumpToGroupVote: (dish: RankedDish) => void;
  onOpenMerchantModal: () => void;
  onCopyText: (text: string, toastMsg: string) => void;
}

export function ChotMonSheet({
  dish,
  context,
  customSponsorName,
  onClose,
  onConfirmMeal,
  onOpenPairwiseCheckin,
  onJumpToSplitBill,
  onJumpToGroupVote,
  onOpenMerchantModal,
  onCopyText,
}: ChotMonSheetProps) {
  const [modeTab, setModeTab] = useState<'outside' | 'cook'>('outside');
  const [copiedIngredients, setCopiedIngredients] = useState(false);
  const [liveSpots, setLiveSpots] = useState<DishSpot[] | null>(null);
  const [placesSourceLabel, setPlacesSourceLabel] = useState<string>('Đang dò quán gần bạn...');
  const [loadingPlaces, setLoadingPlaces] = useState(false);

  useEffect(() => {
    if (!dish) return;
    setModeTab(dish.isHomeCook || context.mode === 'cook' ? 'cook' : 'outside');
    setCopiedIngredients(false);
    setLiveSpots(null);

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2200);
    setLoadingPlaces(true);
    setPlacesSourceLabel('Đang kiểm tra quán mở gần bạn...');

    const params = new URLSearchParams({
      dishId: dish.id,
      lat: context.location.lat.toFixed(5),
      lng: context.location.lng.toFixed(5),
      city: context.location.cityName,
    });

    fetch(`/api/places?${params.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sourceLabel?: string; spots?: DishSpot[] } | null) => {
        if (cancelled) return;
        if (data?.spots && data.spots.length > 0) {
          setLiveSpots(data.spots);
          setPlacesSourceLabel(data.sourceLabel || 'Quán tuyển chọn gần bạn');
        } else {
          setPlacesSourceLabel('Quán tuyển chọn gần bạn');
        }
      })
      .catch(() => {
        if (!cancelled) setPlacesSourceLabel('Quán tuyển chọn gần bạn');
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) setLoadingPlaces(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [dish, context.mode, context.location.lat, context.location.lng, context.location.cityName]);

  const sortedSpots = useMemo(() => {
    if (!dish) return [];
    const base = liveSpots && liveSpots.length > 0 ? liveSpots : dish.spots;
    return [...base].sort((a, b) => {
      const openA = isSpotOpenNow(a.openUntil, context.clockText, a.openFrom) ? 1 : 0;
      const openB = isSpotOpenNow(b.openUntil, context.clockText, b.openFrom) ? 1 : 0;
      if (openB !== openA) return openB - openA;
      return a.distMeters - b.distMeters;
    });
  }, [dish, liveSpots, context.clockText]);

  if (!dish) return null;

  const deliveryLinks = buildDeliveryLinks(dish.shortName, context.location.cityId);

  const trackSponsorIfNeeded = (spotName: string, actionType: string) => {
    if (!dish.isSponsored) return;
    fetch('/api/sponsored-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dishId: dish.id,
        merchantName: spotName,
        actionType,
        cityLabel: context.location.cityName,
      }),
    }).catch(() => {});
  };

  const handleCopyIngredients = () => {
    const checklist = [
      `🛒 Danh sách đi chợ tự nấu "${dish.shortName}" (${dish.cookRecipe15m.minutes} phút):`,
      ...dish.cookRecipe15m.ingredients.map((ing) => `• ${ing}`),
      '',
      '👩‍🍳 3 bước làm nhanh:',
      ...dish.cookRecipe15m.steps.map((step, i) => `${i + 1}. ${step}`),
    ].join('\n');

    onCopyText(checklist, 'Đã copy danh sách nguyên liệu đi siêu thị!');
    setCopiedIngredients(true);
    setTimeout(() => setCopiedIngredients(false), 2200);
  };

  const primarySpotName =
    dish.isSponsored && customSponsorName
      ? customSponsorName
      : sortedSpots[0]?.name || dish.shortName;

  return (
    <BottomSheet
      open={Boolean(dish)}
      onClose={onClose}
      badge={`KHỚP ${dish.matchPercent}% • ${dish.priceText} • ~${dish.prepMinutes} PHÚT`}
      title={dish.name}
      subtitle={`${context.weather.shortLabel} ${context.weather.temp}°C • ${context.clockText} tại ${context.location.districtName}, ${context.location.cityName}`}
    >
      <div className="space-y-4">
        {/* Segmented Control */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-1">
          <button
            type="button"
            onClick={() => setModeTab('outside')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
              modeTab === 'outside'
                ? 'bg-[#141517] text-white shadow-xs'
                : 'text-[#61646B] hover:text-[#141517]'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            <span>Ra Quán / Gọi Ship</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('cook')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
              modeTab === 'cook'
                ? 'bg-[#141517] text-white shadow-xs'
                : 'text-[#61646B] hover:text-[#141517]'
            }`}
          >
            <ChefHat className="h-3.5 w-3.5" />
            <span>Tự Nấu {dish.cookRecipe15m.minutes} Phút</span>
          </button>
        </div>

        {/* MODE 1: RA QUÁN / GỌI SHIP */}
        {modeTab === 'outside' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#61646B]">
              <span className="truncate">
                QUÁN QUANH {context.location.districtName.toUpperCase()}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                <Radio
                  className={`h-3 w-3 text-[#10B981] ${loadingPlaces ? 'animate-pulse' : ''}`}
                />
                <span>{placesSourceLabel}</span>
              </span>
            </div>

            {sortedSpots.map((spot, idx) => {
              const displayName =
                dish.isSponsored && customSponsorName && idx === 0
                  ? customSponsorName
                  : spot.name;
              const isOpen = isSpotOpenNow(spot.openUntil, context.clockText, spot.openFrom);
              const computedDist =
                spot.source && spot.source !== 'curated'
                  ? spot.distMeters
                  : context.location.source === 'gps'
                  ? Math.max(
                      120,
                      Math.min(
                        2400,
                        haversineMeters(
                          context.location.lat,
                          context.location.lng,
                          context.location.lat + spot.latOffset,
                          context.location.lng + spot.lngOffset
                        )
                      )
                    )
                  : spot.distMeters;

              const mapsUrl = buildGoogleMapsUrl(
                `${dish.shortName} ${displayName}`,
                context.location
              );

              return (
                <div
                  key={`${spot.name}-${idx}`}
                  className={`rounded-2xl border p-3.5 ${
                    isOpen
                      ? 'border-[#E6E4DD] bg-[#F7F6F2]'
                      : 'border-[#E6E4DD] bg-[#F7F6F2]/50 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h4 className="text-sm font-extrabold text-[#141517]">
                          {displayName}
                        </h4>
                        {dish.isSponsored && idx === 0 && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Quán đề xuất
                          </span>
                        )}
                        {spot.source && spot.source !== 'curated' && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Live GPS
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#61646B] tabular-nums">
                        <span className="inline-flex items-center gap-1 font-bold text-[#10B981]">
                          <MapPin className="h-3 w-3" />
                          {formatDistanceLabel(computedDist)}
                        </span>
                        <span>•</span>
                        <span>{estimateTravelText(computedDist)}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                          <Star className="h-3 w-3 fill-current" />
                          {spot.rating}
                        </span>
                        <span>•</span>
                        <span
                          className={`inline-flex items-center gap-0.5 font-bold ${
                            isOpen ? 'text-[#10B981]' : 'text-rose-600'
                          }`}
                        >
                          <Clock className="h-3 w-3" />
                          {isOpen ? `Mở đến ${spot.openUntil}` : `Đóng lúc ${spot.openUntil}`}
                        </span>
                      </div>

                      <p className="mt-1 text-xs font-medium text-[#4A4D55]">
                        {spot.note}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        trackSponsorIfNeeded(displayName, 'google_maps');
                        onConfirmMeal(dish, `Mở Google Maps tới ${displayName}`, displayName);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#141517] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-black active:scale-[0.98]"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#10B981]" />
                      <span>Dẫn đường Maps</span>
                    </a>

                    <a
                      href={deliveryLinks.shopeefood}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        trackSponsorIfNeeded(displayName, 'shopeefood');
                        onConfirmMeal(dish, `Đã chốt đặt Ship: ${dish.shortName}`, displayName);
                      }}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EA580C] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#DC4F08] active:scale-[0.98]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Tìm ShopeeFood</span>
                    </a>
                  </div>
                </div>
              );
            })}

            {/* GrabFood & Copy */}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={deliveryLinks.grabfood}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  onConfirmMeal(dish, `Mở GrabFood tìm ${dish.shortName}`, primarySpotName)
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#F7F6F2]"
              >
                <Bike className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Tìm trên GrabFood</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  onCopyText(
                    dish.shortName,
                    `Đã copy "${dish.shortName}" để dán vào app đặt đồ!`
                  )
                }
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#F7F6F2]"
              >
                <Copy className="h-3.5 w-3.5 text-[#61646B]" />
                <span>Copy tên món</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 2: TỰ NẤU 15 PHÚT TẠI NHÀ */}
        {modeTab === 'cook' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#141517]">
                  Nguyên liệu cần mua ({dish.cookRecipe15m.ingredients.length} món)
                </span>
                <button
                  type="button"
                  onClick={handleCopyIngredients}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6E4DD] bg-white px-2.5 py-1 text-[11px] font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
                >
                  {copiedIngredients ? (
                    <Check className="h-3 w-3 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#EA580C]" />
                  )}
                  <span>{copiedIngredients ? 'Đã copy' : 'Copy đi chợ'}</span>
                </button>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[#141517]">
                {dish.cookRecipe15m.ingredients.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EA580C]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E6E4DD] bg-white p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
                3 bước nấu gọn trong {dish.cookRecipe15m.minutes} phút
              </p>
              <ol className="mt-2.5 space-y-2.5">
                {dish.cookRecipe15m.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#141517]">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#141517] font-mono text-[11px] font-bold text-white tabular-nums">
                      {i + 1}
                    </span>
                    <span className="font-medium">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <button
              type="button"
              onClick={() =>
                onConfirmMeal(
                  dish,
                  `Chốt tự nấu ${dish.shortName} (${dish.cookRecipe15m.minutes}p)!`,
                  'Bếp tại nhà'
                )
              }
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-3 text-xs font-bold text-white transition hover:bg-emerald-600 active:scale-[0.98]"
            >
              <ChefHat className="h-4 w-4" />
              <span>Chốt tự nấu món này (Lưu chống ngán 48h)</span>
            </button>
          </div>
        )}

        {/* Quick next actions: Pairwise Check-in, Group Vote, Split Bill */}
        <div className="space-y-2 border-t border-[#E6E4DD] pt-3">
          <button
            type="button"
            onClick={() => onOpenPairwiseCheckin(dish, primarySpotName)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            <Award className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Đã ăn món này? Chấm điểm Quán Ruột (So cặp 5s)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onJumpToGroupVote(dish)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
            >
              <Users className="h-3.5 w-3.5 text-[#EA580C]" />
              <span>Rủ nhóm vote món</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToSplitBill(dish, primarySpotName)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
            >
              <QrCode className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Chia Bill VietQR</span>
            </button>
          </div>
        </div>

        {/* Subtle local merchant link */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenMerchantModal();
          }}
          className="flex w-full items-center justify-between rounded-xl border border-dashed border-[#D8D5CC] bg-[#F7F6F2]/70 px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#61646B] transition hover:border-[#EA580C] hover:text-[#141517]"
        >
          <span>Bạn là chủ quán quanh đây? Đưa quán lên đúng giờ đói 1.5km</span>
          <span className="shrink-0 font-bold text-[#EA580C] tabular-nums">299k/tháng →</span>
        </button>
      </div>
    </BottomSheet>
  );
}
