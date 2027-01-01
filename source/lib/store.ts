import { commit, find, keyOf, readRows, tableNames, type Edit, type Query, type Rows, type Table } from './db';
import type { Store } from './types';

/** An error whose message is safe to show to the user. */
export class AppError extends Error {}

const empty = (): Store => ({
  users: [], listings: [], payments: [], leases: [], bookings: [], purchases: [], bills: [], repairs: [], commissions: [], owed: [], leads: [], notices: [], intents: [], activity: [], limits: [],
  settings: { commissionTotal: 10, agentShare: 8, ownerCommission: 5, repairFee: 0 },
});

/**
 * One change in progress. It holds only the records that were loaded for it, so code that runs on `store` must load
 * everything it looks for first. `save` writes the differences, all together.
 */
export class Work {
  store = empty();
  private before = new Map<string, { rev: number; json: string }>();
  private locked = new Set<string>();

  /** Loads records in one trip. Records that are already here are not replaced. */
  async load(...queries: (Query | null | false | '' | undefined)[]) {
    const wanted = queries.filter(q => !!q);
    if (!wanted.length) return;
    const found = await readRows(wanted);
    found.forEach((rows, i) => {
      const { table } = wanted[i];
      for (const r of rows) {
        if (!('value' in r)) continue;
        const key = `${table}/${keyOf(table, r.value as never)}`;
        if (this.before.has(key)) continue;
        this.before.set(key, { rev: r.rev, json: JSON.stringify(r.value) });
        if (table === 'meta') this.store.settings = (r.value as Rows['meta']).settings;
        else (this.store[table] as Rows[Table][]).push(r.value);
      }
    });
  }

  /** Makes the save fail when somebody else saves this record first, even if this change does not edit it. */
  lock(table: Table, id: string) { this.locked.add(`${table}/${id}`); }

  private edits(): Edit[] {
    const edits: Edit[] = [], seen = new Set<string>();
    for (const table of tableNames) {
      const rows = table === 'meta' ? [{ id: 'ready', settings: this.store.settings }] : (this.store[table] as Rows[Table][]);
      for (const value of rows) {
        const id = keyOf(table, value as never), key = `${table}/${id}`, was = this.before.get(key);
        seen.add(key);
        if (table === 'meta' && !was) continue;
        if (!was || this.locked.has(key) || was.json !== JSON.stringify(value)) edits.push({ table, id, rev: was?.rev ?? null, value });
      }
    }
    for (const [key, was] of this.before) if (!seen.has(key)) { const [table, ...id] = key.split('/'); edits.push({ table: table as Table, id: id.join('/'), rev: was.rev, value: null }); }
    return edits;
  }

  save() { return commit(this.edits()); }
}

/** Loads records, changes them and saves the result as one unit. Starts again when somebody else changed one of them first. */
export async function change<T>(scope: (w: Work) => Promise<unknown>, run: (s: Store) => T | Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    // Wait a different time at each try, so that two people do not keep meeting.
    if (attempt) await new Promise(r => setTimeout(r, Math.random() * 60 * attempt));
    const w = new Work();
    await scope(w);
    const result = await run(w.store);
    if (await w.save()) return result;
  }
  throw new AppError('The system is busy. Please try again.');
}

/** Changes one account. */
export const changeUser = (id: string, run: (u: Rows['users']) => void) =>
  change(w => w.load(find('users', { id })), s => { if (s.users[0]) run(s.users[0]); });
