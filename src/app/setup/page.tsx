export const dynamic = 'force-dynamic';

export default function SetupPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-6">
      <div className="card p-5">
        <h1 className="text-xl font-black text-ink-900">الوليد جروب — التطبيق لسه محتاج قاعدة بيانات</h1>
        <p className="mt-2 text-sm leading-7 text-ink-700">
          النسخة دي اتنشرت بنجاح، بس قاعدة بيانات PostgreSQL لسه مش متوصلة. أول ما تتوصل، كل الصفحات هتشتغل
          عادي من غير أي تعديل في الكود.
        </p>
        <p className="mt-3 rounded-2xl bg-paper px-3 py-2 text-xs leading-6 text-ink-500" dir="ltr">
          Al Waleed Group is deployed. Connect a PostgreSQL database and set DATABASE_URL on this project, then
          redeploy. Every page works from that moment; nothing else needs to change.
        </p>
      </div>
      <div className="card p-5">
        <p className="text-sm font-bold text-ink-900">خطوات التشغيل</p>
        <ol className="mt-2 space-y-2 text-sm leading-7 text-ink-700">
          <li><span className="font-bold">١.</span> من لوحة Vercel افتح المشروع، بعدها تبويب Storage، بعدها Create Database، واختار Neon بخطة Free، وبعدها Connect.</li>
          <li><span className="font-bold">٢.</span> Vercel بيضيف المتغير DATABASE_URL لوحده، وبعدها اعمل Redeploy من تبويب Deployments.</li>
          <li><span className="font-bold">٣.</span> الجداول بتتعمل لوحدها وقت البناء من ملف db/schema.sql.</li>
        </ol>
      </div>
    </div>
  );
}
