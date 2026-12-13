import { RoomVoteClient } from '@/components/feed/RoomVoteClient';
import { createGroupRoom, getGroupRoom, normalizeRoomCode } from '@/lib/room-store';

export const dynamic = 'force-dynamic';

export default async function GroupRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode) || 'MAM868';

  let room = await getGroupRoom(code);
  if (!room) {
    // Graceful serverless fallback so any shared room link opens cleanly even after cold starts
    room = await createGroupRoom({
      preferredCode: code,
      title: `Chốt kèo nhóm #${code}`,
      contextSummary: '8 món ngon đã chọn sẵn theo thời tiết & ngân sách',
    });
  }

  return <RoomVoteClient initialRoom={room} />;
}
