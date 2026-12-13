import type { Metadata } from 'next';
import { AdminPortalClient } from '@/components/admin/AdminPortalClient';
import { getAdminOverview } from '@/lib/room-store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản Trị & Pitch Studio — MămSwipe (ĂnGìNay)',
  description:
    'Cổng quản trị thuật toán ngữ cảnh, đối tác quán ăn tài trợ 299k/tháng, kho 48 món và theo dõi phòng chốt kèo nhóm trực tiếp.',
};

export default function AdminPage() {
  const initialOverview = getAdminOverview();
  return <AdminPortalClient initialOverview={initialOverview} />;
}
