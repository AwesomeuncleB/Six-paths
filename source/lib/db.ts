import * as fs from 'node:fs';
import * as path from 'node:path';
import { demoData, removeDemo } from './demo';
import { mask } from './lifecycle';
import { nextStep } from './plans';
import { makeSeed } from './seed';
import type { Activity, Bill, Booking, Commission, Lead, Lease, Limit, Listing, Notice, Owed, Payment, PaymentIntent, Purchase, Repair, Settings, Store, User } from './types';
import { isVerified } from './verification';

/**
 * The database. Each kind of record has its own table. A row keeps the whole record as JSON in `data`, a number `rev`
 * that goes up with each change, and copies of the values that pages search or sort by.
 *
 * Turso holds the tables when TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are set. Without them the same tables live in
 * memory and a temp file, for local work only: a hosted site would lose them.
 *
 * Pages use `read`. Changes go through `change` in lib/store.ts.
 */
export type Rows = {
  users: User; listings: Listing; payments: Payment; leases: Lease; bookings: Booking; purchases: Purchase; bills: Bill; repairs: Repair;
  commissions: Commission; owed: Owed; leads: Lead; notices: Notice; intents: PaymentIntent; activity: Activity; limits: Limit; meta: { id: string; settings: Settings };
};
export type Table = keyof Rows;
type Value = string | number | null;
type Def<T> = { key: (r: T) => string; cols: Record<string, (r: T) => Value>; index: string[]; unique?: string };

const digits = (v: string) => v.replace(/\D/g, '');
const id = (r: { id: string }) => r.id;

const defs: { [K in Table]: Def<Rows[K]> } = {
  users: {
    key: id, unique: 'email', index: ['role, status, created', 'created', 'review', 'lapses'],
    cols: {
      email: u => u.email.toLowerCase(), role: u => u.role, lister: u => (u.role === 'agent' ? u.lister ?? 'agent' : null), status: u => u.status, created: u => u.createdAt, photo: u => u.photo ?? null,
      verified: u => Number(isVerified(u)), review: u => Number(Object.values(u.verification ?? {}).some(c => c?.status === 'Submitted')),
      // The next moment that something happens to a paid month: a reminder, and then its end.
      lapses: u => nextStep(u.subscription), words: u => `${u.name} ${u.email} ${digits(u.phone)}`.toLowerCase(),
    },
  },
  listings: {
    key: id, index: ['status, hidden, category, city', 'status, hidden, featured, created', 'agent_id, created', 'created'],
    cols: {
      category: l => l.category, city: l => l.city, status: l => l.status, hidden: l => Number(!!l.hidden || !!l.off), price: l => l.price, beds: l => l.beds, featured: l => Number(l.featured), created: l => l.createdAt,
      agent_id: l => l.agentId, photos: l => (l.photos ?? []).join(' '), words: l => [l.title, l.area, l.city, l.address, l.description, ...l.amenities].join(' ').toLowerCase(),
    },
  },
  payments: { key: id, index: ['user_id, created', 'listing_id', 'kind, created'], cols: { user_id: p => p.userId, listing_id: p => p.listingId, kind: p => p.kind, category: p => p.category ?? null, amount: p => p.amount, created: p => p.date } },
  leases: { key: id, index: ['tenant_id', 'listing_id, status', 'status, ends'], cols: { tenant_id: l => l.tenantId, listing_id: l => l.listingId, status: l => l.status, ends: l => l.end } },
  bookings: { key: id, index: ['user_id', 'listing_id, check_out'], cols: { user_id: b => b.userId, listing_id: b => b.listingId, status: b => b.status, check_out: b => b.checkOut, created: b => b.createdAt } },
  purchases: { key: id, index: ['user_id', 'listing_id'], cols: { user_id: p => p.userId, listing_id: p => p.listingId, status: p => p.status, created: p => p.createdAt } },
  bills: { key: id, index: ['user_id, status'], cols: { user_id: b => b.userId, listing_id: b => b.listingId, status: b => b.status, due: b => b.dueDate } },
  repairs: { key: id, index: ['listing_id', 'reported_by', 'repairer_id', 'status', 'payout', 'created'], cols: { listing_id: r => r.listingId, reported_by: r => r.reportedBy, repairer_id: r => r.repairerId, status: r => r.status, payout: r => r.payout, created: r => r.createdAt } },
  commissions: { key: id, index: ['agent_id, created', 'listing_id, status', 'status, created', 'created'], cols: { agent_id: c => c.agentId, listing_id: c => c.listingId, status: c => c.status, agent_amount: c => c.agentAmount, company_amount: c => c.companyAmount, created: c => c.date } },
  owed: { key: id, index: ['kind, status, ready', 'lister_id, created', 'deal', 'listing_id'], cols: { kind: o => o.kind, status: o => o.status, listing_id: o => o.listingId, lister_id: o => o.listerId, user_id: o => o.userId, deal: o => o.deal, amount: o => o.amount, ready: o => o.ready, created: o => o.date } },
  leads: { key: id, index: ['listing_id, created', 'status', 'created'], cols: { listing_id: l => l.listingId, status: l => l.status, created: l => l.createdAt } },
  notices: { key: id, index: ['user_id, created', 'created'], cols: { user_id: n => n.userId, read: n => Number(n.read), created: n => n.date } },
  intents: { key: i => i.reference, index: ['created'], cols: { user_id: i => i.userId, status: i => i.status, created: i => i.createdAt } },
  activity: { key: id, index: ['created'], cols: { user_id: a => a.userId, created: a => a.date } },
  limits: { key: id, index: ['last'], cols: { last: l => l.times.at(-1) ?? 0 } },
  meta: { key: id, index: [], cols: {} },
};
export const tableNames = Object.keys(defs) as Table[];
export const keyOf = <K extends Table>(t: K, r: Rows[K]) => defs[t].key(r);

