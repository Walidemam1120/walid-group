import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { postingGate } from '@/lib/data';
import { dateShort, daysLeft, timeAgo } from '@/lib/format';
import { statusLabel } from '@/lib/constants';
import { Chip, EmptyState, Notice, PageTitle } from '@/components/ui';
import { Icon } from '@/components/icon';

export const dynamic = 'force-dynamic';

export default async function EmployerHome() {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const gate = await postingGate(user.id);
  const company = await one<{ company_name: string | null; logo: string | null; rating_avg: string; rating_count: number }>(
    `SELECT company_name, logo, rating_avg::text, rating_count FROM employer_profiles WHERE user_id = $1`,
    [user.id],
  );
  const pending = await q<{ id: string; title: string; worker_name: string | null; created_at: string }>(
    `SELECT a.id, j.title, w.name AS worker_name, a.created_at
       FROM applications a JOIN jobs j ON j.id = a.job_id JOIN users w ON w.id = a.worker_id
      WHERE j.employer_id = $1 AND a.status = 'pending'
      ORDER BY a.created_at DESC LIMIT 5`,
    [user.id],
  );
  const myJobs = await q<{ id: string; title: string; status: string; applicants: string }>(
    `SELECT j.id, j.title, j.status, count(a.id)::text AS applicants
       FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
      WHERE j.employer_id = $1 AND j.status <> 'removed'
      GROUP BY j.id ORDER BY j.created_at DESC LIMIT 5`,
    [user.id],
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={`${company?.company_name || user.name || ''}`}>{T('شركتي', 'My company')}</PageTitle>

      <div className={`card p-4 ${gate.allowed ? '' : 'border-accent-300'}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-ink-900">{T('الاشتراك', 'Subscription')}</p>
          {gate.sub ? (
            <Chip tone={daysLeft(gate.sub.ends_at) <= 5 ? 'danger' : 'brand'}>
              {T(`باقي ${Math.max(daysLeft(gate.sub.ends_at), 0)} يوم`, `${Math.max(daysLeft(gate.sub.ends_at), 0)} days left`)}
            </Chip>
          ) : (
            <Chip tone="danger">{T('مفيش اشتراك', 'No subscription')}</Chip>
          )}
        </div>
        {gate.sub ? (
          <>
            <p className="mt-2 text-sm text-ink-700">
              {lang === 'ar' ? gate.sub.name_ar : gate.sub.name_en} · {T('ينتهي', 'ends')} {dateShort(gate.sub.ends_at, lang)}
            </p>
            <p className="mt-1 text-sm text-ink-500">
              {T(
                `وظائف مفتوحة ${gate.openJobs} من ${gate.sub.max_active_jobs}`,
                `${gate.openJobs} of ${gate.sub.max_active_jobs} job posts used`,
              )}
              {gate.sub.can_browse_workers ? T(' · تقدر تشوف ملفات العمال', ' · worker profiles unlocked') : T(' · ملفات العمال مقفولة', ' · worker profiles locked')}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm leading-6 text-ink-700">
            {T('محتاج باقة علشان تنشر وظائف وتشوف أرقام العمال.', 'You need a plan to post jobs and see worker contacts.')}
          </p>
        )}
        <Link href="/employer/subscription" className="btn-secondary mt-3 w-full btn-sm">
          {gate.allowed ? T('إدارة الاشتراك', 'Manage plan') : T('اختار باقة', 'Choose a plan')}
        </Link>
      </div>

      {!gate.allowed ? (
        <Notice tone="warn">
          {gate.reason === 'limit'
            ? T('وصلت لحد الوظائف المفتوحة في باقتك. اقفل وظيفة أو رقّي الباقة.', 'You reached your plan limit for open jobs. Close a job or upgrade.')
            : T('نشر الوظائف متوقف لحد ما الاشتراك يتفعل.', 'Posting is paused until your subscription is active.')}
        </Notice>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Link href="/employer/jobs/new" className="btn-primary"><Icon name="plus" className="h-5 w-5" /> {T('انشر وظيفة', 'Post a job')}</Link>
        <Link href="/employer/workers" className="btn-secondary"><Icon name="search" className="h-5 w-5" /> {T('دوّر على عمال', 'Find workers')}</Link>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-ink-900">{T('طلبات جديدة', 'New applications')}</h2>
        {pending.length === 0 ? (
          <EmptyState icon="📨" title={T('مفيش طلبات جديدة', 'No new applications')} hint={T('لما حد يقدم على وظيفة من وظائفك هيظهر هنا.', 'Applications to your jobs show up here.')} />
        ) : (
          <div className="card divide-y divide-black/5">
            {pending.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink-900">{p.worker_name || T('عامل', 'Worker')}</p>
                  <p className="truncate text-xs text-ink-500">{p.title} · {timeAgo(p.created_at, lang)}</p>
                </div>
                <span className="shrink-0 text-xs font-bold text-accent-700">{statusLabel('pending', lang)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-900">{T('وظائفي', 'My jobs')}</h2>
          <Link href="/employer/jobs" className="text-sm font-semibold text-brand-700">{T('الكل', 'All')}</Link>
        </div>
        {myJobs.length === 0 ? (
          <EmptyState icon="📋" title={T('لسه منشرتش وظيفة', 'No jobs posted yet')} hint={T('انشر أول وظيفة وهتلاقي متقدمين.', 'Post your first job and applicants will come.')} action={<Link href="/employer/jobs/new" className="btn-secondary">{T('انشر وظيفة', 'Post a job')}</Link>} />
        ) : (
          <div className="card divide-y divide-black/5">
            {myJobs.map((j) => (
              <Link key={j.id} href={`/employer/jobs/${j.id}`} className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="truncate text-sm font-semibold text-ink-900">{j.title}</span>
                <span className="shrink-0 text-xs text-ink-500">
                  {Number(j.applicants)} {T('متقدم', 'applicants')} · {j.status === 'open' ? T('مفتوحة', 'open') : T('مقفولة', 'closed')}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
