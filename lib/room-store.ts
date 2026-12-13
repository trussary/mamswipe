import { DISHES_DB } from './dishes-db';
import type { GroupRoom, GroupVoteRecord } from './types';

export interface MerchantCampaign {
  id: string;
  dishId: string;
  merchantName: string;
  dishTitle: string;
  district: string;
  city: string;
  phone: string;
  promoTag: string;
  promoPrice: number;
  originalPrice: number;
  radiusMeters: number;
  monthlyFee: number;
  status: 'active' | 'paused' | 'pending';
  impressions: number;
  clicks: number;
  createdAt: string;
}

export interface AdminOverviewData {
  metrics: {
    totalDishes: number;
    activeRooms: number;
    totalVotes: number;
    activeMerchants: number;
    totalMerchantClicks: number;
    estimatedMrrVnd: number;
  };
  rooms: GroupRoom[];
  merchants: MerchantCampaign[];
  recentClicks: Array<{
    dishId: string;
    merchantName: string;
    actionType: string;
    cityLabel: string;
    createdAt: string;
  }>;
}

interface MemoryStore {
  rooms: Map<string, GroupRoom>;
  merchants: MerchantCampaign[];
  sponsoredClicks: Array<{
    dishId: string;
    merchantName: string;
    actionType: string;
    cityLabel: string;
    createdAt: string;
  }>;
}

declare global {
  var __MAMSWIPE_STORE__: MemoryStore | undefined;
}

const DEFAULT_MERCHANTS: MerchantCampaign[] = [
  {
    id: 'mc-bun-ca-hp',
    dishId: 'sponsored-bun-ca-cay',
    merchantName: 'Bún Cá Cay Cảng Hải Phòng',
    dishTitle: 'Combo Bún Cá Cay Hải Phòng + Trà Tắc',
    district: 'Hoàn Kiếm',
    city: 'Hà Nội',
    phone: '0912 886 339',
    promoTag: 'Quán đề xuất quanh bạn • 380m',
    promoPrice: 39000,
    originalPrice: 59000,
    radiusMeters: 1500,
    monthlyFee: 299000,
    status: 'active',
    impressions: 1840,
    clicks: 162,
    createdAt: '2026-12-01T04:00:00.000Z',
  },
  {
    id: 'mc-com-nieu',
    dishId: 'sponsored-com-nieu-ca-kho',
    merchantName: 'Cơm Niêu Bếp Nhà Quanh VP',
    dishTitle: 'Mâm Cơm Niêu Cá Kho Tộ & Canh Cua Cà Pháo',
    district: 'Quận 1',
    city: 'TP.HCM',
    phone: '0938 441 902',
    promoTag: 'Quán đề xuất quanh bạn • 420m',
    promoPrice: 75000,
    originalPrice: 95000,
    radiusMeters: 1500,
    monthlyFee: 299000,
    status: 'active',
    impressions: 1425,
    clicks: 118,
    createdAt: '2026-12-04T03:30:00.000Z',
  },
  {
    id: 'mc-pho-cau-giay',
    dishId: 'pho-bo-tai-lan',
    merchantName: 'Phở Bò Gia Truyền Cầu Giấy',
    dishTitle: 'Phở Bò Tái Lăn Quẩy Nóng',
    district: 'Cầu Giấy',
    city: 'Hà Nội',
    phone: '0987 552 118',
    promoTag: 'Quán đề xuất quanh bạn • 320m',
    promoPrice: 49000,
    originalPrice: 55000,
    radiusMeters: 1500,
    monthlyFee: 299000,
    status: 'pending',
    impressions: 310,
    clicks: 29,
    createdAt: '2026-12-12T05:15:00.000Z',
  },
];

