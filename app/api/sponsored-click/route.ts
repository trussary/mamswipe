import { NextRequest, NextResponse } from 'next/server';
import { recordSponsoredClick } from '@/lib/room-store';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      dishId?: string;
      merchantName?: string;
      actionType?: string;
      cityLabel?: string;
    };

    const result = await recordSponsoredClick({
      dishId: body.dishId || 'merchant-lead',
      merchantName: body.merchantName || 'Quán đối tác',
      actionType: body.actionType || 'click',
      cityLabel: body.cityLabel,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
