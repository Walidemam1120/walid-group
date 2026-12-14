import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { EmptyState, PageTitle } from '@/components/ui';
import { markNotificationsRead } from '@/actions/worker';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireUser();
  const rows = await q<{ id: string; body_ar: string; body_en: string; href: string | null; read: boolean; created_at: string }>(
    `SELECT id, body_ar, body_en, href, read, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [user.id],
  );

  return (
    <div className="space-y-4">
      <PageTitle>{T('التنبيهات', 'Notifications')}</PageTitle>

      {rows.length === 0 ? (
        <EmptyState icon="🔔" title={T('مفيش تنبيهات', 'No notifications')} hint={T('هنبلغك هنا لما حد يقدم على وظيفتك أو طلبك يتقبل.', 'You will hear here when someone applies or your request is accepted.')} />
      ) : (
        <>
          <form action={markNotificationsRead}>
            <button className="btn-secondary w-full btn-sm">{T('تحديد الكل كمقروء', 'Mark all as read')}</button>
          </form>
          <div className="card divide-y divide-black/5">
            {rows.map((n) => {
              const body = lang === 'ar' ? n.body_ar : n.body_en;
              const inner = (
                <div className={`px-4 py-3 ${n.read ? '' : 'bg-brand-50/50'}`}>
                  <p className="text-sm leading-6 text-ink-900">{body}</p>
                  <p className="mt-1 text-xs text-ink-300">{timeAgo(n.created_at, lang)}</p>
                </div>
              );
              return n.href ? <Link key={n.id} href={n.href} className="block">{inner}</Link> : <div key={n.id}>{inner}</div>;
            })}
          </div>
        </>
      )}
    </div>
  );
}
