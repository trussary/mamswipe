import { NextRequest, NextResponse } from 'next/server';
import { deleteGroupRoom, getGroupRoom } from '@/lib/room-store';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = await getGroupRoom(code);

  if (!room) {
    return NextResponse.json(
      { error: 'Phòng không tồn tại hoặc đã hết hạn' },
      { status: 404 }
    );
  }

  return NextResponse.json({ room });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const deleted = await deleteGroupRoom(code);
  return NextResponse.json({ ok: true, deleted });
}
