import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { PageTitle } from '@/components/ui';
import { Icon } from '@/components/icon';

export const dynamic = 'force-dynamic';

export default async function LoginChooser() {
  const lang = await getLang();
  const T = tr(lang);

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle sub={T('اختار إزاي تحب تدخل. المسارين منفصلين: حساب الباي مش نفس حساب الويب.', 'Pick how you sign in. The two paths are separate: a Pi account is not a web account.')}>
        {T('دخول', 'Sign in')}
      </PageTitle>

      <Link href="/web/login" className="card block p-4">
        <Icon name="globe" className="h-7 w-7 text-brand-700" />
        <p className="mt-1 text-lg font-bold text-ink-900">{T('دخول عادي (إيميل أو موبايل)', 'Normal sign-in (email or mobile)')}</p>
        <p className="mt-1 text-sm leading-6 text-ink-500">
          {T('لللي بيفتح من أي متصفح. إيميل وباسورد، أو موبايل وكود.', 'For any browser: email and password, or mobile and a code.')}
        </p>
      </Link>

      <Link href="/pi/login" className="card block p-4">
        <Icon name="pi" className="h-7 w-7 text-brand-700" />
        <p className="mt-1 text-lg font-bold text-ink-900">{T('دخول بحساب الباي', 'Sign in with Pi')}</p>
        <p className="mt-1 text-sm leading-6 text-ink-500">
          {T('جوه متصفح الباي، من غير إيميل ولا باسورد.', 'Inside the Pi Browser, with no email or password.')}
        </p>
      </Link>

      <p className="text-center text-sm text-ink-500">
        {T('معندكش حساب؟', 'No account yet?')}{' '}
        <Link href="/web/signup?role=worker" className="font-bold text-brand-700">{T('حساب ويب', 'Web account')}</Link>
        {' · '}
        <Link href="/pi/signup?role=worker" className="font-bold text-brand-700">{T('حساب باي', 'Pi account')}</Link>
      </p>
    </div>
  );
}
