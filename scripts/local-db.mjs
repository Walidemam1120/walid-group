#!/usr/bin/env node
/** Boots a bundled PostgreSQL (embedded-postgres) on 127.0.0.1:55432 for local runs. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const nativeDir = path.join(root, 'node_modules/@embedded-postgres/linux-x64/native');
const bin = path.join(nativeDir, 'bin');
const dataDir = path.join(root, '.localdb/data');
const sockDir = path.join(root, '.localdb/sock');
const logFile = path.join(root, '.localdb/postgres.log');
const port = process.env.LOCAL_DB_PORT || '55432';
const user = 'walidgroup';
const dbname = 'walidgroup';

if (!existsSync(path.join(bin, 'initdb'))) {
  console.error('embedded-postgres binaries missing; run npm install');
  process.exit(1);
}
const env = { ...process.env, LD_LIBRARY_PATH: path.join(nativeDir, 'lib') };
const action = process.argv[2] || 'start';

function run(cmd, args) {
  const res = spawnSync(cmd, args, { env, encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(res.stdout || '', res.stderr || '');
    process.exit(res.status || 1);
  }
  return res.stdout || '';
}

if (action === 'stop') {
  run(path.join(bin, 'pg_ctl'), ['-D', dataDir, 'stop', '-m', 'fast']);
  console.log('stopped');
  process.exit(0);
}

mkdirSync(sockDir, { recursive: true });
if (!existsSync(path.join(dataDir, 'PG_VERSION'))) {
  mkdirSync(dataDir, { recursive: true });
  run(path.join(bin, 'initdb'), ['-D', dataDir, '-U', user, '--auth=trust', '-E', 'UTF8']);
}
const started = spawnSync(path.join(bin, 'pg_ctl'), ['-D', dataDir, '-l', logFile, '-o', `-p ${port} -k ${sockDir} -c listen_addresses=127.0.0.1`, 'start'], { env, encoding: 'utf8' });
if (started.status !== 0 && !(started.stdout + started.stderr).includes('already running')) {
  console.error(started.stdout || '', started.stderr || '');
  process.exit(1);
}
const check = spawnSync('psql', ['-h', '127.0.0.1', '-p', port, '-U', user, '-d', 'postgres', '-tAc', `SELECT 1 FROM pg_database WHERE datname='${dbname}'`], { env, encoding: 'utf8' });
if ((check.stdout || '').trim() !== '1') {
  run('psql', ['-h', '127.0.0.1', '-p', port, '-U', user, '-d', 'postgres', '-c', `CREATE DATABASE ${dbname}`]);
}
console.log(`local postgres ready on 127.0.0.1:${port}/${dbname}`);
