'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { normalizePhone, requireUser } from '@/lib/auth';
import { notify } from '@/lib/data';

export async function saveWorkerProfile(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'worker') redirect('/');
  const name = String(formData.get('name') || '').trim();
  const governorate = String(formData.get('governorate') || '');
  const city = String(formData.get('city') || '').trim();
  const category = String(formData.get('category') || '');
  const years = Number(formData.get('years_experience') || 0) || null;
  const rate = Number(formData.get('daily_rate') || 0) || null;
  const bio = String(formData.get('bio') || '').trim() || null;
  const available = String(formData.get('available') || '') === 'on';
  const photo = String(formData.get('photo') || '') || null;
  const phoneRaw = String(formData.get('phone') || '').trim();
  const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
  const idPhoto = String(formData.get('id_photo') || '') || null;

  await q(`UPDATE users SET name = $2, governorate = $3, city = $4, id_photo = COALESCE($5, id_photo), phone = COALESCE($6, phone) WHERE id = $1`, [
    user.id, name || null, governorate || null, city || null, idPhoto, phone,
  ]);
  await q(
    `INSERT INTO worker_profiles (user_id, photo, category, years_experience, daily_rate, bio, available, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7, now())
     ON CONFLICT (user_id) DO UPDATE SET photo = COALESCE($2, worker_profiles.photo), category = $3,
       years_experience = $4, daily_rate = $5, bio = $6, available = $7, updated_at = now()`,
    [user.id, photo, category || null, years, rate, bio, available],
  );
  revalidatePath('/worker');
  revalidatePath('/worker/profile');
  redirect('/worker/profile?saved=1');
}

export async function applyToJob(formData: FormData) {
  const user = await requireUser();
  const jobId = String(formData.get('job_id') || '');
  if (user.role !== 'worker') redirect(`/jobs/${jobId}`);
  const job = await one<{ id: string; employer_id: string; title: string; status: string }>(
    `SELECT id, employer_id, title, status FROM jobs WHERE id = $1`,
    [jobId],
  );
  if (!job || job.status !== 'open') redirect(`/jobs/${jobId}?e=closed`);

  const existing = await one<{ id: string; status: string }>(
    `SELECT id, status FROM applications WHERE job_id = $1 AND worker_id = $2`,
    [jobId, user.id],
  );
  if (existing) {
    await q(`UPDATE applications SET status = 'pending', created_at = now(), decided_at = NULL WHERE id = $1`, [existing.id]);
  } else {
    await q(`INSERT INTO applications (job_id, worker_id) VALUES ($1,$2)`, [jobId, user.id]);
  }
  await notify(
    job.employer_id, 'application',
    `${user.name || 'عامل'} قدّم على وظيفة «${job.title}».`,
    `${user.name || 'A worker'} applied to "${job.title}".`,
    `/employer/jobs/${jobId}`,
  );
  revalidatePath(`/jobs/${jobId}`);
  redirect(`/jobs/${jobId}?applied=1`);
}

export async function withdrawApplication(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('application_id') || '');
  await q(`UPDATE applications SET status = 'withdrawn', decided_at = now() WHERE id = $1 AND worker_id = $2 AND status = 'pending'`, [id, user.id]);
  revalidatePath('/worker/applications');
}

export async function respondOffer(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get('offer_id') || '');
  const decision = String(formData.get('decision') || '');
  if (!['accepted', 'declined'].includes(decision)) redirect('/worker');
  const offer = await one<{ id: string; employer_id: string }>(`SELECT id, employer_id FROM offers WHERE id = $1 AND worker_id = $2`, [id, user.id]);
  if (offer) {
    await q(`UPDATE offers SET status = $2 WHERE id = $1`, [id, decision]);
    await notify(
      offer.employer_id, 'offer',
      `${user.name || 'عامل'} ${decision === 'accepted' ? 'قبل' : 'رفض'} عرض العمل.`,
      `${user.name || 'A worker'} ${decision === 'accepted' ? 'accepted' : 'declined'} your job offer.`,
      '/employer',
    );
  }
  revalidatePath('/worker');
}

export async function markNotificationsRead() {
  const user = await requireUser();
  await q(`UPDATE notifications SET read = true WHERE user_id = $1 AND read = false`, [user.id]);
  revalidatePath('/notifications');
}
