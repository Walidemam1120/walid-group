import { getLang, tr } from '@/lib/i18n';
import { requireRole, displayPhone } from '@/lib/auth';
import { one } from '@/lib/db';
import { BUSINESS_TYPES, GOVERNORATES } from '@/lib/constants';
import { Field, Notice, PageTitle, Select } from '@/components/ui';
import { ImageInput } from '@/components/image-input';
import { saveEmployerProfile } from '@/actions/employer';

export const dynamic = 'force-dynamic';

export default async function EmployerProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('employer');
  const sp = await searchParams;
  const profile = await one<{ company_name: string | null; business_type: string | null; logo: string | null }>(
    `SELECT company_name, business_type, logo FROM employer_profiles WHERE user_id = $1`,
    [user.id],
  );
  const me = await one<{ city: string | null }>(`SELECT city FROM users WHERE id = $1`, [user.id]);

  return (
    <div className="space-y-4">
      <PageTitle sub={displayPhone(user.phone)}>{T('بيانات الشركة', 'Company details')}</PageTitle>
      {sp.saved ? <Notice tone="success">{T('تم الحفظ.', 'Saved.')}</Notice> : null}

      <form action={saveEmployerProfile} className="card space-y-4 p-4">
        <ImageInput name="logo" label={T('لوجو الشركة', 'Company logo')} initial={profile?.logo} />
        <Field label={T('اسم الشركة أو الورشة', 'Company or workshop name')} name="company_name" defaultValue={profile?.company_name || ''} required />
        <Select
          label={T('نوع النشاط', 'Type of business')}
          name="business_type"
          options={BUSINESS_TYPES.map((b) => ({ value: b.value, label: b[lang] }))}
          defaultValue={profile?.business_type || 'company'}
        />
        <Field label={T('اسم المسؤول', 'Contact person')} name="name" defaultValue={user.name || ''} />
        <Field label={T('رقم الموبايل للتواصل', 'Contact mobile number')} name="phone" type="tel" inputMode="tel" defaultValue={user.phone || ''} placeholder="01xxxxxxxxx" />
        <Select
          label={T('المحافظة', 'Governorate')}
          name="governorate"
          options={GOVERNORATES.map((g) => ({ value: g.slug, label: g[lang] }))}
          defaultValue={user.governorate || ''}
        />
        <Field label={T('المدينة أو المنطقة', 'City or area')} name="city" defaultValue={me?.city || ''} />
        <button className="btn-primary w-full text-lg">{T('حفظ', 'Save')}</button>
      </form>
    </div>
  );
}
