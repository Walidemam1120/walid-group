import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { q } from '@/lib/db';
import { money, timeAgo } from '@/lib/format';
import { EmptyState, Notice, PageTitle } from '@/components/ui';
import { decideSubscriptionRequest } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminRequestsPage() {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const rows = await q<{
    id: string; status: string; amount_egp: number; method: string; screenshot: string | null; note: string | null;
    created_at: string; employer_name: string | null; company_name: string | null; phone: string | null;
    plan_ar: string; plan_en: string; duration_days: number;
  }>(
    `SELECT r.id, r.status, r.amount_egp, r.method, r.screenshot, r.note, r.created_at,
            u.name AS employer_name, u.phone, ep.company_name, p.name_ar AS plan_ar, p.name_en AS plan_en, p.duration_days
       FROM subscription_requests r
       JOIN users u ON u.id = r.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = r.employer_id
       JOIN plans p ON p.id = r.plan_id
      WHERE r.status = 'pending'
      ORDER BY r.created_at ASC`,
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('راجع إثبات التحويل وفعّل الاشتراك.', 'Check the transfer proof and activate the plan.')}>
        {T('طلبات الاشتراك', 'Subscription requests')}
      </PageTitle>

      {rows.length === 0 ? (
        <EmptyState icon="💳" title={T('مفيش طلبات مستنية', 'No pending requests')} hint={T('طلبات أصحاب العمل هتظهر هنا للمراجعة.', 'Employer requests show up here for review.')} />
      ) : (
        rows.map((r) => (
          <div key={r.id} className="card space-y-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-bold text-ink-900">{r.company_name || r.employer_name}</p>
                <p className="text-xs text-ink-500" dir="ltr">{displayPhone(r.phone)} · {timeAgo(r.created_at, lang)}</p>
              </div>
              <p className="shrink-0 text-base font-black text-brand-700">{money(r.amount_egp, lang)}</p>
            </div>
            <p className="text-sm text-ink-700">
              {lang === 'ar' ? r.plan_ar : r.plan_en} · {r.duration_days} {T('يوم', 'days')} · {r.method === 'instapay' ? 'InstaPay' : 'Vodafone Cash'}
            </p>
            {r.note ? <p className="text-xs text-ink-500">{r.note}</p> : null}
            {r.screenshot ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.screenshot} alt={T('إثبات التحويل', 'Transfer proof')} className="w-full rounded-2xl border border-black/5" />
            ) : (
              <Notice tone="warn">{T('مفيش صورة إثبات تحويل مع الطلب.', 'No transfer screenshot attached.')}</Notice>
            )}
            <div className="grid grid-cols-2 gap-2">
              <form action={decideSubscriptionRequest}>
                <input type="hidden" name="request_id" value={r.id} />
                <input type="hidden" name="decision" value="approve" />
                <button className="btn-primary w-full btn-sm">{T('تفعيل', 'Approve')}</button>
              </form>
              <form action={decideSubscriptionRequest}>
                <input type="hidden" name="request_id" value={r.id} />
                <input type="hidden" name="decision" value="reject" />
                <button className="btn-secondary w-full btn-sm">{T('رفض', 'Reject')}</button>
              </form>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
