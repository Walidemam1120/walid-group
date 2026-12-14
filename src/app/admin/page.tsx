import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { govLabel } from '@/lib/constants';
import { PageTitle } from '@/components/ui';
import { Icon } from '@/components/icon';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');

  const stats = await one<{
    users: string; workers: string; employers: string; open_jobs: string; subs: string; pending_requests: string; open_reports: string; applications: string;
  }>(
    `SELECT
       (SELECT count(*) FROM users)::text AS users,
       (SELECT count(*) FROM users WHERE role = 'worker')::text AS workers,
       (SELECT count(*) FROM users WHERE role = 'employer')::text AS employers,
       (SELECT count(*) FROM jobs WHERE status = 'open')::text AS open_jobs,
       (SELECT count(*) FROM subscriptions WHERE status = 'active' AND ends_at > now())::text AS subs,
       (SELECT count(*) FROM subscription_requests WHERE status = 'pending')::text AS pending_requests,
       (SELECT count(*) FROM reports WHERE status = 'open')::text AS open_reports,
       (SELECT count(*) FROM applications)::text AS applications`,
  );
  const byGov = await q<{ governorate: string | null; n: string }>(
    `SELECT governorate, count(*)::text AS n FROM users WHERE governorate IS NOT NULL GROUP BY governorate ORDER BY count(*) DESC LIMIT 6`,
  );

  const cards = [
    { label: T('المستخدمون', 'Users'), value: stats?.users, href: '/admin/users', icon: 'users' },
    { label: T('وظائف مفتوحة', 'Open jobs'), value: stats?.open_jobs, href: '/admin/jobs', icon: 'list' },
    { label: T('اشتراكات فعّالة', 'Active plans'), value: stats?.subs, href: '/admin/requests', icon: 'card' },
    { label: T('طلبات دفع', 'Payment requests'), value: stats?.pending_requests, href: '/admin/requests', icon: 'receipt' },
    { label: T('بلاغات مفتوحة', 'Open reports'), value: stats?.open_reports, href: '/admin/reports', icon: 'flag' },
    { label: T('طلبات تقديم', 'Applications'), value: stats?.applications, href: '/admin/jobs', icon: 'mail' },
  ];

  return (
    <div className="space-y-4">
      <PageTitle sub={T('إدارة الوليد جروب', 'Al Waleed Group admin')}>{T('لوحة التحكم', 'Dashboard')}</PageTitle>

      <div className="grid grid-cols-2 gap-2">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="card px-4 py-3">
            <Icon name={c.icon} className="h-6 w-6 text-brand-700" />
            <p className="mt-1 text-2xl font-black text-brand-700">{Number(c.value || 0)}</p>
            <p className="text-xs text-ink-500">{c.label}</p>
          </Link>
        ))}
      </div>

      <section className="card p-4">
        <h2 className="text-base font-bold text-ink-900">{T('المستخدمون حسب المحافظة', 'Users by governorate')}</h2>
        {byGov.length === 0 ? (
          <p className="mt-2 text-sm text-ink-500">{T('لسه مفيش مستخدمين.', 'No users yet.')}</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {byGov.map((g) => (
              <li key={g.governorate} className="flex items-center justify-between text-sm">
                <span className="text-ink-700">{govLabel(g.governorate, lang)}</span>
                <span className="font-bold text-ink-900">{Number(g.n)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/admin/categories" className="btn-secondary btn-sm">{T('الحرف', 'Categories')}</Link>
        <Link href="/admin/plans" className="btn-secondary btn-sm">{T('الباقات', 'Plans')}</Link>
        <Link href="/admin/settings" className="btn-secondary btn-sm">{T('إعدادات الدفع', 'Payment settings')}</Link>
        <Link href="/admin/reports" className="btn-secondary btn-sm">{T('البلاغات', 'Reports')}</Link>
      </div>
    </div>
  );
}