function buildInitialDemoRooms(): Map<string, GroupRoom> {
  const map = new Map<string, GroupRoom>();

  const roomLunch: GroupRoom = {
    code: 'TRUA88',
    title: 'Chốt kèo Trưa Team Marketing • Hoàn Kiếm',
    contextSummary: 'Mưa lạnh 18°C • Trưa công sở • 40–85k',
    weatherLabel: 'Mưa lạnh 18°C',
    budgetLabel: 'Thường ngày 40–85k',
    cityLabel: 'Hà Nội',
    dishIds: [
      'pho-bo-tai-lan',
      'bun-cha-ha-noi',
      'bun-bo-hue-gio-heo',
      'com-tam-suon-bi-cha',
      'bun-dau-mam-tom',
      'banh-mi-chao',
      'pho-cuon-ngu-xa',
      'poke-bowl-ca-hoi',
    ],
    createdBy: 'Minh MKT',
    status: 'open',
    blindMode: false,
    winnerDishId: 'pho-bo-tai-lan',
    decidedByWheel: false,
    createdAt: '2026-12-13T04:15:00.000Z',
    votes: [
      { dishId: 'pho-bo-tai-lan', voterName: 'Minh MKT', voteType: 'like', createdAt: '2026-12-13T04:16:00.000Z' },
      { dishId: 'bun-cha-ha-noi', voterName: 'Minh MKT', voteType: 'like', createdAt: '2026-12-13T04:16:10.000Z' },
      { dishId: 'pho-bo-tai-lan', voterName: 'Lan Kế Toán', voteType: 'like', createdAt: '2026-12-13T04:17:00.000Z' },
      { dishId: 'bun-bo-hue-gio-heo', voterName: 'Lan Kế Toán', voteType: 'like', createdAt: '2026-12-13T04:17:10.000Z' },
      { dishId: 'bun-cha-ha-noi', voterName: 'Hưng Dev', voteType: 'like', createdAt: '2026-12-13T04:18:00.000Z' },
      { dishId: 'com-tam-suon-bi-cha', voterName: 'Hưng Dev', voteType: 'like', createdAt: '2026-12-13T04:18:10.000Z' },
    ],
    storageMode: 'memory',
  };

  const roomBlind: GroupRoom = {
    code: 'TOI668',
    title: 'Kèo Tối Quẹt Mù • Quận 1',
    contextSummary: 'Nắng nóng 33°C • Tối tụ tập • >150k',
    weatherLabel: 'Nắng nóng 33°C',
    budgetLabel: 'Tự thưởng >150k',
    cityLabel: 'TP.HCM',
    dishIds: [
      'lau-bo-nhung-dam',
      'do-nuong-than-hoa',
      'lau-ga-la-e',
      'oc-luoc-oc-xao-me',
      'lau-thai-tom-yum-hai-san',
      'ga-nuong-com-lam-tay-nguyen',
      'pho-cuon-ngu-xa',
      'goi-cuon-tom-thit',
    ],
    createdBy: 'Trang HR',
    status: 'open',
    blindMode: true,
    winnerDishId: 'lau-bo-nhung-dam',
    decidedByWheel: false,
    createdAt: '2026-12-13T04:30:00.000Z',
    votes: [
      { dishId: 'lau-bo-nhung-dam', voterName: 'Trang HR', voteType: 'like', createdAt: '2026-12-13T04:31:00.000Z' },
      { dishId: 'do-nuong-than-hoa', voterName: 'Trang HR', voteType: 'like', createdAt: '2026-12-13T04:31:05.000Z' },
      { dishId: 'lau-bo-nhung-dam', voterName: 'Đức Lead', voteType: 'like', createdAt: '2026-12-13T04:32:00.000Z' },
    ],
    storageMode: 'memory',
  };

  map.set(roomLunch.code, roomLunch);
  map.set(roomBlind.code, roomBlind);
  return map;
}

