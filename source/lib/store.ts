import * as fs from 'node:fs';
import * as path from 'node:path';
import { settle } from './lifecycle';
import { makeSeed, STORE_VERSION } from './seed';
import type { Store } from './types';

/**
 * Whole-app state lives in one JSON document, saved in the first backend that is available:
 * 1. Turso, when TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are set. Works on every host.
 * 2. Cloudflare D1 when running on Cloudflare Workers.
 * 3. Upstash Redis / Vercel KV when its REST URL and token are set.
 * 4. A temp file plus process memory, for local development. Serverless hosts do not share memory
 *    or temp files, so without one of the first three, data will not persist there.
 */
// Real money gets its own record, so test accounts and test wallet balances can never be spent on a live site.
const MODE = process.env.MONNIFY_ENV === 'live' ? 'live' : 'store';
const KEY = `sixpaths:${MODE}:v${STORE_VERSION}`;
const TMP_FILE = path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', `sixpaths_${MODE}_v${STORE_VERSION}.json`);

type Snapshot = { data: Store; revision: number };
// Shared through globalThis so every route in the same process sees one copy.
const g = globalThis as unknown as { __sixpathsStore?: Snapshot | null };

/** Turso and Cloudflare D1 both speak SQLite, so they share the same statements. */
type Sql = (sql: string, ...args: (string | number)[]) => Promise<{ rows: (string | number | null)[][]; changes: number }>;

function tursoConfig() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const token = process.env.TURSO_AUTH_TOKEN?.trim();
  return url && token ? { url: url.replace(/^libsql:/, 'https:').replace(/\/$/, ''), token } : null;
}

type TursoValue = { type: 'null' } | { type: 'integer' | 'text' | 'float'; value: string | number };
type TursoReply = { results?: { type: 'ok' | 'error'; error?: { message: string }; response?: { result?: { rows: TursoValue[][]; affected_row_count: number } } }[] };

const turso: Sql = async (sql, ...args) => {
  const { url, token } = tursoConfig()!;
  const stmt = { sql, args: args.map(v => (typeof v === 'number' ? { type: 'integer', value: String(v) } : { type: 'text', value: v })) };
  const r = await fetch(`${url}/v2/pipeline`, {
    method: 'POST', cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: [{ type: 'execute', stmt }, { type: 'close' }] }),
  });
  const first = ((await r.json().catch(() => ({}))) as TursoReply).results?.[0];
  const result = first?.response?.result;
  if (!r.ok || !result) throw new Error(`Turso error: ${first?.error?.message ?? r.status}`);
  return { rows: result.rows.map(row => row.map(v => (v.type === 'null' ? null : v.type === 'integer' ? Number(v.value) : v.value))), changes: result.affected_row_count };
};

export async function sqlDb(): Promise<Sql | null> {
  if (tursoConfig()) return turso;
  try {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore only resolvable inside Cloudflare Workers
    const cf = await import('cloudflare:workers');
    const db = cf.env?.DB;
    if (!db) return null;
    return async (sql, ...args) => {
      const q = db.prepare(sql).bind(...args);
      if (/^SELECT/i.test(sql)) return { rows: await q.raw(), changes: 0 };
      return { rows: [], changes: (await q.run()).meta.changes };
    };
  } catch {
    return null;
  }
}

/** True when saved data survives a restart. Real payments stay closed without it. */
export const hasDatabase = () => !!(tursoConfig() || redisConfig());

export function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export async function redis(cmd: (string | number)[]) {
  const cfg = redisConfig()!;
  const r = await fetch(cfg.url, { method: 'POST', headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd), cache: 'no-store' });
  const body = (await r.json()) as { result?: unknown; error?: string };
  if (!r.ok || body.error) throw new Error(`Redis error: ${body.error ?? r.status}`);
  return body.result;
}

// Saves only if the revision has not moved since it was read.
const CAS_SCRIPT = "if tonumber(redis.call('GET', KEYS[2]) or '0') ~= tonumber(ARGV[2]) then return 0 end redis.call('SET', KEYS[1], ARGV[1]) redis.call('INCR', KEYS[2]) return 1";

