'use server';

import { redirect } from 'next/navigation';
import { one, q } from '@/lib/db';
import {
  hashPassword, homeForRole, normalizeEmail, normalizePhone, setSession, verifyPassword, type Role,
} from '@/lib/auth';
import { notify } from '@/lib/data';
import { sendCode, sixDigitCode, smsEnabled } from '@/lib/sms';

async function createAccount(input: {
  role: Role; name: string; governorate: string; city?: string | null;
  email?: string | null; phone?: string | null; passwordHash?: string | null;
  provider: 'web' | 'pi'; piUid?: string | null; piUsername?: string | null;
}) {
  const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  const adminCount = await one<{ n: string }>(`SELECT count(*)::text AS n FROM users WHERE role = 'admin'`);
  const isAdmin =
    (input.email ? adminEmails.includes(input.email) : false) ||
    (adminEmails.length === 0 && Number(adminCount?.n || 0) === 0);
  const role: Role = isAdmin ? 'admin' : input.role;

  const created = await one<{ id: string }>(
    `INSERT INTO users (auth_provider, pi_uid, pi_username, email, password_hash, phone, role, name, governorate, city)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [input.provider, input.piUid ?? null, input.piUsername ?? null, input.email ?? null,
     input.passwordHash ?? null, input.phone ?? null, role, input.name, input.governorate, input.city ?? null],
  );
  if (!created) return null;

  if (role === 'worker') {
    await q(`INSERT INTO worker_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [created.id]);
  }
  if (role === 'employer') {
    await q(`INSERT INTO employer_profiles (user_id, company_name) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [created.id, input.name]);
    const trial = await one<{ id: number; duration_days: number }>(
      `SELECT id, duration_days FROM plans WHERE is_trial = true AND active = true ORDER BY sort LIMIT 1`,
    );
    if (trial) {
      await q(
        `INSERT INTO subscriptions (employer_id, plan_id, ends_at) VALUES ($1,$2, now() + ($3 || ' days')::interval)`,
        [created.id, trial.id, String(trial.duration_days)],
      );
      await notify(created.id, 'subscription',
        'اتفعلت تجربتك المجانية. تقدر تنشر وظيفة واحدة دلوقتي.',
        'Your free trial is active. You can post one job now.',
        '/employer/subscription');
    }
  }
  return { id: created.id, role };
}

/** Web sign-up: email + password. */
export async function webSignup(formData: FormData) {
  const role: Role = String(formData.get('role') || '') === 'employer' ? 'employer' : 'worker';
  const back = `/web/signup?role=${role}`;
  const email = normalizeEmail(String(formData.get('email') || ''));
  const password = String(formData.get('password') || '');
  const name = String(formData.get('name') || '').trim();
  const governorate = String(formData.get('governorate') || '');
  const city = String(formData.get('city') || '').trim();

  if (!email) redirect(`${back}&e=email`);
  if (password.length < 6) redirect(`${back}&e=password`);
  if (!name) redirect(`${back}&e=name`);
  if (!governorate) redirect(`${back}&e=governorate`);
  if (await one(`SELECT 1 FROM users WHERE email = $1`, [email])) redirect(`${back}&e=exists`);

  const account = await createAccount({
    role, name, governorate, city, email, passwordHash: hashPassword(password), provider: 'web',
  });
  if (!account) redirect(`${back}&e=server`);
  await setSession(account.id, 'web');
  redirect(homeForRole(account.role));
}

/** Web sign-in: email + password. */
export async function webLogin(formData: FormData) {
  const email = normalizeEmail(String(formData.get('email') || ''));
  const password = String(formData.get('password') || '');
  if (!email) redirect('/web/login?e=email');
  const row = await one<{ id: string; password_hash: string | null; role: Role; suspended: boolean }>(
    `SELECT id, password_hash, role, suspended FROM users WHERE email = $1 AND auth_provider = 'web'`,
    [email],
  );
  if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) redirect('/web/login?e=credentials');
  if (row.suspended) redirect('/web/login?e=suspended');
  await setSession(row.id, 'web');
  redirect(homeForRole(row.role));
}

/** Web sign-up / sign-in by mobile: sends a one-time code. Needs an SMS gateway. */
export async function requestPhoneCode(formData: FormData) {
  const role: Role = String(formData.get('role') || '') === 'employer' ? 'employer' : 'worker';
  const phone = normalizePhone(String(formData.get('phone') || ''));
  if (!phone) redirect(`/web/signup/phone?role=${role}&e=phone`);
  if (!smsEnabled()) redirect(`/web/signup/phone?role=${role}&e=sms`);

  const code = sixDigitCode();
  await q(
    `INSERT INTO phone_codes (phone, code, expires_at) VALUES ($1,$2, now() + interval '10 minutes')
     ON CONFLICT (phone) DO UPDATE SET code = $2, expires_at = now() + interval '10 minutes'`,
    [phone, code],
  );
  const sent = await sendCode(phone, code);
  if (!sent.ok) redirect(`/web/signup/phone?role=${role}&e=send`);
  redirect(`/web/signup/phone?role=${role}&phone=${encodeURIComponent(phone)}`);
}

/** Verifies the code and signs the mobile account in, creating it on first use. */
export async function verifyPhoneCode(formData: FormData) {
  const role: Role = String(formData.get('role') || '') === 'employer' ? 'employer' : 'worker';
  const phone = normalizePhone(String(formData.get('phone') || ''));
  const code = String(formData.get('code') || '').trim();
  const name = String(formData.get('name') || '').trim();
  const governorate = String(formData.get('governorate') || '');
  const city = String(formData.get('city') || '').trim();
  if (!phone) redirect(`/web/signup/phone?role=${role}&e=phone`);

  const row = await one<{ code: string; expires_at: string }>(
    `SELECT code, expires_at FROM phone_codes WHERE phone = $1`,
    [phone],
  );
  if (!row || row.code !== code || new Date(row.expires_at).getTime() < Date.now()) {
    redirect(`/web/signup/phone?role=${role}&phone=${encodeURIComponent(phone)}&e=code`);
  }
  await q(`DELETE FROM phone_codes WHERE phone = $1`, [phone]);

  const existing = await one<{ id: string; role: Role; suspended: boolean }>(
    `SELECT id, role, suspended FROM users WHERE phone = $1`,
    [phone],
  );
  if (existing) {
    if (existing.suspended) redirect('/web/login?e=suspended');
    await q(`UPDATE users SET phone_verified = true WHERE id = $1`, [existing.id]);
    await setSession(existing.id, 'web');
    redirect(homeForRole(existing.role));
  }

  if (!name || !governorate) redirect(`/web/signup/phone?role=${role}&phone=${encodeURIComponent(phone)}&e=fields`);
  const account = await createAccount({ role, name, governorate, city, phone, provider: 'web' });
  if (!account) redirect(`/web/signup/phone?role=${role}&e=server`);
  await q(`UPDATE users SET phone_verified = true WHERE id = $1`, [account.id]);
  await setSession(account.id, 'web');
  redirect(homeForRole(account.role));
}
