import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { piConfig } from '@/lib/pi';
import { PiSignIn } from '@/components/pi-sign-in';
import { Notice, PageTitle } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function PiSignupPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const sp = await searchParams;
  const role = sp.role === 'employer' ? 'employer' : 'worker';
  const pi = piConfig();

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle sub={T('حساب باي منفصل عن حساب الويب. اختار نوعك وادخل بحساب الباي.', 'A Pi account is separate from a web account. Pick your type and continue with Pi.')}>
        {T('حساب باي جديد', 'New Pi account')}
      </PageTitle>

      <div className="grid grid-cols-2 gap-2">
        <Link href="/pi/signup?role=worker" className={`rounded-2xl border px-3 py-4 text-center text-sm font-bold ${role === 'worker' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-300/50 bg-white text-ink-500'}`}><span className="block text-2xl" aria-hidden>👷</span>{T('بدوّر على شغل', 'Looking for work')}</Link>
        <Link href="/pi/signup?role=employer" className={`rounded-2xl border px-3 py-4 text-center text-sm font-bold ${role === 'employer' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-300/50 bg-white text-ink-500'}`}><span className="block text-2xl" aria-hidden>🏢</span>{T('محتاج عمالة', 'Hiring')}</Link>
      </div>

      {pi.enabled ? (
        <div className="card space-y-3 p-4">
          <PiSignIn
            role={role}
            sandbox={pi.sandbox}
            label={role === 'employer' ? T('سجّل كصاحب عمل بالباي', 'Sign up as employer with Pi') : T('سجّل كباحث عن شغل بالباي', 'Sign up as worker with Pi')}
            busyLabel={T('جاري التحقق...', 'Checking...')}
            hint={T('حساب الباي هو حسابك هنا. بيشتغل جوه متصفح الباي.', 'Your Pi account is your account here. Works inside Pi Browser.')}
            errorLabel={T('مقدرناش نكمل التسجيل. جرّب تاني من متصفح الباي.', 'Could not finish signing up. Try again inside Pi Browser.')}
          />
        </div>
      ) : (
        <Notice tone="warn">
          {T('مسار الباي مش مفعّل على السيرفر ده لسه (مفتاح التطبيق مش متظبط).', 'The Pi path is not enabled on this deployment yet (app API key not set).')}
        </Notice>
      )}

      <p className="text-center text-sm text-ink-500">
        {T('عندك حساب؟', 'Already have an account?')}{' '}
        <Link href="/pi/login" className="font-bold text-brand-700">{T('ادخل بالباي', 'Pi sign-in')}</Link>
        {' · '}
        <Link href={`/web/signup?role=${role}`} className="font-bold text-brand-700">{T('حساب ويب', 'Web account')}</Link>
      </p>
    </div>
  );
}
