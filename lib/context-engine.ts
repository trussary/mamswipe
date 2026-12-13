import type {
  AppContextState,
  BudgetTier,
  CompanionType,
  DiningMode,
  DiningStyle,
  LiveWeather,
  MealSlot,
  MoodType,
  UserLocation,
  WeatherCondition,
} from './types';

export interface CityPreset {
  id: 'hanoi' | 'hcm' | 'danang';
  cityName: string;
  districtName: string;
  lat: number;
  lng: number;
  defaultTemp: number;
  defaultCondition: WeatherCondition;
  defaultWeatherLabel: string;
}

export const CITY_PRESETS: CityPreset[] = [
  {
    id: 'hanoi',
    cityName: 'Hà Nội',
    districtName: 'Hoàn Kiếm',
    lat: 21.0285,
    lng: 105.8542,
    defaultTemp: 19,
    defaultCondition: 'rain_cold',
    defaultWeatherLabel: 'Mưa nhẹ',
  },
  {
    id: 'hcm',
    cityName: 'TP.HCM',
    districtName: 'Quận 1',
    lat: 10.7769,
    lng: 106.7009,
    defaultTemp: 33,
    defaultCondition: 'hot_sunny',
    defaultWeatherLabel: 'Nắng nóng',
  },
  {
    id: 'danang',
    cityName: 'Đà Nẵng',
    districtName: 'Hải Châu',
    lat: 16.0544,
    lng: 108.2022,
    defaultTemp: 25,
    defaultCondition: 'cool_breeze',
    defaultWeatherLabel: 'Gió biển mát',
  },
];

export const MEAL_SLOT_OPTIONS: Array<{
  id: MealSlot;
  label: string;
  shortLabel: string;
  clockHint: string;
  desc: string;
}> = [
  {
    id: 'morning',
    label: 'Sáng nhanh gọn',
    shortLabel: 'Sáng',
    clockHint: '07:30',
    desc: 'Lên món < 5p • Nhẹ nhàng tỉnh táo',
  },
  {
    id: 'lunch',
    label: 'Trưa công sở',
    shortLabel: 'Trưa',
    clockHint: '11:45',
    desc: 'Gần văn phòng • Chắc bụng không ngấy',
  },
  {
    id: 'afternoon',
    label: 'Xế chiều ăn vặt',
    shortLabel: 'Xế chiều',
    clockHint: '15:30',
    desc: 'Nạp năng lượng • Chống buồn ngủ',
  },
  {
    id: 'dinner',
    label: 'Tối thư thả / Nhậu',
    shortLabel: 'Tối',
    clockHint: '19:15',
    desc: 'Thong thả • Tụ tập bạn bè / Gia đình',
  },
  {
    id: 'latenight',
    label: 'Cú đêm',
    shortLabel: 'Cú đêm',
    clockHint: '23:15',
    desc: 'Mở khuya • Ấm bụng dễ tiêu',
  },
];

export const BUDGET_OPTIONS: Array<{
  id: BudgetTier;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
}> = [
  { id: 'low', label: 'Cứu đói <40k', shortLabel: '<40k', min: 0, max: 42000 },
  { id: 'mid', label: 'Thường ngày 40–85k', shortLabel: '40–85k', min: 40000, max: 90000 },
  { id: 'high', label: 'Tự thưởng >150k', shortLabel: '>150k', min: 130000, max: 600000 },
];

export const COMPANION_OPTIONS: Array<{
  id: CompanionType;
  label: string;
  shortLabel: string;
  defaultHeadcount: number;
}> = [
  { id: 'solo', label: '1 mình', shortLabel: '1 mình', defaultHeadcount: 1 },
  { id: 'couple', label: 'Cặp đôi', shortLabel: '2 người', defaultHeadcount: 2 },
  { id: 'group', label: 'Team 4–8 người', shortLabel: 'Team 4–8', defaultHeadcount: 5 },
];

