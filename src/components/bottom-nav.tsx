import Link from 'next/link';
import { Icon } from './icon';
import { getLang, tr } from '@/lib/i18n';
import type { SessionUser } from '@/lib/auth';

export async function BottomNav({ user, active }: { user: SessionUser | null; active: string }) {
  const lang = await getLang();
  const T = tr(lang);

  const items =
    user?.role === 'admin'
      ? [
          { href: '/admin', icon: 'chart', ar: 'لوحة التحكم', en: 'Dashboard', key: 'admin' },
          { href: '/admin/users', icon: 'users', ar: 'المستخدمون', en: 'Users', key: 'users' },
          { href: '/admin/requests', icon: 'card', ar: 'الاشتراكات', en: 'Payments', key: 'requests' },
          { href: '/admin/settings', icon: 'settings', ar: 'الإعدادات', en: 'Settings', key: 'settings' },
        ]
      : user?.role === 'employer'
        ? [
            { href: '/jobs', icon: 'jobs', ar: 'الوظائف', en: 'Jobs', key: 'jobs' },
            { href: '/employer', icon: 'building', ar: 'شركتي', en: 'Company', key: 'employer' },
            { href: '/employer/jobs', icon: 'mail', ar: 'وظائفي', en: 'My jobs', key: 'myjobs' },
            { href: '/messages', icon: 'chat', ar: 'الرسائل', en: 'Messages', key: 'messages' },
            { href: '/employer/subscription', icon: 'card', ar: 'اشتراكي', en: 'Plan', key: 'subscription' },
          ]
        : user?.role === 'worker'
          ? [
              { href: '/jobs', icon: 'jobs', ar: 'الوظائف', en: 'Jobs', key: 'jobs' },
              { href: '/worker', icon: 'home', ar: 'رئيسيتي', en: 'Home', key: 'worker' },
              { href: '/worker/applications', icon: 'mail', ar: 'طلباتي', en: 'Applications', key: 'applications' },
              { href: '/messages', icon: 'chat', ar: 'الرسائل', en: 'Messages', key: 'messages' },
              { href: '/worker/profile', icon: 'user', ar: 'ملفي', en: 'Profile', key: 'profile' },
            ]
          : [
              { href: '/jobs', icon: 'jobs', ar: 'الوظائف', en: 'Jobs', key: 'jobs' },
              { href: '/login', icon: 'user', ar: 'دخول', en: 'Sign in', key: 'login' },
              { href: '/web/signup?role=worker', icon: 'plus', ar: 'حساب ويب', en: 'Web account', key: 'worker-signup' },
              { href: '/pi/signup?role=worker', icon: 'chat', ar: 'حساب باي', en: 'Pi account', key: 'pi-signup' },
            ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-black/5 bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-xl items-stretch justify-between px-2">
        {items.map((it) => {
          const on = active === it.key;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${on ? 'text-brand-700' : 'text-ink-500'}`}
            >
              <Icon name={it.icon} className={`h-6 w-6 ${on ? '' : 'opacity-60'}`} />
              {T(it.ar, it.en)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
