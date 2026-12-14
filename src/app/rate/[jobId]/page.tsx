import { notFound, redirect } from 'next/navigation';
import { getLang, tr } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { PageTitle, Notice, BackLink } from '@/components/ui';
import { submitRating } from '@/actions/common';

export const dynamic = 'force-dynamic';

export default async function RatePage({
  params, searchParams,
}: { params: Promise<{ jobId: string }>; searchParams: Promise<{ to?: string; e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireUser();
  const { jobId } = await params;
  const sp = await searchParams;

  const job = await one<{ id: string; title: string; employer_id: string; status: string }>(
    `SELECT id, title, employer_id, status FROM jobs WHERE id = $1`,
    [jobId],
  );
  if (!job) notFound();

  let rateeId = '';
  if (user.id === job.employer_id) {
    rateeId = sp.to || '';
    if (!rateeId) {
      const accepted = await q<{ worker_id: string }>(
        `SELECT worker_id FROM applications WHERE job_id = $1 AND status = 'accepted' LIMIT 1`,
        [jobId],
      );
      rateeId = accepted[0]?.worker_id || '';
    }
  } else {
    const mine = await q<{ id: string }>(
      `SELECT id FROM applications WHERE job_id = $1 AND worker_id = $2 AND status = 'accepted'`,
      [jobId, user.id],
    );
    if (mine.length === 0) redirect(`/jobs/${jobId}`);
    rateeId = job.employer_id;
  }
  if (!rateeId) redirect(`/employer/jobs/${jobId}`);

  const ratee = await one<{ name: string | null }>(`SELECT name FROM users WHERE id = $1`, [rateeId]);

  return (
    <div className="mx-auto max-w-md space-y-4">
      <BackLink href={user.id === job.employer_id ? `/employer/jobs/${jobId}` : `/jobs/${jobId}`}>{T('رجوع', 'Back')}</BackLink>
      <PageTitle sub={`${job.title} · ${ratee?.name || ''}`}>{T('تقييم بعد خلاص الشغل', 'Rate after the job')}</PageTitle>
      {sp.e ? <Notice tone="error">{T('اختار عدد النجوم.', 'Choose a star rating.')}</Notice> : null}

      <form action={submitRating} className="card space-y-4 p-4">
        <input type="hidden" name="job_id" value={jobId} />
        <input type="hidden" name="ratee_id" value={rateeId} />
        <fieldset>
          <legend className="label">{T('التقييم', 'Rating')}</legend>
          <div className="flex justify-between gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="flex flex-1 flex-col items-center gap-1 rounded-2xl border border-ink-300/50 py-3">
                <input type="radio" name="stars" value={n} required className="h-5 w-5 accent-brand-600" />
                <span className="text-lg font-bold text-ink-900">{n}</span>
                <span aria-hidden className="text-accent-500">★</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="label">{T('تعليق (اختياري)', 'Comment (optional)')}</span>
          <textarea name="comment" rows={3} className="input" placeholder={T('الشغل كان منظم؟ الدفع كان في ميعاده؟', 'Was the work organised? Was payment on time?')} />
        </label>
        <button className="btn-primary w-full text-lg">{T('إرسال التقييم', 'Send rating')}</button>
      </form>
    </div>
  );
}
