#!/usr/bin/env node
/** Apply db/schema.sql to DATABASE_URL. Idempotent: safe on every deploy. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.warn('DATABASE_URL is not set - skipping schema push. Connect a Postgres database and set DATABASE_URL.');
  process.exit(0);
}
const sql = readFileSync(path.join(process.cwd(), 'db/schema.sql'), 'utf8');
const client = new pg.Client({
  connectionString: url,
  ssl: /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined,
});
await client.connect();
try {
  await client.query(sql);
  console.log('schema applied');
} finally {
  await client.end();
}
