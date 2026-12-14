import { getLang, tr } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';
import { q } from '@/lib/db';
import { REPORT_REASONS } from '@/lib/constants';
import { timeAgo } from '@/lib/format';
import { EmptyState, PageTitle } from '@/components/ui';
import { resolveReport } from '@/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  const lang = await getLang();
  const T = tr(lang);
  await requireRole('admin');
  const reports = await q<{
    id: string; target_type: string; target_id: string; reason: string; note: string | null; created_at: string;
    reporter_name: string | null; job_title: string | null; target_name: string | null;
  }>(
    `SELECT r.id, r.target_type, r.target_id, r.reason, r.note, r.created_at,
            rep.name AS reporter_name,
            CASE WHEN r.target_type = 'job' THEN (SELECT title FROM jobs WHERE id = r.target_id) ELSE NULL END AS job_title,
            CASE WHEN r.target_type = 'profile' THEN (SELECT name FROM users WHERE id = r.target_id) ELSE NULL END AS target_name
       FROM reports r JOIN users rep ON rep.id = r.reporter_id
      WHERE r.status = 'open'
      ORDER BY r.created_at DESC LIMIT 100`,
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('بلاغات المستخدمين المفتوحة.', 'Open user reports.')}>{T('البلاغات', 'Reports')}</PageTitle>
      {reports.length === 0 ? (
        <EmptyState icon="🚩" title={T('مفيش بلاغات مفتوحة', 'No open reports')} hint={T('أي بلاغ جديد من المستخدمين هيظهر هنا.', 'New reports from users show up here.')} />
      ) : (
        <div className="space-y-2">
          {reports.map((r) => (
            <div key={r.id} className="card space-y-2 p-3">
              <p className="text-sm font-bold text-ink-900">
                {r.target_type === 'job' ? r.job_title : r.target_name}
              </p>
              <p className="text-xs text-ink-500">
                {REPORT_REASONS.find((x) => x.value === r.reason)?.[lang] || r.reason} · {r.reporter_name} · {timeAgo(r.created_at, lang)}
              </p>
              {r.note ? <p className="text-sm leading-6 text-ink-700">{r.note}</p> : null}
              <div className="flex flex-wrap gap-1.5">
                <form action={resolveReport}>
                  <input type="hidden" name="report_id" value={r.id} />
                  <input type="hidden" name="action" value="resolved" />
                  <button className="btn-secondary btn-sm">{T('تمت المعالجة', 'Resolve')}</button>
                </form>
                {r.target_type === 'job' ? (
                  <form action={resolveReport}>
                    <input type="hidden" name="report_id" value={r.id} />
                    <input type="hidden" name="action" value="resolved" />
                    <input type="hidden" name="also_remove" value="1" />
                    <button className="btn-danger btn-sm">{T('احذف الوظيفة', 'Remove job')}</button>
                  </form>
                ) : null}
                <form action={resolveReport}>
                  <input type="hidden" name="report_id" value={r.id} />
                  <input type="hidden" name="action" value="dismissed" />
                  <button className="btn-ghost btn-sm">{T('تجاهل', 'Dismiss')}</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
