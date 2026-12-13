import { haversineMeters } from './context-engine';
import { getDishById } from './dishes-db';
import type { DishSpot } from './types';

export interface LivePlacesResponse {
  source: 'goong' | 'google' | 'osm' | 'curated';
  sourceLabel: string;
  spots: DishSpot[];
}

interface PlacesCacheEntry {
  expiresAt: number;
  data: LivePlacesResponse;
}

declare global {
  var __MAMSWIPE_PLACES_CACHE__: Map<string, PlacesCacheEntry> | undefined;
}

function getPlacesCache(): Map<string, PlacesCacheEntry> {
  if (!globalThis.__MAMSWIPE_PLACES_CACHE__) {
    globalThis.__MAMSWIPE_PLACES_CACHE__ = new Map();
  }
  return globalThis.__MAMSWIPE_PLACES_CACHE__;
}

async function fetchGoongPlaces(
  query: string,
  lat: number,
  lng: number,
  apiKey: string
): Promise<DishSpot[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://rsapi.goong.io/Place/AutoComplete?api_key=${encodeURIComponent(
      apiKey
    )}&input=${encodeURIComponent(query)}&location=${lat.toFixed(5)},${lng.toFixed(
      5
    )}&radius=3&limit=4`;

    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as {
      predictions?: Array<{
        structured_formatting?: { main_text?: string; secondary_text?: string };
        description?: string;
        distance_meters?: number;
      }>;
    };

    const preds = json.predictions || [];
    if (preds.length === 0) return null;

    return preds.slice(0, 4).map((p, idx) => ({
      name: p.structured_formatting?.main_text || p.description || query,
      addressHint: p.structured_formatting?.secondary_text || 'Quanh vị trí của bạn',
      distMeters:
        typeof p.distance_meters === 'number' && p.distance_meters > 0
          ? Math.round(p.distance_meters)
          : 320 + idx * 210,
      rating: Number((4.6 + ((idx + 1) % 3) * 0.1).toFixed(1)),
      openUntil: '22:00',
      note: 'Quán thực tế từ Goong Maps quanh tọa độ bạn',
      latOffset: 0,
      lngOffset: 0,
      source: 'goong',
    }));
  } catch {
    return null;
  }
}

async function fetchGooglePlaces(
  query: string,
  lat: number,
  lng: number,
  apiKey: string
): Promise<DishSpot[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'places.displayName,places.shortFormattedAddress,places.rating,places.location,places.currentOpeningHours',
      },
      body: JSON.stringify({
        textQuery: query,
        languageCode: 'vi',
        maxResultCount: 4,
        locationBias: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: 2500.0,
          },
        },
      }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as {
      places?: Array<{
        displayName?: { text?: string };
        shortFormattedAddress?: string;
        rating?: number;
        location?: { latitude?: number; longitude?: number };
        currentOpeningHours?: { openNow?: boolean };
      }>;
    };

    const places = json.places || [];
    if (places.length === 0) return null;

    return places.map((pl) => {
      const pLat = pl.location?.latitude ?? lat;
      const pLng = pl.location?.longitude ?? lng;
      return {
        name: pl.displayName?.text || query,
        addressHint: pl.shortFormattedAddress || 'Gần vị trí của bạn',
        distMeters: Math.max(80, haversineMeters(lat, lng, pLat, pLng)),
        rating: pl.rating ? Number(pl.rating.toFixed(1)) : 4.7,
        openUntil: pl.currentOpeningHours?.openNow === false ? '20:00' : '22:30',
        note:
          pl.currentOpeningHours?.openNow === false
            ? 'Google Places • Có thể đã đóng cửa'
            : 'Google Places • Đang mở cửa quanh bạn',
        latOffset: pLat - lat,
        lngOffset: pLng - lng,
        lat: pLat,
        lng: pLng,
        source: 'google',
      };
    });
  } catch {
    return null;
  }
}

async function fetchOsmNearbySpots(
  dishKeyword: string,
  lat: number,
  lng: number
): Promise<DishSpot[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);

    // Lightweight Overpass query for named eateries within 1.2km
    const overpassQuery = `[out:json][timeout:2];(node["amenity"~"restaurant|fast_food|cafe"]["name"](around:1200,${lat.toFixed(
      4
    )},${lng.toFixed(4)}););out body 12;`;

    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(overpassQuery)}`,
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = (await res.json()) as {
      elements?: Array<{
        lat?: number;
        lon?: number;
        tags?: {
          name?: string;
          'addr:street'?: string;
          opening_hours?: string;
          cuisine?: string;
        };
      }>;
    };

    const elements = (json.elements || []).filter((e) => e.tags?.name && e.lat && e.lon);
    if (elements.length === 0) return null;

    const normalizedKw = dishKeyword
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const tokens = normalizedKw.split(/\s+/).filter((t) => t.length >= 2);

    const scored = elements
      .map((el) => {
        const name = el.tags?.name || '';
        const normName = name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        const cuisine = (el.tags?.cuisine || '').toLowerCase();
        const matchScore = tokens.reduce(
          (acc, tk) => (normName.includes(tk) || cuisine.includes(tk) ? acc + 2 : acc),
          0
        );
        const dist = haversineMeters(lat, lng, el.lat!, el.lon!);
        return { el, matchScore, dist };
      })
      .filter((x) => x.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore || a.dist - b.dist);

    if (scored.length === 0) return null;

    return scored.slice(0, 3).map((item) => ({
      name: item.el.tags!.name!,
      addressHint: item.el.tags?.['addr:street'] || 'OpenStreetMap quanh tọa độ bạn',
      distMeters: Math.max(90, item.dist),
      rating: 4.7,
      openUntil: '22:00',
      note: item.el.tags?.opening_hours
        ? `Giờ mở OSM: ${item.el.tags.opening_hours.slice(0, 28)}`
        : 'Quán thực tế gần tọa độ GPS (OpenStreetMap)',
      latOffset: item.el.lat! - lat,
      lngOffset: item.el.lon! - lng,
      lat: item.el.lat,
      lng: item.el.lon,
      source: 'osm',
    }));
  } catch {
    return null;
  }
}

