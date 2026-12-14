'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { q } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { notify } from '@/lib/data';

export async function submitReport(formData: FormData) {
  const user = await requireUser();
  const targetType = String(formData.get('target_type') || 'job') === 'profile' ? 'profile' : 'job';
  const targetId = String(formData.get('target_id') || '');
  const reason = String(formData.get('reason') || 'other');
  const note = String(formData.get('note') || '').trim() || null;
  const back = String(formData.get('back') || '/jobs');
  if (targetId) {
    await q(`INSERT INTO reports (reporter_id, target_type, target_id, reason, note) VALUES ($1,$2,$3,$4,$5)`, [
      user.id, targetType, targetId, reason, note,
    ]);
    const admins = await q<{ id: string }>(`SELECT id FROM users WHERE role = 'admin'`);
    for (const a of admins) {
      await notify(a.id, 'report', 'وصل بلاغ جديد محتاج مراجعة.', 'A new report needs review.', '/admin/reports');
    }
  }
  redirect(`${back}${back.includes('?') ? '&' : '?'}reported=1`);
}

export async function submitRating(formData: FormData) {
  const user = await requireUser();
  const jobId = String(formData.get('job_id') || '');
  const rateeId = String(formData.get('ratee_id') || '');
  const stars = Number(formData.get('stars') || 0);
  const comment = String(formData.get('comment') || '').trim() || null;
  if (!jobId || !rateeId || stars < 1 || stars > 5) redirect(`/rate/${jobId}?e=1`);

  const job = await q<{ employer_id: string }>(`SELECT employer_id FROM jobs WHERE id = $1`, [jobId]);
  if (!job[0]) redirect('/');
  const isParty = job[0].employer_id === user.id || Boolean(
    (await q(`SELECT 1 FROM applications WHERE job_id = $1 AND worker_id = $2 AND status = 'accepted'`, [jobId, user.id]))[0],
  );
  if (!isParty) redirect('/');

  await q(
    `INSERT INTO ratings (job_id, rater_id, ratee_id, stars, comment) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (job_id, rater_id) DO UPDATE SET stars = $4, comment = $5`,
    [jobId, user.id, rateeId, stars, comment],
  );

  const rateeRole = await q<{ role: string }>(`SELECT role FROM users WHERE id = $1`, [rateeId]);
  const table = rateeRole[0]?.role === 'employer' ? 'employer_profiles' : 'worker_profiles';
  await q(
    `INSERT INTO ${table} (user_id, rating_avg, rating_count)
     VALUES ($1, (SELECT avg(stars) FROM ratings WHERE ratee_id = $1), (SELECT count(*) FROM ratings WHERE ratee_id = $1))
     ON CONFLICT (user_id) DO UPDATE SET
       rating_avg = (SELECT avg(stars) FROM ratings WHERE ratee_id = $1),
       rating_count = (SELECT count(*) FROM ratings WHERE ratee_id = $1)`,
    [rateeId],
  );

  await notify(rateeId, 'rating', 'وصلتك تقييم جديد.', 'You received a new rating.', '/');
  redirect('/?rated=1');
}
