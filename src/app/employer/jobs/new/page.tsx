import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { postingGate, categories } from '@/lib/data';
import { GOVERNORATES, PAY_TYPES } from '@/lib/constants';
import { Field, Notice, PageTitle, Select, TextArea } from '@/components/ui';
import { createJob } from '@/actions/employer';

export const dynamic = 'force-dynamic';

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const sp = await searchParams;
  const gate = await postingGate(user.id);
  const cats = await categories();

  if (!gate.allowed) {
    return (
      <div className="space-y-4">
        <PageTitle>{T('انشر وظيفة', 'Post a job')}</PageTitle>
        <Notice tone="warn">
          {gate.reason === 'limit'
            ? T('وصلت لحد الوظائف المفتوحة في باقتك. اقفل وظيفة قديمة أو رقّي الباقة.', 'You reached your plan limit for open jobs. Close an old job or upgrade.')
            : T('نشر الوظائف محتاج اشتراك فعّال.', 'Posting needs an active subscription.')}
        </Notice>
        <Link href="/employer/subscription" className="btn-primary w-full">{T('الاشتراكات', 'Plans')}</Link>
        <Link href="/employer/jobs" className="btn-secondary w-full">{T('رجوع لوظائفي', 'Back to my jobs')}</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageTitle sub={T(`باقي لك ${gate.remaining} وظيفة في الباقة الحالية.`, `${gate.remaining} job posts left on your plan.`)}>
        {T('انشر وظيفة', 'Post a job')}
      </PageTitle>
      {sp.e === 'fields' ? <Notice tone="error">{T('كمّل البيانات المطلوبة.', 'Fill the required fields.')}</Notice> : null}

      <form action={createJob} className="card space-y-4 p-4">
        <Field label={T('عنوان الوظيفة', 'Job title')} name="title" placeholder={T('مثال: مطلوب كهربائي', 'e.g. Electrician needed')} required />
        <Select
          label={T('الحرفة', 'Category')}
          name="category"
          options={cats.map((c) => ({ value: c.slug, label: lang === 'ar' ? c.name_ar : c.name_en }))}
          required
          placeholder={T('اختار الحرفة', 'Choose category')}
        />
        <TextArea label={T('تفاصيل الشغل', 'Job description')} name="description" placeholder={T('اكتب المهام والشروط والمكان.', 'Describe the tasks, requirements and place.')} required />
        <Select
          label={T('المحافظة', 'Governorate')}
          name="governorate"
          options={GOVERNORATES.map((g) => ({ value: g.slug, label: g[lang] }))}
          required
          defaultValue={user.governorate || ''}
          placeholder={T('اختار المحافظة', 'Choose governorate')}
        />
        <Field label={T('المنطقة', 'Area')} name="area" placeholder={T('مثال: العاشر من رمضان', 'e.g. 10th of Ramadan')} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={T('الأجر (جنيه)', 'Pay (EGP)')} name="pay_amount" type="number" min={1} inputMode="numeric" required />
          <Select label={T('نوع الأجر', 'Pay type')} name="pay_type" options={PAY_TYPES.map((p) => ({ value: p.value, label: p[lang] }))} defaultValue="daily" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={T('عدد الأفراد', 'Workers needed')} name="workers_needed" type="number" min={1} defaultValue={1} inputMode="numeric" />
          <Field label={T('المدة', 'Duration')} name="duration" placeholder={T('مثال: شهر', 'e.g. 1 month')} />
        </div>
        <Field
          label={T('رقم التواصل', 'Contact number')}
          name="contact_phone"
          type="tel"
          inputMode="tel"
          defaultValue={displayPhone(user.phone).replace(/\s/g, '')}
          hint={T('بيظهر للعامل بعد قبول طلبه.', 'Shown to a worker after you accept their application.')}
        />
        <button className="btn-primary w-full text-lg">{T('نشر الوظيفة', 'Publish job')}</button>
      </form>
    </div>
  );
}
