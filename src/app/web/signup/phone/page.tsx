import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { smsEnabled } from '@/lib/sms';
import { requestPhoneCode, verifyPhoneCode } from '@/actions/web-auth';
import { Field, Notice, PageTitle, Select } from '@/components/ui';
import { GOVERNORATES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const ERRORS: Record<string, { ar: string; en: string }> = {
  phone: { ar: 'اكتب رقم موبايل مصري صحيح.', en: 'Enter a valid Egyptian mobile number.' },
  sms: { ar: 'مزود الرسائل مش متظبط على السيرفر، فالكود مش هيتابعت. استخدم الإيميل دلوقتي.', en: 'No SMS gateway is configured on this deployment, so the code cannot be sent. Use email for now.' },
  send: { ar: 'الكود مابعتش. جرّب تاني.', en: 'The code did not send. Try again.' },
  code: { ar: 'الكود غلط أو انتهت صلاحيته.', en: 'Wrong or expired code.' },
  fields: { ar: 'كمّل الاسم والمحافظة.', en: 'Fill your name and governorate.' },
  server: { ar: 'حصل خطأ، جرّب تاني.', en: 'Something went wrong, try again.' },
};

export default async function PhoneAuthPage({ searchParams }: { searchParams: Promise<{ role?: string; phone?: string; e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const sp = await searchParams;
  const role = sp.role === 'employer' ? 'employer' : 'worker';
  const err = sp.e ? ERRORS[sp.e] : null;
  const enabled = smsEnabled();
  const phone = sp.phone || '';

  return (
    <div className="mx-auto max-w-md space-y-4">
      <PageTitle sub={T('دخول أو تسجيل بالموبايل وكود التحقق.', 'Sign in or sign up with your mobile and a code.')}>
        {T('الموبايل والكود', 'Mobile and code')}
      </PageTitle>

      {err ? <Notice tone="error">{T(err.ar, err.en)}</Notice> : null}
      {!enabled ? (
        <Notice tone="warn">
          {T(
            'مفيش مزود رسائل متوصل بالسيرفر ده، فكود التحقق مش هيتابعت. سجّل بالإيميل من هنا: ',
            'No SMS gateway is connected to this deployment, so the verification code cannot be sent. Sign up with email instead: ',
          )}
          <Link href={`/web/signup?role=${role}`} className="font-bold underline">{T('تسجيل بالإيميل', 'email sign-up')}</Link>
        </Notice>
      ) : null}

      {!phone ? (
        <form action={requestPhoneCode} className="card space-y-4 p-4">
          <input type="hidden" name="role" value={role} />
          <Field label={T('رقم الموبايل', 'Mobile number')} name="phone" type="tel" inputMode="tel" placeholder="01xxxxxxxxx" required />
          <button className="btn-primary w-full text-lg" disabled={!enabled}>{T('ابعت الكود', 'Send code')}</button>
        </form>
      ) : (
        <form action={verifyPhoneCode} className="card space-y-4 p-4">
          <input type="hidden" name="role" value={role} />
          <input type="hidden" name="phone" value={phone} />
          <p className="text-sm text-ink-700">{T('بعتنالك كود على', 'We sent a code to')} <span dir="ltr" className="font-bold">{phone}</span></p>
          <Field label={T('كود التحقق', 'Verification code')} name="code" inputMode="numeric" placeholder="123456" required />
          <Field label={T('الاسم', 'Name')} name="name" />
          <Select label={T('المحافظة', 'Governorate')} name="governorate" options={GOVERNORATES.map((g) => ({ value: g.slug, label: g[lang] }))} placeholder={T('اختار المحافظة', 'Choose governorate')} />
          <Field label={T('المدينة أو المنطقة', 'City or area')} name="city" />
          <button className="btn-primary w-full text-lg">{T('تأكيد ودخول', 'Confirm and sign in')}</button>
        </form>
      )}

      <p className="text-center text-sm text-ink-500">
        <Link href="/web/login" className="font-bold text-brand-700">{T('دخول بالإيميل', 'Email sign-in')}</Link>
        {' · '}
        <Link href={`/web/signup?role=${role}`} className="font-bold text-brand-700">{T('تسجيل بالإيميل', 'Email sign-up')}</Link>
      </p>
    </div>
  );
}
