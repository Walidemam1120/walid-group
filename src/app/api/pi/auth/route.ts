import { NextResponse } from 'next/server';
import { q, one } from '@/lib/db';
import { setSession, homeForRole, type Role } from '@/lib/auth';
import { piConfig, piVerifyAccessToken } from '@/lib/pi';
import { notify } from '@/lib/data';

export const dynamic = 'force-dynamic';

async function adminUsernames(): Promise<string[]> {
  return (process.env.ADMIN_PI_USERNAMES || '')
    .split(',')
    .map((u) => u.trim().replace(/^@/, '').toLowerCase())
    .filter(Boolean);
}

export async function POST(request: Request) {
  if (!piConfig().enabled) return NextResponse.json({ error: 'pi_disabled' }, { status: 503 });

  let body: { accessToken?: unknown; role?: unknown } | null = null;
  try {
    body = (await request.json()) as { accessToken?: unknown; role?: unknown };
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const accessToken = typeof body?.accessToken === 'string' ? body.accessToken.trim() : '';
  const wantedRole = body?.role === 'employer' ? 'employer' : body?.role === 'worker' ? 'worker' : null;
  if (!accessToken || accessToken.length > 4096) return NextResponse.json({ error: 'invalid_token' }, { status: 400 });

  const piUser = await piVerifyAccessToken(accessToken);
  if (!piUser) return NextResponse.json({ error: 'invalid_token' }, { status: 401 });

  const existing = await one<{ id: string; role: Role; suspended: boolean }>(
    `SELECT id, role, suspended FROM users WHERE pi_uid = $1`,
    [piUser.uid],
  );

  if (existing) {
    if (existing.suspended) return NextResponse.json({ error: 'suspended' }, { status: 403 });
    await q(`UPDATE users SET pi_username = $2 WHERE id = $1`, [existing.id, piUser.username ?? null]);
    await setSession(existing.id, 'pi');
    return NextResponse.json({ ok: true, redirect: homeForRole(existing.role), created: false });
  }

  // No account yet: creating one needs a role, so a bare sign-in cannot mint accounts.
  if (!wantedRole) return NextResponse.json({ error: 'no_account' }, { status: 404 });

  const admins = await adminUsernames();
  const username = (piUser.username || '').toLowerCase();
  const adminCount = await one<{ n: string }>(`SELECT count(*)::text AS n FROM users WHERE role = 'admin'`);
  const isAdmin = admins.includes(username) || (admins.length === 0 && Number(adminCount?.n || 0) === 0);
  const role: Role = isAdmin ? 'admin' : wantedRole;
  const name = piUser.username || `Pi ${piUser.uid.slice(0, 6)}`;

  const created = await one<{ id: string }>(
    `INSERT INTO users (auth_provider, pi_uid, pi_username, role, name) VALUES ('pi',$1,$2,$3,$4) RETURNING id`,
    [piUser.uid, piUser.username ?? null, role, name],
  );
  if (!created) return NextResponse.json({ error: 'server' }, { status: 500 });

  if (role === 'worker') {
    await q(`INSERT INTO worker_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [created.id]);
  }
  if (role === 'employer') {
    await q(`INSERT INTO employer_profiles (user_id, company_name) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [created.id, name]);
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

  await setSession(created.id, 'pi');
  return NextResponse.json({ ok: true, redirect: homeForRole(role), created: true });
}
