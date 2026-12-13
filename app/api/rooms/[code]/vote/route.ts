import { NextRequest, NextResponse } from 'next/server';
import {
  castRoomVote,
  decideRoomWinner,
  setRoomBlindMode,
  simulateTeammateVotes,
} from '@/lib/room-store';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as {
      action?: 'vote' | 'simulate' | 'decide' | 'toggle_blind';
      dishId?: string;
      voterName?: string;
      voteType?: 'like' | 'skip';
      winnerDishId?: string;
      decidedByWheel?: boolean;
      blindMode?: boolean;
      fallbackDishIds?: string[];
      fallbackContextSummary?: string;
    };

    if (body.action === 'simulate') {
      const room = await simulateTeammateVotes({
        code,
        fallbackDishIds: body.fallbackDishIds,
      });
      return NextResponse.json({ room });
    }

    if (body.action === 'decide' && body.winnerDishId) {
      const room = await decideRoomWinner({
        code,
        winnerDishId: body.winnerDishId,
        decidedByWheel: body.decidedByWheel,
        fallbackDishIds: body.fallbackDishIds,
      });
      return NextResponse.json({ room });
    }

    if (body.action === 'toggle_blind') {
      const room = await setRoomBlindMode({
        code,
        blindMode: Boolean(body.blindMode),
        fallbackDishIds: body.fallbackDishIds,
      });
      return NextResponse.json({ room });
    }

    if (!body.dishId || !body.voteType) {
      return NextResponse.json(
        { error: 'Thiếu dishId hoặc voteType' },
        { status: 400 }
      );
    }

    const room = await castRoomVote({
      code,
      dishId: body.dishId,
      voterName: body.voterName || 'Đồng nghiệp',
      voteType: body.voteType === 'skip' ? 'skip' : 'like',
      fallbackDishIds: body.fallbackDishIds,
      fallbackContextSummary: body.fallbackContextSummary,
    });

    return NextResponse.json({ room });
  } catch {
    return NextResponse.json(
      { error: 'Không thể ghi nhận lượt vote' },
      { status: 400 }
    );
  }
}