function getMemoryStore(): MemoryStore {
  if (!globalThis.__MAMSWIPE_STORE__) {
    globalThis.__MAMSWIPE_STORE__ = {
      rooms: buildInitialDemoRooms(),
      merchants: DEFAULT_MERCHANTS.map((m) => ({ ...m })),
      sponsoredClicks: [
        {
          dishId: 'sponsored-bun-ca-cay',
          merchantName: 'Bún Cá Cay Cảng Hải Phòng',
          actionType: 'google_maps',
          cityLabel: 'Hà Nội',
          createdAt: '2026-12-13T04:42:00.000Z',
        },
        {
          dishId: 'sponsored-com-nieu-ca-kho',
          merchantName: 'Cơm Niêu Bếp Nhà Quanh VP',
          actionType: 'shopeefood',
          cityLabel: 'TP.HCM',
          createdAt: '2026-12-13T04:55:00.000Z',
        },
      ],
    };
  }
  return globalThis.__MAMSWIPE_STORE__;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ''), key };
}

async function supabaseFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        ...(options.headers || {}),
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    if (res.status === 204) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10);
}

interface SupabaseRoomRow {
  code: string;
  title: string;
  context_summary: string;
  weather_label: string;
  budget_label: string;
  city_label: string;
  dish_ids: string[];
  created_by: string;
  status: 'open' | 'decided';
  blind_mode?: boolean;
  winner_dish_id: string | null;
  created_at: string;
}

interface SupabaseVoteRow {
  room_code: string;
  dish_id: string;
  voter_name: string;
  vote_type: 'like' | 'skip';
  created_at: string;
}

export function computeRoomWinner(room: GroupRoom): string | null {
  const counts = new Map<string, number>();
  room.dishIds.forEach((id) => counts.set(id, 0));

  room.votes.forEach((v) => {
    if (v.voteType === 'like') {
      counts.set(v.dishId, (counts.get(v.dishId) || 0) + 1);
    }
  });

  let bestId: string | null = null;
  let bestScore = 0;
  room.dishIds.forEach((id) => {
    const score = counts.get(id) || 0;
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  });

  return bestId;
}

export async function createGroupRoom(input: {
  title?: string;
  contextSummary?: string;
  weatherLabel?: string;
  budgetLabel?: string;
  cityLabel?: string;
  dishIds?: string[];
  createdBy?: string;
  preferredCode?: string;
  blindMode?: boolean;
}): Promise<GroupRoom> {
  const validDishIds = (input.dishIds || [])
    .filter((id) => DISHES_DB.some((d) => d.id === id))
    .slice(0, 8);

  const finalDishIds =
    validDishIds.length >= 3
      ? validDishIds
      : DISHES_DB.filter((d) => !d.isSponsored)
          .slice(0, 8)
          .map((d) => d.id);

  const code = input.preferredCode
    ? normalizeRoomCode(input.preferredCode)
    : generateRoomCode();
  const nowIso = new Date().toISOString();

  const room: GroupRoom = {
    code,
    title: (input.title || 'Chốt kèo ăn gì hôm nay').trim().slice(0, 80),
    contextSummary:
      (input.contextSummary || 'Mưa nhẹ • Trưa công sở • 40–85k').trim().slice(0, 140),
    weatherLabel: (input.weatherLabel || 'Mát trời 24°C').trim().slice(0, 48),
    budgetLabel: (input.budgetLabel || '40–85k').trim().slice(0, 48),
    cityLabel: (input.cityLabel || 'Hà Nội').trim().slice(0, 48),
    dishIds: finalDishIds,
    createdBy: (input.createdBy || 'Chủ kèo').trim().slice(0, 32),
    status: 'open',
    blindMode: Boolean(input.blindMode),
    winnerDishId: null,
    decidedByWheel: false,
    createdAt: nowIso,
    votes: [],
    storageMode: 'memory',
  };

  const sbInserted = await supabaseFetch<SupabaseRoomRow[]>('rooms', {
    method: 'POST',
    body: JSON.stringify({
      code: room.code,
      title: room.title,
      context_summary: room.contextSummary,
      weather_label: room.weatherLabel,
      budget_label: room.budgetLabel,
      city_label: room.cityLabel,
      dish_ids: room.dishIds,
      created_by: room.createdBy,
      status: room.status,
      winner_dish_id: room.winnerDishId,
    }),
  });

  if (sbInserted && sbInserted.length > 0) {
    room.storageMode = 'supabase';
  }

  getMemoryStore().rooms.set(room.code, room);
  return room;
}

