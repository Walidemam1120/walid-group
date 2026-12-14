import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { govLabel, statusLabel } from '@/lib/constants';
import { timeAgo } from '@/lib/format';
import { Chip, EmptyState, Notice, PageTitle, Stars } from '@/components/ui';
import { Icon } from '@/components/icon';
import { respondOffer } from '@/actions/worker';

export const dynamic = 'force-dynamic';

export default async function WorkerHome({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('worker');
  const sp = await searchParams;

  const profile = await one<{
    photo: string | null; category: string | null; years_experience: number | null; daily_rate: number | null;
    bio: string | null; available: boolean; rating_avg: string; rating_count: number; category_ar: string | null; category_en: string | null;
  }>(
    `SELECT wp.*, c.name_ar AS category_ar, c.name_en AS category_en
       FROM worker_profiles wp LEFT JOIN categories c ON c.slug = wp.category
      WHERE wp.user_id = $1`,
    [user.id],
  );

  const offers = await q<{ id: string; message: string; created_at: string; company_name: string | null; employer_phone: string | null }>(
    `SELECT o.id, o.message, o.created_at, ep.company_name, u.phone AS employer_phone
       FROM offers o JOIN users u ON u.id = o.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = o.employer_id
      WHERE o.worker_id = $1 AND o.status = 'pending'
      ORDER BY o.created_at DESC`,
    [user.id],
  );

  const apps = await q<{ id: string; status: string; created_at: string; title: string; job_id: string }>(
    `SELECT a.id, a.status, a.created_at, j.title, j.id AS job_id
       FROM applications a JOIN jobs j ON j.id = a.job_id
      WHERE a.worker_id = $1 ORDER BY a.created_at DESC LIMIT 4`,
    [user.id],
  );

  const missing: string[] = [];
  if (!profile?.category) missing.push(T('الحرفة', 'job category'));
  if (!user.governorate) missing.push(T('المحافظة', 'governorate'));
  if (!profile?.daily_rate) missing.push(T('الأجر اليومي', 'daily rate'));

  return (
    <div className="space-y-4">
      <PageTitle sub={`${user.pi_username ? `π ${user.pi_username} · ` : ''}${govLabel(user.governorate, lang)}`}>
        {T(`أهلاً ${user.name || ''}`, `Hello ${user.name || ''}`)}
      </PageTitle>

      {sp.e ? <Notice tone="error">{T('حصل خطأ، جرّب تاني.', 'Something went wrong, try again.')}</Notice> : null}

      {missing.length > 0 ? (
        <Notice tone="warn">
          {T('كمّل ملفك علشان أصحاب العمل يلاقوك: ', 'Complete your profile so employers find you: ')}
          {missing.join('، ')}
          {' — '}
          <Link href="/worker/profile" className="font-bold underline">{T('تعديل الملف', 'Edit profile')}</Link>
        </Notice>
      ) : null}

      <div className="card p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-2xl">
            {profile?.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.photo} alt="" className="h-full w-full object-cover" />
            ) : (
              <Icon name="user" className="h-6 w-6 text-brand-700" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-ink-900">{user.name}</p>
            <p className="text-sm text-ink-500">
              {profile?.category ? (lang === 'ar' ? profile.category_ar : profile.category_en) : T('حرفة غير محددة', 'No category yet')}
            </p>
            <Stars value={profile?.rating_avg || 0} count={profile?.rating_count || 0} />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip tone={profile?.available ? 'brand' : 'muted'}>
            {profile?.available ? T('متاح للشغل', 'Available now') : T('غير متاح', 'Not available')}
          </Chip>
          {profile?.daily_rate ? <Chip tone="accent">{T(`${profile.daily_rate} جنيه/يوم`, `${profile.daily_rate} EGP/day`)}</Chip> : null}
          {user.phone_verified ? <Chip tone="brand">{T('رقم موثّق', 'Phone verified')}</Chip> : null}
          {user.verified_badge ? <Chip tone="brand">{T('موثّق الهوية', 'ID verified')}</Chip> : null}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href="/jobs" className="btn-primary">{T('شوف الوظائف', 'Browse jobs')}</Link>
          <Link href="/worker/profile" className="btn-secondary">{T('تعديل ملفي', 'Edit profile')}</Link>
        </div>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-ink-900">{T('عروض شغل وصلتلك', 'Job offers')}</h2>
        {offers.length === 0 ? (
          <EmptyState icon="📭" title={T('مفيش عروض لحد دلوقتي', 'No offers yet')} hint={T('لما صاحب عمل يبعتلك عرض، هيظهر هنا.', 'Offers from employers show up here.')} />
        ) : (
          offers.map((o) => (
            <div key={o.id} className="card space-y-2 p-4">
              <p className="text-sm font-bold text-ink-900">{o.company_name || T('صاحب عمل', 'Employer')}</p>
              <p className="whitespace-pre-line text-sm leading-6 text-ink-700">{o.message}</p>
              <p className="text-xs text-ink-300">{timeAgo(o.created_at, lang)}</p>
              <div className="grid grid-cols-2 gap-2">
                <form action={respondOffer}>
                  <input type="hidden" name="offer_id" value={o.id} />
                  <input type="hidden" name="decision" value="accepted" />
                  <button className="btn-primary w-full btn-sm">{T('أنا موافق', 'Accept')}</button>
                </form>
                <form action={respondOffer}>
                  <input type="hidden" name="offer_id" value={o.id} />
                  <input type="hidden" name="decision" value="declined" />
                  <button className="btn-secondary w-full btn-sm">{T('رفض', 'Decline')}</button>
                </form>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-900">{T('آخر طلباتي', 'Recent applications')}</h2>
          <Link href="/worker/applications" className="text-sm font-semibold text-brand-700">{T('الكل', 'All')}</Link>
        </div>
        {apps.length === 0 ? (
          <EmptyState icon="📨" title={T('لسه مبعتتش طلبات', 'No applications yet')} hint={T('اختار وظيفة مناسبة وقدّم بضغطة.', 'Pick a job and apply in one tap.')} action={<Link href="/jobs" className="btn-secondary">{T('شوف الوظائف', 'Browse jobs')}</Link>} />
        ) : (
          <div className="card divide-y divide-black/5">
            {apps.map((a) => (
              <Link key={a.id} href={`/jobs/${a.job_id}`} className="flex items-center justify-between gap-2 px-4 py-3">
                <span className="truncate text-sm font-semibold text-ink-900">{a.title}</span>
                <span className="shrink-0 text-xs font-bold text-ink-500">{statusLabel(a.status, lang)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
