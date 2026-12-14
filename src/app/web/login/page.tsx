import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { webLogin } from '@/actions/web-auth';
import { Field, Notice, PageTitle } from '@/components/ui';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, { ar: string; en: string }> = {
  email: { ar: 'اكتب إيميل صحيح.', en: 'Enter a valid email.' },
  credentials: { ar: 'الإيميل أو كلمة السر غلط.', en: 'Wrong email or password.' },
  suspended: { ar: 'الحساب موقوف. كلم إدارة التطبيق.', en: 'This account is suspended. Contact the app admin.' },
};

export default async function WebLoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const sp = await searchParams;
  const err = sp.e ? ERRORS[sp.e] : null;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle sub={T('بحساب الويب: إيميل وكلمة سر.', 'Web account: email and password.')}>{T('دخول عادي', 'Sign in')}</PageTitle>
      {err ? <Notice tone="error">{T(err.ar, err.en)}</Notice> : null}

      <form action={webLogin} className="card space-y-4 p-4">
        <Field label={T('الإيميل', 'Email')} name="email" type="email" inputMode="text" placeholder="name@example.com" required />
        <Field label={T('كلمة السر', 'Password')} name="password" type="password" required />
        <button className="btn-primary w-full text-lg">{T('دخول', 'Sign in')}</button>
      </form>

      <p className="text-center text-sm text-ink-500">
        {T('معندكش حساب؟', 'No account yet?')}{' '}
        <Link href="/web/signup?role=worker" className="font-bold text-brand-700">{T('سجّل', 'Sign up')}</Link>
        {' · '}
        <Link href="/web/signup/phone?role=worker" className="font-bold text-brand-700">{T('دخول بالموبايل', 'Mobile sign-in')}</Link>
        {' · '}
        <Link href="/pi/login" className="font-bold text-brand-700">{T('دخول بالباي', 'Pi sign-in')}</Link>
      </p>
    </div>
  );
}