// ---------- questions

type Cond = Value | readonly (string | null)[] | { not: Value } | { gt: string | number } | { lt: string | number } | { has: string };
type Where = Record<string, Cond | undefined>;
type Find<K extends Table> = { kind: 'find'; table: K; where: Where; order: string[]; limit?: number; offset: number };
type Tally = { kind: 'tally'; table: Table; where: Where; by: string[]; sum?: string };
export type Query = Find<Table> | Tally;
export type Group = { by: Value[]; n: number; sum: number };
type Answer<Q> = Q extends Find<infer K> ? Rows[K][] : Group[];

/** Rows of one table. In `order`, a minus sign means newest or largest first. An undefined condition is left out. */
export const find = <K extends Table>(table: K, where: Where = {}, o: { order?: string[]; limit?: number; offset?: number } = {}): Find<K> =>
  ({ kind: 'find', table, where, order: o.order ?? [], limit: o.limit, offset: o.offset ?? 0 });
/** How many rows, and the total of one column, for each value of `by`. */
export const tally = (table: Table, where: Where = {}, by: string[] = [], sum?: string): Tally => ({ kind: 'tally', table, where, by, sum });
export const howMany = (g: Group[]) => g.reduce((t, x) => t + x.n, 0);
export const totalOf = (g: Group[]) => g.reduce((t, x) => t + x.sum, 0);

/** Answers all the questions in one trip to the database. */
export async function read<const Q extends readonly Query[]>(...queries: Q): Promise<{ -readonly [I in keyof Q]: Answer<Q[I]> }> {
  const found = await readRows(queries);
  return found.map((r, i) => (queries[i].kind === 'find' ? (r as Row[]).map(x => x.value) : r)) as never;
}

export type Row = { value: Rows[Table]; rev: number };
export async function readRows(queries: readonly Query[]): Promise<(Row[] | Group[])[]> {
  await ready();
  return backend().read(queries);
}

// ---------- changes

/** `rev` is the number the row had when it was read. Null means a new row. A null value deletes the row. */
export type Edit = { table: Table; id: string; rev: number | null; value: Rows[Table] | null };

