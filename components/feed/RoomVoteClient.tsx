'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  Dices,
  EyeOff,
  Flame,
  Navigation,
  QrCode,
  Share2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { DishImage } from '@/components/ui/DishImage';
import { Toast } from '@/components/ui/Toast';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { TieBreakerWheel } from '@/components/ui/TieBreakerWheel';
import { TasteCompatCard } from '@/components/ui/TasteCompatCard';
import { BillSplitterPanel } from '@/components/feed/BillSplitterPanel';
import { getDishById, getDishGallery } from '@/lib/dishes-db';
import { computeRoomTasteCompatibility } from '@/lib/taste-compat';
import type { Dish, GroupRoom } from '@/lib/types';

interface RoomVoteClientProps {
  initialRoom: GroupRoom;
}

export function RoomVoteClient({ initialRoom }: RoomVoteClientProps) {
  const [room, setRoom] = useState<GroupRoom>(initialRoom);
  const [nickname, setNickname] = useState('');
  const [joined, setJoined] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [simulating, setSimulating] = useState(false);
  const [showBillModal, setShowBillModal] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [instantMatchDish, setInstantMatchDish] = useState<Dish | null>(null);
  const [dismissedMatchId, setDismissedMatchId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('mamswipe_nickname');
      if (saved) setNickname(saved);
    }
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Real-time vote sync via 3s polling
  useEffect(() => {
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/rooms/${encodeURIComponent(room.code)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = (await res.json()) as { room: GroupRoom };
        setRoom(data.room);
      } catch {
        // Ignore transient network drops
      }
    }, 3000);
    return () => window.clearInterval(interval);
  }, [room.code]);

  const dishes = useMemo(
    () =>
      room.dishIds
        .map((id) => getDishById(id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [room.dishIds]
  );

  const voteMap = useMemo(() => {
    const map = new Map<string, { likes: string[]; skips: string[] }>();
    room.dishIds.forEach((id) => map.set(id, { likes: [], skips: [] }));
    room.votes.forEach((v) => {
      const entry = map.get(v.dishId) || { likes: [], skips: [] };
      if (v.voteType === 'like') entry.likes.push(v.voterName);
      else entry.skips.push(v.voterName);
      map.set(v.dishId, entry);
    });
    return map;
  }, [room]);

  const uniqueVoters = useMemo(
    () => Array.from(new Set(room.votes.map((v) => v.voterName))),
    [room.votes]
  );

  const rankedResults = useMemo(() => {
    return [...dishes].sort((a, b) => {
      const aLikes = voteMap.get(a.id)?.likes.length || 0;
      const bLikes = voteMap.get(b.id)?.likes.length || 0;
      return bLikes - aLikes;
    });
  }, [dishes, voteMap]);

  // Detect ties & build vote-ranked Top 5 for Tie-Breaker Wheel
  const { tiedTopDishes, wheelCandidates } = useMemo(() => {
    const maxLikes =
      rankedResults.length > 0 ? voteMap.get(rankedResults[0].id)?.likes.length || 0 : 0;
    const tied =
      maxLikes > 0
        ? rankedResults.filter((d) => (voteMap.get(d.id)?.likes.length || 0) === maxLikes)
        : [];
    return {
      tiedTopDishes: tied,
      wheelCandidates: tied.length >= 2 ? tied : rankedResults.slice(0, 5),
    };
  }, [rankedResults, voteMap]);

  const compatMatches = useMemo(() => {
    if (!nickname.trim()) return [];
    return computeRoomTasteCompatibility(room, nickname.trim());
  }, [room, nickname]);

  const winnerDish = room.winnerDishId ? getDishById(room.winnerDishId) : null;
  const finishedSwiping = cardIndex >= dishes.length;
  const currentCard = dishes[cardIndex];

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nickname.trim() || 'Đồng nghiệp';
    setNickname(clean);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('mamswipe_nickname', clean);
    }
    setJoined(true);
  };

  const castVote = async (dishId: string, voteType: 'like' | 'skip') => {
    const clean = nickname.trim() || 'Đồng nghiệp';
    setCardIndex((prev) => prev + 1);

    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(room.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'vote',
          dishId,
          voterName: clean,
          voteType,
          fallbackDishIds: room.dishIds,
          fallbackContextSummary: room.contextSummary,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      setRoom(data.room);

      // Instant Match Pop-up when consensus hits (>=2 voters and >=50% liked this dish)
      if (voteType === 'like' && dismissedMatchId !== dishId) {
        const votersAfter = new Set(data.room.votes.map((v) => v.voterName)).size;
        const likesOnThis = data.room.votes.filter(
          (v) => v.dishId === dishId && v.voteType === 'like'
        ).length;
        if (votersAfter >= 2 && likesOnThis >= Math.max(2, Math.ceil(votersAfter * 0.5))) {
          const matched = getDishById(dishId);
          if (matched) setInstantMatchDish(matched);
        }
      }
    } catch {
      setToastMsg('Lỗi đồng bộ phiếu, hãy thử lại!');
    }
  };

  const handleSimulate = async () => {
    if (simulating) return;
    setSimulating(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(room.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'simulate',
          fallbackDishIds: room.dishIds,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      setRoom(data.room);
      setCardIndex(dishes.length);
      setToastMsg('4 đồng nghiệp đã hoàn thành vote!');
    } finally {
      setSimulating(false);
    }
  };

  const handleWheelWinner = async (picked: Dish) => {
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(room.code)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'decide',
          winnerDishId: picked.id,
          decidedByWheel: true,
          fallbackDishIds: room.dishIds,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { room: GroupRoom };
      setRoom(data.room);
      setToastMsg(`Vòng quay đã chốt: ${picked.shortName}!`);
    } catch {
      setToastMsg(`Đã chốt: ${picked.shortName}`);
    }
  };

  const handleCopyInvite = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const msg = `🔥 Vào phòng #${room.code} chốt món ăn trong 30 giây nhé anh em! (${room.contextSummary})\n👉 ${url}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `MămSwipe • Phòng #${room.code}`,
          text: msg,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
    setCopied(true);
    setToastMsg('Đã copy tin nhắn rủ nhóm Zalo!');
    setTimeout(() => setCopied(false), 2200);
  };

  const copyPlainText = (text: string, msg: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setToastMsg(msg);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0C0E] lg:flex lg:items-center lg:justify-center lg:bg-[#F7F6F2] lg:p-6">
      <Toast message={toastMsg} />

      <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F7F6F2] text-[#141517] lg:h-[92vh] lg:max-w-[440px] lg:rounded-3xl lg:border lg:border-[#E6E4DD] lg:shadow-2xl">
        {/* Top Bar */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E6E4DD] bg-white px-4 pt-safe pb-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F7F6F2] px-2.5 py-1.5 text-xs font-bold text-[#141517]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>MămSwipe</span>
          </Link>

          <div className="text-center">
            <div className="flex items-center justify-center gap-1.5">
              <p className="font-mono text-xs font-extrabold tracking-tight text-[#141517]">
                PHÒNG #{room.code}
              </p>
              {room.blindMode && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-1.5 py-0.5 text-[9px] font-bold text-[#EA580C]">
                  <EyeOff className="h-2.5 w-2.5" />
                  Mù
                </span>
              )}
            </div>
            <p className="text-[10px] font-medium text-[#61646B]">
              {uniqueVoters.length} người đã vote
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="inline-flex items-center gap-1 rounded-xl bg-[#EA580C] px-2.5 py-1.5 text-xs font-bold text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
            <span>Mời</span>
          </button>
        </header>

        {/* STEP 1: ZERO-AUTH NICKNAME GATE */}
        {!joined ? (
          <div className="flex flex-1 flex-col justify-between p-5">
            <div className="my-auto rounded-3xl border border-[#E6E4DD] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  <Users className="h-3.5 w-3.5 text-[#10B981]" />
                  CHỐT KÈO NHÓM 30 GIÂY
                </span>
                {room.blindMode && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#EA580C]">
                    <EyeOff className="h-3 w-3" />
                    Quẹt Mù Công Tâm
                  </span>
                )}
              </div>
              <h1 className="mt-2 text-xl font-extrabold tracking-tight text-[#141517]">
                {room.title}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[#61646B]">
                Ngữ cảnh: <strong className="text-[#141517]">{room.contextSummary}</strong>.
                Chỉ cần nhập tên ngắn rồi lướt nhanh {dishes.length} món — không cần tạo tài khoản!
              </p>

              <form onSubmit={handleJoin} className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-bold text-[#141517]">
                    Tên của bạn trong nhóm
                  </label>
                  <input
                    type="text"
                    required
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="VD: Lan Kế Toán, Hưng Dev..."
                    className="mt-1.5 w-full rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-4 py-3 text-base font-bold text-[#141517] outline-none focus:border-[#141517]"
                  />
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#EA580C] px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#DC4F08] active:scale-[0.98]"
                >
                  <Flame className="h-4 w-4 fill-current" />
                  <span>Vào lướt chọn {dishes.length} món ngay</span>
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setNickname(nickname.trim() || 'Mình');
                  setJoined(true);
                  void handleSimulate();
                }}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] px-4 py-3 text-xs font-bold text-[#141517] hover:bg-[#ECEAE3]"
              >
                <Zap className="h-3.5 w-3.5 text-[#EA580C]" />
                <span>Xem nhanh kết quả giả lập 4 đồng nghiệp</span>
              </button>
            </div>
          </div>
        ) : !finishedSwiping && currentCard ? (
          /* STEP 2: SWIPE DECK OF 8 CARDS (BLIND OR LIVE MODE) */
          <div className="flex flex-1 flex-col p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-[#61646B] tabular-nums">
              <span>
                Thẻ {cardIndex + 1} / {dishes.length}
              </span>
              <span>Đang vote: {nickname}</span>
            </div>

            {/* Progress bar */}
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E4DD]">
              <div
                style={{ width: `${((cardIndex + 1) / dishes.length) * 100}%` }}
                className="h-full rounded-full bg-[#EA580C] transition-all duration-300"
              />
            </div>

            {/* Card Visual (Hero-First Split) */}
            <div className="flex flex-1 flex-col overflow-hidden rounded-3xl bg-[#0B0C0E] shadow-lg">
              <div className="relative h-[70%] w-full shrink-0 overflow-hidden">
                <DishImage
                  dish={currentCard}
                  slides={getDishGallery(currentCard)}
                  priority
                  variant="hero"
                  showTopFade={false}
                />
              </div>

              <div className="relative z-10 shrink-0 bg-[#0B0C0E] px-4 pt-1 pb-4 text-white">
                <div className="mb-1.5 flex items-center gap-2">
                  {room.blindMode ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[11px] font-bold text-white/90">
                      <EyeOff className="h-3 w-3 text-[#F97316]" />
                      <span>Quẹt Mù • Ẩn phiếu tới khi xong</span>
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#10B981] px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                      {voteMap.get(currentCard.id)?.likes.length || 0} phiếu Thèm
                    </span>
                  )}
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                    {currentCard.priceText}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold leading-snug tracking-tight">
                  {currentCard.name}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/75">
                  {currentCard.hook}
                </p>
              </div>
            </div>

            {/* 2 Big Thumb Actions */}
            <div className="mt-4 grid grid-cols-2 gap-3 pb-safe">
              <button
                type="button"
                onClick={() => void castVote(currentCard.id, 'skip')}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E4DD] bg-white py-4 text-sm font-extrabold text-[#141517] shadow-xs transition hover:bg-[#ECEAE3] active:scale-95"
              >
                <X className="h-5 w-5 text-[#61646B]" />
                <span>Né món này</span>
              </button>
              <button
                type="button"
                onClick={() => void castVote(currentCard.id, 'like')}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#EA580C] py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-[#DC4F08] active:scale-95"
              >
                <Flame className="h-5 w-5 fill-current" />
                <span>Thèm món này</span>
              </button>
            </div>
          </div>
        ) : (
          /* STEP 3: LIVE LEADERBOARD, TIE-BREAKER WHEEL & TASTE COMPATIBILITY */
          <div className="flex flex-1 flex-col overflow-y-auto p-4 pb-safe">
            {winnerDish && (
              <div className="rounded-3xl border-2 border-[#10B981] bg-emerald-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                    <Award className="h-4 w-4 text-[#10B981]" />
                    {room.decidedByWheel
                      ? 'VÒNG QUAY PHÂN THẮNG BẠI!'
                      : 'CHỐT KÈO THÀNH CÔNG!'}
                  </span>
                  <span className="font-mono text-xs font-bold text-emerald-800 tabular-nums">
                    {winnerDish.priceText}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-extrabold text-[#141517]">
                  {winnerDish.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#4A4D55]">
                  {voteMap.get(winnerDish.id)?.likes.length || 0} phiếu Thèm • Quán gần nhất:{' '}
                  {winnerDish.spots[0]?.name}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBillModal(true)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2.5 text-xs font-bold text-white"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Chia Bill VietQR</span>
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${winnerDish.shortName} ${room.cityLabel}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#141517] px-3 py-2.5 text-xs font-bold text-white"
                  >
                    <Navigation className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Google Maps</span>
                  </a>
                </div>
              </div>
            )}

            {/* Tie-Breaker Alert */}
            {tiedTopDishes.length >= 2 && (
              <button
                type="button"
                onClick={() => setWheelOpen(true)}
                className="mt-3 flex w-full items-center justify-between rounded-2xl border border-[#EA580C] bg-orange-50 px-4 py-3 text-left text-xs font-extrabold text-[#EA580C]"
              >
                <span className="flex items-center gap-2">
                  <Dices className="h-4 w-4 shrink-0" />
                  <span>
                    Hòa phiếu {tiedTopDishes.length} món đầu bảng! Quay phân thắng bại (3s)
                  </span>
                </span>
                <span className="shrink-0">Quay →</span>
              </button>
            )}

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => void handleSimulate()}
                disabled={simulating}
                className="flex items-center justify-center gap-1 rounded-2xl bg-[#141517] px-2.5 py-3 text-[11px] font-bold text-white"
              >
                <Zap className="h-3.5 w-3.5 text-[#F97316]" />
                <span className="truncate">{simulating ? 'Đang...' : 'Giả lập 4 bạn'}</span>
              </button>
              <button
                type="button"
                onClick={() => setWheelOpen(true)}
                className="flex items-center justify-center gap-1 rounded-2xl border border-[#E6E4DD] bg-white px-2.5 py-3 text-[11px] font-bold text-[#141517]"
              >
                <Dices className="h-3.5 w-3.5 text-[#EA580C]" />
                <span>Quay 3s</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="flex items-center justify-center gap-1 rounded-2xl border border-[#E6E4DD] bg-white px-2.5 py-3 text-[11px] font-bold text-[#141517]"
              >
                <Copy className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Rủ Zalo</span>
              </button>
            </div>

            {/* FeedMii-style Taste Compatibility % */}
            <TasteCompatCard
              myName={nickname.trim() || 'Mình'}
              matches={compatMatches}
              onCopyText={copyPlainText}
            />

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#61646B]">
                <span>Bảng xếp hạng trực tiếp</span>
                <button
                  type="button"
                  onClick={() => setCardIndex(0)}
                  className="text-[#EA580C] normal-case"
                >
                  Vote lại
                </button>
              </div>

              {rankedResults.map((dish, idx) => {
                const stats = voteMap.get(dish.id) || { likes: [], skips: [] };
                return (
                  <div
                    key={dish.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-3 ${
                      idx === 0 && stats.likes.length > 0
                        ? 'border-[#10B981]'
                        : 'border-[#E6E4DD]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={dish.image}
                        alt={dish.shortName}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#141517]">
                          #{idx + 1} {dish.shortName}
                        </p>
                        <p className="truncate text-[11px] text-[#61646B]">
                          {stats.likes.length > 0
                            ? `🔥 ${stats.likes.join(', ')}`
                            : 'Chưa có phiếu'}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-[#F7F6F2] px-2.5 py-1 font-mono text-xs font-extrabold text-[#EA580C] tabular-nums">
                      🔥 {stats.likes.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* INSTANT MAJORITY MATCH CELEBRATION POP-UP */}
      <BottomSheet
        open={Boolean(instantMatchDish)}
        onClose={() => {
          if (instantMatchDish) setDismissedMatchId(instantMatchDish.id);
          setInstantMatchDish(null);
        }}
        badge="IT'S A MATCH! • ĐẠT ĐỒNG THUẬN NHÓM"
        title={instantMatchDish ? `Cả nhóm cùng thèm ${instantMatchDish.shortName}!` : ''}
        subtitle="Đã đạt đa số phiếu Thèm — có thể chốt ngay khỏi cần lướt tiếp."
      >
        {instantMatchDish && (
          <div className="space-y-4">
            <div className="relative h-44 overflow-hidden rounded-2xl bg-[#0B0C0E]">
              <DishImage dish={instantMatchDish} priority variant="overlay" />
              <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 text-white">
                <p className="text-base font-extrabold">{instantMatchDish.name}</p>
                <p className="text-xs text-white/80 tabular-nums">
                  {instantMatchDish.priceText} • {instantMatchDish.spots[0]?.name}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setDismissedMatchId(instantMatchDish.id);
                  setInstantMatchDish(null);
                  setCardIndex(dishes.length);
                  setShowBillModal(true);
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#10B981] py-3 text-xs font-extrabold text-white"
              >
                <QrCode className="h-4 w-4" />
                <span>Chốt & Chia Bill QR</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissedMatchId(instantMatchDish.id);
                  setInstantMatchDish(null);
                }}
                className="rounded-2xl border border-[#E6E4DD] bg-[#F7F6F2] py-3 text-xs font-extrabold text-[#141517]"
              >
                Lướt tiếp các món còn lại
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* TIE-BREAKER WHEEL */}
      <TieBreakerWheel
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        candidates={wheelCandidates}
        isTie={tiedTopDishes.length >= 2}
        onWinnerPicked={(dish) => void handleWheelWinner(dish)}
      />

      {/* EMBEDDED BILL SPLITTER SHEET */}
      <BottomSheet
        open={showBillModal}
        onClose={() => setShowBillModal(false)}
        badge={`CHIA BILL PHÒNG #${room.code}`}
        title={winnerDish ? winnerDish.shortName : 'Chia Bill Nhóm'}
        maxHeightClass="max-h-[92dvh]"
      >
        <div className="-mx-5 -mb-5">
          <BillSplitterPanel
            initialDishTitle={
              winnerDish
                ? `${winnerDish.shortName} (${winnerDish.spots[0]?.name || room.cityLabel})`
                : room.title
            }
            initialTotal={(winnerDish?.price || 55000) * Math.max(4, uniqueVoters.length || 4)}
            initialPeople={Math.max(4, uniqueVoters.length || 4)}
            roomCode={room.code}
            onCopyText={copyPlainText}
          />
        </div>
      </BottomSheet>
    </div>
  );
}
