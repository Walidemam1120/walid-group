import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { activeSubscription, settingsMap, postingGate } from '@/lib/data';
import { dateShort, daysLeft, money } from '@/lib/format';
import { Chip, Notice, PageTitle } from '@/components/ui';
import { ImageInput } from '@/components/image-input';
import { requestSubscription } from '@/actions/employer';

export const dynamic = 'force-dynamic';

const REASONS: Record<string, { ar: string; en: string }> = {
  no_subscription: { ar: 'محتاج باقة علشان تنشر وظائف.', en: 'You need a plan to post jobs.' },
  limit: { ar: 'وصلت لحد الوظائف المفتوحة في باقتك.', en: 'You reached your plan limit for open jobs.' },
  expired: { ar: 'الاشتراك انتهى.', en: 'Your subscription expired.' },
  workers: { ar: 'الوصول لملفات العمال محتاج باقة أوسع.', en: 'Worker profiles need a wider plan.' },
  plan: { ar: 'اختار باقة صحيحة.', en: 'Choose a valid plan.' },
};

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ e?: string; sent?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const sp = await searchParams;
  const sub = await activeSubscription(user.id);
  const gate = await postingGate(user.id);
  const plans = await q<{ id: number; name_ar: string; name_en: string; price_egp: number; duration_days: number; max_active_jobs: number; can_browse_workers: boolean }>(
    `SELECT id, name_ar, name_en, price_egp, duration_days, max_active_jobs, can_browse_workers
       FROM plans WHERE active = true AND is_trial = false ORDER BY sort`,
  );
  const pay = await settingsMap(['instapay_number', 'vodafone_cash_number']);
  const requests = await q<{ id: string; status: string; created_at: string; amount_egp: number; name_ar: string; name_en: string; method: string }>(
    `SELECT r.id, r.status, r.created_at, r.amount_egp, p.name_ar, p.name_en, r.method
       FROM subscription_requests r JOIN plans p ON p.id = r.plan_id
      WHERE r.employer_id = $1 ORDER BY r.created_at DESC LIMIT 5`,
    [user.id],
  );
  const pending = requests.find((r) => r.status === 'pending');
  const reason = sp.e ? REASONS[sp.e] : null;
  const payReady = Boolean(pay.instapay_number || pay.vodafone_cash_number);

  return (
    <div className="space-y-4">
      <PageTitle sub={T('العمال بيستخدموا التطبيق مجاناً. الاشتراك لأصحاب العمل بس.', 'Workers use the app free. Only employers subscribe.')}>
        {T('اشتراكي', 'My subscription')}
      </PageTitle>

      {reason ? <Notice tone="warn">{T(reason.ar, reason.en)}</Notice> : null}
      {sp.sent ? <Notice tone="success">{T('تم إرسال طلب الاشتراك. الإدارة هتراجعه وتفعّله.', 'Your request was sent. The admin will review and activate it.')}</Notice> : null}

      <div className="card p-4">
        {sub ? (
          <>
            <div className="flex items-center justify-between">
              <p className="text-base font-bold text-ink-900">{lang === 'ar' ? sub.name_ar : sub.name_en}</p>
              <Chip tone={daysLeft(sub.ends_at) <= 5 ? 'danger' : 'brand'}>
                {T(`باقي ${Math.max(daysLeft(sub.ends_at), 0)} يوم`, `${Math.max(daysLeft(sub.ends_at), 0)} days left`)}
              </Chip>
            </div>
            <p className="mt-1 text-sm text-ink-500">{T('ينتهي في', 'Ends')} {dateShort(sub.ends_at, lang)}</p>
            <p className="mt-2 text-sm text-ink-700">
              {T(`وظائف مفتوحة: ${gate.openJobs} من ${sub.max_active_jobs}`, `Open jobs: ${gate.openJobs} of ${sub.max_active_jobs}`)}
            </p>
            <p className="mt-1 text-sm text-ink-700">
              {sub.can_browse_workers ? T('✔ ملفات العمال وأرقامهم متاحة', '✔ Worker profiles and numbers unlocked') : T('✖ ملفات العمال مقفولة في الباقة دي', '✖ Worker profiles locked on this plan')}
            </p>
          </>
        ) : (
          <p className="text-sm leading-6 text-ink-700">
            {T('مفيش اشتراك فعّال دلوقتي. اختار باقة من تحت وابعت إثبات التحويل.', 'No active subscription. Choose a plan below and send proof of transfer.')}
          </p>
        )}
      </div>

      {pending ? (
        <Notice tone="info">
          {T(
            `في طلب اشتراك (${pending.name_ar}) مستني موافقة الإدارة.`,
            `A subscription request (${pending.name_en}) is waiting for admin approval.`,
          )}
        </Notice>
      ) : null}

      {plans.map((p) => (
        <div key={p.id} className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-base font-bold text-ink-900">{lang === 'ar' ? p.name_ar : p.name_en}</p>
              <p className="mt-1 text-sm text-ink-500">
                {T(`${p.duration_days} يوم · ${p.max_active_jobs} وظيفة مفتوحة`, `${p.duration_days} days · ${p.max_active_jobs} open jobs`)}
                {p.can_browse_workers ? T(' · ملفات العمال', ' · worker profiles') : ''}
              </p>
            </div>
            <p className="shrink-0 text-lg font-black text-brand-700">{money(p.price_egp, lang)}</p>
          </div>

          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-bold text-brand-700">{T('اختار الباقة دي', 'Choose this plan')}</summary>
            <div className="mt-3 space-y-3">
              {payReady ? (
                <div className="rounded-2xl bg-paper px-3 py-2 text-sm leading-6 text-ink-700">
                  <p className="font-semibold text-ink-900">{T('حوّل المبلغ على:', 'Transfer to:')}</p>
                  {pay.instapay_number ? <p dir="ltr">InstaPay: <span className="font-bold">{pay.instapay_number}</span></p> : null}
                  {pay.vodafone_cash_number ? <p dir="ltr">Vodafone Cash: <span className="font-bold">{pay.vodafone_cash_number}</span></p> : null}
                </div>
              ) : (
                <Notice tone="warn">
                  {T('أرقام الدفع لسه مش متظبطة. الإدارة لازم تضيفها الأول.', 'Payment numbers are not set yet. The admin has to add them first.')}
                </Notice>
              )}

              <form action={requestSubscription} className="space-y-3">
                <input type="hidden" name="plan_id" value={p.id} />
                <label className="block">
                  <span className="label">{T('وسيلة التحويل', 'Transfer method')}</span>
                  <select name="method" className="input">
                    <option value="instapay">InstaPay</option>
                    <option value="vodafone_cash">Vodafone Cash</option>
                  </select>
                </label>
                <ImageInput name="screenshot" label={T('صورة إثبات التحويل', 'Transfer screenshot')} hint={T('صورة من المحفظة أو البنك.', 'A screenshot from the wallet or bank.')} />
                <label className="block">
                  <span className="label">{T('ملاحظة (اختياري)', 'Note (optional)')}</span>
                  <input name="note" className="input" placeholder={T('رقم عملية التحويل', 'Transfer reference')} />
                </label>
                <button className="btn-primary w-full" disabled={!payReady}>{T('إرسال طلب الاشتراك', 'Send request')}</button>
              </form>
            </div>
          </details>
        </div>
      ))}

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-ink-900">{T('طلباتي', 'My requests')}</h2>
        {requests.length === 0 ? (
          <p className="text-sm text-ink-500">{T('مفيش طلبات اشتراك لسه.', 'No subscription requests yet.')}</p>
        ) : (
          <div className="card divide-y divide-black/5">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="font-semibold text-ink-900">{lang === 'ar' ? r.name_ar : r.name_en}</span>
                <span className="text-ink-500">
                  {r.status === 'pending' ? T('قيد المراجعة', 'Pending') : r.status === 'approved' ? T('تم التفعيل', 'Approved') : T('مرفوض', 'Rejected')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
