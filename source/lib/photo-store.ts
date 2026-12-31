import * as fs from 'node:fs';
import * as path from 'node:path';
import { find, read, sql, tursoConfig } from './db';

/** Uploaded photos and payment receipts, kept beside the main record in the same database, one row each. Local work uses a temp folder. */
const DIR = path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', 'sixpaths_photos');

const noTable = (e: unknown) => /no such table/i.test(String(e));

export async function savePhoto(id: string, bytes: Uint8Array) {
  if (!tursoConfig()) {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, id), bytes);
    return;
  }
  const add = () => sql({ sql: 'INSERT INTO photos (id, data, created) VALUES (?, ?, ?)', args: [id, Buffer.from(bytes).toString('base64'), Date.now()] });
  // On a new database the table does not exist yet.
  await add().catch(async e => {
    if (!noTable(e)) throw e;
    await sql({ sql: 'CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, data TEXT NOT NULL, created INTEGER NOT NULL)', args: [] });
    await add();
  });
}

export async function loadPhoto(id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!tursoConfig()) {
    const file = path.join(DIR, id);
    return fs.existsSync(file) ? new Uint8Array(fs.readFileSync(file)) : null;
  }
  const found = await sql({ sql: 'SELECT data FROM photos WHERE id = ?', args: [id] }).catch(e => { if (noTable(e)) return null; throw e; });
  const data = found?.[0].rows[0]?.[0];
  return data ? new Uint8Array(Buffer.from(String(data), 'base64')) : null;
}

export async function removeFile(id: string) {
  if (tursoConfig()) await sql({ sql: 'DELETE FROM photos WHERE id = ?', args: [id] });
  else fs.rmSync(path.join(DIR, id), { force: true });
}

/** Deletes a photo, unless a listing or a profile still shows it. */
export async function deleteUnused(id: string) {
  const [listings, users] = await read(find('listings', { photos: { has: id } }, { limit: 1 }), find('users', { photo: id }, { limit: 1 }));
  if (listings.length || users.length) return;
  await removeFile(id);
}