export const MOOD_OPTIONS: Array<{
  id: MoodType;
  label: string;
  shortLabel: string;
}> = [
  { id: 'all', label: 'Tất cả', shortLabel: 'Tất cả' },
  { id: 'healthy', label: 'Healthy / Ít tinh bột', shortLabel: 'Healthy' },
  { id: 'warm', label: 'Ấm bụng / Giải cảm', shortLabel: 'Ấm bụng' },
  { id: 'spicy', label: 'Cay xả stress', shortLabel: 'Cay đậm' },
  { id: 'nhau', label: 'Nhậu lai rai', shortLabel: 'Lai rai' },
];

export const MODE_OPTIONS: Array<{
  id: DiningMode;
  label: string;
  shortLabel: string;
}> = [
  { id: 'all', label: 'Mọi hình thức', shortLabel: 'Tất cả' },
  { id: 'dinein', label: 'Ra quán gần đây', shortLabel: 'Ra quán' },
  { id: 'delivery', label: 'Gọi Ship', shortLabel: 'Gọi Ship' },
  { id: 'cook', label: 'Tự nấu 15p', shortLabel: 'Tự nấu 15p' },
];

export const DINING_STYLE_OPTIONS: Array<{
  id: DiningStyle;
  label: string;
  shortLabel: string;
}> = [
  { id: 'all', label: 'Tất cả kiểu ăn', shortLabel: 'Tất cả' },
  { id: 'quick', label: 'Ăn nhanh 1 món', shortLabel: 'Ăn 1 món' },
  { id: 'hotpot_bbq', label: 'Lẩu & Nướng', shortLabel: 'Lẩu & Nướng' },
  { id: 'feast', label: 'Nhà hàng nhiều món', shortLabel: 'Nhà hàng nhiều món' },
];

export interface DemoPreset {
  id: string;
  label: string;
  subtitle: string;
  cityId: 'hanoi' | 'hcm' | 'danang';
  districtName: string;
  temp: number;
  condition: WeatherCondition;
  weatherLabel: string;
  mealSlot: MealSlot;
  clockText: string;
  budget: BudgetTier;
  companion: CompanionType;
  mood: MoodType;
  mode: DiningMode;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'hn_rain_16',
    label: 'Hà Nội Mưa Lạnh 16°C',
    subtitle: 'Trưa mưa phùn • Thèm đồ nước bốc khói',
    cityId: 'hanoi',
    districtName: 'Hoàn Kiếm',
    temp: 16,
    condition: 'rain_cold',
    weatherLabel: 'Mưa lạnh',
    mealSlot: 'lunch',
    clockText: '11:45',
    budget: 'mid',
    companion: 'solo',
    mood: 'warm',
    mode: 'all',
  },
  {
    id: 'sg_hot_35',
    label: 'Sài Gòn Nắng Nóng 35°C',
    subtitle: 'Giữa trưa oi bức • Ưu tiên đồ cuốn mát & điều hòa',
    cityId: 'hcm',
    districtName: 'Quận 1',
    temp: 35,
    condition: 'hot_sunny',
    weatherLabel: 'Nắng gắt',
    mealSlot: 'lunch',
    clockText: '12:10',
    budget: 'mid',
    companion: 'solo',
    mood: 'healthy',
    mode: 'all',
  },
  {
    id: 'night_2330',
    label: 'Cú Đêm 23:30',
    subtitle: 'Đói khuya • Mở xuyên đêm & ấm bụng',
    cityId: 'hanoi',
    districtName: 'Đống Đa',
    temp: 20,
    condition: 'cool_breeze',
    weatherLabel: 'Đêm se lạnh',
    mealSlot: 'latenight',
    clockText: '23:30',
    budget: 'low',
    companion: 'solo',
    mood: 'warm',
    mode: 'all',
  },
  {
    id: 'office_team',
    label: 'Trưa Văn Phòng Team Đông',
    subtitle: 'Team 5 người • Lên món nhanh & dễ chia bill',
    cityId: 'hcm',
    districtName: 'Quận 3',
    temp: 29,
    condition: 'cool_breeze',
    weatherLabel: 'Nắng nhẹ',
    mealSlot: 'lunch',
    clockText: '11:50',
    budget: 'mid',
    companion: 'group',
    mood: 'all',
    mode: 'dinein',
  },
];

