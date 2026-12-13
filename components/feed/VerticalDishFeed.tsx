'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BadgePercent,
  Ban,
  Check,
  ChevronDown,
  CloudRain,
  Flame,
  Heart,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Users,
  Wind,
} from 'lucide-react';
import { DishImage } from '@/components/ui/DishImage';
import {
  DINING_STYLE_OPTIONS,
  formatDistanceLabel,
  getMealSlotLabel,
} from '@/lib/context-engine';
import { getDishGallery } from '@/lib/dishes-db';
import type { AppContextState, DiningStyle, RankedDish } from '@/lib/types';

interface VerticalDishFeedProps {
  dishes: RankedDish[];
  context: AppContextState;
  activeIndex: number;
  likedDishIds: string[];
  customSponsorName: string | null;
  dwellSeconds: number;
  onActiveIndexChange: (nextIndex: number) => void;
  onDwellTick: (seconds: number) => void;
  onFastSkip: (dish: RankedDish, elapsedSeconds: number, nextIndex: number) => void;
  onEngagedDwell: (dish: RankedDish) => void;
  onToggleLike: (dish: RankedDish) => void;
  onOpenChotSheet: (dish: RankedDish) => void;
  onOpenAvoidSheet: (dish: RankedDish) => void;
  onOpenContextSheet: () => void;
  onChangeDiningStyle: (style: DiningStyle) => void;
  onQuickGroupVote: (dish: RankedDish) => void;
  onResetFilters: () => void;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

export function VerticalDishFeed({
  dishes,
  context,
  activeIndex,
  likedDishIds,
  customSponsorName,
  dwellSeconds,
  onActiveIndexChange,
  onDwellTick,
  onFastSkip,
  onEngagedDwell,
  onToggleLike,
  onOpenChotSheet,
  onOpenAvoidSheet,
  onOpenContextSheet,
  onChangeDiningStyle,
  onQuickGroupVote,
  onResetFilters,
  scrollContainerRef,
}: VerticalDishFeedProps) {
  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());
  const cardStartTimeRef = useRef<number>(Date.now());
  const engagedLoggedRef = useRef<boolean>(false);
  const activeIndexRef = useRef<number>(activeIndex);
  const dishesRef = useRef<RankedDish[]>(dishes);
  const [engagedVisual, setEngagedVisual] = useState(false);
  const [slideIndexByDish, setSlideIndexByDish] = useState<Record<string, number>>({});
  const [expandedDishId, setExpandedDishId] = useState<string | null>(null);

  activeIndexRef.current = activeIndex;
  dishesRef.current = dishes;

  const activeDish = dishes[activeIndex];

