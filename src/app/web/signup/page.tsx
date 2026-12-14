import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { webSignup } from '@/actions/web-auth';
import { Field, Notice, PageTitle, Select } from '@/components/ui';
import { GOVERNORATES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, { ar: string; en: string }> = {
  email: { ar: 'اكتب إيميل صحيح.', en: 'Enter a valid email.' },
  password: { ar: 'كلمة السر لازم ٦ حروف على الأقل.', en: 'Password must be at least 6 characters.' },
  name: { ar: 'اكتب اسمك.', en: 'Enter your name.' },
  governorate: { ar: 'اختار المحافظة.', en: 'Choose your governorate.' },
  exists: { ar: 'الإيميل ده متسجل قبل كده.', en: 'This email is already registered.' },
  server: { ar: 'حصل خطأ، جرّب تاني.', en: 'Something went wrong, try again.' },
};

export default async function WebSignupPage({ searchParams }: { searchParams: Promise<{ role?: string; e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const sp = await searchParams;
  const role = sp.role === 'employer' ? 'employer' : 'worker';
  const err = sp.e ? ERRORS[sp.e] : null;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle sub={T('حساب ويب بإيميل وكلمة سر. للدخول بالباي فيه مسار تاني.', 'A web account with email and password. Pi has its own path.')}>
        {T('حساب ويب جديد', 'New web account')}
      </PageTitle>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/web/signup?role=worker" className={`rounded-2xl border px-3 py-3 text-center text-sm font-bold ${role === 'worker' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-300/50 bg-white text-ink-500'}`}>👷 {T('بدوّر على شغل', 'Looking for work')}</Link>
        <Link href="/web/signup?role=employer" className={`rounded-2xl border px-3 py-3 text-center text-sm font-bold ${role === 'employer' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-300/50 bg-white text-ink-500'}`}>🏢 {T('محتاج عمالة', 'Hiring')}</Link>
      </div>

      {err ? <Notice tone="error">{T(err.ar, err.en)}</Notice> : null}

      <form action={webSignup} className="card space-y-4 p-4">
        <input type="hidden" name="role" value={role} />
        <Field label={T('الاسم', 'Name')} name="name" required />
        <Field label={T('الإيميل', 'Email')} name="email" type="email" placeholder="name@example.com" required />
        <Field label={T('كلمة السر', 'Password')} name="password" type="password" required hint={T('٦ حروف على الأقل.', 'At least 6 characters.')} />
        <Select label={T('المحافظة', 'Governorate')} name="governorate" options={GOVERNORATES.map((g) => ({ value: g.slug, label: g[lang] }))} required placeholder={T('اختار المحافظة', 'Choose governorate')} />
        <Field label={T('المدينة أو المنطقة', 'City or area')} name="city" placeholder={T('مثال: المعادي', 'e.g. Maadi')} />
        {role === 'employer' ? (
          <Notice tone="info">{T('أصحاب العمل بيبدأوا بتجربة مجانية تنشر وظيفة واحدة.', 'Employers start with a free trial that posts one job.')}</Notice>
        ) : null}
        <button className="btn-primary w-full text-lg">{T('إنشاء الحساب', 'Create account')}</button>
      </form>

      <p className="text-center text-sm text-ink-500">
        {T('عندك حساب؟', 'Already have an account?')}{' '}
        <Link href="/web/login" className="font-bold text-brand-700">{T('ادخل', 'Sign in')}</Link>
        {' · '}
        <Link href={`/pi/signup?role=${role}`} className="font-bold text-brand-700">{T('تسجيل بحساب الباي', 'Sign up with Pi')}</Link>
      </p>
    </div>
  );
}