export function detectMealSlotFromDate(date: Date = new Date()): {
  mealSlot: MealSlot;
  clockText: string;
  isWeekend: boolean;
} {
  const hour = date.getHours();
  const minute = date.getMinutes();
  const totalMinutes = hour * 60 + minute;
  const day = date.getDay();
  const isWeekend = day === 0 || day === 6;

  let mealSlot: MealSlot = 'lunch';
  if (totalMinutes >= 330 && totalMinutes < 615) {
    mealSlot = 'morning';
  } else if (totalMinutes >= 615 && totalMinutes < 840) {
    mealSlot = 'lunch';
  } else if (totalMinutes >= 840 && totalMinutes < 1035) {
    mealSlot = 'afternoon';
  } else if (totalMinutes >= 1035 && totalMinutes < 1290) {
    mealSlot = 'dinner';
  } else {
    mealSlot = 'latenight';
  }

  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return {
    mealSlot,
    clockText: `${hh}:${mm}`,
    isWeekend,
  };
}

export function interpretWmoWeather(
  temp: number,
  weatherCode: number,
  precipitation: number
): { condition: WeatherCondition; label: string; shortLabel: string } {
  const isRainy =
    precipitation >= 0.2 ||
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 99);

  if (isRainy && temp <= 24) {
    return { condition: 'rain_cold', label: 'Mưa lạnh', shortLabel: 'Mưa nhẹ' };
  }
  if (isRainy && temp > 24) {
    return { condition: 'rain_warm', label: 'Mưa rào', shortLabel: 'Mưa rào' };
  }
  if (temp >= 31) {
    return { condition: 'hot_sunny', label: 'Nắng nóng', shortLabel: 'Nắng nóng' };
  }
  if (temp <= 20) {
    return { condition: 'rain_cold', label: 'Se lạnh', shortLabel: 'Se lạnh' };
  }
  return { condition: 'cool_breeze', label: 'Mát trời', shortLabel: 'Mát trời' };
}

export function createInitialContext(): AppContextState {
  const defaultCity = CITY_PRESETS[0];

  // Deterministic SSR initial state to guarantee zero React hydration mismatch;
  // live system clock and Open-Meteo weather sync immediately on client mount.
  return {
    weather: {
      temp: defaultCity.defaultTemp,
      apparentTemp: defaultCity.defaultTemp - 1,
      weatherCode: 61,
      precipitation: 0.4,
      condition: defaultCity.defaultCondition,
      label: defaultCity.defaultWeatherLabel,
      shortLabel: defaultCity.defaultWeatherLabel,
      source: 'fallback',
      updatedAt: '11:45',
    },
    location: {
      lat: defaultCity.lat,
      lng: defaultCity.lng,
      cityId: defaultCity.id,
      cityName: defaultCity.cityName,
      districtName: defaultCity.districtName,
      source: 'city-selector',
    },
    mealSlot: 'lunch',
    clockText: '11:45',
    isWeekend: false,
    budget: 'mid',
    companion: 'solo',
    mood: 'all',
    mode: 'all',
    diningStyle: 'all',
    openNowStrict: true,
    activePresetId: null,
  };
}

