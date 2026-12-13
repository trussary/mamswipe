import { NextRequest, NextResponse } from 'next/server';
import {
  createMerchantCampaign,
  listMerchantCampaigns,
  updateMerchantCampaignStatus,
} from '@/lib/room-store';

export async function GET() {
  return NextResponse.json({ merchants: listMerchantCampaigns() });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      merchantName?: string;
      dishTitle?: string;
      district?: string;
      city?: string;
      phone?: string;
      promoPrice?: number;
      originalPrice?: number;
      radiusMeters?: number;
      status?: 'active' | 'paused' | 'pending';
    };

    if (!body.merchantName?.trim()) {
      return NextResponse.json(
        { error: 'Thiếu tên quán đối tác' },
        { status: 400 }
      );
    }

    const campaign = createMerchantCampaign({
      merchantName: body.merchantName,
      dishTitle: body.dishTitle || 'Combo Đặc Biệt Giờ Trưa',
      district: body.district || 'Hoàn Kiếm',
      city: body.city || 'Hà Nội',
      phone: body.phone,
      promoPrice: body.promoPrice,
      originalPrice: body.originalPrice,
      radiusMeters: body.radiusMeters,
      status: body.status || 'active',
    });

    return NextResponse.json(
      { merchant: campaign, merchants: listMerchantCampaigns() },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Không thể tạo chiến dịch quán' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: 'active' | 'paused' | 'pending';
    };

    if (!body.id || !body.status) {
      return NextResponse.json(
        { error: 'Thiếu id hoặc status' },
        { status: 400 }
      );
    }

    const updated = updateMerchantCampaignStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json(
        { error: 'Không tìm thấy quán đối tác' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      merchant: updated,
      merchants: listMerchantCampaigns(),
    });
  } catch {
    return NextResponse.json(
      { error: 'Không thể cập nhật trạng thái quán' },
      { status: 400 }
    );
  }
}
