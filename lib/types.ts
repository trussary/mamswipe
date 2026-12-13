export type WeatherCondition = 'rain_cold' | 'hot_sunny' | 'cool_breeze' | 'rain_warm';

export type MealSlot = 'morning' | 'lunch' | 'afternoon' | 'dinner' | 'latenight';

export type BudgetTier = 'low' | 'mid' | 'high';

export type CompanionType = 'solo' | 'couple' | 'group';

export type MoodType = 'all' | 'healthy' | 'warm' | 'spicy' | 'nhau';

export type DiningMode = 'all' | 'dinein' | 'delivery' | 'cook';

export type DiningStyle = 'all' | 'quick' | 'hotpot_bbq' | 'feast';

export type DishDiningStyle = Exclude<DiningStyle, 'all'>;

export type DishRegion = 'bac' | 'trung' | 'nam' | 'fusion';

export type TasteDimension =
  | 'hot_soup'
  | 'dry_rice'
  | 'spicy_bold'
  | 'fresh_light'
  | 'group_grill'
  | 'sweet_snack';

export type AllergenId =
  | 'mam_tom'
  | 'seafood'
  | 'spicy'
  | 'offal'
  | 'high_carb'
  | 'peanut';

export interface DishSpot {
  name: string;
  addressHint: string;
  distMeters: number;
  rating: number;
  openFrom?: string; // HH:MM, defaults to "06:30"
  openUntil: string; // HH:MM, supports cross-midnight e.g. "02:30" or "24:00"
  note: string;
  latOffset: number;
  lngOffset: number;
  source?: 'curated' | 'goong' | 'google' | 'osm';
  lat?: number;
  lng?: number;
}

export interface QuickRecipe {
  minutes: number;
  ingredients: string[];
  steps: [string, string, string];
}

export type GallerySlideRole = 'overview' | 'hero' | 'highlight' | 'side';

export interface DishGallerySlide {
  url: string;
  caption: string;
  role: GallerySlideRole;
}

export interface Dish {
  id: string;
  name: string;
  shortName: string;
  region: DishRegion;
  price: number;
  originalPrice?: string;
  priceText: string;
  prepMinutes: number;
  calories: string;
  categoryBadge: string;
  hook: string;
  image: string;
  videoUrl?: string;
  fallbackGradient: string;
  temp: 'hot' | 'cool';
  broth: 'soup' | 'dry';
  spicy: 0 | 1 | 2 | 3;
  heavy: 1 | 2 | 3;
  priceTier: BudgetTier;
  mealSlots: MealSlot[];
  weathers: WeatherCondition[];
  groupFit: CompanionType[];
  modes: Array<'dinein' | 'delivery' | 'cook'>;
  moods: Array<Exclude<MoodType, 'all'>>;
  tasteTags: TasteDimension[];
  allergens: AllergenId[];
  isHomeCook?: boolean;
  isSponsored?: boolean;
  sponsorTag?: string;
  diningStyle?: DishDiningStyle;
  sampleMenu?: string[];
  gallery?: DishGallerySlide[];
  cookRecipe15m: QuickRecipe;
  spots: DishSpot[];
}

export interface RankedDish extends Dish {
  computedScore: number;
  matchPercent: number;
  matchReasons: string[];
  nearestDistanceMeters: number;
  hasOpenSpotNow: boolean;
  personalEloScore?: number; // 0.0 - 10.0 from Beli-style pairwise check-in
}

export interface LiveWeather {
  temp: number;
  apparentTemp: number;
  weatherCode: number;
  precipitation: number;
  condition: WeatherCondition;
  label: string;
  shortLabel: string;
  source: 'open-meteo' | 'fallback' | 'preset';
  updatedAt: string;
}

export interface UserLocation {
  lat: number;
  lng: number;
  cityId: 'hanoi' | 'hcm' | 'danang' | 'gps';
  cityName: string;
  districtName: string;
  source: 'gps' | 'city-selector' | 'preset';
}

export interface AppContextState {
  weather: LiveWeather;
  location: UserLocation;
  mealSlot: MealSlot;
  clockText: string;
  isWeekend: boolean;
  budget: BudgetTier;
  companion: CompanionType;
  mood: MoodType;
  mode: DiningMode;
  diningStyle: DiningStyle;
  openNowStrict: boolean;
  activePresetId: string | null;
}

export interface CooldownEntry {
  dishId: string;
  dishName: string;
  categoryTag: TasteDimension;
  expiresAt: number;
  reason: 'eaten' | 'hidden_3d';
}

export interface TasteLogEntry {
  id: string;
  text: string;
  type: 'boost' | 'skip' | 'context' | 'cooldown';
  timestamp: number;
}

export interface PersonalFoodRankEntry {
  dishId: string;
  dishName: string;
  spotName: string;
  elo: number; // centered around 1500
  comparisons: number;
  note: string;
  lastEatenAt: number;
}

export interface TasteProfileState {
  vectors: Record<TasteDimension, number>;
  slotBonuses: Partial<Record<MealSlot, Partial<Record<TasteDimension, number>>>>;
  cooldowns: CooldownEntry[];
  blockedAllergens: AllergenId[];
  blockedDishIds: string[];
  likedDishIds: string[];
  recentMealsCount: number;
  foodResume: PersonalFoodRankEntry[];
}

export interface GroupVoteRecord {
  dishId: string;
  voterName: string;
  voteType: 'like' | 'skip';
  createdAt: string;
}

export interface GroupRoom {
  code: string;
  title: string;
  contextSummary: string;
  weatherLabel: string;
  budgetLabel: string;
  cityLabel: string;
  dishIds: string[];
  createdBy: string;
  status: 'open' | 'decided';
  blindMode: boolean;
  winnerDishId: string | null;
  decidedByWheel?: boolean;
  createdAt: string;
  votes: GroupVoteRecord[];
  storageMode: 'supabase' | 'memory';
}

export interface TasteCompatibilityMatch {
  otherName: string;
  percent: number;
  sharedDishes: string[];
  headline: string;
}

export interface PayerProfile {
  bankId: string;
  accountNo: string;
  accountName: string;
}

export interface BillExtraPerson {
  id: string;
  name: string;
  extraAmount: number;
  note: string;
}
