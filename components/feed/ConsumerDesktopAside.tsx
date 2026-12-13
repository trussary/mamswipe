'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CheckCircle2,
  Flame,
  LayoutDashboard,
  QrCode,
  Smartphone,
  Users,
} from 'lucide-react';

export function ConsumerDesktopAside() {
  const [mobileUrl, setMobileUrl] = useState('https://mamswipe.vercel.app');
  const [qrFailed, setQrFailed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setMobileUrl(window.location.href);
    }
  }, []);

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&data=${encodeURIComponent(
    mobileUrl
  )}`;

  return (
    <aside className="hidden w-[320px] shrink-0 flex-col gap-4 lg:flex">
      {/* Brand Value Card (Pure End-User Positioning) */}
      <div className="rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0C0E] text-base font-extrabold text-white">
            M
          </span>
          <div>
            <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
              GIAO DIỆN NGƯỜI DÙNG CUỐI
            </span>
            <h1 className="text-base font-extrabold tracking-tight text-[#141517]">
              MămSwipe (ĂnGìNay)
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#4A4D55]">
          Hết cảnh 11h30 hỏi nhau hôm nay ăn gì. Lướt dọc chọn món chuẩn thời tiết thực tế, rủ đồng bọn chốt kèo 30s và chia bill VietQR trong 3 giây.
        </p>

        <ul className="mt-3.5 space-y-2 text-xs font-semibold text-[#141517]">
          <li className="flex items-center gap-2">
            <Flame className="h-4 w-4 shrink-0 text-[#EA580C]" />
            <span>Tự khớp thời tiết, giờ mở cửa &amp; gu cá nhân</span>
          </li>
          <li className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-[#10B981]" />
            <span>Phòng Quẹt Mù 30s &amp; Vòng quay phân thắng bại</span>
          </li>
          <li className="flex items-center gap-2">
            <QrCode className="h-4 w-4 shrink-0 text-[#10B981]" />
            <span>Chia tiền nhóm &amp; mã VietQR gửi thẳng Zalo</span>
          </li>
        </ul>
      </div>

      {/* Mobile Handoff QR Card */}
      <div className="flex flex-col items-center rounded-3xl border border-[#E6E4DD] bg-white p-5 text-center shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#141517]">
          <Smartphone className="h-4 w-4 text-[#EA580C]" />
          <span>Quét để lướt trên điện thoại</span>
        </div>

        <div className="mt-3 flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-2">
          {!qrFailed ? (
            <img
              src={qrImageUrl}
              alt="Quét mã QR mở MămSwipe trên điện thoại"
              onError={() => setQrFailed(true)}
              className="h-full w-full rounded-lg object-contain"
            />
          ) : (
            <div className="font-mono text-[10px] text-[#61646B]">
              {mobileUrl.replace(/^https?:\/\//, '')}
            </div>
          )}
        </div>

        <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#61646B]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
          <span>Mở trực tiếp bằng Camera / Zalo • Không cần cài app</span>
        </p>
      </div>

      {/* Clean Pitch Role Switcher */}
      <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#61646B]">
          Chuyển đổi vai trò (Pitching)
        </p>
        <div className="mt-2.5 flex flex-col gap-2">
          <Link
            href="/admin"
            className="flex items-center justify-between rounded-2xl bg-[#141517] px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-black"
          >
            <span className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4 text-[#F97316]" />
              <span>Cổng Quản Trị &amp; Chủ Quán</span>
            </span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          <Link
            href="/zalo"
            className="flex items-center justify-between rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-3.5 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
          >
            <span className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#10B981]" />
              <span>Mở bản Zalo Mini App</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-[#61646B]" />
          </Link>
        </div>
      </div>
    </aside>
  );
}
