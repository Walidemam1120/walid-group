import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { settingsMap } from '@/lib/data';
import { Field, Notice, PageTitle } from '@/components/ui';
import { saveSettings } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const sp = await searchParams;
  const s = await settingsMap(['instapay_number', 'vodafone_cash_number', 'trial_days', 'trial_max_jobs', 'contact_whatsapp']);
  const ready = Boolean(s.instapay_number || s.vodafone_cash_number);

  return (
    <div className="space-y-4">
      <PageTitle sub={T('أرقام الدفع وبيانات التجربة المجانية.', 'Payment numbers and trial settings.')}>
        {T('الإعدادات', 'Settings')}
      </PageTitle>
      {sp.saved ? <Notice tone="success">{T('تم الحفظ.', 'Saved.')}</Notice> : null}
      {!ready ? (
        <Notice tone="warn">
          {T('من غير أرقام دفع، أصحاب العمل مش هيقدروا يبعتوا طلبات اشتراك.', 'Without payment numbers, employers cannot send subscription requests.')}
        </Notice>
      ) : null}

      <form action={saveSettings} className="card space-y-4 p-4">
        <Field label="InstaPay" name="instapay_number" defaultValue={s.instapay_number} placeholder="name@instapay" />
        <Field label="Vodafone Cash" name="vodafone_cash_number" defaultValue={s.vodafone_cash_number} placeholder="01xxxxxxxxx" />
        <Field label={T('واتساب الدعم (اختياري)', 'Support WhatsApp (optional)')} name="contact_whatsapp" defaultValue={s.contact_whatsapp} placeholder="+201xxxxxxxxx" />
        <div className="grid grid-cols-2 gap-3">
          <Field label={T('أيام التجربة', 'Trial days')} name="trial_days" type="number" min={0} defaultValue={s.trial_days || '14'} inputMode="numeric" />
          <Field label={T('وظائف التجربة', 'Trial jobs')} name="trial_max_jobs" type="number" min={1} defaultValue={s.trial_max_jobs || '1'} inputMode="numeric" />
        </div>
        <button className="btn-primary w-full text-lg">{T('حفظ', 'Save')}</button>
      </form>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/admin/plans" className="btn-secondary btn-sm">{T('أسعار الباقات', 'Plan prices')}</Link>
        <Link href="/admin/categories" className="btn-secondary btn-sm">{T('الحرف', 'Categories')}</Link>
      </div>
    </div>
  );
}
