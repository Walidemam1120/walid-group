import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { q } from '@/lib/db';
import { activeSubscription, categories } from '@/lib/data';
import { GOVERNORATES } from '@/lib/constants';
import { Chip, EmptyState, Notice, PageTitle, Stars } from '@/components/ui';
import { Icon } from '@/components/icon';
import { sendOffer } from '@/actions/employer';
import { messageWorker } from '@/actions/messages';

export const dynamic = 'force-dynamic';

export default async function WorkersPage({ searchParams }: { searchParams: Promise<{ gov?: string; cat?: string; sent?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const sp = await searchParams;
  const gov = sp.gov || '';
  const cat = sp.cat || '';
  const sub = await activeSubscription(user.id);
  const unlocked = Boolean(sub?.can_browse_workers);
  const cats = await categories();

  const workers = await q<{
    id: string; name: string | null; phone: string | null; governorate: string | null; city: string | null;
    category: string | null; years_experience: number | null; daily_rate: number | null; bio: string | null;
    photo: string | null; available: boolean; rating_avg: string; rating_count: number;
    category_ar: string | null; category_en: string | null;
  }>(
    `SELECT w.id, w.name, w.phone, w.governorate, w.city, wp.category, wp.years_experience, wp.daily_rate, wp.bio,
            wp.photo, COALESCE(wp.available, true) AS available,
            COALESCE(wp.rating_avg,0)::text AS rating_avg, COALESCE(wp.rating_count,0) AS rating_count,
            c.name_ar AS category_ar, c.name_en AS category_en
       FROM users w
       JOIN worker_profiles wp ON wp.user_id = w.id
       LEFT JOIN categories c ON c.slug = wp.category
      WHERE w.role = 'worker' AND w.suspended = false
        AND ($1 = '' OR w.governorate = $1)
        AND ($2 = '' OR wp.category = $2)
      ORDER BY wp.available DESC, wp.rating_avg DESC, wp.updated_at DESC
      LIMIT 60`,
    [gov, cat],
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('دوّر على عمال بالحرفة والمحافظة.', 'Find workers by trade and governorate.')}>
        {T('الباحثون عن شغل', 'Workers')}
      </PageTitle>

      {sp.sent ? <Notice tone="success">{T('تم إرسال العرض للعامل.', 'Offer sent to the worker.')}</Notice> : null}
      {!unlocked ? (
        <Notice tone="warn">
          {T('تشوف الملفات، لكن الأرقام وإرسال العروض محتاج باقة فيها الوصول للعمال. ', 'You can browse profiles; numbers and offers need a plan that unlocks workers. ')}
          <Link href="/employer/subscription" className="font-bold underline">{T('الباقات', 'Plans')}</Link>
        </Notice>
      ) : null}

      <form className="card space-y-2 p-3" method="get">
        <select name="gov" defaultValue={gov} className="input">
          <option value="">{T('كل المحافظات', 'All governorates')}</option>
          {GOVERNORATES.map((g) => (
            <option key={g.slug} value={g.slug}>{g[lang]}</option>
          ))}
        </select>
        <select name="cat" defaultValue={cat} className="input">
          <option value="">{T('كل الحرف', 'All categories')}</option>
          {cats.map((c) => (
            <option key={c.slug} value={c.slug}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
          ))}
        </select>
        <button className="btn-primary w-full">{T('بحث', 'Search')}</button>
      </form>

      {workers.length === 0 ? (
        <EmptyState icon="👷" title={T('مفيش عمال بالفلتر ده', 'No workers match this filter')} hint={T('جرّب محافظة أو حرفة تانية.', 'Try another governorate or trade.')} />
      ) : (
        <div className="space-y-3">
          {workers.map((w) => (
            <div key={w.id} className="card p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-xl">
                  {w.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={w.photo} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Icon name="user" className="h-5 w-5 text-brand-700" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink-900">{w.name}</p>
                  <p className="text-xs text-ink-500">
                    {lang === 'ar' ? w.category_ar : w.category_en} · {GOVERNORATES.find((g) => g.slug === w.governorate)?.[lang] || ''}
                    {w.city ? ` · ${w.city}` : ''}
                  </p>
                  <Stars value={w.rating_avg} count={w.rating_count} />
                </div>
                <Chip tone={w.available ? 'brand' : 'muted'}>{w.available ? T('متاح', 'Available') : T('مشغول', 'Busy')}</Chip>
              </div>

              <div className="mt-2 flex flex-wrap gap-2 text-xs text-ink-500">
                {w.years_experience ? <span>{T(`${w.years_experience} سنة خبرة`, `${w.years_experience} yrs exp`)}</span> : null}
                {w.daily_rate ? <span>{T(`${w.daily_rate} جنيه/يوم`, `${w.daily_rate} EGP/day`)}</span> : null}
              </div>
              {w.bio ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-700">{w.bio}</p> : null}

              {unlocked ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <form action={messageWorker}>
                    <input type="hidden" name="worker_id" value={w.id} />
                    <input type="hidden" name="back" value="/employer/workers" />
                    <button className="btn-secondary w-full btn-sm"><Icon name="chat" className="h-4 w-4" /> {T('راسل', 'Message')}</button>
                  </form>
                  {w.phone ? (
                    <a href={`tel:${w.phone}`} className="btn-ghost w-full btn-sm" dir="ltr"><Icon name="phone" className="h-4 w-4" /> {displayPhone(w.phone)}</a>
                  ) : null}
                </div>
              ) : null}

              {unlocked ? (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-bold text-brand-700">{T('ابعت عرض شغل', 'Send a job offer')}</summary>
                  <form action={sendOffer} className="mt-2 space-y-2">
                    <input type="hidden" name="worker_id" value={w.id} />
                    <textarea name="message" rows={3} required className="input" placeholder={T('اكتب تفاصيل الشغل والأجر.', 'Describe the work and the pay.')} />
                    <button className="btn-primary w-full btn-sm">{T('إرسال العرض', 'Send offer')}</button>
                  </form>
                </details>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
