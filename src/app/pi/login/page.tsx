import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { piConfig } from '@/lib/pi';
import { PiSignIn } from '@/components/pi-sign-in';
import { Notice, PageTitle } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function PiLoginPage() {
  const lang = await getLang();
  const T = tr(lang);
  const pi = piConfig();

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle sub={T('مسار الباي: الدخول بحساب الباي بس، من غير إيميل ولا كلمة سر.', 'Pi path: Pi account only, no email or password.')}>
        {T('دخول بحساب الباي', 'Pi sign-in')}
      </PageTitle>

      {pi.enabled ? (
        <div className="card space-y-3 p-4">
          <PiSignIn
            sandbox={pi.sandbox}
            label={T('ادخل بحساب الباي', 'Continue with Pi')}
            busyLabel={T('جاري التحقق...', 'Checking...')}
            hint={T(
              'بيشتغل جوه متصفح الباي (Pi Browser). لو فتحت من متصفح عادي، افتح الرابط جوه الباي.',
              'Works inside the Pi Browser. If you are on a normal browser, open this link in Pi Browser.',
            )}
            noAccount={T('مفيش حساب باي مسجل. اعمل حساب باي الأول.', 'No Pi account registered yet. Create a Pi account first.')}
            errorLabel={T('مقدرناش ندخلك. جرّب تاني من متصفح الباي.', 'Could not sign you in. Try again inside Pi Browser.')}
          />
        </div>
      ) : (
        <Notice tone="warn">
          {T('مسار الباي مش مفعّل على السيرفر ده لسه (مفتاح التطبيق مش متظبط).', 'The Pi path is not enabled on this deployment yet (app API key not set).')}
        </Notice>
      )}

      <p className="text-center text-sm text-ink-500">
        {T('معندكش حساب باي؟', 'No Pi account yet?')}{' '}
        <Link href="/pi/signup?role=worker" className="font-bold text-brand-700">{T('سجّل بالباي', 'Sign up with Pi')}</Link>
        {' · '}
        <Link href="/web/login" className="font-bold text-brand-700">{T('دخول الويب', 'Web sign-in')}</Link>
      </p>
    </div>
  );
}
