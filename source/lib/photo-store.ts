import * as fs from 'node:fs';
import * as path from 'node:path';
import { redis, redisConfig, sqlDb } from './store';

/** Uploaded photos, kept beside the main record in the same database, one row each. Local work uses a temp folder. */
const DIR = path.join(process.env.TMPDIR || process.env.TEMP || '/tmp', 'sixpaths_photos');

export async function savePhoto(id: string, bytes: Uint8Array) {
  const data = Buffer.from(bytes).toString('base64');
  const sql = await sqlDb();
  if (sql) {
    const add = () => sql('INSERT INTO photos (id, data, created) VALUES (?, ?, ?)', id, data, Date.now());
    // On a new database the table does not exist yet.
    await add().catch(async e => {
      if (!/no such table/i.test(String(e))) throw e;
      await sql('CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, data TEXT NOT NULL, created INTEGER NOT NULL)');
      await add();
    });
  } else if (redisConfig()) {
    await redis(['SET', `sixpaths:photo:${id}`, data]);
  } else {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, id), bytes);
  }
}

export async function loadPhoto(id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const sql = await sqlDb();
  let data: string | null = null;
  if (sql) {
    const found = await sql('SELECT data FROM photos WHERE id = ?', id).catch(e => { if (/no such table/i.test(String(e))) return null; throw e; });
    data = (found?.rows[0]?.[0] as string | undefined) ?? null;
  } else if (redisConfig()) {
    data = (await redis(['GET', `sixpaths:photo:${id}`])) as string | null;
  } else {
    const file = path.join(DIR, id);
    return fs.existsSync(file) ? new Uint8Array(fs.readFileSync(file)) : null;
  }
  return data ? new Uint8Array(Buffer.from(data, 'base64')) : null;
}

export async function deletePhoto(id: string) {
  const sql = await sqlDb();
  if (sql) await sql('DELETE FROM photos WHERE id = ?', id);
  else if (redisConfig()) await redis(['DEL', `sixpaths:photo:${id}`]);
  else fs.rmSync(path.join(DIR, id), { force: true });
}
