import { NextRequest, NextResponse } from 'next/server';
import { findNearbySpotsForDish } from '@/lib/places-service';

export async function GET(request: NextRequest) {
  const dishId = request.nextUrl.searchParams.get('dishId') || '';
  const lat = Number(request.nextUrl.searchParams.get('lat') || '21.0285');
  const lng = Number(request.nextUrl.searchParams.get('lng') || '105.8542');
  const city = request.nextUrl.searchParams.get('city') || '';

  if (!dishId) {
    return NextResponse.json({ error: 'Thiếu dishId' }, { status: 400 });
  }

  const result = await findNearbySpotsForDish({
    dishId,
    lat: Number.isFinite(lat) ? lat : 21.0285,
    lng: Number.isFinite(lng) ? lng : 105.8542,
    city,
  });

  return NextResponse.json(result);
}