export async function getGroupRoom(rawCode: string): Promise<GroupRoom | null> {
  const code = normalizeRoomCode(rawCode);
  if (!code) return null;

  const sbRooms = await supabaseFetch<SupabaseRoomRow[]>(
    `rooms?code=eq.${encodeURIComponent(code)}&limit=1`
  );

  if (sbRooms && sbRooms.length > 0) {
    const row = sbRooms[0];
    const sbVotes =
      (await supabaseFetch<SupabaseVoteRow[]>(
        `room_votes?room_code=eq.${encodeURIComponent(code)}&order=created_at.asc`
      )) || [];

    const room: GroupRoom = {
      code: row.code,
      title: row.title,
      contextSummary: row.context_summary,
      weatherLabel: row.weather_label,
      budgetLabel: row.budget_label,
      cityLabel: row.city_label,
      dishIds: Array.isArray(row.dish_ids) ? row.dish_ids : [],
      createdBy: row.created_by,
      status: row.status,
      blindMode: Boolean(row.blind_mode),
      winnerDishId: row.winner_dish_id,
      createdAt: row.created_at,
      votes: sbVotes.map((v) => ({
        dishId: v.dish_id,
        voterName: v.voter_name,
        voteType: v.vote_type,
        createdAt: v.created_at,
      })),
      storageMode: 'supabase',
    };
    getMemoryStore().rooms.set(code, room);
    return room;
  }

  return getMemoryStore().rooms.get(code) || null;
}

export async function castRoomVote(input: {
  code: string;
  dishId: string;
  voterName: string;
  voteType: 'like' | 'skip';
  fallbackDishIds?: string[];
  fallbackContextSummary?: string;
}): Promise<GroupRoom> {
  const code = normalizeRoomCode(input.code);
  let room = await getGroupRoom(code);

  // Resilient serverless cold-start fallback: recreate room seamlessly if memory evicted
  if (!room) {
    room = await createGroupRoom({
      preferredCode: code,
      dishIds: input.fallbackDishIds,
      contextSummary: input.fallbackContextSummary,
    });
  }

  const voterName = input.voterName.trim().slice(0, 28) || 'Đồng nghiệp';
  const nowIso = new Date().toISOString();

  const existingIdx = room.votes.findIndex(
    (v) =>
      v.dishId === input.dishId &&
      v.voterName.toLowerCase() === voterName.toLowerCase()
  );

  const voteRecord: GroupVoteRecord = {
    dishId: input.dishId,
    voterName,
    voteType: input.voteType,
    createdAt: nowIso,
  };

  if (existingIdx >= 0) {
    room.votes[existingIdx] = voteRecord;
  } else {
    room.votes.push(voteRecord);
  }

  room.winnerDishId = computeRoomWinner(room);

  if (getSupabaseConfig()) {
    await supabaseFetch('room_votes?on_conflict=room_code,dish_id,voter_name', {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        room_code: code,
        dish_id: input.dishId,
        voter_name: voterName,
        vote_type: input.voteType,
      }),
    });
    if (room.winnerDishId) {
      await supabaseFetch(`rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: JSON.stringify({ winner_dish_id: room.winnerDishId }),
      });
    }
  }

  getMemoryStore().rooms.set(code, room);
  return room;
}

export async function simulateTeammateVotes(input: {
  code: string;
  fallbackDishIds?: string[];
}): Promise<GroupRoom> {
  const code = normalizeRoomCode(input.code);
  let room = await getGroupRoom(code);
  if (!room) {
    room = await createGroupRoom({
      preferredCode: code,
      dishIds: input.fallbackDishIds,
    });
  }

  const colleagues = ['Minh MKT', 'Lan Kế Toán', 'Hưng Dev', 'Trang HR'];
  const dishPool = room.dishIds.length > 0 ? room.dishIds : DISHES_DB.slice(0, 8).map((d) => d.id);

  // Pick a compelling top winner among first 3 dishes (biased toward any dish already liked by user)
  const userLiked = room.votes.find((v) => v.voteType === 'like')?.dishId;
  const frontRunner = userLiked && dishPool.includes(userLiked) ? userLiked : dishPool[0];
  const runnerUp = dishPool.find((id) => id !== frontRunner) || dishPool[0];
  const thirdChoice = dishPool.find((id) => id !== frontRunner && id !== runnerUp) || runnerUp;

  const scriptedVotes: Array<{ voterName: string; dishId: string; voteType: 'like' | 'skip' }> = [
    { voterName: colleagues[0], dishId: frontRunner, voteType: 'like' },
    { voterName: colleagues[0], dishId: runnerUp, voteType: 'like' },
    { voterName: colleagues[1], dishId: frontRunner, voteType: 'like' },
    { voterName: colleagues[1], dishId: thirdChoice, voteType: 'skip' },
    { voterName: colleagues[2], dishId: frontRunner, voteType: 'like' },
    { voterName: colleagues[2], dishId: runnerUp, voteType: 'like' },
    { voterName: colleagues[3], dishId: thirdChoice, voteType: 'like' },
    { voterName: colleagues[3], dishId: frontRunner, voteType: 'like' },
  ];

  for (const item of scriptedVotes) {
    room = await castRoomVote({
      code,
      dishId: item.dishId,
      voterName: item.voterName,
      voteType: item.voteType,
      fallbackDishIds: dishPool,
    });
  }

  room.status = 'decided';
  room.winnerDishId = computeRoomWinner(room) || frontRunner;
  getMemoryStore().rooms.set(code, room);

  if (getSupabaseConfig()) {
    await supabaseFetch(`rooms?code=eq.${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'decided',
        winner_dish_id: room.winnerDishId,
      }),
    });
  }

  return room;
}

