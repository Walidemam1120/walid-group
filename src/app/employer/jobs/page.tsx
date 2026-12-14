import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { postingGate } from '@/lib/data';
import { govLabel } from '@/lib/constants';
import { money, timeAgo } from '@/lib/format';
import { EmptyState, Notice, PageTitle } from '@/components/ui';
import { Icon } from '@/components/icon';

export const dynamic = 'force-dynamic';

export default async function EmployerJobsPage() {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const gate = await postingGate(user.id);
  const jobs = await q<{
    id: string; title: string; governorate: string; pay_amount: number; pay_type: string; status: string;
    created_at: string; applicants: string; pending: string;
  }>(
    `SELECT j.id, j.title, j.governorate, j.pay_amount, j.pay_type, j.status, j.created_at,
            count(a.id)::text AS applicants,
            count(a.id) FILTER (WHERE a.status = 'pending')::text AS pending
       FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
      WHERE j.employer_id = $1 AND j.status <> 'removed'
      GROUP BY j.id ORDER BY j.created_at DESC`,
    [user.id],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <PageTitle>{T('وظائفي', 'My jobs')}</PageTitle>
      </div>

      {gate.allowed ? (
        <Link href="/employer/jobs/new" className="btn-primary w-full text-lg"><Icon name="plus" className="h-5 w-5" /> {T('وظيفة جديدة', 'New job')}</Link>
      ) : (
        <Notice tone="warn">
          {T('مش هتقدر تنشر وظيفة دلوقتي. ', 'You cannot post a job right now. ')}
          <Link href="/employer/subscription" className="font-bold underline">{T('شوف الاشتراك', 'See plans')}</Link>
        </Notice>
      )}

      {jobs.length === 0 ? (
        <EmptyState icon="📋" title={T('لسه منشرتش وظيفة', 'No jobs posted yet')} hint={T('أول وظيفة تنشرها هتظهر لكل الباحثين عن شغل.', 'Your first job appears to every worker browsing the app.')} />
      ) : (
        <div className="space-y-3">
          {jobs.map((j) => (
            <Link key={j.id} href={`/employer/jobs/${j.id}`} className="card block p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-ink-900">{j.title}</p>
                  <p className="mt-1 text-sm text-ink-500">{govLabel(j.governorate, lang)} · {money(j.pay_amount, lang)} · {timeAgo(j.created_at, lang)}</p>
                </div>
                <span className={`chip shrink-0 ${j.status === 'open' ? 'bg-brand-50 text-brand-700' : 'bg-black/5 text-ink-500'}`}>
                  {j.status === 'open' ? T('مفتوحة', 'Open') : T('مقفولة', 'Closed')}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-ink-700">
                {T(`${j.applicants} متقدم · ${j.pending} جديد`, `${j.applicants} applicants · ${j.pending} new`)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
