import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { activeSubscription } from '@/lib/data';
import { govLabel, payTypeLabel, statusLabel } from '@/lib/constants';
import { money, timeAgo } from '@/lib/format';
import { BackLink, Chip, EmptyState, Notice, PageTitle, Stars } from '@/components/ui';
import { Icon } from '@/components/icon';
import { closeJob, decideApplication } from '@/actions/employer';
import { messageWorker } from '@/actions/messages';

export const dynamic = 'force-dynamic';

export default async function EmployerJobPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const { id } = await params;
  const sp = await searchParams;

  const job = await one<{
    id: string; title: string; description: string; governorate: string; area: string | null; pay_amount: number;
    pay_type: string; duration: string | null; workers_needed: number; contact_phone: string; status: string; created_at: string;
    category_ar: string | null; category_en: string | null;
  }>(
    `SELECT j.*, c.name_ar AS category_ar, c.name_en AS category_en
       FROM jobs j LEFT JOIN categories c ON c.slug = j.category
      WHERE j.id = $1 AND j.employer_id = $2`,
    [id, user.id],
  );
  if (!job) notFound();

  const sub = await activeSubscription(user.id);
  const showContacts = Boolean(sub?.can_browse_workers);

  const apps = await q<{
    id: string; status: string; created_at: string; worker_id: string; name: string | null; phone: string | null;
    governorate: string | null; category: string | null; years_experience: number | null; daily_rate: number | null;
    photo: string | null; rating_avg: string; rating_count: number; available: boolean;
  }>(
    `SELECT a.id, a.status, a.created_at, w.id AS worker_id, w.name, w.phone, w.governorate,
            wp.category, wp.years_experience, wp.daily_rate, wp.photo, wp.available,
            COALESCE(wp.rating_avg,0)::text AS rating_avg, COALESCE(wp.rating_count,0) AS rating_count
       FROM applications a
       JOIN users w ON w.id = a.worker_id
       LEFT JOIN worker_profiles wp ON wp.user_id = w.id
      WHERE a.job_id = $1
      ORDER BY a.created_at DESC`,
    [job.id],
  );

  const accepted = apps.filter((a) => a.status === 'accepted');

  return (
    <div className="space-y-4">
      <BackLink href="/employer/jobs">{T('رجوع لوظائفي', 'Back to my jobs')}</BackLink>
      {sp.created ? <Notice tone="success">{T('تم نشر الوظيفة.', 'Job published.')}</Notice> : null}

      <div className="card p-4">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-xl font-black leading-7 text-ink-900">{job.title}</h1>
          <Chip tone={job.status === 'open' ? 'brand' : 'muted'}>
            {job.status === 'open' ? T('مفتوحة', 'Open') : T('مقفولة', 'Closed')}
          </Chip>
        </div>
        <p className="mt-1 text-sm text-ink-500">
          {lang === 'ar' ? job.category_ar : job.category_en} · {govLabel(job.governorate, lang)}
          {job.area ? ` · ${job.area}` : ''} · {money(job.pay_amount, lang)} / {payTypeLabel(job.pay_type, lang)}
        </p>
        <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-ink-700">{job.description}</p>
        {job.status === 'open' ? (
          <form action={closeJob} className="mt-4">
            <input type="hidden" name="job_id" value={job.id} />
            <button className="btn-secondary w-full">{T('اقفل الوظيفة وخلّص الشغل', 'Close the job')}</button>
          </form>
        ) : null}
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-ink-900">{T(`المتقدمون (${apps.length})`, `Applicants (${apps.length})`)}</h2>
        {!showContacts ? (
          <Notice tone="warn">
            {T('أرقام المتقدمين بتظهر مع باقة فيها الوصول لملفات العمال. ', 'Applicant numbers show with a plan that unlocks worker profiles. ')}
            <Link href="/employer/subscription" className="font-bold underline">{T('الباقات', 'Plans')}</Link>
          </Notice>
        ) : null}

        {apps.length === 0 ? (
          <EmptyState icon="📨" title={T('مفيش متقدمين لحد دلوقتي', 'No applicants yet')} hint={T('الوظيفة ظاهرة لكل الباحثين عن شغل في المحافظة.', 'The job is visible to workers browsing your governorate.')} />
        ) : (
          <div className="space-y-3">
            {apps.map((a) => (
              <div key={a.id} className="card p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-xl">
                    {a.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={a.photo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Icon name="user" className="h-5 w-5 text-brand-700" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-ink-900">{a.name}</p>
                    <p className="text-xs text-ink-500">
                      {govLabel(a.governorate, lang)}
                      {a.years_experience ? ` · ${T(`${a.years_experience} سنة خبرة`, `${a.years_experience} yrs exp`)}` : ''}
                      {a.daily_rate ? ` · ${T(`${a.daily_rate} جنيه/يوم`, `${a.daily_rate} EGP/day`)}` : ''}
                    </p>
                    <Stars value={a.rating_avg} count={a.rating_count} />
                  </div>
                  <Chip tone={a.status === 'accepted' ? 'brand' : a.status === 'rejected' ? 'danger' : 'accent'}>
                    {statusLabel(a.status, lang)}
                  </Chip>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2">
                  <form action={messageWorker}>
                    <input type="hidden" name="worker_id" value={a.worker_id} />
                    <input type="hidden" name="job_id" value={job.id} />
                    <button className="btn-secondary w-full btn-sm"><Icon name="chat" className="h-4 w-4" /> {T('راسل العامل', 'Message the worker')}</button>
                  </form>
                  {showContacts && a.phone ? (
                    <a href={`tel:${a.phone}`} className="btn-ghost w-full btn-sm" dir="ltr"><Icon name="phone" className="h-4 w-4" /> {displayPhone(a.phone)}</a>
                  ) : null}
                </div>

                {a.status === 'pending' ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <form action={decideApplication}>
                      <input type="hidden" name="application_id" value={a.id} />
                      <input type="hidden" name="decision" value="accepted" />
                      <button className="btn-primary w-full btn-sm">{T('قبول', 'Accept')}</button>
                    </form>
                    <form action={decideApplication}>
                      <input type="hidden" name="application_id" value={a.id} />
                      <input type="hidden" name="decision" value="rejected" />
                      <button className="btn-secondary w-full btn-sm">{T('رفض', 'Reject')}</button>
                    </form>
                  </div>
                ) : null}

                {a.status === 'accepted' && job.status === 'closed' ? (
                  <Link href={`/rate/${job.id}?to=${a.worker_id}`} className="btn-accent mt-3 w-full btn-sm">
                    {T('قيّم العامل', 'Rate this worker')}
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {accepted.length > 0 && job.status === 'closed' ? (
        <p className="text-center text-xs text-ink-500">
          {T('التقييم بيبني سمعة الطرفين في التطبيق.', 'Ratings build both sides’ reputation in the app.')}
        </p>
      ) : null}
    </div>
  );
}
