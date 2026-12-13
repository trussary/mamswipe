'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, QrCode } from 'lucide-react';
import { buildVietQrUrl, sanitizeAccountNo } from '@/lib/vietqr';
import { formatVND } from '@/lib/context-engine';

interface VietQrCardProps {
  bankId: string;
  accountNo: string;
  accountName: string;
  amount: number;
  memo: string;
  compact?: boolean;
}

export function VietQrCard({
  bankId,
  accountNo,
  accountName,
  amount,
  memo,
  compact = false,
}: VietQrCardProps) {
  const [imgError, setImgError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const qrUrl = buildVietQrUrl({
    bankId,
    accountNo,
    accountName,
    amount,
    memo,
  });

  useEffect(() => {
    setImgError(false);
    setLoaded(false);
  }, [qrUrl]);

  const cleanAcc = sanitizeAccountNo(accountNo) || '0988686868';

  return (
    <div className="flex flex-col items-center rounded-2xl border border-[#E6E4DD] bg-white p-4">
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] ${
          compact ? 'h-48 w-48' : 'h-56 w-56'
        }`}
      >
        {!imgError ? (
          <>
            {!loaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#61646B]">
                <QrCode className="h-8 w-8 animate-pulse text-[#10B981]" />
                <span className="text-[11px] font-medium">Đang tạo mã VietQR...</span>
              </div>
            )}
            <img
              src={qrUrl}
              alt={`Mã VietQR ${bankId} ${cleanAcc}`}
              onLoad={() => setLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full object-contain bg-white transition-opacity duration-200 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
            <svg
              viewBox="0 0 120 120"
              className="h-32 w-32 text-[#141517]"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="10" y="10" width="32" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="20" y="20" width="12" height="12" rx="2" />
              <rect x="78" y="10" width="32" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="88" y="20" width="12" height="12" rx="2" />
              <rect x="10" y="78" width="32" height="32" rx="4" fill="none" stroke="currentColor" strokeWidth="6" />
              <rect x="20" y="88" width="12" height="12" rx="2" />
              <rect x="52" y="14" width="8" height="8" />
              <rect x="52" y="30" width="16" height="8" />
              <rect x="48" y="48" width="24" height="24" rx="4" fill="#10B981" />
              <rect x="14" y="54" width="22" height="8" />
              <rect x="82" y="52" width="24" height="8" />
              <rect x="54" y="82" width="10" height="24" />
              <rect x="74" y="76" width="14" height="14" />
              <rect x="94" y="88" width="16" height="20" />
            </svg>
            <p className="mt-2 font-mono text-[11px] font-bold text-[#141517] tabular-nums">
              {bankId} • {cleanAcc}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 tabular-nums">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
          Quét tự điền {formatVND(amount)}
        </span>
      </div>
      <p className="mt-1.5 text-center text-[11px] text-[#61646B] tabular-nums">
        {bankId} • {cleanAcc} • {accountName.toUpperCase()}
      </p>
    </div>
  );
}