  // Observe visible card accurately using IntersectionObserver (threshold: 0.75)
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root || dishes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.75) {
            const idxAttr = entry.target.getAttribute('data-card-index');
            const nextIdx = idxAttr ? Number(idxAttr) : 0;
            const prevIdx = activeIndexRef.current;

            if (nextIdx !== prevIdx && nextIdx >= 0 && nextIdx < dishesRef.current.length) {
              const elapsed = (Date.now() - cardStartTimeRef.current) / 1000;
              const prevDish = dishesRef.current[prevIdx];
              if (nextIdx > prevIdx && elapsed < 1.2 && prevDish) {
                onFastSkip(prevDish, elapsed, nextIdx);
              }
              onActiveIndexChange(nextIdx);
            }
          }
        }
      },
      {
        root,
        threshold: [0.75],
      }
    );

    cardRefs.current.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [dishes.length, onActiveIndexChange, onFastSkip, scrollContainerRef]);

  // Dwell-time tracker for currently active card
  useEffect(() => {
    if (!activeDish) return;
    cardStartTimeRef.current = Date.now();
    engagedLoggedRef.current = false;
    setEngagedVisual(false);
    setExpandedDishId(null);
    onDwellTick(0);

    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - cardStartTimeRef.current) / 1000;
      onDwellTick(elapsed);

      if (elapsed >= 3.2 && !engagedLoggedRef.current) {
        engagedLoggedRef.current = true;
        setEngagedVisual(true);
        onEngagedDwell(activeDish);
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [activeDish?.id, activeIndex, onDwellTick, onEngagedDwell, activeDish]);

  const scrollToIndex = (targetIdx: number) => {
    const root = scrollContainerRef.current;
    if (!root || dishes.length === 0) return;
    const clamped = Math.max(0, Math.min(dishes.length - 1, targetIdx));
    const cardHeight = root.clientHeight;
    root.scrollTo({
      top: clamped * cardHeight,
      behavior: 'smooth',
    });
  };

  // Keyboard Up/Down navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const WeatherIcon =
    context.weather.condition === 'hot_sunny'
      ? Sun
      : context.weather.condition === 'cool_breeze'
      ? Wind
      : CloudRain;

  const nearestRadiusLabel = activeDish
    ? `<${Math.max(300, Math.ceil(activeDish.nearestDistanceMeters / 100) * 100)}m`
    : '<600m';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0C0E]">
      {/* ULTRA-CLEAN FLOATING TOP CONTEXT + 1-TAP DINING STYLE BAR */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col gap-2 px-3.5 pt-safe">
        <div className="flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0B0C0E]/65 px-2.5 py-1.5 backdrop-blur-md">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EA580C] text-[11px] font-extrabold text-white">
              M
            </span>
            <span className="text-xs font-extrabold tracking-tight text-white">
              MămSwipe
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenContextSheet}
            className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-full border border-white/20 bg-[#0B0C0E]/75 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition hover:bg-black/85 active:scale-95"
          >
            <WeatherIcon className="h-3.5 w-3.5 shrink-0 text-[#F97316]" />
            <span className="whitespace-nowrap tabular-nums">
              {context.weather.temp}°C {context.weather.shortLabel} •{' '}
              {getMealSlotLabel(context.mealSlot)} • {nearestRadiusLabel}
            </span>
            <SlidersHorizontal className="h-3 w-3 shrink-0 text-white/75" />
          </button>
        </div>

        {/* 1-Tap Dining Style Filter Pills */}
        <div className="no-scrollbar pointer-events-auto flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {DINING_STYLE_OPTIONS.map((opt) => {
            const isSelected = context.diningStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeDiningStyle(opt.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md transition active:scale-95 ${
                  isSelected
                    ? 'border-[#F97316] bg-[#EA580C] text-white shadow-sm'
                    : 'border-white/15 bg-[#0B0C0E]/65 text-white/85 hover:bg-black/80'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* EMPTY STATE */}
      {dishes.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-8 text-center text-white">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
            <Flame className="h-7 w-7 text-[#F97316]" />
          </div>
          <h2 className="text-base font-extrabold">Đã lọc hết món trong bộ lọc này</h2>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-white/70">
            Hãy nới lỏng hình thức ăn hoặc khôi phục danh sách chống ngán trong tab Khẩu Vị.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#F97316]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Mở lại toàn bộ 60 món & quán</span>
          </button>
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth"
        >
          {dishes.map((dish, index) => {
            const isLiked = likedDishIds.includes(dish.id);
            const firstSpot = dish.spots[0];
            const spotDisplayName =
              dish.isSponsored && customSponsorName
                ? customSponsorName
                : firstSpot?.name;
            const isCurrent = index === activeIndex;
            const shouldPreload = Math.abs(index - activeIndex) <= 2;
            const gallerySlides = getDishGallery(dish);
            const hasMultiPhotos = gallerySlides.length > 1;
            const activeSlideIdx = slideIndexByDish[dish.id] ?? 0;
            const isExpanded = expandedDishId === dish.id;

            return (
              <article
                key={dish.id}
                data-card-index={index}
                ref={(el) => {
                  if (el) {
                    cardRefs.current.set(index, el);
                  } else {
                    cardRefs.current.delete(index);
                  }
                }}
                style={{ scrollSnapStop: 'always' }}
                className="relative flex h-full w-full shrink-0 snap-start flex-col bg-[#0B0C0E] select-none"
              >
                {/* HERO FOOD STAGE — 70% of card area, clean horizontal swipe, zero arrow buttons */}
                <div className="relative h-[70%] w-full shrink-0 overflow-hidden">
                  <DishImage
                    dish={dish}
                    slides={gallerySlides}
                    activeSlideIndex={activeSlideIdx}
                    onSlideChange={(nextSlide) =>
                      setSlideIndexByDish((prev) =>
                        prev[dish.id] === nextSlide
                          ? prev
                          : { ...prev, [dish.id]: nextSlide }
                      )
                    }
                    priority={shouldPreload}
                    variant="hero"
                  />
                </div>

                {/* DEDICATED 30% INFO & ACTION DOCK (Expands smoothly on "Xem thêm") */}
                <div
                  className={
                    isExpanded
                      ? 'absolute inset-x-0 bottom-0 z-30 flex max-h-[65%] flex-col justify-between overflow-y-auto rounded-t-2xl border-t border-white/15 bg-[#0B0C0E]/96 px-4 pt-3 pb-3.5 shadow-2xl backdrop-blur-md'
                      : 'relative z-10 flex h-[30%] min-h-0 flex-1 flex-col justify-between bg-[#0B0C0E] px-4 pt-1.5 pb-3'
                  }
                >
                  <div className="min-w-0">
                    {/* Compact Badges + Price & Spot */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
                        {dish.isSponsored ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-bold text-white">
                            <BadgePercent className="h-3 w-3" />
                            <span>{dish.sponsorTag || 'Đề xuất'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                            <span>{dish.matchPercent}%</span>
                          </span>
                        )}

                        {dish.matchReasons.slice(0, isExpanded ? 3 : 1).map((reason) => (
                          <span
                            key={reason}
                            className="truncate rounded-full border border-white/12 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-white/80"
                          >
                            {reason}
                          </span>
                        ))}

                        {isCurrent && engagedVisual && (
                          <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 tabular-nums">
                            +3 gu ({dwellSeconds.toFixed(0)}s)
                          </span>
                        )}
                      </div>

                      <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                        {dish.priceText}
                      </span>
                    </div>

                    {/* Title */}
                    <h2
                      className={`mt-1 text-[17px] font-extrabold leading-snug tracking-tight text-white ${
                        isExpanded ? '' : 'line-clamp-1'
                      }`}
                    >
                      {dish.name}
                    </h2>

                    {/* Description with Xem thêm / Thu gọn */}
                    {isExpanded ? (
                      <div className="mt-1 text-[12px] leading-relaxed text-white/80">
                        <span>{dish.hook}</span>{' '}
                        <button
                          type="button"
                          onClick={() => setExpandedDishId(null)}
                          className="inline font-bold text-[#F97316] hover:underline"
                        >
                          Thu gọn
                        </button>
                      </div>
                    ) : (
                      <div className="mt-0.5 flex items-baseline gap-1.5">
                        <p className="min-w-0 flex-1 truncate text-[12px] text-white/70">
                          {dish.hook}
                        </p>
                        <button
                          type="button"
                          onClick={() => setExpandedDishId(dish.id)}
                          className="shrink-0 text-[11px] font-bold text-[#F97316] hover:underline"
                        >
                          Xem thêm
                        </button>
                      </div>
                    )}

                    {/* Nearest Spot & Multi-dish photo quick-jump when expanded */}
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/80 tabular-nums">
                      {spotDisplayName && (
                        <>
                          <MapPin className="h-3 w-3 shrink-0 text-[#10B981]" />
                          <span className="truncate">{spotDisplayName}</span>
                          <span className="text-white/35">•</span>
                          <strong className="shrink-0 text-white">
                            {formatDistanceLabel(dish.nearestDistanceMeters)}
                          </strong>
                        </>
                      )}
                    </div>

                    {isExpanded && hasMultiPhotos && (
                      <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {gallerySlides.map((slide, sIdx) => {
                          const isSlideActive = sIdx === activeSlideIdx;
                          return (
                            <button
                              key={`${dish.id}-chip-${sIdx}`}
                              type="button"
                              onClick={() => {
                                setSlideIndexByDish((prev) => ({
                                  ...prev,
                                  [dish.id]: sIdx,
                                }));
                                setExpandedDishId(null);
                              }}
                              className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold transition active:scale-95 ${
                                isSlideActive
                                  ? 'border-[#F97316] bg-[#EA580C]/20 text-[#F97316]'
                                  : 'border-white/10 bg-white/[0.06] text-white/80 hover:bg-white/12'
                              }`}
                            >
                              {sIdx + 1}. {slide.caption}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* ACTION BAR + THUMB-ZONE PILLS */}
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenChotSheet(dish)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2.5 text-[13px] font-extrabold text-white shadow-md shadow-black/40 transition hover:bg-[#F97316] active:scale-[0.98]"
                      >
                        <Flame className="h-4 w-4 fill-current" />
                        <span>
                          {dish.isHomeCook
                            ? `Chốt món • Tự nấu ${dish.cookRecipe15m.minutes}p`
                            : 'Chốt món này'}
                        </span>
                      </button>

                      {index < dishes.length - 1 && (
                        <button
                          type="button"
                          onClick={() => scrollToIndex(index + 1)}
                          className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-white/15 active:scale-95"
                        >
                          <span>Lướt</span>
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleLike(dish)}
                        aria-label="Đúng gu"
                        className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[11px] font-bold transition active:scale-95 ${
                          isLiked
                            ? 'border-rose-500/80 bg-rose-500/20 text-rose-300'
                            : 'border-white/10 bg-white/[0.05] text-white/80 hover:bg-white/10'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current text-rose-400' : ''}`} />
                        <span>{isLiked ? 'Đã thích' : 'Đúng gu'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenAvoidSheet(dish)}
                        aria-label="Né món này"
                        className="flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] py-1.5 text-[11px] font-bold text-white/80 transition hover:bg-white/10 active:scale-95"
                      >
                        <Ban className="h-3.5 w-3.5 text-white/75" />
                        <span>Né món</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onQuickGroupVote(dish)}
                        aria-label="Rủ đồng bọn chốt kèo"
                        className="flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] py-1.5 text-[11px] font-bold text-white/80 transition hover:bg-white/10 active:scale-95"
                      >
                        <Users className="h-3.5 w-3.5 text-[#10B981]" />
                        <span>Rủ nhóm</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
