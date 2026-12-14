'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { notify } from '@/lib/data';

export async function setUserFlags(formData: FormData) {
  const admin = await requireRole('admin');
  const userId = String(formData.get('user_id') || '');
  const field = String(formData.get('field') || '');
  const value = String(formData.get('value') || '') === '1';
  if (userId === admin.id && field === 'suspended' && value) redirect('/admin/users?e=self');
  if (!['suspended', 'verified_badge', 'phone_verified'].includes(field)) redirect('/admin/users');
  await q(`UPDATE users SET ${field} = $2 WHERE id = $1`, [userId, value]);
  if (field === 'suspended' && value) {
    await notify(userId, 'suspended', 'تم إيقاف حسابك. كلم إدارة التطبيق.', 'Your account was suspended. Contact the app admin.', '/');
  }
  if (field === 'verified_badge' && value) {
    await notify(userId, 'verified', 'تم توثيق حسابك ✔', 'Your account is verified ✔', '/');
  }
  revalidatePath('/admin/users');
}

export async function removeJob(formData: FormData) {
  await requireRole('admin');
  const jobId = String(formData.get('job_id') || '');
  const job = await one<{ employer_id: string; title: string }>(`SELECT employer_id, title FROM jobs WHERE id = $1`, [jobId]);
  await q(`UPDATE jobs SET status = 'removed' WHERE id = $1`, [jobId]);
  if (job) {
    await notify(job.employer_id, 'job_removed',
      `تم حذف وظيفة «${job.title}» بواسطة الإدارة.`,
      `Your job "${job.title}" was removed by the admin.`,
      '/employer/jobs');
  }
  revalidatePath('/admin/jobs');
  revalidatePath('/jobs');
}

export async function resolveReport(formData: FormData) {
  const admin = await requireRole('admin');
  const reportId = String(formData.get('report_id') || '');
  const action = String(formData.get('action') || 'resolved');
  const alsoRemove = String(formData.get('also_remove') || '') === '1';
  const report = await one<{ id: string; target_type: string; target_id: string }>(
    `SELECT id, target_type, target_id FROM reports WHERE id = $1`,
    [reportId],
  );
  if (!report) redirect('/admin/reports');
  await q(`UPDATE reports SET status = $2, resolved_at = now(), resolved_by = $3 WHERE id = $1`, [
    reportId, action === 'dismissed' ? 'dismissed' : 'resolved', admin.id,
  ]);
  if (alsoRemove && report.target_type === 'job') {
    await q(`UPDATE jobs SET status = 'removed' WHERE id = $1`, [report.target_id]);
  }
  revalidatePath('/admin/reports');
  redirect('/admin/reports');
}

