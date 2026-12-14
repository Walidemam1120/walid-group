import { one, q } from './db';

export type Subscription = {
  id: string;
  plan_id: number;
  ends_at: string;
  starts_at: string;
  status: string;
  name_ar: string;
  name_en: string;
  max_active_jobs: number;
  can_browse_workers: boolean;
  is_trial: boolean;
  price_egp: number;
  duration_days: number;
};

export async function activeSubscription(employerId: string): Promise<Subscription | null> {
  return one<Subscription>(
    `SELECT s.id, s.plan_id, s.ends_at, s.starts_at, s.status, p.name_ar, p.name_en,
            p.max_active_jobs, p.can_browse_workers, p.is_trial, p.price_egp, p.duration_days
       FROM subscriptions s JOIN plans p ON p.id = s.plan_id
      WHERE s.employer_id = $1 AND s.status = 'active' AND s.ends_at > now()
      ORDER BY s.ends_at DESC LIMIT 1`,
    [employerId],
  );
}

export async function openJobsCount(employerId: string): Promise<number> {
  const row = await one<{ n: string }>(
    `SELECT count(*)::text AS n FROM jobs WHERE employer_id = $1 AND status = 'open'`,
    [employerId],
  );
  return Number(row?.n || 0);
}

export type PostingGate = {
  allowed: boolean;
  reason: 'no_subscription' | 'expired' | 'limit' | null;
  sub: Subscription | null;
  openJobs: number;
  remaining: number;
};

export async function postingGate(employerId: string): Promise<PostingGate> {
  const sub = await activeSubscription(employerId);
  const open = await openJobsCount(employerId);
  if (!sub) return { allowed: false, reason: 'no_subscription', sub: null, openJobs: open, remaining: 0 };
  const remaining = Math.max(sub.max_active_jobs - open, 0);
  if (remaining <= 0) return { allowed: false, reason: 'limit', sub, openJobs: open, remaining: 0 };
  return { allowed: true, reason: null, sub, openJobs: open, remaining };
}

export async function notify(userId: string, kind: string, bodyAr: string, bodyEn: string, href?: string) {
  await q(`INSERT INTO notifications (user_id, kind, body_ar, body_en, href) VALUES ($1,$2,$3,$4,$5)`, [
    userId, kind, bodyAr, bodyEn, href ?? null,
  ]);
}

export async function unreadCount(userId: string): Promise<number> {
  const row = await one<{ n: string }>(`SELECT count(*)::text AS n FROM notifications WHERE user_id = $1 AND read = false`, [userId]);
  return Number(row?.n || 0);
}

export async function setting(key: string): Promise<string> {
  const row = await one<{ value: string }>(`SELECT value FROM settings WHERE key = $1`, [key]);
  return row?.value || '';
}

export async function settingsMap(keys: string[]): Promise<Record<string, string>> {
  const rows = await q<{ key: string; value: string }>(`SELECT key, value FROM settings WHERE key = ANY($1)`, [keys]);
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = '';
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export type Category = { slug: string; name_ar: string; name_en: string; active: boolean };

export async function categories(activeOnly = true): Promise<Category[]> {
  return q<Category>(
    `SELECT slug, name_ar, name_en, active FROM categories ${activeOnly ? 'WHERE active = true' : ''} ORDER BY sort, name_ar`,
  );
}

export async function categoryLabel(slug: string, lang: 'ar' | 'en'): Promise<string> {
  const row = await one<{ name_ar: string; name_en: string }>(`SELECT name_ar, name_en FROM categories WHERE slug = $1`, [slug]);
  if (!row) return slug;
  return lang === 'ar' ? row.name_ar : row.name_en;
}
