'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { notify } from '@/lib/data';

async function conversationFor(employerId: string, workerId: string, jobId: string | null) {
  const existing = await one<{ id: string }>(
    `SELECT id FROM conversations WHERE employer_id = $1 AND worker_id = $2`,
    [employerId, workerId],
  );
  if (existing) return existing.id;
  const created = await one<{ id: string }>(
    `INSERT INTO conversations (employer_id, worker_id, job_id) VALUES ($1,$2,$3) RETURNING id`,
    [employerId, workerId, jobId],
  );
  return created?.id ?? null;
}

/** Worker opens a conversation with the employer of a job they applied to. */
export async function messageEmployer(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'worker') redirect('/');
  const jobId = String(formData.get('job_id') || '');
  const job = await one<{ employer_id: string }>(`SELECT employer_id FROM jobs WHERE id = $1`, [jobId]);
  if (!job) redirect('/jobs');
  const applied = await one<{ id: string }>(
    `SELECT id FROM applications WHERE job_id = $1 AND worker_id = $2`,
    [jobId, user.id],
  );
  if (!applied) redirect(`/jobs/${jobId}`);
  const convId = await conversationFor(job.employer_id, user.id, jobId);
  redirect(convId ? `/messages/${convId}` : '/messages');
}

/** Employer opens a conversation with a worker (applicant or from the worker search). */
export async function messageWorker(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'employer') redirect('/');
  const workerId = String(formData.get('worker_id') || '');
  const jobId = String(formData.get('job_id') || '') || null;
  const back = String(formData.get('back') || '/employer');
  if (!workerId) redirect(back);
  const convId = await conversationFor(user.id, workerId, jobId);
  redirect(convId ? `/messages/${convId}` : back);
}

export async function sendMessage(formData: FormData) {
  const user = await requireUser();
  const conversationId = String(formData.get('conversation_id') || '');
  const body = String(formData.get('body') || '').trim();
  if (!body) redirect(`/messages/${conversationId}`);

  const conv = await one<{ id: string; employer_id: string; worker_id: string }>(
    `SELECT id, employer_id, worker_id FROM conversations WHERE id = $1 AND ($2 = employer_id OR $2 = worker_id)`,
    [conversationId, user.id],
  );
  if (!conv) redirect('/messages');

  await q(`INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1,$2,$3)`, [conv.id, user.id, body.slice(0, 2000)]);
  await q(`UPDATE conversations SET last_message_at = now() WHERE id = $1`, [conv.id]);

  const other = conv.employer_id === user.id ? conv.worker_id : conv.employer_id;
  await notify(other, 'message',
    `رسالة جديدة من ${user.name || 'مستخدم'}.`,
    `New message from ${user.name || 'a user'}.`,
    `/messages/${conv.id}`);

  revalidatePath(`/messages/${conv.id}`);
  redirect(`/messages/${conv.id}`);
}
