'use client';

import React from 'react';

interface ChipProps {
  label: string;
  active?: boolean;
  accent?: 'ink' | 'flame' | 'emerald' | 'danger';
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function Chip({
  label,
  active = false,
  accent = 'ink',
  icon,
  onClick,
  className = '',
}: ChipProps) {
  const activeStyle =
    accent === 'flame'
      ? 'border-[#EA580C] bg-[#EA580C] text-white'
      : accent === 'emerald'
      ? 'border-[#10B981] bg-[#10B981] text-white'
      : accent === 'danger'
      ? 'border-rose-600 bg-rose-600 text-white'
      : 'border-[#141517] bg-[#141517] text-white';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.97] ${
        active
          ? activeStyle
          : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] hover:bg-[#ECEAE3]'
      } ${className}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
