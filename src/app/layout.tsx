import type { Metadata, Viewport } from 'next';
import './globals.css';
import { getLang, dirOf } from '@/lib/i18n';
import { getSession } from '@/lib/auth';
import { Header } from '@/components/header';
import { BottomNav } from '@/components/bottom-nav';
import { APP_NAME_AR } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'الوليد جروب — وظائف وعمالة',
  description: 'سوق عمل مصري يربط أصحاب العمل بالعمال وأصحاب الحرف في كل المحافظات.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f7359',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const user = await getSession();
  return (
    <html lang={lang} dir={dirOf(lang)}>
      <body className="min-h-screen">
        <Header path="/" />
        <main className="mx-auto max-w-xl px-4 pb-28 pt-4">{children}</main>
        <BottomNav user={user} active="" />
      </body>
    </html>
  );
}
