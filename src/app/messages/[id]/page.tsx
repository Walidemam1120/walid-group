import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getLang, tr } from '@/lib/i18n';
import { requireUser } from '@/lib/auth';
import { one, q } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { BackLink, PageTitle } from '@/components/ui';
import { sendMessage } from '@/actions/messages';

export const dynamic = 'force-dynamic';

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const lang = await getLang();
  const T = tr(lang);
  const user = await requireUser();
  const { id } = await params;

  const conv = await one<{ id: string; employer_id: string; worker_id: string; job_id: string | null }>(
    `SELECT id, employer_id, worker_id, job_id FROM conversations WHERE id = $1`,
    [id],
  );
  if (!conv) notFound();
  if (conv.employer_id !== user.id && conv.worker_id !== user.id) redirect('/messages');

  const otherId = conv.employer_id === user.id ? conv.worker_id : conv.employer_id;
  const other = await one<{ name: string | null; role: string; company_name: string | null }>(
    `SELECT u.name, u.role, ep.company_name FROM users u LEFT JOIN employer_profiles ep ON ep.user_id = u.id WHERE u.id = $1`,
    [otherId],
  );
  const job = conv.job_id
    ? await one<{ id: string; title: string }>(`SELECT id, title FROM jobs WHERE id = $1`, [conv.job_id])
    : null;

  const msgs = await q<{ id: string; sender_id: string; body: string; created_at: string }>(
    `SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC LIMIT 200`,
    [conv.id],
  );

  await q(`UPDATE messages SET read_at = now() WHERE conversation_id = $1 AND sender_id <> $2 AND read_at IS NULL`, [conv.id, user.id]);

  return (
    <div className="space-y-4">
      <BackLink href="/messages">{T('كل الرسائل', 'All messages')}</BackLink>
      <PageTitle sub={job ? `${T('بخصوص وظيفة', 'About')}: ${job.title}` : undefined}>
        {other?.role === 'employer' ? other.company_name || other.name : other?.name || T('محادثة', 'Conversation')}
      </PageTitle>

      <div className="space-y-2">
        {msgs.length === 0 ? (
          <p className="card px-4 py-6 text-center text-sm text-ink-500">
            {T('ابدأ الكلام: اسأل عن تفاصيل الشغل أو الميعاد.', 'Start the conversation: ask about the work or the timing.')}
          </p>
        ) : (
          msgs.map((m) => {
            const mine = m.sender_id === user.id;
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-6 ${mine ? 'bg-brand-600 text-white' : 'bg-white text-ink-900 border border-black/5'}`}>
                  <p className="whitespace-pre-line">{m.body}</p>
                  <p className={`mt-1 text-[10px] ${mine ? 'text-brand-100' : 'text-ink-300'}`}>{timeAgo(m.created_at, lang)}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form action={sendMessage} className="card sticky bottom-24 flex items-end gap-2 p-2">
        <input type="hidden" name="conversation_id" value={conv.id} />
        <textarea name="body" rows={1} required placeholder={T('اكتب رسالتك...', 'Write a message...')} className="input min-h-[48px] flex-1 resize-none" />
        <button className="btn-primary shrink-0 px-4 py-3">{T('إرسال', 'Send')}</button>
      </form>

      {job ? <Link href={`/jobs/${job.id}`} className="block text-center text-sm font-semibold text-brand-700">{T('شوف الوظيفة', 'View the job')}</Link> : null}
    </div>
  );
}