export async function decideRoomWinner(input: {
  code: string;
  winnerDishId: string;
  decidedByWheel?: boolean;
  fallbackDishIds?: string[];
}): Promise<GroupRoom> {
  const code = normalizeRoomCode(input.code);
  let room = await getGroupRoom(code);
  if (!room) {
    room = await createGroupRoom({
      preferredCode: code,
      dishIds: input.fallbackDishIds,
    });
  }

  room.status = 'decided';
  room.winnerDishId = input.winnerDishId;
  room.decidedByWheel = Boolean(input.decidedByWheel);
  getMemoryStore().rooms.set(code, room);

  if (getSupabaseConfig()) {
    await supabaseFetch(`rooms?code=eq.${encodeURIComponent(code)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: 'decided',
        winner_dish_id: room.winnerDishId,
      }),
    });
  }

  return room;
}

export async function setRoomBlindMode(input: {
  code: string;
  blindMode: boolean;
  fallbackDishIds?: string[];
}): Promise<GroupRoom> {
  const code = normalizeRoomCode(input.code);
  let room = await getGroupRoom(code);
  if (!room) {
    room = await createGroupRoom({
      preferredCode: code,
      dishIds: input.fallbackDishIds,
      blindMode: input.blindMode,
    });
  }
  room.blindMode = input.blindMode;
  getMemoryStore().rooms.set(code, room);
  return room;
}

export async function deleteGroupRoom(rawCode: string): Promise<boolean> {
  const code = normalizeRoomCode(rawCode);
  if (!code) return false;
  const existed = getMemoryStore().rooms.delete(code);
  if (getSupabaseConfig()) {
    await supabaseFetch(`rooms?code=eq.${encodeURIComponent(code)}`, {
      method: 'DELETE',
    });
  }
  return existed;
}

export async function recordSponsoredClick(input: {
  dishId: string;
  merchantName: string;
  actionType: string;
  cityLabel?: string;
}): Promise<{ ok: boolean; storageMode: 'supabase' | 'memory' }> {
  const record = {
    dishId: input.dishId.slice(0, 64),
    merchantName: input.merchantName.slice(0, 100),
    actionType: input.actionType.slice(0, 40),
    cityLabel: (input.cityLabel || 'Hà Nội').slice(0, 48),
    createdAt: new Date().toISOString(),
  };

  const store = getMemoryStore();
  store.sponsoredClicks.unshift(record);
  if (store.sponsoredClicks.length > 50) store.sponsoredClicks.length = 50;

  // Increment matching merchant click counter
  const matched = store.merchants.find(
    (m) =>
      m.dishId === record.dishId ||
      record.merchantName.toLowerCase().includes(m.merchantName.toLowerCase())
  );
  if (matched) {
    matched.clicks += 1;
  }

  const sb = await supabaseFetch('sponsored_clicks', {
    method: 'POST',
    body: JSON.stringify({
      dish_id: record.dishId,
      merchant_name: record.merchantName,
      action_type: record.actionType,
      city_label: record.cityLabel,
    }),
  });

  return { ok: true, storageMode: sb ? 'supabase' : 'memory' };
}

export function getAdminOverview(): AdminOverviewData {
  const store = getMemoryStore();
  const rooms = Array.from(store.rooms.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const totalVotes = rooms.reduce((sum, r) => sum + r.votes.length, 0);
  const activeMerchants = store.merchants.filter((m) => m.status === 'active').length;
  const totalMerchantClicks = store.merchants.reduce((sum, m) => sum + m.clicks, 0);

  return {
    metrics: {
      totalDishes: DISHES_DB.length,
      activeRooms: rooms.length,
      totalVotes,
      activeMerchants,
      totalMerchantClicks,
      estimatedMrrVnd: activeMerchants * 299000,
    },
    rooms,
    merchants: store.merchants,
    recentClicks: store.sponsoredClicks.slice(0, 15),
  };
}

export function listMerchantCampaigns(): MerchantCampaign[] {
  return getMemoryStore().merchants;
}

export function createMerchantCampaign(input: {
  merchantName: string;
  dishTitle: string;
  district: string;
  city: string;
  phone?: string;
  promoPrice?: number;
  originalPrice?: number;
  radiusMeters?: number;
  status?: 'active' | 'paused' | 'pending';
}): MerchantCampaign {
  const store = getMemoryStore();
  const campaign: MerchantCampaign = {
    id: `mc-${Date.now()}`,
    dishId: 'sponsored-bun-ca-cay',
    merchantName: input.merchantName.trim().slice(0, 80) || 'Quán Đối Tác Mới',
    dishTitle: input.dishTitle.trim().slice(0, 90) || 'Combo Đặc Biệt Giờ Trưa',
    district: input.district.trim().slice(0, 48) || 'Trung tâm',
    city: input.city.trim().slice(0, 48) || 'Hà Nội',
    phone: (input.phone || '09xx xxx xxx').trim().slice(0, 24),
    promoTag: `Quán đề xuất quanh bạn • ${Math.min(900, Math.max(180, Math.round((input.radiusMeters || 1500) / 4)))}m`,
    promoPrice: Math.max(15000, Number(input.promoPrice) || 45000),
    originalPrice: Math.max(25000, Number(input.originalPrice) || 65000),
    radiusMeters: Math.max(500, Math.min(5000, Number(input.radiusMeters) || 1500)),
    monthlyFee: 299000,
    status: input.status || 'active',
    impressions: 120,
    clicks: 14,
    createdAt: new Date().toISOString(),
  };

  store.merchants.unshift(campaign);
  return campaign;
}

export function updateMerchantCampaignStatus(
  id: string,
  status: 'active' | 'paused' | 'pending'
): MerchantCampaign | null {
  const store = getMemoryStore();
  const found = store.merchants.find((m) => m.id === id);
  if (!found) return null;
  found.status = status;
  return found;
}