export async function saveCategory(formData: FormData) {
  await requireRole('admin');
  const slug = String(formData.get('slug') || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const nameAr = String(formData.get('name_ar') || '').trim();
  const nameEn = String(formData.get('name_en') || '').trim();
  const active = String(formData.get('active') || '') === 'on';
  if (!slug || !nameAr || !nameEn) redirect('/admin/categories?e=fields');
  await q(
    `INSERT INTO categories (slug, name_ar, name_en, active, sort)
     VALUES ($1,$2,$3,$4, (SELECT COALESCE(max(sort),0)+10 FROM categories))
     ON CONFLICT (slug) DO UPDATE SET name_ar = $2, name_en = $3, active = $4`,
    [slug, nameAr, nameEn, active],
  );
  revalidatePath('/admin/categories');
  redirect('/admin/categories?saved=1');
}

export async function toggleCategory(formData: FormData) {
  await requireRole('admin');
  const slug = String(formData.get('slug') || '');
  await q(`UPDATE categories SET active = NOT active WHERE slug = $1`, [slug]);
  revalidatePath('/admin/categories');
}

export async function savePlan(formData: FormData) {
  await requireRole('admin');
  const id = Number(formData.get('id') || 0);
  const nameAr = String(formData.get('name_ar') || '').trim();
  const nameEn = String(formData.get('name_en') || '').trim();
  const price = Math.max(0, Number(formData.get('price_egp') || 0));
  const days = Math.max(1, Number(formData.get('duration_days') || 30));
  const maxJobs = Math.max(1, Number(formData.get('max_active_jobs') || 1));
  const browse = String(formData.get('can_browse_workers') || '') === 'on';
  const active = String(formData.get('active') || '') === 'on';
  if (!id) redirect('/admin/plans');
  await q(
    `UPDATE plans SET name_ar = $2, name_en = $3, price_egp = $4, duration_days = $5, max_active_jobs = $6,
       can_browse_workers = $7, active = $8 WHERE id = $1 AND is_trial = false`,
    [id, nameAr, nameEn, Math.round(price), days, maxJobs, browse, active],
  );
  revalidatePath('/admin/plans');
  redirect('/admin/plans?saved=1');
}

export async function saveSettings(formData: FormData) {
  await requireRole('admin');
  const entries: [string, string][] = [
    ['instapay_number', String(formData.get('instapay_number') || '').trim()],
    ['vodafone_cash_number', String(formData.get('vodafone_cash_number') || '').trim()],
    ['contact_whatsapp', String(formData.get('contact_whatsapp') || '').trim()],
    ['trial_days', String(Math.max(0, Number(formData.get('trial_days') || 0)))],
    ['trial_max_jobs', String(Math.max(1, Number(formData.get('trial_max_jobs') || 1)))],
  ];
  for (const [key, value] of entries) {
    await q(
      `INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = $2`,
      [key, value],
    );
  }
  // keep the free-trial plan in step with the trial settings
  await q(
    `UPDATE plans SET duration_days = $1, max_active_jobs = $2 WHERE is_trial = true`,
    [Math.max(0, Number(formData.get('trial_days') || 0)) || 14, Math.max(1, Number(formData.get('trial_max_jobs') || 1))],
  );
  revalidatePath('/admin/settings');
  redirect('/admin/settings?saved=1');
}

export async function decideSubscriptionRequest(formData: FormData) {
  const admin = await requireRole('admin');
  const requestId = String(formData.get('request_id') || '');
  const decision = String(formData.get('decision') || '');
  const row = await one<{ id: string; employer_id: string; plan_id: number; amount_egp: number; duration_days: number; name_ar: string; name_en: string }>(
    `SELECT r.id, r.employer_id, r.plan_id, r.amount_egp, p.duration_days, p.name_ar, p.name_en
       FROM subscription_requests r JOIN plans p ON p.id = r.plan_id
      WHERE r.id = $1 AND r.status = 'pending'`,
    [requestId],
  );
  if (!row) redirect('/admin/requests');

  if (decision === 'approve') {
    await q(`UPDATE subscription_requests SET status = 'approved', decided_at = now(), decided_by = $2 WHERE id = $1`, [row.id, admin.id]);
    await q(
      `INSERT INTO subscriptions (employer_id, plan_id, ends_at) VALUES ($1,$2, now() + ($3 || ' days')::interval)`,
      [row.employer_id, row.plan_id, String(row.duration_days)],
    );
    await notify(row.employer_id, 'subscription',
      `تم تفعيل اشتراكك (${row.name_ar}). مدة الاشتراك ${row.duration_days} يوم.`,
      `Your subscription is active (${row.name_en}) for ${row.duration_days} days.`,
      '/employer/subscription');
  } else {
    await q(`UPDATE subscription_requests SET status = 'rejected', decided_at = now(), decided_by = $2 WHERE id = $1`, [row.id, admin.id]);
    await notify(row.employer_id, 'subscription',
      'طلب الاشتراك مرفوض. راجع إثبات التحويل وابعت تاني.',
      'Your subscription request was rejected. Check the transfer proof and send again.',
      '/employer/subscription');
  }
  revalidatePath('/admin/requests');
  redirect('/admin/requests');
}
