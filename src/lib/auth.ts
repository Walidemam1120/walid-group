import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { one } from './db';

/**
 * Two independent sign-in paths, kept apart on purpose:
 *   web  — email + password (and mobile + OTP once an SMS gateway is configured)
 *   pi   — Pi Network account only
 * Each path has its own session cookie, so signing in on one never signs the
 * other in. `getSession()` is the app's single "who is looking at this page".
 */

const SECRET = process.env.AUTH_SECRET || 'dev-only-secret-change-me';
const MAX_AGE = 60 * 60 * 24 * 30;

export type Realm = 'web' | 'pi';
export type Role = 'worker' | 'employer' | 'admin';

export const COOKIE: Record<Realm, string> = {
  web: 'wg_web_session',
  pi: 'wg_pi_session',
};

export type SessionUser = {
  id: string;
  auth_provider: Realm;
  pi_username: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  name: string | null;
  governorate: string | null;
  suspended: boolean;
  phone_verified: boolean;
  verified_badge: boolean;
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = (stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hash] = parts;
  const calc = crypto.scryptSync(password, salt, 64);
  const known = Buffer.from(hash, 'hex');
  if (known.length !== calc.length) return false;
  return crypto.timingSafeEqual(known, calc);
}

function sign(value: string): string {
  const mac = crypto.createHmac('sha256', SECRET).update(value).digest('base64url');
  return `${value}.${mac}`;
}

function unsign(token: string): string | null {
  const idx = token.lastIndexOf('.');
  if (idx < 1) return null;
  const value = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expected = crypto.createHmac('sha256', SECRET).update(value).digest('base64url');
  if (mac.length !== expected.length) return null;
  return crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected)) ? value : null;
}

export async function setSession(userId: string, realm: Realm) {
  const jar = await cookies();
  jar.set(COOKIE[realm], sign(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function clearSession(realm?: Realm) {
  const jar = await cookies();
  for (const r of realm ? [realm] : (['web', 'pi'] as Realm[])) jar.delete(COOKIE[r]);
}

const SELECT_USER = `SELECT id, auth_provider, pi_username, email, phone, role, name, governorate,
                            suspended, phone_verified, verified_badge
                       FROM users WHERE id = $1`;

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  for (const realm of ['web', 'pi'] as Realm[]) {
    const token = jar.get(COOKIE[realm])?.value;
    if (!token) continue;
    const userId = unsign(token);
    if (!userId) continue;
    const row = await one<SessionUser>(SELECT_USER, [userId]);
    if (row && !row.suspended) return row;
  }
  return null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect('/login');
  return user;
}

export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== role) {
    redirect(user.role === 'admin' ? '/admin' : user.role === 'employer' ? '/employer' : '/worker');
  }
  return user;
}

export function homeForRole(role: Role): string {
  return role === 'admin' ? '/admin' : role === 'employer' ? '/employer' : '/worker';
}

/** Normalise an Egyptian mobile number to +20 1x xxxxxxxx form. Returns null when it is not a valid EG mobile. */
export function normalizePhone(input: string): string | null {
  const digits = (input || '').replace(/[^\d+]/g, '');
  let d = digits;
  if (d.startsWith('+20')) d = d.slice(3);
  else if (d.startsWith('0020')) d = d.slice(4);
  else if (d.startsWith('20')) d = d.slice(2);
  d = d.replace(/^0+/, '');
  if (!/^1[0125]\d{8}$/.test(d)) return null;
  return `+20${d}`;
}

export function displayPhone(phone: string | null): string {
  if (!phone) return '';
  const d = phone.replace(/^\+20/, '');
  if (d.length !== 10) return phone;
  return `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

export function normalizeEmail(input: string): string | null {
  const email = (input || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 190) return null;
  return email;
}
