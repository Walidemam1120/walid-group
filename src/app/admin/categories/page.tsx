import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { Chip, Field, Notice, PageTitle } from '@/components/ui';
import { saveCategory, toggleCategory } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<{ saved?: string; e?: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const sp = await searchParams;
  const cats = await q<{ slug: string; name_ar: string; name_en: string; active: boolean; jobs: string }>(
    `SELECT c.slug, c.name_ar, c.name_en, c.active, (SELECT count(*) FROM jobs j WHERE j.category = c.slug)::text AS jobs
       FROM categories c ORDER BY c.sort, c.name_ar`,
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('الحرف اللي بتظهر للعمال وأصحاب العمل.', 'The trades workers and employers choose from.')}>
        {T('الحرف', 'Categories')}
      </PageTitle>
      {sp.saved ? <Notice tone="success">{T('تم الحفظ.', 'Saved.')}</Notice> : null}
      {sp.e ? <Notice tone="error">{T('كمّل البيانات.', 'Fill the fields.')}</Notice> : null}

      <div className="card divide-y divide-black/5">
        {cats.map((c) => (
          <div key={c.slug} className="flex items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-900">{c.name_ar} <span className="font-normal text-ink-500">/ {c.name_en}</span></p>
              <p className="text-xs text-ink-300">{c.slug} · {Number(c.jobs)} {T('وظيفة', 'jobs')}</p>
            </div>
            <form action={toggleCategory}>
              <input type="hidden" name="slug" value={c.slug} />
              <button className={c.active ? 'chip bg-brand-50 text-brand-700' : 'chip bg-black/5 text-ink-500'}>
                {c.active ? T('مفعّلة', 'Active') : T('موقوفة', 'Off')}
              </button>
            </form>
          </div>
        ))}
      </div>

      <form action={saveCategory} className="card space-y-3 p-4">
        <h2 className="text-base font-bold text-ink-900">{T('إضافة أو تعديل حرفة', 'Add or edit a category')}</h2>
        <Field label={T('الكود (إنجليزي بدون مسافات)', 'Slug (english, no spaces)')} name="slug" placeholder="blacksmith" required />
        <Field label={T('الاسم بالعربي', 'Arabic name')} name="name_ar" required />
        <Field label={T('الاسم بالإنجليزي', 'English name')} name="name_en" required />
        <label className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <input type="checkbox" name="active" defaultChecked className="h-5 w-5 accent-brand-600" />
          {T('مفعّلة', 'Active')}
        </label>
        <button className="btn-primary w-full">{T('حفظ', 'Save')}</button>
        <p className="text-xs text-ink-500">{T('لو الكود موجود، البيانات بتتحدث.', 'If the slug exists, its names are updated.')}</p>
      </form>
    </div>
  );
}