export async function fetchOpenMeteoWeather(lat: number, lng: number): Promise<LiveWeather | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,apparent_temperature,precipitation,weather_code&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        precipitation?: number;
        weather_code?: number;
      };
    };

    const current = data.current;
    if (!current || typeof current.temperature_2m !== 'number') return null;

    const temp = Math.round(current.temperature_2m);
    const apparentTemp = Math.round(current.apparent_temperature ?? current.temperature_2m);
    const precipitation = Number(current.precipitation ?? 0);
    const weatherCode = Number(current.weather_code ?? 0);
    const interpreted = interpretWmoWeather(temp, weatherCode, precipitation);
    const now = new Date();
    const updatedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    return {
      temp,
      apparentTemp,
      weatherCode,
      precipitation,
      condition: interpreted.condition,
      label: interpreted.label,
      shortLabel: interpreted.shortLabel,
      source: 'open-meteo',
      updatedAt,
    };
  } catch {
    return null;
  }
}

export async function reverseGeocodeDistrict(
  lat: number,
  lng: number
): Promise<{ cityName: string; districtName: string } | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&localityLanguage=vi`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      city?: string;
      locality?: string;
      principalSubdivision?: string;
    };

    const districtName = (data.locality || data.city || 'Trung tâm').replace(/^(Quận|Huyện|Phường)\s+/i, (m) => m);
    const cityName = data.principalSubdivision || data.city || 'Việt Nam';
    return {
      cityName: cityName.replace(/^Thành phố\s+/i, ''),
      districtName,
    };
  } catch {
    return null;
  }
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistanceLabel(meters: number): string {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export function estimateTravelText(meters: number): string {
  if (meters <= 650) {
    const mins = Math.max(2, Math.round(meters / 75));
    return `${mins} phút đi bộ`;
  }
  const rideMins = Math.max(3, Math.round(meters / 320));
  return `${rideMins} phút đi xe`;
}

export function buildGoogleMapsUrl(
  query: string,
  location: UserLocation
): string {
  const fullQuery = `${query} gần ${location.districtName} ${location.cityName}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullQuery)}&center=${location.lat.toFixed(5)},${location.lng.toFixed(5)}`;
}

export function buildDeliveryLinks(dishName: string, cityId: UserLocation['cityId'] = 'hanoi') {
  const q = encodeURIComponent(dishName);
  const shopeeCitySlug =
    cityId === 'hcm'
      ? 'ho-chi-minh'
      : cityId === 'danang'
      ? 'da-nang'
      : 'ha-noi';
  return {
    shopeefood: `https://shopeefood.vn/${shopeeCitySlug}/danh-sach-dia-diem-giao-tan-noi?q=${q}`,
    grabfood: `https://food.grab.com/vn/vi/restaurants?search=${q}`,
  };
}

export function formatVND(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

export function getMealSlotLabel(slot: MealSlot): string {
  return MEAL_SLOT_OPTIONS.find((m) => m.id === slot)?.shortLabel ?? 'Trưa';
}

export function getBudgetLabel(budget: BudgetTier): string {
  return BUDGET_OPTIONS.find((b) => b.id === budget)?.label ?? 'Thường ngày 40–85k';
}

function parseClockMinutes(clock: string): number {
  const [hStr, mStr] = clock.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 12 * 60;
  return h * 60 + m;
}

/**
 * Checks whether a spot is currently open at `clockText` (e.g. "23:30" or "11:45").
 * Handles 24/7 ("24:00") and cross-midnight closing hours (e.g. "01:00", "02:30").
 */
export function isSpotOpenNow(
  openUntil: string,
  clockText: string,
  openFrom = '06:30'
): boolean {
  if (!openUntil || openUntil === '24:00' || openUntil === '00:00') {
    return true;
  }

  const nowMin = parseClockMinutes(clockText);
  const startMin = parseClockMinutes(openFrom);
  const endMin = parseClockMinutes(openUntil);

  // Normal same-day window, e.g. 06:30 -> 22:00
  if (endMin > startMin) {
    return nowMin >= startMin && nowMin < endMin;
  }

  // Cross-midnight window, e.g. 06:30 -> 02:30 (open until 02:30 next day)
  return nowMin >= startMin || nowMin < endMin;
}