/** Saves every edit, or none of them. Returns false when somebody else changed one of the rows first. */
export async function commit(edits: Edit[]): Promise<boolean> {
  await ready();
  if (!edits.length) return true;
  const saved = await backend().commit(edits);
  if (saved && edits.some(e => e.table === 'listings')) g.__sixpathsCounts = undefined;
  return saved;
}

/** The answer to a question that every page asks. It is kept for a minute, or until a listing changes on this server. */
export async function readKept(query: Tally): Promise<Group[]> {
  if (!g.__sixpathsCounts || g.__sixpathsCounts.until < Date.now()) {
    const answer = read(query).then(r => r[0]);
    const kept = (g.__sixpathsCounts = { until: Date.now() + 60_000, answer });
    answer.catch(() => { if (g.__sixpathsCounts === kept) g.__sixpathsCounts = undefined; });
  }
  return g.__sixpathsCounts.answer;
}
/** Deletes old rows that nobody needs. */
export async function prune(table: Table, where: Where) {
  await ready();
  await backend().prune(table, where);
}

type Backend = {
  read(q: readonly Query[]): Promise<(Row[] | Group[])[]>;
  commit(e: Edit[]): Promise<boolean>;
  prune(t: Table, w: Where): Promise<void>;
  start(): Promise<void>;
};

// The first version of the tables had this name, and the real data is in them now. Do not change it.
const PREFIX = 'test_';
/** Marks a database that holds real money only. The row also keeps the test payments that were removed. */
const REAL = 'before-real-money';
const READY = 'ready';

function columnsOf(t: Table, r: Rows[Table]) {
  const d = defs[t] as unknown as Def<Rows[Table]>;
  return Object.values(d.cols).map(f => f(r));
}

/** What a new database starts with: the record from before the tables, or a new one. */
async function firstData(old: Store | null): Promise<Edit[]> {
  const s = old ?? (await makeSeed());
  s.intents ??= []; s.activity ??= []; s.owed ??= []; s.limits = [];
  if (!demoData()) removeDemo(s);
  const category = new Map(s.listings.map(l => [l.id, l.category]));
  const closed = new Set(s.users.filter(u => u.status === 'Suspended').map(u => u.id));
  s.payments.forEach(p => (p.category ??= p.listingId ? category.get(p.listingId) : undefined));
  s.listings.forEach(l => {
    if (l.agentId && closed.has(l.agentId)) l.hidden = true;
    const ended = s.leases.filter(x => x.listingId === l.id && x.status === 'Ended').map(x => x.end).sort().at(-1);
    if (ended && ended > l.createdAt) l.changedAt = ended;
  });
  // ID numbers are not needed after the decision.
  s.users.forEach(u => { const c = u.verification?.id; if (c?.details && ['Verified', 'Rejected'].includes(c.status) && !c.details.startsWith('enc:')) c.details = mask(c.details); });
  return [
    { table: 'meta', id: READY, rev: null, value: { id: READY, settings: s.settings } },
    ...tableNames.filter(t => t !== 'meta').flatMap(t => (s[t as keyof Store] as unknown as Rows[Table][]).map(value => ({ table: t, id: keyOf(t, value as never), rev: null, value }))),
  ];
}

const g = globalThis as unknown as { __sixpathsReady?: Promise<void>; __sixpathsFile?: { at: number; data: Files }; __sixpathsCounts?: { until: number; answer: Promise<Group[]> } };

/** Makes the tables on first use, and moves the data that an earlier version kept as one record. */
function ready() {
  g.__sixpathsReady ??= backend().start().catch(e => { g.__sixpathsReady = undefined; throw e; });
  return g.__sixpathsReady;
}

// ---------- Turso

export function tursoConfig() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const token = process.env.TURSO_AUTH_TOKEN?.trim();
  return url && token ? { url: url.replace(/^libsql:/, 'https:').replace(/\/$/, ''), token } : null;
}
/** True when saved data survives a restart. Real payments stay closed without it. */
export const hasDatabase = () => !!tursoConfig();

