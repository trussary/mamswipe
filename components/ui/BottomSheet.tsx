'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  badge?: string;
  children: React.ReactNode;
  maxHeightClass?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
  maxHeightClass = 'max-h-[88dvh]',
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px] lg:items-center lg:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-sheet-up flex w-full max-w-[460px] flex-col overflow-hidden rounded-t-[28px] border border-[#E6E4DD] bg-[#FFFFFF] text-[#141517] shadow-2xl lg:rounded-[28px] ${maxHeightClass}`}
      >
        <div className="shrink-0 px-5 pt-3 pb-3">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D8D5CC] lg:hidden" />
          {(title || badge) && (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {badge && (
                  <span className="inline-flex items-center rounded-full bg-[#F7F6F2] px-2.5 py-0.5 text-[11px] font-bold tracking-tight text-[#EA580C]">
                    {badge}
                  </span>
                )}
                {title && (
                  <h3 className="mt-1 text-lg font-extrabold leading-snug tracking-tight text-[#141517]">
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#61646B]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] transition hover:bg-[#ECEAE3] active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="overflow-y-auto px-5 pb-5 pb-safe">{children}</div>
      </div>
    </div>
  );
}
