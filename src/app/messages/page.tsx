import Link from 'next/link';
import { getLang, tr } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { EmptyState, PageTitle } from '@/components/ui';
import { Icon } from '@/components/icon';

export const dynamic = 'force-dynamic';

export default async function MessagesPage() {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireUser();

  const rows = await q<{
    id: string; last_message_at: string; other_name: string | null; company_name: string | null;
    last_body: string | null; last_sender: string | null; unread: string;
  }>(
    `SELECT c.id, c.last_message_at,
            u.name AS other_name, ep.company_name,
            (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_body,
            (SELECT sender_id FROM messages m WHERE m.conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_sender,
            (SELECT count(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id <> $1 AND m.read_at IS NULL)::text AS unread
       FROM conversations c
       JOIN users u ON u.id = CASE WHEN c.employer_id = $1 THEN c.worker_id ELSE c.employer_id END
       LEFT JOIN employer_profiles ep ON ep.user_id = c.employer_id
      WHERE c.employer_id = $1 OR c.worker_id = $1
      ORDER BY c.last_message_at DESC`,
    [user.id],
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={T('كل الكلام بينك وبين الطرف التاني جوه التطبيق.', 'Every conversation stays inside the app.')}>
        {T('الرسائل', 'Messages')}
      </PageTitle>

      {rows.length === 0 ? (
        <EmptyState
          icon="💬"
          title={T('مفيش رسائل لسه', 'No messages yet')}
          hint={
            user.role === 'employer'
              ? T('افتح متقدم على وظيفة وابدأ تكلمه من هنا.', 'Open an applicant and start the conversation from there.')
              : T('قدّم على وظيفة، وبعدها تقدر تكلم صاحب العمل من صفحة الوظيفة.', 'Apply to a job, then message the employer from the job page.')
          }
          action={<Link href={user.role === 'employer' ? '/employer/jobs' : '/jobs'} className="btn-secondary">{user.role === 'employer' ? T('وظائفي', 'My jobs') : T('شوف الوظائف', 'Browse jobs')}</Link>}
        />
      ) : (
        <div className="card divide-y divide-black/5">
          {rows.map((r) => {
            const unread = Number(r.unread);
            const name = user.role === 'worker' ? r.company_name || r.other_name : r.other_name;
            return (
              <Link key={r.id} href={`/messages/${r.id}`} className="flex items-start gap-3 px-4 py-3">
                <Icon name="chat" className="mt-0.5 h-5 w-5 text-brand-700" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-ink-900">{name}</span>
                    <span className="shrink-0 text-[11px] text-ink-300">{timeAgo(r.last_message_at, lang)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-ink-500">
                    {r.last_sender === user.id ? `${T('أنت:', 'You:')} ` : ''}
                    {r.last_body || ''}
                  </span>
                </span>
                {unread > 0 ? (
                  <span className="mt-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">{unread}</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
