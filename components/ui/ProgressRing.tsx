'use client';

import React from 'react';

interface ProgressRingProps {
  value: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  activeColor?: string;
  trackColor?: string;
  label?: string;
}

export function ProgressRing({
  value,
  size = 38,
  strokeWidth = 3,
  activeColor = '#10B981',
  trackColor = 'rgba(255,255,255,0.18)',
  label,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={activeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-200"
        />
      </svg>
      {label && (
        <span className="absolute text-[10px] font-bold tabular-nums text-white">
          {label}
        </span>
      )}
    </div>
  );
}