type Stmt = { sql: string; args: Value[] };
type Cell = { type: 'null' } | { type: 'integer' | 'text' | 'float'; value: string | number };
type StmtResult = { rows: Cell[][]; affected_row_count: number };
type Step = { stmt: unknown; condition?: unknown };

const wire = ({ sql, args }: Stmt) => ({ sql, args: args.map(v => (v === null ? { type: 'null' } : typeof v === 'string' ? { type: 'text', value: v } : Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v })) });
const cell = (c: Cell): Value => (c.type === 'null' ? null : c.type === 'integer' ? Number(c.value) : c.value);

async function pipeline(requests: unknown[]) {
  const { url, token } = tursoConfig()!;
  const r = await fetch(`${url}/v2/pipeline`, {
    method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: [...requests, { type: 'close' }] }),
  });
  const reply = (await r.json().catch(() => null)) as { results?: { type: string; error?: { message: string }; response?: { result: unknown } }[] } | null;
  if (!r.ok || !reply?.results) throw new Error(`Turso error: ${r.status}`);
  return reply.results.slice(0, requests.length).map(x => { if (x.type !== 'ok') throw new Error(`Turso error: ${x.error?.message}`); return x.response!.result; });
}

/** Runs statements in one trip. Each one stands alone. */
export async function sql(...stmts: Stmt[]): Promise<{ rows: Value[][]; changes: number }[]> {
  return (await pipeline(stmts.map(s => ({ type: 'execute', stmt: wire(s) })))).map(r => ({ rows: (r as StmtResult).rows.map(x => x.map(cell)), changes: (r as StmtResult).affected_row_count }));
}

/** Runs statements as one unit: all of them, or none. Returns the first error, or null when it is saved. */
async function unit(stmts: Stmt[]): Promise<string | null> {
  const all: Stmt[] = [{ sql: 'BEGIN IMMEDIATE', args: [] }, ...stmts, { sql: 'COMMIT', args: [] }];
  const steps: Step[] = all.map((s, i) => ({ stmt: wire(s), ...(i && { condition: { type: 'ok', step: i - 1 } }) }));
  steps.push({ stmt: wire({ sql: 'ROLLBACK', args: [] }), condition: { type: 'not', cond: { type: 'ok', step: all.length - 1 } } });
  const [r] = (await pipeline([{ type: 'batch', batch: { steps } }])) as [{ step_results: unknown[]; step_errors: ({ message: string } | null)[] }];
  if (r.step_results[all.length - 1]) return null;
  return r.step_errors.find(e => e)?.message ?? 'The change was not saved';
}

function whereSql(where: Where): Stmt {
  const parts: string[] = [], args: Value[] = [];
  for (const [col, c] of Object.entries(where)) {
    if (c === undefined) continue;
    if (c === null) parts.push(`${col} IS NULL`);
    else if (typeof c !== 'object') { parts.push(`${col} = ?`); args.push(c); }
    else if (Array.isArray(c)) { parts.push(`${col} IN (SELECT value FROM json_each(?))`); args.push(JSON.stringify(c)); }
    else if ('not' in c) { parts.push(`${col} IS NOT ?`); args.push(c.not); }
    else if ('gt' in c) { parts.push(`${col} > ?`); args.push(c.gt); }
    else if ('lt' in c) { parts.push(`${col} < ?`); args.push(c.lt); }
    else if ('has' in c) { parts.push(`instr(${col}, ?) > 0`); args.push(c.has); }
  }
  return { sql: parts.length ? ` WHERE ${parts.join(' AND ')}` : '', args };
}

