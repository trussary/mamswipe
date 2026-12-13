'use client';

import React, { useState } from 'react';
import { CheckCircle2, Store } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { VietQrCard } from '@/components/ui/VietQrCard';

interface MerchantLeadModalProps {
  open: boolean;
  onClose: () => void;
  defaultCity: string;
  onActivateDemoSponsor: (merchantName: string) => void;
}

export function MerchantLeadModal({
  open,
  onClose,
  defaultCity,
  onActivateDemoSponsor,
}: MerchantLeadModalProps) {
  const [shopName, setShopName] = useState('Phở Bò Gia Truyền Cầu Giấy');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState(defaultCity);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setSubmitting(true);
    try {
      await Promise.all([
        fetch('/api/sponsored-click', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dishId: 'merchant-lead-signup',
            merchantName: `${shopName.trim()} (${phone.trim() || 'Chưa nhập SĐT'})`,
            actionType: 'merchant_lead_299k',
            cityLabel: district.trim() || defaultCity,
          }),
        }),
        fetch('/api/admin/merchants', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            merchantName: shopName.trim(),
            dishTitle: 'Combo Quán Đề Xuất Giờ Trưa',
            district: district.trim() || defaultCity,
            city: defaultCity.includes('HCM') ? 'TP.HCM' : 'Hà Nội',
            phone: phone.trim(),
            promoPrice: 45000,
            originalPrice: 65000,
            status: 'active',
          }),
        }),
      ]);
    } catch {
      // Non-blocking lead log
    } finally {
      setSubmitting(false);
      onActivateDemoSponsor(shopName.trim());
      onClose();
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      badge="DÀNH CHO CHỦ QUÁN ĐỊA PHƯƠNG"
      title="Đưa quán của bạn lên MămSwipe"
      subtitle="Hiển thị đúng lúc khách đang đói trong bán kính 1.5km • 0% hoa hồng trên đơn hàng."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141517]">
              <Store className="h-4 w-4 text-[#EA580C]" />
              Gói Quán Quanh Văn Phòng (30 ngày)
            </span>
            <span className="font-mono text-sm font-extrabold text-[#EA580C] tabular-nums">
              299.000đ/tháng
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#61646B]">
            Tự động đẩy thẻ quán có ưu đãi vào giờ trưa 11:00–13:00 hoặc trời mưa lạnh đúng bán kính đi bộ quanh quán.
          </p>
        </div>

        <div>
          <label className="text-xs font-bold text-[#141517]">Tên quán ăn</label>
          <input
            type="text"
            required
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="VD: Bún Bò Huế O Lan"
            className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3.5 py-2.5 text-base font-semibold text-[#141517] outline-none focus:border-[#141517] sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-bold text-[#141517]">Số Zalo / SĐT</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold text-[#141517] tabular-nums outline-none focus:border-[#141517] sm:text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-[#141517]">Khu vực / Quận</label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Quận 1 / Cầu Giấy"
              className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-base font-semibold text-[#141517] outline-none focus:border-[#141517] sm:text-sm"
            />
          </div>
        </div>

        <VietQrCard
          bankId="MB"
          accountNo="0988686868"
          accountName="MAMSWIPE VIETNAM"
          amount={299000}
          memo={`QUAN ${shopName.slice(0, 18)}`}
          compact
        />

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-3.5 text-xs font-bold text-white transition hover:bg-emerald-600 active:scale-[0.98] disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>
            {submitting
              ? 'Đang kích hoạt...'
              : 'Đăng ký & Xem thử quán lên sóng ngay trong Feed'}
          </span>
        </button>
      </form>
    </BottomSheet>
  );
}
