import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam-pro',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MămSwipe (ĂnGìNay) — Lướt Chốt Món Theo Thời Tiết & Khẩu Vị Trong 20 Giây',
  description:
    'Hết cảnh 11h30 hỏi nhau hôm nay ăn gì. Lướt dọc chọn món chuẩn thời tiết thực tế, học khẩu vị ngầm, rủ đồng bọn chốt kèo 30s và chia bill VietQR.',
  applicationName: 'MămSwipe',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MămSwipe',
  },
  openGraph: {
    title: 'MămSwipe (ĂnGìNay) — Lướt Chốt Món Trong 20 Giây',
    description:
      'Gợi ý món ăn Việt theo thời tiết thực tế, khung giờ, ngân sách & gu cá nhân. Rủ nhóm chốt kèo 30s và chia bill VietQR tức thì.',
    locale: 'vi_VN',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#0B0C0E',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="font-sans antialiased selection:bg-[#EA580C] selection:text-white">
        {children}
      </body>
    </html>
  );
}
