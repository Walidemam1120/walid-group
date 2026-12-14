'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { normalizePhone, requireUser } from '@/lib/auth';
import { notify, postingGate } from '@/lib/data';

export async function saveEmployerProfile(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'employer') redirect('/');
  const company = String(formData.get('company_name') || '').trim();
  const business = String(formData.get('business_type') || 'company');
  const logo = String(formData.get('logo') || '') || null;
  const name = String(formData.get('name') || '').trim();
  const governorate = String(formData.get('governorate') || '');
  const city = String(formData.get('city') || '').trim();
  const phoneRaw = String(formData.get('phone') || '').trim();
  const phone = phoneRaw ? normalizePhone(phoneRaw) : null;

  await q(`UPDATE users SET name = $2, governorate = $3, city = $4, phone = COALESCE($5, phone) WHERE id = $1`, [
    user.id, name || null, governorate || null, city || null, phone,
  ]);
  await q(
    `INSERT INTO employer_profiles (user_id, company_name, business_type, logo, updated_at)
     VALUES ($1,$2,$3,$4, now())
     ON CONFLICT (user_id) DO UPDATE SET company_name = $2, business_type = $3, logo = COALESCE($4, employer_profiles.logo), updated_at = now()`,
    [user.id, company || null, business, logo],
  );
  revalidatePath('/employer');
  redirect('/employer/profile?saved=1');
}

export async function createJob(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'employer') redirect('/');
  const gate = await postingGate(user.id);
  if (!gate.allowed) redirect(`/employer/subscription?e=${gate.reason}`);

  const title = String(formData.get('title') || '').trim();
  const category = String(formData.get('category') || '');
  const description = String(formData.get('description') || '').trim();
  const governorate = String(formData.get('governorate') || '');
  const area = String(formData.get('area') || '').trim() || null;
  const payAmount = Number(formData.get('pay_amount') || 0);
  const payType = String(formData.get('pay_type') || 'daily');
  const duration = String(formData.get('duration') || '').trim() || null;
  const workers = Math.max(1, Number(formData.get('workers_needed') || 1));
  const contactRaw = String(formData.get('contact_phone') || '');
  const contact = normalizePhone(contactRaw) || user.phone;

  if (!title || !description || !category || !governorate || !(payAmount > 0) || !contact) {
    redirect('/employer/jobs/new?e=fields');
  }

  const job = await one<{ id: string }>(
    `INSERT INTO jobs (employer_id, title, category, description, governorate, area, pay_amount, pay_type, duration, workers_needed, contact_phone)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [user.id, title, category, description, governorate, area, Math.round(payAmount), payType, duration, workers, contact],
  );
  revalidatePath('/jobs');
  redirect(`/employer/jobs/${job?.id ?? ''}?created=1`);
}

export async function closeJob(formData: FormData) {
  const user = await requireUser();
  const jobId = String(formData.get('job_id') || '');
  const job = await one<{ id: string; title: string }>(`SELECT id, title FROM jobs WHERE id = $1 AND employer_id = $2`, [jobId, user.id]);
  if (job) {
    await q(`UPDATE jobs SET status = 'closed', closed_at = now() WHERE id = $1`, [jobId]);
    const accepted = await q<{ worker_id: string }>(
      `SELECT worker_id FROM applications WHERE job_id = $1 AND status = 'accepted'`,
      [jobId],
    );
    for (const a of accepted) {
      await notify(a.worker_id, 'job_closed',
        `صاحب العمل قفل وظيفة «${job.title}». تقدر تقيّمه دلوقتي.`,
        `The employer closed "${job.title}". You can rate them now.`,
        `/rate/${jobId}`);
    }
  }
  revalidatePath('/employer/jobs');
  redirect('/employer/jobs');
}

export async function decideApplication(formData: FormData) {
  const user = await requireUser();
  const applicationId = String(formData.get('application_id') || '');
  const decision = String(formData.get('decision') || '');
  if (!['accepted', 'rejected'].includes(decision)) redirect('/employer/jobs');

  const row = await one<{ id: string; worker_id: string; job_id: string; title: string }>(
    `SELECT a.id, a.worker_id, a.job_id, j.title
       FROM applications a JOIN jobs j ON j.id = a.job_id
      WHERE a.id = $1 AND j.employer_id = $2`,
    [applicationId, user.id],
  );
  if (!row) redirect('/employer/jobs');

  await q(`UPDATE applications SET status = $2, decided_at = now() WHERE id = $1`, [row.id, decision]);
  await notify(
    row.worker_id,
    decision === 'accepted' ? 'application_accepted' : 'application_rejected',
    decision === 'accepted'
      ? `تم قبول طلبك على وظيفة «${row.title}». بيانات التواصل ظهرت في صفحة الوظيفة.`
      : `تم رفض طلبك على وظيفة «${row.title}».`,
    decision === 'accepted'
      ? `Your application for "${row.title}" was accepted. Contact details are on the job page.`
      : `Your application for "${row.title}" was rejected.`,
    `/jobs/${row.job_id}`,
  );
  revalidatePath(`/employer/jobs/${row.job_id}`);
}

export async function sendOffer(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'employer') redirect('/');
  const workerId = String(formData.get('worker_id') || '');
  const message = String(formData.get('message') || '').trim();
  const jobId = String(formData.get('job_id') || '') || null;
  const gate = await postingGate(user.id);
  if (!gate.allowed || !gate.sub?.can_browse_workers) redirect('/employer/subscription?e=workers');

  if (workerId && message) {
    await q(`INSERT INTO offers (employer_id, worker_id, job_id, message) VALUES ($1,$2,$3,$4)`, [user.id, workerId, jobId, message]);
    const company = await one<{ company_name: string | null }>(`SELECT company_name FROM employer_profiles WHERE user_id = $1`, [user.id]);
    await notify(workerId, 'offer',
      `وصلتك دعوة شغل من ${company?.company_name || 'صاحب عمل'}.`,
      `You received a job offer from ${company?.company_name || 'an employer'}.`,
      '/worker');
  }
  redirect('/employer/workers?sent=1');
}

export async function requestSubscription(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'employer') redirect('/');
  const planId = Number(formData.get('plan_id') || 0);
  const method = String(formData.get('method') || 'instapay') === 'vodafone_cash' ? 'vodafone_cash' : 'instapay';
  const screenshot = String(formData.get('screenshot') || '') || null;
  const note = String(formData.get('note') || '').trim() || null;

  const plan = await one<{ id: number; price_egp: number; name_ar: string; name_en: string }>(
    `SELECT id, price_egp, name_ar, name_en FROM plans WHERE id = $1 AND active = true AND is_trial = false`,
    [planId],
  );
  if (!plan) redirect('/employer/subscription?e=plan');

  await q(
    `INSERT INTO subscription_requests (employer_id, plan_id, amount_egp, method, screenshot, note)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [user.id, plan.id, plan.price_egp, method, screenshot, note],
  );
  const admins = await q<{ id: string }>(`SELECT id FROM users WHERE role = 'admin'`);
  for (const a of admins) {
    await notify(a.id, 'subscription_request',
      `طلب اشتراك جديد محتاج مراجعة (${plan.name_ar}).`,
      `A new subscription request needs review (${plan.name_en}).`,
      '/admin/requests');
  }
  revalidatePath('/employer/subscription');
  redirect('/employer/subscription?sent=1');
}
