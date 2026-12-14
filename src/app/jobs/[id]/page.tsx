import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLang, tr } from '@/lib/i18n';
import { getSession, displayPhone } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { govLabel, payTypeLabel, REPORT_REASONS, statusLabel } from '@/lib/constants';
import { money, dateShort } from '@/lib/format';
import { BackLink, Chip, Notice, Stars } from '@/components/ui';
import { Icon } from '@/components/icon';
import { applyToJob, withdrawApplication } from '@/actions/worker';
import { messageEmployer } from '@/actions/messages';
import { submitReport } from '@/actions/common';

export const dynamic = 'force-dynamic';

export default async function JobPage({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ applied?: string; e?: string; reported?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSession();

  const job = await one<{
    id: string; title: string; category: string; description: string; governorate: string; area: string | null;
    pay_amount: number; pay_type: string; duration: string | null; workers_needed: number; contact_phone: string;
    status: string; created_at: string; employer_id: string; employer_name: string | null; company_name: string | null;
    business_type: string | null; rating_avg: string; rating_count: number; category_ar: string | null; category_en: string | null;
  }>(
    `SELECT j.*, u.name AS employer_name, ep.company_name, ep.business_type,
            COALESCE(ep.rating_avg, 0)::text AS rating_avg, COALESCE(ep.rating_count, 0) AS rating_count,
            c.name_ar AS category_ar, c.name_en AS category_en
       FROM jobs j
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
       LEFT JOIN categories c ON c.slug = j.category
      WHERE j.id = $1`,
    [id],
  );
  if (!job) notFound();

  const isOwner = user?.id === job.employer_id;
  const application = user?.role === 'worker'
    ? await one<{ id: string; status: string }>(`SELECT id, status FROM applications WHERE job_id = $1 AND worker_id = $2`, [job.id, user.id])
    : null;
  const canSeeEmployerPhone = isOwner || application?.status === 'accepted';

  return (
    <div className="space-y-4">
      <BackLink href="/jobs">{T('رجوع للوظائف', 'Back to jobs')}</BackLink>

      {sp.applied ? <Notice tone="success">{T('تم إرسال طلبك. صاحب العمل هيراجعه.', 'Your application was sent. The employer will review it.')}</Notice> : null}
      {sp.reported ? <Notice tone="success">{T('تم إرسال البلاغ للإدارة.', 'Report sent to the admin.')}</Notice> : null}
      {job.status !== 'open' ? (
        <Notice tone="warn">{T('الوظيفة دي مقفولة ومش بتستقبل طلبات.', 'This job is closed and no longer takes applications.')}</Notice>
      ) : null}

      <div className="card p-4">
        <h1 className="text-xl font-black leading-7 text-ink-900">{job.title}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {job.company_name || job.employer_name} · {govLabel(job.governorate, lang)}
          {job.area ? ` · ${job.area}` : ''}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip tone="brand">{lang === 'ar' ? job.category_ar : job.category_en}</Chip>
          <Chip tone="accent">{money(job.pay_amount, lang)} / {payTypeLabel(job.pay_type, lang)}</Chip>
          {job.workers_needed > 1 ? (
            <Chip tone="muted">{T(`مطلوب ${job.workers_needed} أفراد`, `${job.workers_needed} workers`)}</Chip>
          ) : null}
          <Stars value={job.rating_avg} count={job.rating_count} />
        </div>
        <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-ink-700">{job.description}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-paper px-3 py-2">
            <dt className="text-xs text-ink-500">{T('المدة', 'Duration')}</dt>
            <dd className="font-semibold text-ink-900">{job.duration || '—'}</dd>
          </div>
          <div className="rounded-2xl bg-paper px-3 py-2">
            <dt className="text-xs text-ink-500">{T('تاريخ النشر', 'Posted')}</dt>
            <dd className="font-semibold text-ink-900">{dateShort(job.created_at, lang)}</dd>
          </div>
          <div className="col-span-2 rounded-2xl bg-paper px-3 py-2">
            <dt className="text-xs text-ink-500">{T('رقم التواصل', 'Contact number')}</dt>
            <dd className="font-semibold text-ink-900" dir="ltr">
              {canSeeEmployerPhone ? (
                <a href={`tel:${job.contact_phone}`} className="text-brand-700">{displayPhone(job.contact_phone)}</a>
              ) : (
                T('يظهر بعد قبول طلبك', 'Shown after your application is accepted')
              )}
            </dd>
          </div>
        </dl>
      </div>

      {isOwner ? (
        <div className="space-y-2">
          <Link href={`/employer/jobs/${job.id}`} className="btn-primary w-full text-lg">
            {T('شوف المتقدمين', 'See applicants')}
          </Link>
        </div>
      ) : user?.role === 'worker' ? (
        job.status === 'open' ? (
          application ? (
            <div className="card space-y-3 p-4">
              <p className="text-sm text-ink-700">
                {T('حالة طلبك:', 'Your application:')}{' '}
                <span className="font-bold text-ink-900">{statusLabel(application.status, lang)}</span>
              </p>
              {application.status === 'pending' ? (
                <form action={withdrawApplication}>
                  <input type="hidden" name="application_id" value={application.id} />
                  <button className="btn-secondary w-full">{T('سحب الطلب', 'Withdraw application')}</button>
                </form>
              ) : null}
              <form action={messageEmployer}>
                <input type="hidden" name="job_id" value={job.id} />
                <button className="btn-secondary w-full"><Icon name="chat" className="h-5 w-5" /> {T('راسل صاحب العمل', 'Message the employer')}</button>
              </form>
              {application.status === 'accepted' ? (
                <a href={`tel:${job.contact_phone}`} className="btn-primary w-full"><Icon name="phone" className="h-5 w-5" /> {T('كلم صاحب العمل', 'Call the employer')}</a>
              ) : null}
            </div>
          ) : (
            <form action={applyToJob}>
              <input type="hidden" name="job_id" value={job.id} />
              <button className="btn-primary w-full text-xl">{T('قدّم على الوظيفة', 'Apply now')}</button>
            </form>
          )
        ) : null
      ) : user ? null : (
        <Link href="/login" className="btn-primary w-full text-lg">{T('ادخل علشان تقدّم', 'Sign in to apply')}</Link>
      )}

      {user && !isOwner ? (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink-500">{T('الإبلاغ عن الوظيفة', 'Report this job')}</summary>
          <form action={submitReport} className="mt-3 space-y-3">
            <input type="hidden" name="target_type" value="job" />
            <input type="hidden" name="target_id" value={job.id} />
            <input type="hidden" name="back" value={`/jobs/${job.id}`} />
            <select name="reason" className="input">
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r[lang]}</option>
              ))}
            </select>
            <textarea name="note" className="input" rows={2} placeholder={T('تفاصيل إضافية (اختياري)', 'More details (optional)')} />
            <button className="btn-secondary w-full">{T('إرسال البلاغ', 'Send report')}</button>
          </form>
        </details>
      ) : null}
    </div>
  );
}