function statements(edits: Edit[]): Stmt[] {
  // The check after each change fails when the row was not at the expected `rev`, and that undoes the whole unit.
  const check: Stmt = { sql: "SELECT json(CASE changes() WHEN 1 THEN '1' ELSE 'conflict' END)", args: [] };
  return edits.flatMap(e => {
      const name = PREFIX + e.table;
      if (!e.value) return [{ sql: `DELETE FROM ${name} WHERE id = ? AND rev = ?`, args: [e.id, e.rev] }, check];
      const cols = Object.keys(defs[e.table].cols), values = columnsOf(e.table, e.value), data = JSON.stringify(e.value);
      if (e.rev === null) return [{ sql: `INSERT INTO ${name} (id, rev, data${cols.map(c => `, ${c}`).join('')}) VALUES (?, 1, ?${', ?'.repeat(cols.length)})`, args: [e.id, data, ...values] }];
      return [{ sql: `UPDATE ${name} SET rev = rev + 1, data = ?${cols.map(c => `, ${c} = ?`).join('')} WHERE id = ? AND rev = ?`, args: [data, ...values, e.id, e.rev] }, check];
  });
}

/**
 * Before a hosted site took real money, every payment on it was a test. This removes those payments once, with the leases,
 * bookings, sales, bills, commissions, wallet balances and paid months that came from them, and puts the places back on
 * the market. The removed rows stay in the backup table.
 */
async function clearTestMoney() {
  const known = await sql({ sql: `SELECT 1 FROM ${PREFIX}backup WHERE id = ?`, args: [REAL] }).catch(e => { if (/no such table/i.test(String(e))) return null; throw e; });
  if (known?.[0].rows.length) return;
  if (!known) await sql({ sql: `CREATE TABLE IF NOT EXISTS ${PREFIX}backup (id TEXT PRIMARY KEY, data TEXT NOT NULL)`, args: [] });
  const money = ['payments', 'leases', 'bookings', 'purchases', 'bills', 'commissions', 'intents', 'owed'] as const;
  const [users, listings, ...rows] = (await turso.read([find('users'), find('listings'), ...money.map(t => find(t))])) as Row[][];
  const places = new Set([...rows[1], ...rows[3]].map(r => (r.value as Lease | Purchase).listingId));
  const paid = users.filter(r => (r.value as User).wallet || (r.value as User).subscription);
  const taken = listings.filter(r => places.has((r.value as Listing).id) && ['Occupied', 'Reserved', 'Sold'].includes((r.value as Listing).status));
  const backup = JSON.stringify({ users: paid.map(r => ({ id: (r.value as User).id, wallet: (r.value as User).wallet, subscription: (r.value as User).subscription })), listings: taken.map(r => ({ id: (r.value as Listing).id, status: (r.value as Listing).status })), ...Object.fromEntries(money.map((t, i) => [t, rows[i].map(r => r.value)])) });
  const edits: Edit[] = [
    ...money.flatMap((table, i) => rows[i].map(r => ({ table, id: keyOf(table, r.value as never), rev: r.rev, value: null }))),
    ...paid.map(r => ({ table: 'users' as const, id: (r.value as User).id, rev: r.rev, value: { ...(r.value as User), wallet: 0, subscription: undefined } })),
    ...taken.map(r => ({ table: 'listings' as const, id: (r.value as Listing).id, rev: r.rev, value: { ...(r.value as Listing), status: 'Available' as const, holds: undefined } })),
  ];
  const error = await unit([{ sql: `INSERT INTO ${PREFIX}backup (id, data) VALUES (?, ?)`, args: [REAL, backup] }, ...statements(edits)]);
  // Another server can do this at the same moment. Then this one has nothing left to do.
  if (error && !/malformed JSON|constraint/i.test(error)) throw new Error(`Turso error: ${error}`);
}

