import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { q } from '@/lib/db';
import { categories } from '@/lib/data';
import { GOVERNORATES, PAY_TYPES } from '@/lib/constants';
import { EmptyState, PageTitle } from '@/components/ui';
import { JobCard, type JobRow } from '@/components/job-card';

export const dynamic = 'force-dynamic';

type SP = { gov?: string; cat?: string; pay?: string };

export default async function JobsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const lang = await getLang();
  const T = tr(lang);
  const sp = await searchParams;
  const gov = sp.gov || '';
  const cat = sp.cat || '';
  const pay = sp.pay || '';
  const cats = await categories();
  const filtered = Boolean(gov || cat || pay);

  const jobs = await q<JobRow>(
    `SELECT j.id, j.title, j.category, j.governorate, j.area, j.pay_amount, j.pay_type, j.workers_needed, j.created_at,
            c.name_ar AS category_ar, c.name_en AS category_en,
            ep.company_name, u.name AS employer_name
       FROM jobs j
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
       LEFT JOIN categories c ON c.slug = j.category
      WHERE j.status = 'open'
        AND ($1 = '' OR j.governorate = $1)
        AND ($2 = '' OR j.category = $2)
        AND ($3 = '' OR j.pay_type = $3)
      ORDER BY j.created_at DESC
      LIMIT 60`,
    [gov, cat, pay],
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('كل الوظائف المتاحة دلوقتي، الأحدث الأول.', 'Every open job, newest first.')}>
        {T('الوظائف', 'Jobs')}
      </PageTitle>

      <form className="card space-y-3 p-3" method="get">
        <div className="grid grid-cols-1 gap-2">
          <select name="gov" defaultValue={gov} className="input">
            <option value="">{T('كل المحافظات', 'All governorates')}</option>
            {GOVERNORATES.map((g) => (
              <option key={g.slug} value={g.slug}>{g[lang]}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select name="cat" defaultValue={cat} className="input">
              <option value="">{T('كل الحرف', 'All categories')}</option>
              {cats.map((c) => (
                <option key={c.slug} value={c.slug}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
              ))}
            </select>
            <select name="pay" defaultValue={pay} className="input">
              <option value="">{T('كل أنواع الأجر', 'All pay types')}</option>
              {PAY_TYPES.map((p) => (
                <option key={p.value} value={p.value}>{p[lang]}</option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn-primary w-full">{T('فلترة', 'Filter')}</button>
      </form>

      <div className="flex items-center justify-between text-sm text-ink-500">
        <span>{T(`${jobs.length} وظيفة`, `${jobs.length} jobs`)}</span>
        {filtered ? <Link href="/jobs" className="font-semibold text-brand-700">{T('مسح الفلتر', 'Clear filters')}</Link> : null}
      </div>

      {jobs.length === 0 ? (
        <EmptyState
          icon={filtered ? '🔍' : '🧰'}
          title={filtered ? T('مفيش وظائف بالفلتر ده', 'No jobs match this filter') : T('لسه مفيش وظائف منشورة', 'No jobs posted yet')}
          hint={
            filtered
              ? T('جرّب محافظة تانية أو شيل الفلتر.', 'Try another governorate or clear the filter.')
              : T('أول ما صاحب عمل ينشر وظيفة هتظهر هنا.', 'Jobs appear here as soon as an employer posts one.')
          }
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} lang={lang} />
          ))}
        </div>
      )}
    </div>
  );
}
