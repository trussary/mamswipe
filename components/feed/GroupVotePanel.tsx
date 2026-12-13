'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Check,
  Copy,
  Dices,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Plus,
  QrCode,
  RefreshCw,
  Smartphone,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { TieBreakerWheel } from '@/components/ui/TieBreakerWheel';
import { TasteCompatCard } from '@/components/ui/TasteCompatCard';
import { getDishById } from '@/lib/dishes-db';
import { getBudgetLabel, getMealSlotLabel } from '@/lib/context-engine';
import { computeRoomTasteCompatibility } from '@/lib/taste-compat';
import type { AppContextState, Dish, GroupRoom, RankedDish } from '@/lib/types';

interface GroupVotePanelProps {
  context: AppContextState;
  rankedDishes: RankedDish[];
  seedDish: RankedDish | null;
  activeRoom: GroupRoom | null;
  onRoomChange: (room: GroupRoom | null) => void;
  onJumpToSplitBill: (dishName: string, unitPrice: number, peopleCount: number) => void;
  onOpenDishSheet: (dishId: string) => void;
  onCopyText: (text: string, toastMsg: string) => void;
  onToast: (msg: string) => void;
}

const ROOM_STORAGE_KEY = 'mamswipe_active_room_code_v1';

export function GroupVotePanel({
  context,
  rankedDishes,
  seedDish,
  activeRoom,
  onRoomChange,
  onJumpToSplitBill,
  onOpenDishSheet,
  onCopyText,
  onToast,
}: GroupVotePanelProps) {
  const [nickname, setNickname] = useState('Mình');
  const [creating, setCreating] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [originUrl, setOriginUrl] = useState('');
  const [wheelOpen, setWheelOpen] = useState(false);
  const [qrInviteOpen, setQrInviteOpen] = useState(false);
  const [revealedBlind, setRevealedBlind] = useState(false);

  const initializedRef = useRef(false);
  const mutationSeqRef = useRef(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOriginUrl(window.location.origin);
      const savedName = window.localStorage.getItem('mamswipe_nickname');
      if (savedName) setNickname(savedName);
    }
  }, []);

  const top8Candidates = useMemo(() => {
    const base = rankedDishes.filter((d) => !d.isSponsored);
    if (seedDish && !base.slice(0, 8).some((d) => d.id === seedDish.id)) {
      return [seedDish, ...base.slice(0, 7)];
    }
    return base.slice(0, 8);
  }, [rankedDishes, seedDish]);

  const handleCreateRoom = useCallback(
    async (withBlindMode = true) => {
      if (creating) return;
      setCreating(true);
      mutationSeqRef.current += 1;
      const mySeq = mutationSeqRef.current;

      try {
        const dishIds = top8Candidates.map((d) => d.id);
        const weatherLabel = `${context.weather.shortLabel} ${context.weather.temp}°C`;
        const budgetLabel = getBudgetLabel(context.budget);
        const contextSummary = `${weatherLabel} • ${getMealSlotLabel(context.mealSlot)} • ${budgetLabel}`;

        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `Chốt kèo ${getMealSlotLabel(context.mealSlot)} tại ${context.location.districtName}`,
            contextSummary,
            weatherLabel,
            budgetLabel,
            cityLabel: context.location.cityName,
            dishIds,
            blindMode: withBlindMode,
            createdBy: nickname.trim() || 'Chủ kèo',
          }),
        });
        if (!res.ok) throw new Error('create failed');
        const data = (await res.json()) as { room: GroupRoom };
        if (mySeq === mutationSeqRef.current) {
          onRoomChange(data.room);
          setRevealedBlind(false);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(ROOM_STORAGE_KEY, data.room.code);
          }
          onToast(`Đã mở phòng #${data.room.code} với 8 món khớp thời tiết!`);
        }
      } catch {
        onToast('Không thể tạo phòng lúc này, hãy thử lại.');
      } finally {
        setCreating(false);
      }
    },
    [creating, top8Candidates, context, nickname, onRoomChange, onToast]
  );

  // One-time restore or auto-create active room (no duplicate 404/creation loops)
  useEffect(() => {
    if (activeRoom || initializedRef.current) return;
    initializedRef.current = true;

    const savedCode =
      typeof window !== 'undefined' ? window.localStorage.getItem(ROOM_STORAGE_KEY) : null;

    if (savedCode) {
      fetch(`/api/rooms/${encodeURIComponent(savedCode)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { room?: GroupRoom } | null) => {
          if (data?.room) {
            onRoomChange(data.room);
          } else {
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(ROOM_STORAGE_KEY);
            }
            void handleCreateRoom(true);
          }
        })
        .catch(() => {
          void handleCreateRoom(true);
        });
    } else {
      void handleCreateRoom(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom]);

  // Live poll active room votes every 4s (guarded by mutationSeqRef so stale polls never overwrite)
  const roomCode = activeRoom?.code || null;
  useEffect(() => {
    if (!roomCode) return;
    const interval = window.setInterval(async () => {
      const startSeq = mutationSeqRef.current;
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = (await res.json()) as { room: GroupRoom };
        if (startSeq === mutationSeqRef.current) {
          onRoomChange(data.room);
        }
      } catch {
        // Ignore transient errors
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [roomCode, onRoomChange]);

  const handleToggleBlindMode = async () => {
    if (!activeRoom) return;
    const nextVal = !activeRoom.blindMode;
    mutationSeqRef.current += 1;
    const mySeq = mutationSeqRef.current;

    // Optimistic immediate UI feedback
    onRoomChange({ ...activeRoom, blindMode: nextVal });
    if (!nextVal) setRevealedBlind(true);
    else setRevealedBlind(false);

    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'toggle_blind',
          blindMode: nextVal,
          fallbackDishIds: activeRoom.dishIds,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      if (mySeq === mutationSeqRef.current) {
        onRoomChange(data.room);
      }
      onToast(
        nextVal
          ? 'Đã bật Quẹt Mù: Ẩn phiếu đồng nghiệp tới khi bấm Lật bài!'
          : 'Đã tắt Quẹt Mù: Hiện số phiếu trực tiếp.'
      );
    } catch {
      onToast('Không thể đổi chế độ Quẹt Mù.');
    }
  };

  const handleVote = async (dishId: string, voteType: 'like' | 'skip') => {
    if (!activeRoom) return;
    const cleanName = nickname.trim() || 'Mình';
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('mamswipe_nickname', cleanName);
    }
    mutationSeqRef.current += 1;
    const mySeq = mutationSeqRef.current;

    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'vote',
          dishId,
          voterName: cleanName,
          voteType,
          fallbackDishIds: activeRoom.dishIds,
          fallbackContextSummary: activeRoom.contextSummary,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      if (mySeq === mutationSeqRef.current) {
        onRoomChange(data.room);
      }
    } catch {
      onToast('Lỗi đồng bộ phiếu vote, thử lại nhé!');
    }
  };

  const handleSimulateTeam = async () => {
    if (!activeRoom || simulating) return;
    setSimulating(true);
    mutationSeqRef.current += 1;
    const mySeq = mutationSeqRef.current;

    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simulate',
          fallbackDishIds: activeRoom.dishIds,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      if (mySeq === mutationSeqRef.current) {
        onRoomChange(data.room);
      }
      if (data.room.blindMode && !revealedBlind) {
        onToast('4 đồng nghiệp đã vote xong! Bấm "Lật bài xem kết quả" để mở phiếu.');
      } else {
        const winDish = data.room.winnerDishId ? getDishById(data.room.winnerDishId) : null;
        onToast(
          winDish
            ? `4 đồng nghiệp đã vote xong • Chốt: ${winDish.shortName}!`
            : '4 đồng nghiệp đã vote xong!'
        );
      }
    } finally {
      setSimulating(false);
    }
  };

  const handleWheelWinner = async (picked: Dish) => {
    if (!activeRoom) return;
    mutationSeqRef.current += 1;
    const mySeq = mutationSeqRef.current;
    setRevealedBlind(true);

    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'decide',
          winnerDishId: picked.id,
          decidedByWheel: true,
          fallbackDishIds: activeRoom.dishIds,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      if (mySeq === mutationSeqRef.current) {
        onRoomChange(data.room);
      }
      onToast(`Vòng quay đã chốt: ${picked.shortName}!`);
    } catch {
      onToast(`Vòng quay chọn: ${picked.shortName}`);
    }
  };

  const shareUrl = activeRoom
    ? `${originUrl || 'https://mamswipe.vercel.app'}/room/${activeRoom.code}`
    : '';

  const qrRoomImgUrl = shareUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
        shareUrl
      )}`
    : '';

  const zaloInviteText = activeRoom
    ? `🔥 Chốt kèo ăn gì trong 30 giây anh em ơi! (${activeRoom.contextSummary})${
        activeRoom.blindMode ? ' • Chế độ Quẹt Mù công tâm' : ''
      }\n👉 Bấm link chọn món ngay, không cần tải app:\n${shareUrl}`
    : '';

  const handleCopyZaloInvite = async () => {
    if (!activeRoom) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `MămSwipe • Phòng #${activeRoom.code}`,
          text: zaloInviteText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    onCopyText(zaloInviteText, 'Đã copy tin nhắn rủ nhóm Zalo!');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const roomDishes = useMemo(() => {
    if (!activeRoom) return [];
    return activeRoom.dishIds
      .map((id) => getDishById(id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d));
  }, [activeRoom]);

  const votesByDish = useMemo(() => {
    const map = new Map<string, { likes: string[]; skips: string[] }>();
    if (!activeRoom) return map;
    activeRoom.dishIds.forEach((id) => map.set(id, { likes: [], skips: [] }));
    activeRoom.votes.forEach((v) => {
      const bucket = map.get(v.dishId) || { likes: [], skips: [] };
      if (v.voteType === 'like') bucket.likes.push(v.voterName);
      else bucket.skips.push(v.voterName);
      map.set(v.dishId, bucket);
    });
    return map;
  }, [activeRoom]);

  // Sort by likes first so Tie-Breaker Wheel ALWAYS uses vote-ranked Top 5 (or exact tied leaders)
  const { tiedTopDishes, wheelCandidates } = useMemo(() => {
    const sorted = [...roomDishes].sort((a, b) => {
      const aLikes = votesByDish.get(a.id)?.likes.length || 0;
      const bLikes = votesByDish.get(b.id)?.likes.length || 0;
      return bLikes - aLikes;
    });

    const maxLikes = sorted.length > 0 ? votesByDish.get(sorted[0].id)?.likes.length || 0 : 0;
    const tied =
      maxLikes > 0
        ? sorted.filter((d) => (votesByDish.get(d.id)?.likes.length || 0) === maxLikes)
        : [];
    const candidates = tied.length >= 2 ? tied : sorted.slice(0, 5);
    return { tiedTopDishes: tied, wheelCandidates: candidates };
  }, [roomDishes, votesByDish]);

  const winnerDish = activeRoom?.winnerDishId ? getDishById(activeRoom.winnerDishId) : null;

  const uniqueVoters = useMemo(() => {
    if (!activeRoom) return [];
    return Array.from(new Set(activeRoom.votes.map((v) => v.voterName)));
  }, [activeRoom]);

  const isMaskingVotes = Boolean(activeRoom?.blindMode && !revealedBlind);
  const hasOtherVotes = useMemo(() => {
    const me = (nickname.trim() || 'Mình').toLowerCase();
    return uniqueVoters.some((v) => v.toLowerCase() !== me);
  }, [uniqueVoters, nickname]);

  const compatMatches = useMemo(() => {
    if (!activeRoom || isMaskingVotes) return [];
    return computeRoomTasteCompatibility(activeRoom, nickname.trim() || 'Mình');
  }, [activeRoom, isMaskingVotes, nickname]);

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F7F6F2] px-4 pt-safe pb-6 text-[#141517]">
      {/* Header Card */}
      <div className="rounded-3xl border border-[#E6E4DD] bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <Users className="h-3 w-3 text-[#10B981]" />
                {activeRoom ? `PHÒNG #${activeRoom.code}` : 'ĐANG MỞ PHÒNG...'}
              </span>
              {activeRoom?.blindMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
                  <EyeOff className="h-3 w-3" />
                  Quẹt Mù
                </span>
              )}
            </div>
            <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[#141517]">
              Phòng Lướt Chung Chốt Kèo 30s
            </h2>
            <p className="mt-0.5 text-xs text-[#61646B]">
              {activeRoom?.contextSummary || '8 món đã lọc sẵn theo thời tiết & ví tiền.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCreateRoom(activeRoom?.blindMode ?? true)}
            disabled={creating}
            title="Tạo phòng mới theo ngữ cảnh hiện tại"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] text-[#141517] transition hover:bg-[#ECEAE3] active:scale-95"
          >
            {creating ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Nickname + Open Full Swipe Room */}
        <div className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Tên của bạn (VD: Minh)"
            className="w-full rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2 text-base font-semibold text-[#141517] outline-none focus:border-[#141517] sm:text-xs"
          />
          {activeRoom && (
            <Link
              href={`/room/${activeRoom.code}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-3 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#F7F6F2]"
            >
              <span>Quẹt thẻ</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#EA580C]" />
            </Link>
          )}
        </div>

        {/* Blind Mode Toggle */}
        {activeRoom && (
          <label className="mt-2.5 flex cursor-pointer items-center justify-between rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#141517]">
              <EyeOff className="h-3.5 w-3.5 text-[#EA580C]" />
              <span>Quẹt Mù (Ẩn phiếu đồng nghiệp tới khi Lật bài)</span>
            </span>
            <input
              type="checkbox"
              checked={activeRoom.blindMode}
              onChange={() => void handleToggleBlindMode()}
              className="h-4 w-4 accent-[#EA580C]"
            />
          </label>
        )}

        {/* Distinct Share Actions: Copy Zalo Invite + QR Invite for Table */}
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void handleCopyZaloInvite()}
            disabled={!activeRoom}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#EA580C] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#DC4F08] active:scale-[0.98] disabled:opacity-50"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? 'Đã copy link Zalo' : 'Copy rủ nhóm Zalo'}</span>
          </button>

          <button
            type="button"
            onClick={() => setQrInviteOpen(true)}
            disabled={!activeRoom}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-3 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3] active:scale-[0.98] disabled:opacity-50"
          >
            <QrCode className="h-3.5 w-3.5 text-[#10B981]" />
            <span>QR mời cả bàn</span>
          </button>
        </div>

        {/* Solo Simulator + Tie-Breaker Wheel Trigger */}
        <div className="mt-2.5 grid grid-cols-12 gap-2">
          <button
            type="button"
            onClick={() => void handleSimulateTeam()}
            disabled={!activeRoom || simulating}
            className="col-span-8 flex items-center justify-center gap-1.5 rounded-xl bg-[#141517] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-black active:scale-[0.98] disabled:opacity-60"
          >
            <Zap className={`h-3.5 w-3.5 text-[#F97316] ${simulating ? 'animate-pulse' : ''}`} />
            <span className="truncate">
              {simulating ? '4 đồng nghiệp đang vote...' : 'Giả lập 4 đồng nghiệp'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWheelOpen(true)}
            disabled={wheelCandidates.length < 2}
            className={`col-span-4 flex items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition active:scale-95 ${
              !isMaskingVotes && tiedTopDishes.length >= 2
                ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517]'
            }`}
          >
            <Dices className="h-3.5 w-3.5" />
            <span>Quay 3s</span>
          </button>
        </div>

        {/* Blind Mode Reveal Callout when colleagues have voted */}
        {isMaskingVotes && hasOtherVotes && (
          <button
            type="button"
            onClick={() => setRevealedBlind(true)}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-3 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-600 active:scale-[0.98]"
          >
            <Eye className="h-4 w-4" />
            <span>
              Đã có {uniqueVoters.length} người quẹt xong • Lật bài xem kết quả!
            </span>
          </button>
        )}

        {!isMaskingVotes && tiedTopDishes.length >= 2 && (
          <button
            type="button"
            onClick={() => setWheelOpen(true)}
            className="mt-2 flex w-full items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-left text-[11px] font-bold text-[#EA580C]"
          >
            <span>
              Đang hòa phiếu giữa {tiedTopDishes.map((d) => d.shortName).slice(0, 2).join(' & ')}!
            </span>
            <span className="shrink-0 underline">Quay phân thắng bại →</span>
          </button>
        )}

        {uniqueVoters.length > 0 && (
          <p className="mt-2 text-[11px] font-medium text-[#61646B]">
            Đã tham gia ({uniqueVoters.length}):{' '}
            <strong className="text-[#141517]">{uniqueVoters.join(', ')}</strong>
          </p>
        )}
      </div>

      {/* Winner Celebration Card (Hidden while Blind Mode is actively masking) */}
      {!isMaskingVotes && winnerDish && (
        <div className="mt-3 rounded-3xl border-2 border-[#10B981] bg-emerald-50 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
              <Award className="h-4 w-4 text-[#10B981]" />
              {activeRoom?.decidedByWheel
                ? 'VÒNG QUAY ĐÃ CHỐT KÈO!'
                : 'MÓN DẪN ĐẦU KÈO NHÓM'}
            </span>
            <span className="font-mono text-xs font-bold text-emerald-800 tabular-nums">
              {winnerDish.priceText}
            </span>
          </div>
          <h3 className="mt-1 text-base font-extrabold text-[#141517]">
            {winnerDish.name}
          </h3>
          <p className="mt-0.5 text-xs text-[#4A4D55]">
            {votesByDish.get(winnerDish.id)?.likes.length || 0} phiếu Thèm • Gợi ý:{' '}
            {winnerDish.spots[0]?.name}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onJumpToSplitBill(
                  `${winnerDish.shortName} (${winnerDish.spots[0]?.name || 'Quán nhóm'})`,
                  winnerDish.price,
                  Math.max(4, uniqueVoters.length || 4)
                )
              }
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-600"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Chia Bill VietQR</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDishSheet(winnerDish.id)}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700/20 bg-white px-3 py-2.5 text-xs font-bold text-[#141517]"
            >
              <span>Xem quán & Maps</span>
            </button>
          </div>
        </div>
      )}

      {/* FeedMii-style Taste Compatibility % */}
      <TasteCompatCard
        myName={nickname.trim() || 'Mình'}
        matches={compatMatches}
        onCopyText={onCopyText}
      />

      {/* 8 Context-Matched Dish Cards to Vote */}
      <div className="mt-3 space-y-2.5">
        {roomDishes.map((dish, idx) => {
          const stats = votesByDish.get(dish.id) || { likes: [], skips: [] };
          const myVote = activeRoom?.votes.find(
            (v) =>
              v.dishId === dish.id &&
              v.voterName.toLowerCase() === (nickname.trim() || 'Mình').toLowerCase()
          );
          const isWinner = !isMaskingVotes && winnerDish?.id === dish.id;

          return (
            <div
              key={dish.id}
              className={`flex items-center gap-3 rounded-2xl border bg-white p-2.5 transition ${
                isWinner
                  ? 'border-[#10B981] ring-1 ring-[#10B981]'
                  : 'border-[#E6E4DD]'
              }`}
            >
              <img
                src={dish.image}
                alt={dish.shortName}
                className="h-14 w-14 shrink-0 rounded-xl bg-[#0B0C0E] object-cover"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-[#61646B] tabular-nums">
                    #{idx + 1}
                  </span>
                  <h4 className="truncate text-sm font-bold text-[#141517]">
                    {dish.shortName}
                  </h4>
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-[#EA580C] tabular-nums">
                  {dish.priceText} • {dish.prepMinutes}p
                </p>
                {isMaskingVotes ? (
                  <p className="mt-0.5 truncate text-[11px] text-[#61646B]">
                    {myVote?.voteType === 'like'
                      ? 'Bạn đã chọn Thèm • Phiếu nhóm đang ẩn'
                      : myVote?.voteType === 'skip'
                      ? 'Bạn đã Né • Phiếu nhóm đang ẩn'
                      : 'Quẹt Mù: Ẩn phiếu tới khi Lật bài'}
                  </p>
                ) : (
                  stats.likes.length > 0 && (
                    <p className="mt-0.5 truncate text-[11px] text-emerald-700">
                      🔥 {stats.likes.join(', ')}
                    </p>
                  )
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleVote(dish.id, 'skip')}
                  aria-label="Né món này"
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition active:scale-90 ${
                    myVote?.voteType === 'skip'
                      ? 'border-[#141517] bg-[#141517] text-white'
                      : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#61646B]'
                  }`}
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleVote(dish.id, 'like')}
                  className={`flex h-9 items-center gap-1 rounded-xl border px-3 text-xs font-bold tabular-nums transition active:scale-90 ${
                    myVote?.voteType === 'like'
                      ? 'border-[#EA580C] bg-[#EA580C] text-white'
                      : 'border-[#E6E4DD] bg-[#F7F6F2] text-[#141517]'
                  }`}
                >
                  <Flame
                    className={`h-3.5 w-3.5 ${
                      myVote?.voteType === 'like' ? 'fill-current' : 'text-[#EA580C]'
                    }`}
                  />
                  <span>{isMaskingVotes ? (myVote?.voteType === 'like' ? '✓' : '?') : stats.likes.length}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Zalo Mini App Entry Link */}
      <Link
        href="/zalo"
        className="mt-3 flex items-center justify-between rounded-2xl border border-[#E6E4DD] bg-white px-4 py-3 text-xs font-bold text-[#141517] transition hover:bg-[#ECEAE3]"
      >
        <span className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-[#10B981]" />
          <span>Giao diện gọn cho Zalo Mini App</span>
        </span>
        <span className="text-[#EA580C]">Mở /zalo →</span>
      </Link>

      {/* QR Invite Sheet for Colleagues Sitting Across the Table */}
      <BottomSheet
        open={qrInviteOpen}
        onClose={() => setQrInviteOpen(false)}
        badge={activeRoom ? `MÃ PHÒNG #${activeRoom.code}` : 'MỜI NHÓM'}
        title="Đưa màn hình cho cả bàn quét QR"
        subtitle="Quét bằng camera iPhone hoặc Zalo — vào quẹt 8 món ngay không cần tải app."
      >
        <div className="flex flex-col items-center">
          <div className="flex h-56 w-56 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] p-2">
            {qrRoomImgUrl && (
              <img
                src={qrRoomImgUrl}
                alt={`QR mời vào phòng ${activeRoom?.code}`}
                className="h-full w-full rounded-xl bg-white object-contain"
              />
            )}
          </div>
          <p className="mt-3 font-mono text-xs font-bold text-[#61646B]">{shareUrl}</p>
          <button
            type="button"
            onClick={() => void handleCopyZaloInvite()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EA580C] py-3 text-xs font-extrabold text-white"
          >
            <Copy className="h-4 w-4" />
            <span>Copy tin nhắn rủ nhóm Zalo</span>
          </button>
        </div>
      </BottomSheet>

      {/* Tie-Breaker Wheel Sheet */}
      <TieBreakerWheel
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        candidates={wheelCandidates}
        isTie={tiedTopDishes.length >= 2}
        onWinnerPicked={(dish) => void handleWheelWinner(dish)}
      />
    </div>
  );
}
