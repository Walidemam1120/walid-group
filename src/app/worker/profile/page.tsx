import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { one } from '@/lib/db';
import { GOVERNORATES } from '@/lib/constants';
import { categories } from '@/lib/data';
import { Field, Notice, PageTitle, Select, TextArea } from '@/components/ui';
import { ImageInput } from '@/components/image-input';
import { saveWorkerProfile } from '@/actions/worker';

export const dynamic = 'force-dynamic';

export default async function WorkerProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireRole('worker');
  const sp = await searchParams;
  const profile = await one<{
    photo: string | null; category: string | null; years_experience: number | null; daily_rate: number | null;
    bio: string | null; available: boolean;
  }>(`SELECT photo, category, years_experience, daily_rate, bio, available FROM worker_profiles WHERE user_id = $1`, [user.id]);
  const cats = await categories();
  const me = await one<{ city: string | null }>(`SELECT city FROM users WHERE id = $1`, [user.id]);

  return (
    <div className="space-y-4">
      <PageTitle sub={T('البيانات دي اللي أصحاب العمل بيشوفوها.', 'This is what employers see.')}>
        {T('ملفي', 'My profile')}
      </PageTitle>
      {sp.saved ? <Notice tone="success">{T('تم الحفظ.', 'Saved.')}</Notice> : null}

      <form action={saveWorkerProfile} className="card space-y-4 p-4">
        <ImageInput name="photo" label={T('صورتك', 'Your photo')} initial={profile?.photo} round />
        <Field label={T('الاسم', 'Name')} name="name" defaultValue={user.name || ''} required />
        <Field label={T('رقم الموبايل للتواصل', 'Contact mobile number')} name="phone" type="tel" inputMode="tel" defaultValue={user.phone || ''} placeholder="01xxxxxxxxx" hint={T('بيظهر لصاحب العمل بعد قبول طلبك. الكلام العادي بيتم جوه التطبيق.', 'Shown to an employer after they accept you. Day-to-day talking happens in the app.')} />
        <Select
          label={T('المحافظة', 'Governorate')}
          name="governorate"
          options={GOVERNORATES.map((g) => ({ value: g.slug, label: g[lang] }))}
          defaultValue={user.governorate || ''}
          required
        />
        <Field label={T('المدينة أو المنطقة', 'City or area')} name="city" defaultValue={me?.city || ''} />
        <Select
          label={T('الحرفة الأساسية', 'Main category')}
          name="category"
          options={cats.map((c) => ({ value: c.slug, label: lang === 'ar' ? c.name_ar : c.name_en }))}
          defaultValue={profile?.category || ''}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label={T('سنين الخبرة', 'Years of experience')} name="years_experience" type="number" min={0} max={60} defaultValue={profile?.years_experience ?? ''} inputMode="numeric" />
          <Field label={T('الأجر اليومي (جنيه)', 'Daily rate (EGP)')} name="daily_rate" type="number" min={0} defaultValue={profile?.daily_rate ?? ''} inputMode="numeric" />
        </div>
        <TextArea label={T('نبذة عنك', 'Short bio')} name="bio" defaultValue={profile?.bio || ''} placeholder={T('شغلك إيه وخبرتك كام سنة', 'What you do and how long you have done it')} />
        <label className="flex items-center justify-between rounded-2xl bg-paper px-4 py-3">
          <span className="text-sm font-semibold text-ink-900">{T('متاح للشغل دلوقتي', 'Available for work now')}</span>
          <input type="checkbox" name="available" defaultChecked={profile?.available ?? true} className="h-6 w-6 accent-brand-600" />
        </label>
        <ImageInput
          name="id_photo"
          label={T('صورة البطاقة (اختياري، للتوثيق)', 'ID photo (optional, for verification)')}
          hint={T('بتتراجع من الإدارة وبتدي علامة موثّق.', 'Reviewed by the admin and gives a verified badge.')}
        />
        <button className="btn-primary w-full text-lg">{T('حفظ', 'Save')}</button>
      </form>
    </div>
  );
}
