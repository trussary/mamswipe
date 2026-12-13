'use client';

import React, { useState } from 'react';
import { Check, Copy, HeartHandshake } from 'lucide-react';
import type { TasteCompatibilityMatch } from '@/lib/types';

interface TasteCompatCardProps {
  myName: string;
  matches: TasteCompatibilityMatch[];
  onCopyText: (text: string, toastMsg: string) => void;
}

export function TasteCompatCard({
  myName,
  matches,
  onCopyText,
}: TasteCompatCardProps) {
  const [copied, setCopied] = useState(false);

  if (matches.length === 0) return null;
  const topMatch = matches[0];

  const handleCopyFlex = () => {
    const shareText = `🍜 Độ hợp gu ăn uống trên MămSwipe:\n• ${myName} × ${topMatch.otherName}: ${topMatch.percent}% (${topMatch.headline})!\n${
      matches.length > 1
        ? `• ${myName} × ${matches[1].otherName}: ${matches[1].percent}%`
        : ''
    }`.trim();
    onCopyText(shareText, 'Đã copy kết quả Hợp Gu để khoe nhóm Zalo!');
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="mt-3 rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#141517]">
          <HeartHandshake className="h-4 w-4 text-[#EA580C]" />
          <span>Độ Hợp Gu Ăn Uống Trong Nhóm</span>
        </span>
        <button
          type="button"
          onClick={handleCopyFlex}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
        >
          {copied ? (
            <Check className="h-3 w-3 text-[#10B981]" />
          ) : (
            <Copy className="h-3 w-3 text-[#EA580C]" />
          )}
          <span>{copied ? 'Đã copy' : 'Khoe Zalo'}</span>
        </button>
      </div>

      <div className="mt-2.5 space-y-2">
        {matches.slice(0, 3).map((m, idx) => (
          <div
            key={m.otherName}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 ${
              idx === 0
                ? 'border-orange-200 bg-orange-50/60'
                : 'border-[#E6E4DD] bg-[#F7F6F2]'
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-[#141517]">
                {myName} × {m.otherName}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#61646B]">
                {m.headline}
              </p>
            </div>
            <span
              className={`shrink-0 rounded-xl px-2.5 py-1 font-mono text-xs font-extrabold tabular-nums ${
                m.percent >= 80
                  ? 'bg-[#10B981] text-white'
                  : 'bg-[#141517] text-white'
              }`}
            >
              {m.percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
