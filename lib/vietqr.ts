import type { BillExtraPerson, PayerProfile } from './types';
import { formatVND } from './context-engine';

export interface BankOption {
  id: string;
  shortName: string;
  fullName: string;
}

export const VIETQR_BANKS: BankOption[] = [
  { id: 'MB', shortName: 'MB Bank', fullName: 'MB Bank (Quân Đội)' },
  { id: 'VCB', shortName: 'Vietcombank', fullName: 'Vietcombank' },
  { id: 'TCB', shortName: 'Techcombank', fullName: 'Techcombank' },
  { id: 'ACB', shortName: 'ACB', fullName: 'ACB Á Châu' },
  { id: 'VPB', shortName: 'VPBank', fullName: 'VPBank' },
  { id: 'BIDV', shortName: 'BIDV', fullName: 'BIDV' },
  { id: 'TPB', shortName: 'TPBank', fullName: 'TPBank' },
  { id: 'ICB', shortName: 'VietinBank', fullName: 'VietinBank' },
  { id: 'VIB', shortName: 'VIB', fullName: 'VIB Quốc Tế' },
  { id: 'MSB', shortName: 'MSB', fullName: 'MSB Hàng Hải' },
  { id: 'OCB', shortName: 'OCB', fullName: 'OCB Phương Đông' },
  { id: 'CAKE', shortName: 'Cake / MoMo QR', fullName: 'Cake by VPBank (VietQR)' },
];

export const PAYER_STORAGE_KEY = 'mamswipe_payer_profile_v1';

export const DEFAULT_PAYER_PROFILE: PayerProfile = {
  bankId: 'MB',
  accountNo: '0988686868',
  accountName: 'NGUYEN MINH ANH',
};

export function loadPayerProfile(): PayerProfile {
  if (typeof window === 'undefined') return DEFAULT_PAYER_PROFILE;
  try {
    const raw = window.localStorage.getItem(PAYER_STORAGE_KEY);
    if (!raw) return DEFAULT_PAYER_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PayerProfile>;
    return {
      bankId: parsed.bankId || DEFAULT_PAYER_PROFILE.bankId,
      accountNo: parsed.accountNo || DEFAULT_PAYER_PROFILE.accountNo,
      accountName: parsed.accountName || DEFAULT_PAYER_PROFILE.accountName,
    };
  } catch {
    return DEFAULT_PAYER_PROFILE;
  }
}

export function savePayerProfile(profile: PayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAYER_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors in restricted webviews
  }
}

export function sanitizeAccountNo(accountNo: string): string {
  return accountNo.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
}

export function sanitizeMemo(memo: string): string {
  return memo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .slice(0, 50);
}

export function buildVietQrUrl(params: {
  bankId: string;
  accountNo: string;
  amount: number;
  memo: string;
  accountName: string;
}): string {
  const cleanAcc = sanitizeAccountNo(params.accountNo) || '0988686868';
  const cleanAmount = Math.max(1000, Math.round(params.amount));
  const cleanMemo = sanitizeMemo(params.memo || 'CHIA BILL MAMSWIPE');
  const cleanName = sanitizeMemo(params.accountName || 'CHU TAI KHOAN').toUpperCase();

  return `https://img.vietqr.io/image/${encodeURIComponent(params.bankId)}-${encodeURIComponent(cleanAcc)}-compact2.png?amount=${cleanAmount}&addInfo=${encodeURIComponent(cleanMemo)}&accountName=${encodeURIComponent(cleanName)}`;
}

export interface SplitBillResult {
  grandTotal: number;
  sharedPool: number;
  basePerPerson: number;
  individualBreakdowns: Array<{
    id: string;
    name: string;
    baseAmount: number;
    extraAmount: number;
    totalAmount: number;
    note: string;
  }>;
}

export function calculateGroupBillSplit(params: {
  foodTotal: number;
  sharedExtra: number;
  peopleCount: number;
  splitMode: 'equal' | 'custom';
  extras: BillExtraPerson[];
}): SplitBillResult {
  const headcount = Math.max(1, Math.min(40, Math.floor(params.peopleCount) || 1));
  const food = Math.max(0, Number(params.foodTotal) || 0);
  const sharedExtra = Math.max(0, Number(params.sharedExtra) || 0);

  if (params.splitMode === 'equal') {
    const grandTotal = food + sharedExtra;
    const basePerPerson = Math.ceil(grandTotal / headcount / 1000) * 1000;
    return {
      grandTotal,
      sharedPool: grandTotal,
      basePerPerson,
      individualBreakdowns: [],
    };
  }

  const customExtrasTotal = params.extras.reduce(
    (sum, item) => sum + Math.max(0, Number(item.extraAmount) || 0),
    0
  );
  const sharedPool = Math.max(0, food + sharedExtra - customExtrasTotal);
  const basePerPerson = Math.ceil(sharedPool / headcount / 1000) * 1000;

  const individualBreakdowns = params.extras.map((item) => {
    const extraAmt = Math.max(0, Number(item.extraAmount) || 0);
    return {
      id: item.id,
      name: item.name.trim() || 'Thành viên',
      baseAmount: basePerPerson,
      extraAmount: extraAmt,
      totalAmount: Math.ceil((basePerPerson + extraAmt) / 1000) * 1000,
      note: item.note.trim() || 'Gọi thêm đồ uống / topping',
    };
  });

  return {
    grandTotal: food + sharedExtra,
    sharedPool,
    basePerPerson,
    individualBreakdowns,
  };
}

export function buildPoliteZaloBillMessage(params: {
  dishTitle: string;
  peopleCount: number;
  splitMode: 'equal' | 'custom';
  result: SplitBillResult;
  payer: PayerProfile;
  memo: string;
}): string {
  const bankLabel =
    VIETQR_BANKS.find((b) => b.id === params.payer.bankId)?.shortName || params.payer.bankId;
  const lines: string[] = [
    `🍜 Tổng kết kèo "${params.dishTitle}" hôm nay nhé cả nhà!`,
    `• Tổng bill: ${formatVND(params.result.grandTotal)} (${params.peopleCount} người)`,
  ];

  if (params.splitMode === 'equal' || params.result.individualBreakdowns.length === 0) {
    lines.push(`• Chia đều mỗi người: ${formatVND(params.result.basePerPerson)}`);
  } else {
    lines.push(`• Phần chung mỗi người: ${formatVND(params.result.basePerPerson)}`);
    params.result.individualBreakdowns.forEach((p) => {
      lines.push(
        `  + ${p.name} (${p.note} +${formatVND(p.extraAmount)}): ${formatVND(p.totalAmount)}`
      );
    });
  }

  lines.push(
    `• CK giúp mình qua ${bankLabel} - ${sanitizeAccountNo(params.payer.accountNo)} (${params.payer.accountName.toUpperCase()})`,
    `• Nội dung: ${sanitizeMemo(params.memo)}`,
    `Cảm ơn anh chị em đã ăn ngon miệng cùng nhau! 🙌`
  );

  return lines.join('\n');
}
