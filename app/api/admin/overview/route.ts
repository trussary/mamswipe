import { NextResponse } from 'next/server';
import { getAdminOverview } from '@/lib/room-store';

export async function GET() {
  return NextResponse.json(getAdminOverview());
}
