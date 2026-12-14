/**
 * Server-side Pi Network integration.
 *
 * PI_API_KEY is read from the environment and only ever sent to api.minepi.com.
 * A Pi access token is the single source of identity for this app: it is
 * verified with GET /v2/me before any session exists, and the browser's Pi
 * user object is never trusted.
 */

const PI_API_BASE = 'https://api.minepi.com/v2';

export type PiUser = { uid: string; username?: string };

export function piConfig() {
  const apiKey = (process.env.PI_API_KEY ?? '').trim();
  return {
    enabled: apiKey.length > 0,
    sandbox: (process.env.PI_SANDBOX ?? '').trim().toLowerCase() === 'true',
  };
}

export async function piVerifyAccessToken(accessToken: string): Promise<PiUser | null> {
  const apiKey = (process.env.PI_API_KEY ?? '').trim();
  if (!apiKey || !accessToken) return null;
  try {
    const res = await fetch(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { uid?: unknown; username?: unknown };
    const uid = typeof data.uid === 'string' ? data.uid : '';
    if (!uid) return null;
    return { uid, username: typeof data.username === 'string' ? data.username : undefined };
  } catch {
    return null;
  }
}
