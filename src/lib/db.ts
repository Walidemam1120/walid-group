import { Pool } from 'pg';

const url = process.env.DATABASE_URL || '';

const globalForPool = globalThis as unknown as { __wgPool?: Pool };

export const pool: Pool =
  globalForPool.__wgPool ??
  (globalForPool.__wgPool = new Pool({
    connectionString: url,
    max: 3,
    idleTimeoutMillis: 10_000,
    ssl: /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined,
  }));

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const res = await pool.query(text, params as never[]);
  return res.rows as T[];
}

export async function one<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