async function read(): Promise<Snapshot> {
  const sql = await sqlDb();
  if (sql) {
    const load = async (): Promise<Snapshot | null> => {
      const [row] = (await sql('SELECT data, revision FROM workspace WHERE id = ?', KEY)).rows;
      return row ? { data: JSON.parse(String(row[0])) as Store, revision: Number(row[1]) } : null;
    };
    // On a new database the table does not exist yet, so the first read fails.
    const saved = await load().catch(e => { if (/no such table/i.test(String(e))) return null; throw e; });
    if (saved) return saved;
    await sql('CREATE TABLE IF NOT EXISTS workspace (id TEXT PRIMARY KEY, data TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0)');
    await sql('INSERT OR IGNORE INTO workspace (id, data, revision) VALUES (?, ?, 0)', KEY, JSON.stringify(await makeSeed()));
    const seeded = await load();
    if (!seeded) throw new Error('Store could not be loaded');
    return seeded;
  }
  if (redisConfig()) {
    const [data, rev] = (await redis(['MGET', KEY, `${KEY}:rev`])) as [string | null, string | null];
    if (data) return { data: JSON.parse(data) as Store, revision: Number(rev ?? 0) };
    await redis(['SET', KEY, JSON.stringify(await makeSeed()), 'NX']);
    const [seeded, seededRev] = (await redis(['MGET', KEY, `${KEY}:rev`])) as [string, string | null];
    return { data: JSON.parse(seeded) as Store, revision: Number(seededRev ?? 0) };
  }
  try {
    if (fs.existsSync(TMP_FILE)) {
      const saved = JSON.parse(fs.readFileSync(TMP_FILE, 'utf-8')) as Snapshot;
      if (saved.data?.version === STORE_VERSION) return saved;
    }
  } catch {
    /* fall back to memory */
  }
  if (g.__sixpathsStore?.data.version !== STORE_VERSION) g.__sixpathsStore = { data: await makeSeed(), revision: 0 };
  return structuredClone(g.__sixpathsStore);
}

async function write(data: Store, revision: number): Promise<boolean> {
  const sql = await sqlDb();
  if (sql) return (await sql('UPDATE workspace SET data = ?, revision = revision + 1 WHERE id = ? AND revision = ?', JSON.stringify(data), KEY, revision)).changes === 1;
  if (redisConfig()) {
    return (await redis(['EVAL', CAS_SCRIPT, 2, KEY, `${KEY}:rev`, JSON.stringify(data), revision])) === 1;
  }
  let current = g.__sixpathsStore?.data.version === STORE_VERSION ? g.__sixpathsStore.revision : 0;
  try {
    if (fs.existsSync(TMP_FILE)) {
      const saved = JSON.parse(fs.readFileSync(TMP_FILE, 'utf-8')) as Snapshot;
      if (saved.data?.version === STORE_VERSION) current = saved.revision;
    }
  } catch {
    /* use memory revision */
  }
  if (current !== revision) return false;
  g.__sixpathsStore = { data, revision: revision + 1 };
  try {
    fs.writeFileSync(TMP_FILE, JSON.stringify(g.__sixpathsStore), 'utf-8');
  } catch {
    /* read-only filesystem: memory copy still works */
  }
  return true;
}

export async function getStore(): Promise<Store> {
  const { data, revision } = await read();
  // Save time-based changes (ended leases) as soon as anyone looks. A lost race is fine: the next read retries.
  if (settle(data)) await write(data, revision);
  return data;
}

/** Read, change and save the store. Retries if another request saved in between. */
export async function updateStore<T>(change: (s: Store) => T | Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, revision } = await read();
    settle(data);
    const result = await change(data);
    if (await write(data, revision)) return result;
  }
  throw new AppError('The system is busy. Please try again.');
}

/** An error whose message is safe to show to the user. */
export class AppError extends Error {}