const turso: Backend = {
  async read(queries) {
    if (!queries.length) return [];
    const results = await sql(...queries.map(q => {
      const w = whereSql(q.where);
      if (q.kind === 'tally') return { sql: `SELECT count(*), total(${q.sum ?? 0})${q.by.map(c => `, ${c}`).join('')} FROM ${PREFIX}${q.table}${w.sql}${q.by.length ? ` GROUP BY ${q.by.join(', ')}` : ''}`, args: w.args };
      const order = [...q.order, 'id'].map(c => (c.startsWith('-') ? `${c.slice(1)} DESC` : c)).join(', ');
      return { sql: `SELECT data, rev FROM ${PREFIX}${q.table}${w.sql} ORDER BY ${order} LIMIT ? OFFSET ?`, args: [...w.args, q.limit ?? -1, q.offset] };
    }));
    return results.map((r, i) => queries[i].kind === 'find'
      ? r.rows.map(x => ({ value: JSON.parse(String(x[0])) as Rows[Table], rev: Number(x[1]) }))
      : r.rows.map(x => ({ n: Number(x[0]), sum: Number(x[1]), by: x.slice(2) })));
  },
  async commit(edits) {
    const error = await unit(statements(edits));
    if (error && !/malformed JSON|constraint/i.test(error)) throw new Error(`Turso error: ${error}`);
    return !error;
  },
  async prune(table, where) {
    const w = whereSql(where);
    await sql({ sql: `DELETE FROM ${PREFIX}${table}${w.sql}`, args: w.args });
  },
  async start() {
    const isReady = () => sql({ sql: `SELECT 1 FROM ${PREFIX}meta WHERE id = ?`, args: [READY] }).then(([r]) => r.rows.length > 0, e => { if (/no such table/i.test(String(e))) return false; throw e; });
    const finish = async () => { if (!demoData()) await clearTestMoney(); };
    const makeTables = () => sql(...tableNames.flatMap(t => {
      const d = defs[t], name = PREFIX + t;
      return [
        { sql: `CREATE TABLE IF NOT EXISTS ${name} (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL${Object.keys(d.cols).map(c => `, ${c}`).join('')})`, args: [] },
        ...(d.unique ? [{ sql: `CREATE UNIQUE INDEX IF NOT EXISTS ${name}_unique ON ${name} (${d.unique})`, args: [] }] : []),
        ...d.index.map((c, i) => ({ sql: `CREATE INDEX IF NOT EXISTS ${name}_${i} ON ${name} (${c})`, args: [] })),
      ];
    }));
    if (await isReady()) {
      // A version of the site can add a table to a database that is already in use.
      await sql({ sql: `SELECT 1 FROM ${PREFIX}owed LIMIT 1`, args: [] }).catch(e => { if (/no such table/i.test(String(e))) return makeTables(); throw e; });
      return finish();
    }
    await makeTables();
    // The old record stays where it is, as a backup.
    const [old] = await sql({ sql: 'SELECT data FROM workspace WHERE id = ?', args: ['sixpaths:store:v5'] }).catch(e => { if (/no such table/i.test(String(e))) return [{ rows: [] as Value[][], changes: 0 }]; throw e; });
    const saved = await turso.commit(await firstData(old.rows[0] ? (JSON.parse(String(old.rows[0][0])) as Store) : null));
    // Another server can win the race to fill the tables. That is fine, because it filled them with the same data.
    if (!saved && !(await isReady())) throw new Error('The database could not be prepared');
    await finish();
  },
};

// ---------- a temp file, for local work

type Files = Record<Table, Record<string, Row>>;
const folder = () => process.env.TMPDIR || process.env.TEMP || '/tmp';
const FILE = () => path.join(folder(), 'sixpaths_store_tables.json');
const OLD_FILE = () => path.join(folder(), 'sixpaths_store_v5.json');

function matches(t: Table, r: Rows[Table], where: Where) {
  const cols = defs[t].cols as unknown as Record<string, (r: Rows[Table]) => Value>;
  return Object.entries(where).every(([col, c]) => {
    if (c === undefined) return true;
    const v = col === 'id' ? keyOf(t, r as never) : cols[col](r);
    if (c === null || typeof c !== 'object') return v === c;
    if (Array.isArray(c)) return c.includes(v as string);
    if ('not' in c) return v !== c.not;
    if (v === null) return false;
    if ('gt' in c) return v > c.gt;
    if ('lt' in c) return v < c.lt;
    return 'has' in c && String(v).includes(c.has);
  });
}

