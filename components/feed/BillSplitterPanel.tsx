'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  QrCode,
  Trash2,
  Users,
} from 'lucide-react';
import { VietQrCard } from '@/components/ui/VietQrCard';
import { formatVND } from '@/lib/context-engine';
import {
  buildPoliteZaloBillMessage,
  calculateGroupBillSplit,
  loadPayerProfile,
  savePayerProfile,
  VIETQR_BANKS,
} from '@/lib/vietqr';
import type { BillExtraPerson, PayerProfile } from '@/lib/types';

interface BillSplitterPanelProps {
  initialDishTitle: string;
  initialTotal: number;
  initialPeople: number;
  roomCode?: string;
  onCopyText: (text: string, toastMsg: string) => void;
}

export function BillSplitterPanel({
  initialDishTitle,
  initialTotal,
  initialPeople,
  roomCode,
  onCopyText,
}: BillSplitterPanelProps) {
  const [dishTitle, setDishTitle] = useState(initialDishTitle);
  const [foodTotal, setFoodTotal] = useState(initialTotal);
  const [sharedExtra, setSharedExtra] = useState(45000);
  const [peopleCount, setPeopleCount] = useState(initialPeople);
  const [splitMode, setSplitMode] = useState<'equal' | 'custom'>('equal');
  const [extras, setExtras] = useState<BillExtraPerson[]>([
    { id: 'ex-1', name: 'Hưng Dev', extraAmount: 25000, note: 'Thêm 1 trà đào' },
  ]);
  const [selectedQrPersonId, setSelectedQrPersonId] = useState<string>('base');
  const [payer, setPayer] = useState<PayerProfile>(() => loadPayerProfile());
  const [copiedBill, setCopiedBill] = useState(false);

  // Sync incoming winning dish / selected dish updates
  useEffect(() => {
    setDishTitle(initialDishTitle);
    setFoodTotal(initialTotal);
    setPeopleCount(initialPeople);
  }, [initialDishTitle, initialTotal, initialPeople]);

  // Persist payer profile to localStorage automatically
  useEffect(() => {
    savePayerProfile(payer);
  }, [payer]);

  const splitResult = useMemo(
    () =>
      calculateGroupBillSplit({
        foodTotal,
        sharedExtra,
        peopleCount,
        splitMode,
        extras,
      }),
    [foodTotal, sharedExtra, peopleCount, splitMode, extras]
  );

  const activeQrTarget = useMemo(() => {
    if (splitMode === 'custom' && selectedQrPersonId !== 'base') {
      const person = splitResult.individualBreakdowns.find(
        (p) => p.id === selectedQrPersonId
      );
      if (person) {
        return {
          label: `${person.name} (${person.note})`,
          amount: person.totalAmount,
          memo: `CHIA BILL ${person.name} ${roomCode || ''}`.trim(),
        };
      }
    }
    return {
      label: splitMode === 'equal' ? 'Chia đều mỗi người' : 'Phần chung mỗi người',
      amount: splitResult.basePerPerson,
      memo: `CHIA BILL ${roomCode || 'MAMSWIPE'}`,
    };
  }, [splitMode, selectedQrPersonId, splitResult, roomCode]);

  const handleAddExtraPerson = () => {
    const nextId = `ex-${Date.now()}`;
    setExtras((prev) => [
      ...prev,
      { id: nextId, name: `Bạn ${prev.length + 1}`, extraAmount: 20000, note: 'Thêm nước / topping' },
    ]);
  };

  const handleCopyZaloMessage = () => {
    const msg = buildPoliteZaloBillMessage({
      dishTitle,
      peopleCount,
      splitMode,
      result: splitResult,
      payer,
      memo: `CHIA BILL ${roomCode || 'MAMSWIPE'}`,
    });
    onCopyText(msg, 'Đã copy tin nhắn đòi tiền lịch sự gửi nhóm Zalo!');
    setCopiedBill(true);
    setTimeout(() => setCopiedBill(false), 2400);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F7F6F2] px-4 pt-safe pb-6 text-[#141517]">
      {/* Bill Configuration Card */}
      <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            <QrCode className="h-3 w-3 text-[#10B981]" />
            CHIA BILL THÔNG MINH • VIETQR
          </span>
          <span className="font-mono text-xs font-extrabold text-[#10B981] tabular-nums">
            {formatVND(splitResult.basePerPerson)}/ng
          </span>
        </div>

        <h2 className="mt-1 text-lg font-extrabold tracking-tight">
          Chia Tiền Nhóm Trong 3 Giây
        </h2>

        {/* Segmented Split Mode */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-1">
          <button
            type="button"
            onClick={() => {
              setSplitMode('equal');
              setSelectedQrPersonId('base');
            }}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              splitMode === 'equal'
                ? 'bg-[#141517] text-white'
                : 'text-[#61646B] hover:text-[#141517]'
            }`}
          >
            Chia đều ({peopleCount} người)
          </button>
          <button
            type="button"
            onClick={() => setSplitMode('custom')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              splitMode === 'custom'
                ? 'bg-[#141517] text-white'
                : 'text-[#61646B] hover:text-[#141517]'
            }`}
          >
            Có người ăn/uống thêm
          </button>
        </div>

        {/* Inputs — text-base on mobile to prevent Safari iOS auto-zoom */}
        <div className="mt-3 space-y-2.5">
          <div>
            <label className="text-[11px] font-bold text-[#61646B]">
              Tên bữa ăn / Quán
            </label>
            <input
              type="text"
              value={dishTitle}
              onChange={(e) => setDishTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2 text-base font-semibold text-[#141517] outline-none focus:border-[#141517] sm:text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-bold text-[#61646B]">Tiền món (đ)</label>
              <input
                type="number"
                inputMode="numeric"
                value={foodTotal}
                onChange={(e) => setFoodTotal(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-2 font-mono text-base font-bold tabular-nums outline-none focus:border-[#141517] sm:text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#61646B]">Ship/Trà đá</label>
              <input
                type="number"
                inputMode="numeric"
                value={sharedExtra}
                onChange={(e) => setSharedExtra(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-2 font-mono text-base font-bold tabular-nums outline-none focus:border-[#141517] sm:text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#61646B]">Số người</label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={40}
                value={peopleCount}
                onChange={(e) =>
                  setPeopleCount(Math.max(1, Math.min(40, Number(e.target.value) || 1)))
                }
                className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-2 font-mono text-base font-bold tabular-nums outline-none focus:border-[#141517] sm:text-xs"
              />
            </div>
          </div>

          {/* Custom Extra Person Adjustments */}
          {splitMode === 'custom' && (
            <div className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#141517]">
                  <Users className="h-3.5 w-3.5 text-[#EA580C]" />
                  Khoản gọi thêm riêng
                </span>
                <button
                  type="button"
                  onClick={handleAddExtraPerson}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#141517] px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  <Plus className="h-3 w-3" />
                  <span>Thêm người</span>
                </button>
              </div>

              <div className="mt-2.5 space-y-2">
                {extras.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white p-2"
                  >
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        setExtras((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Tên"
                      className="col-span-4 rounded-lg bg-[#F7F6F2] px-2 py-1.5 text-base font-semibold sm:text-xs"
                    />
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) =>
                        setExtras((prev) =>
                          prev.map((x) =>
                            x.id === item.id ? { ...x, note: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Món thêm"
                      className="col-span-4 rounded-lg bg-[#F7F6F2] px-2 py-1.5 text-base font-medium sm:text-xs"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      value={item.extraAmount}
                      onChange={(e) =>
                        setExtras((prev) =>
                          prev.map((x) =>
                            x.id === item.id
                              ? { ...x, extraAmount: Math.max(0, Number(e.target.value)) }
                              : x
                          )
                        )
                      }
                      className="col-span-3 rounded-lg bg-[#F7F6F2] px-2 py-1.5 font-mono text-base font-bold tabular-nums sm:text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setExtras((prev) => prev.filter((x) => x.id !== item.id))
                      }
                      aria-label="Xóa"
                      className="col-span-1 flex justify-center text-[#61646B] hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Select whose QR amount to display */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedQrPersonId('base')}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                    selectedQrPersonId === 'base'
                      ? 'border-[#10B981] bg-[#10B981] text-white'
                      : 'border-[#E6E4DD] bg-white text-[#141517]'
                  }`}
                >
                  Phần chung: {formatVND(splitResult.basePerPerson)}
                </button>
                {splitResult.individualBreakdowns.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedQrPersonId(p.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                      selectedQrPersonId === p.id
                        ? 'border-[#EA580C] bg-[#EA580C] text-white'
                        : 'border-[#E6E4DD] bg-white text-[#141517]'
                    }`}
                  >
                    {p.name}: {formatVND(p.totalAmount)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Remembered Payer Bank Profile */}
          <div className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#61646B]">
                Tài khoản nhận tiền (Tự nhớ cho bữa sau)
              </span>
              <span className="text-[10px] font-bold text-[#10B981]">Đã lưu máy</span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2">
              <select
                value={payer.bankId}
                onChange={(e) => setPayer((p) => ({ ...p, bankId: e.target.value }))}
                className="rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-2 text-base font-bold text-[#141517] sm:text-xs"
              >
                {VIETQR_BANKS.map((bank) => (
                  <option key={bank.id} value={bank.id}>
                    {bank.shortName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={payer.accountNo}
                onChange={(e) => setPayer((p) => ({ ...p, accountNo: e.target.value }))}
                placeholder="Số tài khoản"
                className="col-span-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 font-mono text-base font-bold tabular-nums text-[#141517] sm:text-xs"
              />
            </div>

            <input
              type="text"
              value={payer.accountName}
              onChange={(e) => setPayer((p) => ({ ...p, accountName: e.target.value }))}
              placeholder="TÊN CHỦ TÀI KHOẢN (KHÔNG DẤU)"
              className="mt-2 w-full rounded-xl border border-[#E6E4DD] bg-white px-3 py-2 text-base font-semibold uppercase text-[#141517] sm:text-xs"
            />
          </div>
        </div>
      </div>

      {/* Real Scannable Dynamic VietQR */}
      <div className="mt-3">
        <p className="mb-1.5 text-center text-xs font-bold text-[#61646B]">
          Mã QR đang hiển thị: <strong className="text-[#141517]">{activeQrTarget.label}</strong>
        </p>
        <VietQrCard
          bankId={payer.bankId}
          accountNo={payer.accountNo}
          accountName={payer.accountName}
          amount={activeQrTarget.amount}
          memo={activeQrTarget.memo}
        />
      </div>

      {/* 1-Click Copy Polite Zalo Reminder */}
      <button
        type="button"
        onClick={handleCopyZaloMessage}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-3.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-600 active:scale-[0.98]"
      >
        {copiedBill ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        <span>
          {copiedBill
            ? 'Đã copy tin nhắn chia bill gửi Zalo!'
            : 'Copy tin nhắn đòi tiền lịch sự gửi nhóm Zalo'}
        </span>
      </button>
    </div>
  );
}
