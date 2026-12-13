import { NextRequest, NextResponse } from 'next/server';
import { createGroupRoom, getGroupRoom } from '@/lib/room-store';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (!code) {
    return NextResponse.json(
      { error: 'Thiếu mã phòng (code)' },
      { status: 400 }
    );
  }

  const room = await getGroupRoom(code);
  if (!room) {
    return NextResponse.json(
      { error: 'Không tìm thấy phòng vote này' },
      { status: 404 }
    );
  }

  return NextResponse.json({ room });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      title?: string;
      contextSummary?: string;
      weatherLabel?: string;
      budgetLabel?: string;
      cityLabel?: string;
      dishIds?: string[];
      createdBy?: string;
      blindMode?: boolean;
    };

    const room = await createGroupRoom({
      title: body.title,
      contextSummary: body.contextSummary,
      weatherLabel: body.weatherLabel,
      budgetLabel: body.budgetLabel,
      cityLabel: body.cityLabel,
      dishIds: body.dishIds,
      createdBy: body.createdBy,
      blindMode: body.blindMode,
    });

    return NextResponse.json({ room }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Không thể tạo phòng chốt kèo' },
      { status: 400 }
    );
  }
}
