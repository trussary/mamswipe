'use client';

import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';

interface ToastProps {
  message: string | null;
  tone?: 'success' | 'neutral';
}

export function Toast({ message, tone = 'success' }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-4 z-[90] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#0B0C0E]/95 px-4 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md"
    >
      {tone === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
      ) : (
        <Info className="h-4 w-4 shrink-0 text-[#F97316]" />
      )}
      <span className="truncate">{message}</span>
    </div>
  );
}
