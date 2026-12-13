'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Utensils } from 'lucide-react';
import type { Dish, DishGallerySlide } from '@/lib/types';

export type DishImageVariant = 'hero' | 'overlay';

interface DishImageProps {
  dish: Pick<
    Dish,
    'name' | 'image' | 'videoUrl' | 'fallbackGradient' | 'categoryBadge' | 'temp'
  >;
  slides?: DishGallerySlide[];
  activeSlideIndex?: number;
  onSlideChange?: (index: number) => void;
  priority?: boolean;
  variant?: DishImageVariant;
  showTopFade?: boolean;
  showBottomFade?: boolean;
  className?: string;
}

function buildOptimizedUnsplashUrls(
  rawUrl: string,
  variant: DishImageVariant
): { src: string; srcSet?: string } {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname.includes('images.unsplash.com')) {
      return { src: rawUrl };
    }

    const width = variant === 'hero' ? 960 : 900;
    const height = variant === 'hero' ? 1200 : 1000;

    const makeUrl = (dpr: number) => {
      const u = new URL(rawUrl);
      u.searchParams.set('auto', 'format');
      u.searchParams.set('fit', 'crop');
      u.searchParams.set('crop', 'entropy');
      u.searchParams.set('w', String(width));
      u.searchParams.set('h', String(height));
      u.searchParams.set('q', dpr > 1 ? '80' : '85');
      if (dpr > 1) {
        u.searchParams.set('dpr', String(dpr));
      } else {
        u.searchParams.delete('dpr');
      }
      return u.toString();
    };

    const src1x = makeUrl(1);
    const src2x = makeUrl(2);
    return {
      src: src1x,
      srcSet: `${src1x} 1x, ${src2x} 2x`,
    };
  } catch {
    return { src: rawUrl };
  }
}

function SingleSlideImage({
  url,
  alt,
  fallbackGradient,
  categoryBadge,
  priority,
  variant,
}: {
  url: string;
  alt: string;
  fallbackGradient: string;
  categoryBadge: string;
  priority: boolean;
  variant: DishImageVariant;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const { src, srcSet } = buildOptimizedUnsplashUrls(url, variant);

  useEffect(() => {
    setImgFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [src]);

  if (imgFailed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br p-8 text-center ${fallbackGradient}`}
      >
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-white/15 bg-white/10 backdrop-blur-md">
          <Utensils className="h-9 w-9 text-[#F97316]" />
        </div>
        <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-xs font-semibold tracking-wide text-white/90">
          {categoryBadge}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${fallbackGradient}`}>
      {!imgLoaded && (
        <div className="dish-img-shimmer pointer-events-none absolute inset-0" />
      )}
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setImgLoaded(true)}
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover object-center contrast-[1.03] saturate-[1.06] transition-opacity duration-300 ${
          imgLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

export function DishImage({
  dish,
  slides,
  activeSlideIndex,
  onSlideChange,
  priority = false,
  variant = 'hero',
  showTopFade = true,
  showBottomFade = true,
  className = '',
}: DishImageProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const [internalSlide, setInternalSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticRef = useRef(false);

  const hasCarousel =
    variant === 'hero' && Array.isArray(slides) && slides.length > 1;
  const totalSlides = hasCarousel ? slides.length : 1;
  const currentSlide = Math.max(
    0,
    Math.min(totalSlides - 1, activeSlideIndex ?? internalSlide)
  );

  const useVideo = Boolean(dish.videoUrl && !videoFailed && !hasCarousel);
  const { src: posterSrc } = buildOptimizedUnsplashUrls(dish.image, variant);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, nextIndex));
      setInternalSlide(clamped);
      onSlideChange?.(clamped);
      const track = trackRef.current;
      if (!track) return;
      isProgrammaticRef.current = true;
      track.scrollTo({
        left: clamped * track.clientWidth,
        behavior: 'smooth',
      });
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 360);
    },
    [onSlideChange, totalSlides]
  );

  useEffect(() => {
    if (!hasCarousel || activeSlideIndex === undefined) return;
    const track = trackRef.current;
    if (!track) return;
    const targetLeft = activeSlideIndex * track.clientWidth;
    if (Math.abs(track.scrollLeft - targetLeft) > 8) {
      isProgrammaticRef.current = true;
      track.scrollTo({ left: targetLeft, behavior: 'smooth' });
      window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 360);
    }
  }, [activeSlideIndex, hasCarousel]);

  const handleTrackScroll = () => {
    if (!hasCarousel || isProgrammaticRef.current) return;
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const nextIdx = Math.round(track.scrollLeft / track.clientWidth);
    const clamped = Math.max(0, Math.min(totalSlides - 1, nextIdx));
    if (clamped !== currentSlide) {
      setInternalSlide(clamped);
      onSlideChange?.(clamped);
    }
  };

  const containerPosition =
    variant === 'overlay' ? 'absolute inset-0' : 'relative h-full w-full';

  return (
    <div
      className={`${containerPosition} overflow-hidden bg-gradient-to-br ${dish.fallbackGradient} ${className}`}
    >
      {useVideo ? (
        <video
          src={dish.videoUrl}
          poster={posterSrc}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover object-center"
        />
      ) : hasCarousel ? (
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {slides.map((slide, idx) => (
            <div
              key={`${slide.url}-${idx}`}
              className="relative h-full w-full shrink-0 snap-center overflow-hidden"
            >
              <SingleSlideImage
                url={slide.url}
                alt={slide.caption || dish.name}
                fallbackGradient={dish.fallbackGradient}
                categoryBadge={dish.categoryBadge}
                priority={priority && idx <= currentSlide + 1}
                variant={variant}
              />
            </div>
          ))}
        </div>
      ) : (
        <SingleSlideImage
          url={dish.image}
          alt={dish.name}
          fallbackGradient={dish.fallbackGradient}
          categoryBadge={dish.categoryBadge}
          priority={priority}
          variant={variant}
        />
      )}

      {variant === 'overlay' ? (
        <div className="feed-scrim pointer-events-none absolute inset-0" />
      ) : (
        <>
          {showTopFade && (
            <div className="hero-top-fade pointer-events-none absolute inset-x-0 top-0 h-24" />
          )}
          {showBottomFade && (
            <div className="hero-bottom-fade pointer-events-none absolute inset-x-0 bottom-0 h-16" />
          )}
        </>
      )}

      {/* CENTERED PHOTO COUNTER & DOTS (No arrows, no "Tổng quan bàn" badge) */}
      {hasCarousel && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-[#0B0C0E]/65 px-3 py-1 backdrop-blur-md">
            <div className="flex items-center gap-1">
              {slides.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`Xem ảnh ${idx + 1}: ${s.caption}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === currentSlide
                      ? 'w-4 bg-[#F97316]'
                      : 'w-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-bold text-white/90 tabular-nums">
              {currentSlide + 1}/{totalSlides}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
