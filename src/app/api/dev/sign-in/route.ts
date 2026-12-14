import { NextResponse } from 'next/server';
import { one } from '@/lib/db';
import { setSession, type Role } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Screenshot / end-to-end helper. It does nothing unless DEV_SIGNIN_TOKEN is
 * set in the environment, and the deployment this app runs on leaves it unset.
 * Pi sign-in cannot be automated from a headless browser, so this is how the
 * real UI is driven with real rows during a test run.
 */
export async function GET(request: Request) {
  const token = (process.env.DEV_SIGNIN_TOKEN || '').trim();
  if (!token) return NextResponse.json({ error: 'disabled' }, { status: 404 });
  const url = new URL(request.url);
  if (url.searchParams.get('token') !== token) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const uid = url.searchParams.get('uid') || '';
  const role = (url.searchParams.get('role') || 'worker') as Role;
  const realm = url.searchParams.get('realm') === 'pi' ? 'pi' : 'web';
  const name = url.searchParams.get('name') || 'Test User';

  let row = await one<{ id: string }>(
    realm === 'pi' ? `SELECT id FROM users WHERE pi_uid = $1` : `SELECT id FROM users WHERE email = $1`,
    [realm === 'pi' ? uid : `${uid}@test.local`],
  );
  if (!row) {
    row = await one<{ id: string }>(
      `INSERT INTO users (auth_provider, pi_uid, pi_username, email, role, name) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [realm, realm === 'pi' ? uid : null, realm === 'pi' ? uid : null, realm === 'pi' ? null : `${uid}@test.local`, role, name],
    );
    if (row && role === 'worker') await one(`INSERT INTO worker_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [row.id]);
    if (row && role === 'employer') {
      await one(`INSERT INTO employer_profiles (user_id, company_name) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [row.id, name]);
      const trial = await one<{ id: number; duration_days: number }>(`SELECT id, duration_days FROM plans WHERE is_trial ORDER BY sort LIMIT 1`);
      if (trial) {
        await one(`INSERT INTO subscriptions (employer_id, plan_id, ends_at) VALUES ($1,$2, now() + ($3 || ' days')::interval)`, [row.id, trial.id, String(trial.duration_days)]);
      }
    }
  }
  if (!row) return NextResponse.json({ error: 'server' }, { status: 500 });
  await setSession(row.id, realm);
  return NextResponse.redirect(new URL(url.searchParams.get('next') || '/', url.origin));
}
