import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { govLabel } from '@/lib/constants';
import { money, timeAgo } from '@/lib/format';
import { Chip, EmptyState, PageTitle } from '@/components/ui';
import { removeJob } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminJobsPage() {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const jobs = await q<{
    id: string; title: string; governorate: string; pay_amount: number; status: string; created_at: string;
    company_name: string | null; employer_name: string | null; applicants: string;
  }>(
    `SELECT j.id, j.title, j.governorate, j.pay_amount, j.status, j.created_at,
            ep.company_name, u.name AS employer_name, count(a.id)::text AS applicants
       FROM jobs j JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
       LEFT JOIN applications a ON a.job_id = j.id
      WHERE j.status <> 'removed'
      GROUP BY j.id, ep.company_name, u.name
      ORDER BY j.created_at DESC LIMIT 100`,
  );

  return (
    <div className="space-y-4">
      <PageTitle>{T('الوظائف', 'Jobs')}</PageTitle>
      {jobs.length === 0 ? (
        <EmptyState icon="📋" title={T('مفيش وظائف', 'No jobs')} />
      ) : (
        <div className="space-y-2">
          {jobs.map((j) => (
            <div key={j.id} className="card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/jobs/${j.id}`} className="truncate font-bold text-ink-900">{j.title}</Link>
                  <p className="text-xs text-ink-500">{j.company_name || j.employer_name} · {govLabel(j.governorate, lang)} · {money(j.pay_amount, lang)}</p>
                  <p className="text-xs text-ink-300">{timeAgo(j.created_at, lang)} · {Number(j.applicants)} {T('متقدم', 'applicants')}</p>
                </div>
                <Chip tone={j.status === 'open' ? 'brand' : 'muted'}>{j.status === 'open' ? T('مفتوحة', 'Open') : T('مقفولة', 'Closed')}</Chip>
              </div>
              <form action={removeJob} className="mt-2">
                <input type="hidden" name="job_id" value={j.id} />
                <button className="btn-danger btn-sm w-full">{T('حذف الوظيفة', 'Remove job')}</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
