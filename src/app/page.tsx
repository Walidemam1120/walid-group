import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { getSession } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { APP_NAME_AR, APP_NAME_EN } from '@/lib/constants';
import { EmptyState } from '@/components/ui';
import { Icon } from '@/components/icon';
import { JobCard, type JobRow } from '@/components/job-card';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const lang = await getLang();
  const T = tr(lang);
  const user = await getSession();

  const jobs = await q<JobRow>(
    `SELECT j.id, j.title, j.category, j.governorate, j.area, j.pay_amount, j.pay_type, j.workers_needed, j.created_at,
            c.name_ar AS category_ar, c.name_en AS category_en,
            ep.company_name, u.name AS employer_name
       FROM jobs j
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
       LEFT JOIN categories c ON c.slug = j.category
      WHERE j.status = 'open'
      ORDER BY j.created_at DESC
      LIMIT 3`,
  );
  const counts = await one<{ open_jobs: string; employers: string; workers: string }>(
    `SELECT
       (SELECT count(*) FROM jobs WHERE status = 'open')::text AS open_jobs,
       (SELECT count(*) FROM users WHERE role = 'employer')::text AS employers,
       (SELECT count(*) FROM users WHERE role = 'worker')::text AS workers`,
  );

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden">
        <div className="bg-brand-700 px-5 py-6 text-white">
          <h1 className="text-2xl font-black leading-8">
            {T('شغل لكل واحد، وعمالة لكل شغل', 'Work for everyone, workers for every job')}
          </h1>
          <p className="mt-2 text-sm leading-6 text-brand-100">
            {T(
              `${APP_NAME_AR} بيوصّل أصحاب العمل بالعمال وأصحاب الحرف في كل محافظات مصر.`,
              `${APP_NAME_EN} connects employers with workers and tradespeople across all of Egypt.`,
            )}
          </p>
        </div>
        <div className="grid gap-3 p-4">
          {user?.role === 'worker' ? (
            <Link href="/jobs" className="btn-primary text-xl"><Icon name="search" className="h-6 w-6" /> {T('دوّر على شغل', 'Find work')}</Link>
          ) : user?.role === 'employer' ? (
            <Link href="/employer/jobs/new" className="btn-primary text-xl"><Icon name="plus" className="h-6 w-6" /> {T('انشر وظيفة', 'Post a job')}</Link>
          ) : user?.role === 'admin' ? (
            <Link href="/admin" className="btn-primary text-xl"><Icon name="chart" className="h-6 w-6" /> {T('لوحة التحكم', 'Dashboard')}</Link>
          ) : (
            <>
              <Link href="/web/signup?role=worker" className="btn-primary text-xl"><Icon name="user" className="h-6 w-6" /> {T('أنا بدوّر على شغل', 'I am looking for work')}</Link>
              <Link href="/web/signup?role=employer" className="btn-secondary text-xl"><Icon name="building" className="h-6 w-6" /> {T('أنا محتاج عمالة', 'I need workers')}</Link>
              <Link href="/pi/login" className="btn-ghost text-sm">π {T('دخول بحساب الباي', 'Sign in with Pi')}</Link>
            </>
          )}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2 text-center">
        <div className="card px-2 py-3">
          <p className="text-2xl font-black text-brand-700">{Number(counts?.open_jobs || 0)}</p>
          <p className="text-xs text-ink-500">{T('وظيفة متاحة', 'open jobs')}</p>
        </div>
        <div className="card px-2 py-3">
          <p className="text-2xl font-black text-brand-700">{Number(counts?.employers || 0)}</p>
          <p className="text-xs text-ink-500">{T('صاحب عمل', 'employers')}</p>
        </div>
        <div className="card px-2 py-3">
          <p className="text-2xl font-black text-brand-700">{Number(counts?.workers || 0)}</p>
          <p className="text-xs text-ink-500">{T('باحث عن شغل', 'workers')}</p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-900">{T('أحدث الوظائف', 'Latest jobs')}</h2>
          <Link href="/jobs" className="text-sm font-semibold text-brand-700">{T('كل الوظائف', 'All jobs')}</Link>
        </div>
        {jobs.length === 0 ? (
          <EmptyState
            icon="🧰"
            title={T('لسه مفيش وظائف منشورة', 'No jobs posted yet')}
            hint={T('أول وظيفة تتنشر هتظهر هنا على طول.', 'The first job posted will show up here.')}
            action={
              <Link href="/web/signup?role=employer" className="btn-secondary">
                {T('انشر أول وظيفة', 'Post the first job')}
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} lang={lang} />
            ))}
          </div>
        )}
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-bold text-ink-900">{T('إزاي بيشتغل', 'How it works')}</h2>
        <ol className="space-y-2 text-sm leading-6 text-ink-700">
          <li><span className="me-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">1</span> {T('اعمل حساب (ويب أو باي) واختار: بدوّر على شغل ولا محتاج عمالة.', 'Create an account (web or Pi) and pick: looking for work, or hiring.')}</li>
          <li><span className="me-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">2</span> {T('صاحب العمل ينشر الوظيفة، والباحث يشوفها ويقدّم بضغطة واحدة.', 'An employer posts a job; a worker sees it and applies with one tap.')}</li>
          <li><span className="me-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">3</span> {T('تتكلموا مع بعض بالرسائل جوه التطبيق، ولما الطلب يتقبل بيظهر رقم التواصل.', 'You message each other inside the app, and the phone number shows once an application is accepted.')}</li>
        </ol>
        <p className="rounded-2xl bg-brand-50 px-3 py-2 text-xs leading-6 text-brand-700">
          {T(
            'التسجيل والتقديم على الوظائف مجاني للباحثين عن شغل. أصحاب العمل فقط بيدفعوا اشتراك.',
            'Signing up and applying is free for workers. Only employers pay a subscription.',
          )}
        </p>
      </section>
    </div>
  );
}
