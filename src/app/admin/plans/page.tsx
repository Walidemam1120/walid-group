import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { settingsMap } from '@/lib/data';
import { Field, Notice, PageTitle } from '@/components/ui';
import { savePlan, saveSettings } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminPlansPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const sp = await searchParams;
  const plans = await q<{
    id: number; code: string; name_ar: string; name_en: string; price_egp: number; duration_days: number;
    max_active_jobs: number; can_browse_workers: boolean; active: boolean; is_trial: boolean;
  }>(`SELECT id, code, name_ar, name_en, price_egp, duration_days, max_active_jobs, can_browse_workers, active, is_trial FROM plans ORDER BY sort`);
  const s = await settingsMap(['trial_days', 'trial_max_jobs', 'instapay_number', 'vodafone_cash_number', 'contact_whatsapp']);
  const paid = plans.filter((p) => !p.is_trial);
  const trial = plans.find((p) => p.is_trial);

  return (
    <div className="space-y-4">
      <PageTitle sub={T('الأسعار والحدود اللي بتظهر لأصحاب العمل.', 'The prices and limits employers see.')}>
        {T('الباقات', 'Plans')}
      </PageTitle>
      {sp.saved ? <Notice tone="success">{T('تم الحفظ.', 'Saved.')}</Notice> : null}

      <form action={saveSettings} className="card space-y-3 p-4">
        <h2 className="text-base font-bold text-ink-900">{T('التجربة المجانية', 'Free trial')}</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label={T('عدد الأيام', 'Days')} name="trial_days" type="number" min={0} defaultValue={s.trial_days || '14'} inputMode="numeric" />
          <Field label={T('عدد الوظائف', 'Job posts')} name="trial_max_jobs" type="number" min={1} defaultValue={s.trial_max_jobs || '1'} inputMode="numeric" />
        </div>
        <h2 className="pt-2 text-base font-bold text-ink-900">{T('أرقام الدفع', 'Payment numbers')}</h2>
        <Field label="InstaPay" name="instapay_number" defaultValue={s.instapay_number} placeholder="example@instapay" />
        <Field label="Vodafone Cash" name="vodafone_cash_number" defaultValue={s.vodafone_cash_number} placeholder="01xxxxxxxxx" />
        <Field label={T('واتساب الدعم (اختياري)', 'Support WhatsApp (optional)')} name="contact_whatsapp" defaultValue={s.contact_whatsapp} placeholder="+201xxxxxxxxx" />
        <button className="btn-primary w-full">{T('حفظ الإعدادات', 'Save settings')}</button>
        {trial ? (
          <p className="text-xs text-ink-500">
            {T(`التجربة الحالية: ${trial.duration_days} يوم و${trial.max_active_jobs} وظيفة.`, `Current trial: ${trial.duration_days} days, ${trial.max_active_jobs} job post.`)}
          </p>
        ) : null}
      </form>

      {paid.map((p) => (
        <form key={p.id} action={savePlan} className="card space-y-3 p-4">
          <input type="hidden" name="id" value={p.id} />
          <h2 className="text-base font-bold text-ink-900">{p.name_ar} <span className="font-normal text-ink-500">({p.code})</span></h2>
          <Field label={T('الاسم بالعربي', 'Arabic name')} name="name_ar" defaultValue={p.name_ar} required />
          <Field label={T('الاسم بالإنجليزي', 'English name')} name="name_en" defaultValue={p.name_en} required />
          <div className="grid grid-cols-2 gap-3">
            <Field label={T('السعر (جنيه)', 'Price (EGP)')} name="price_egp" type="number" min={0} defaultValue={p.price_egp} inputMode="numeric" />
            <Field label={T('المدة (أيام)', 'Duration (days)')} name="duration_days" type="number" min={1} defaultValue={p.duration_days} inputMode="numeric" />
          </div>
          <Field label={T('حد الوظائف المفتوحة', 'Max open jobs')} name="max_active_jobs" type="number" min={1} defaultValue={p.max_active_jobs} inputMode="numeric" />
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            <input type="checkbox" name="can_browse_workers" defaultChecked={p.can_browse_workers} className="h-5 w-5 accent-brand-600" />
            {T('تشمل الوصول لملفات العمال وأرقامهم', 'Includes worker profiles and numbers')}
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            <input type="checkbox" name="active" defaultChecked={p.active} className="h-5 w-5 accent-brand-600" />
            {T('الباقة معروضة', 'Plan is offered')}
          </label>
          <button className="btn-secondary w-full">{T('حفظ الباقة', 'Save plan')}</button>
        </form>
      ))}
    </div>
  );
}