function open(): Files {
  try {
    const at = fs.statSync(FILE()).mtimeMs;
    if (g.__sixpathsFile?.at !== at) g.__sixpathsFile = { at, data: JSON.parse(fs.readFileSync(FILE(), 'utf-8')) as Files };
  } catch { /* no file yet, or a read-only disk: use memory */ }
  g.__sixpathsFile ??= { at: 0, data: {} as Files };
  for (const t of tableNames) g.__sixpathsFile.data[t] ??= {};
  return g.__sixpathsFile.data;
}
function save(data: Files) {
  g.__sixpathsFile = { at: 0, data };
  try { fs.writeFileSync(FILE(), JSON.stringify(data)); g.__sixpathsFile.at = fs.statSync(FILE()).mtimeMs; } catch { /* a read-only disk: memory still works */ }
}

const local: Backend = {
  async read(queries) {
    const data = open();
    return queries.map(q => {
      const rows = Object.values(data[q.table]).filter(r => matches(q.table, r.value, q.where));
      const cols = { id: (r: Rows[Table]) => keyOf(q.table, r as never), ...defs[q.table].cols } as unknown as Record<string, (r: Rows[Table]) => Value>;
      if (q.kind === 'tally') {
        const groups = new Map<string, Group>();
        if (!q.by.length) groups.set('[]', { by: [], n: 0, sum: 0 });
        for (const { value } of rows) {
          const by = q.by.map(c => cols[c](value)), k = JSON.stringify(by);
          const x = groups.get(k) ?? { by, n: 0, sum: 0 };
          x.n++; x.sum += q.sum ? Number(cols[q.sum](value)) || 0 : 0;
          groups.set(k, x);
        }
        return [...groups.values()];
      }
      const order = [...q.order, 'id'].map(c => ({ col: cols[c.replace('-', '')], sign: c.startsWith('-') ? -1 : 1 }));
      rows.sort((a, b) => { for (const o of order) { const x = o.col(a.value) ?? '', y = o.col(b.value) ?? ''; if (x !== y) return (x < y ? -1 : 1) * o.sign; } return 0; });
      return structuredClone(rows.slice(q.offset, q.limit === undefined ? undefined : q.offset + q.limit));
    });
  },
  async commit(edits) {
    const data = open();
    if (edits.some(e => (data[e.table][e.id]?.rev ?? null) !== e.rev)) return false;
    if (edits.some(e => e.table === 'users' && e.value && Object.values(data.users).some(u => (u.value as User).email.toLowerCase() === (e.value as User).email.toLowerCase() && (u.value as User).id !== e.id))) return false;
    for (const e of edits) { if (e.value) data[e.table][e.id] = structuredClone({ value: e.value, rev: (e.rev ?? 0) + 1 }); else delete data[e.table][e.id]; }
    save(data);
    return true;
  },
  async prune(table, where) {
    const data = open();
    const old = Object.entries(data[table]).filter(([, r]) => matches(table, r.value, where));
    if (!old.length) return;
    old.forEach(([k]) => delete data[table][k]);
    save(data);
  },
  async start() {
    const data = open();
    if (!data.meta[READY]) {
      const old = fs.existsSync(OLD_FILE()) ? (JSON.parse(fs.readFileSync(OLD_FILE(), 'utf-8')) as { data: Store }).data : null;
      await local.commit(await firstData(old));
    } else if (!demoData()) {
      // The same folder can hold sample data from an earlier local run.
      const s = Object.fromEntries(tableNames.map(t => [t, Object.values(data[t]).map(r => r.value)])) as unknown as Store;
      if (removeDemo(s)) {
        for (const t of tableNames) if (t !== 'meta') { const keep = new Set((s[t as keyof Store] as unknown as Rows[Table][]).map(r => keyOf(t, r as never))); for (const k of Object.keys(data[t])) if (!keep.has(k)) delete data[t][k]; }
        save(data);
      }
    }
  },
};

const backend = () => (tursoConfig() ? turso : local);
