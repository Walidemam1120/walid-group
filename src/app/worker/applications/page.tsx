import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { q } from '@/lib/db';
import { govLabel, statusLabel } from '@/lib/constants';
import { timeAgo } from '@/lib/format';
import { EmptyState, PageTitle } from '@/components/ui';
import { Icon } from '@/components/icon';
import { withdrawApplication } from '@/actions/worker';

export const dynamic = 'force-dynamic';

export default async function ApplicationsPage() {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('worker');

  const rows = await q<{
    id: string; status: string; created_at: string; job_id: string; title: string; governorate: string;
    contact_phone: string; company_name: string | null; employer_name: string | null;
  }>(
    `SELECT a.id, a.status, a.created_at, j.id AS job_id, j.title, j.governorate, j.contact_phone,
            ep.company_name, u.name AS employer_name
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
      WHERE a.worker_id = $1
      ORDER BY a.created_at DESC`,
    [user.id],
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('كل الوظائف اللي قدمت عليها وحالتها.', 'Every job you applied to and its status.')}>
        {T('طلباتي', 'My applications')}
      </PageTitle>

      {rows.length === 0 ? (
        <EmptyState
          icon="📨"
          title={T('لسه مبعتتش طلبات', 'No applications yet')}
          hint={T('اختار وظيفة مناسبة وقدّم بضغطة واحدة.', 'Pick a suitable job and apply in one tap.')}
          action={<Link href="/jobs" className="btn-secondary">{T('شوف الوظائف', 'Browse jobs')}</Link>}
        />
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="card p-4">
              <Link href={`/jobs/${r.job_id}`} className="text-lg font-bold text-ink-900">{r.title}</Link>
              <p className="mt-1 text-sm text-ink-500">
                {r.company_name || r.employer_name} · {govLabel(r.governorate, lang)} · {timeAgo(r.created_at, lang)}
              </p>
              <p className="mt-2 text-sm font-bold text-ink-900">{statusLabel(r.status, lang)}</p>
              {r.status === 'accepted' ? (
                <a href={`tel:${r.contact_phone}`} className="btn-primary mt-3 w-full btn-sm" dir="ltr"><Icon name="phone" className="h-4 w-4" /> {displayPhone(r.contact_phone)}</a>
              ) : null}
              {r.status === 'pending' ? (
                <form action={withdrawApplication} className="mt-3">
                  <input type="hidden" name="application_id" value={r.id} />
                  <button className="btn-secondary w-full btn-sm">{T('سحب الطلب', 'Withdraw')}</button>
                </form>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