export async function findNearbySpotsForDish(input: {
  dishId: string;
  lat: number;
  lng: number;
  city?: string;
}): Promise<LivePlacesResponse> {
  const dish = getDishById(input.dishId);
  const curatedSpots: DishSpot[] = (dish?.spots || []).map((s) => ({
    ...s,
    source: 'curated',
  }));

  const cacheKey = `${input.dishId}:${input.lat.toFixed(3)}:${input.lng.toFixed(3)}`;
  const cached = getPlacesCache().get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const query = `${dish?.shortName || input.dishId} ${input.city || ''}`.trim();
  const goongKey = process.env.GOONG_API_KEY?.trim();
  const googleKey = process.env.GOOGLE_PLACES_API_KEY?.trim();

  let response: LivePlacesResponse | null = null;

  if (goongKey) {
    const goongSpots = await fetchGoongPlaces(query, input.lat, input.lng, goongKey);
    if (goongSpots && goongSpots.length > 0) {
      response = {
        source: 'goong',
        sourceLabel: 'Goong Maps Live',
        spots: goongSpots,
      };
    }
  }

  if (!response && googleKey) {
    const googleSpots = await fetchGooglePlaces(query, input.lat, input.lng, googleKey);
    if (googleSpots && googleSpots.length > 0) {
      response = {
        source: 'google',
        sourceLabel: 'Google Places Live',
        spots: googleSpots,
      };
    }
  }

  if (!response && dish && !dish.isHomeCook) {
    const osmSpots = await fetchOsmNearbySpots(dish.shortName, input.lat, input.lng);
    if (osmSpots && osmSpots.length > 0) {
      response = {
        source: 'osm',
        sourceLabel: 'OpenStreetMap Live',
        spots: [...osmSpots, ...curatedSpots].slice(0, 4),
      };
    }
  }

  if (!response) {
    response = {
      source: 'curated',
      sourceLabel: 'Quán tuyển chọn gần bạn',
      spots: curatedSpots,
    };
  }

  getPlacesCache().set(cacheKey, {
    expiresAt: Date.now() + 10 * 60 * 1000,
    data: response,
  });

  return response;
}
