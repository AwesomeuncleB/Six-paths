import { currentUser } from '@/lib/session';
import { canOpen } from '@/lib/access';
import { requiredChecks } from '@/lib/verification';
import { loadVerificationDocument, saveVerificationDocument } from '@/lib/photo-store';
import { find, read, tursoConfig } from '@/lib/db';

const MAX = 10 * 1024 * 1024;

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  if (process.env.NODE_ENV === 'production' && !tursoConfig()) return Response.json({ error: 'Document storage is not configured. Please try again later.' }, { status: 503 });
  if (Number(request.headers.get('content-length')) > MAX + 20_000) return Response.json({ error: 'This file is larger than 10 MB.' }, { status: 413 });
  const form = await request.formData().catch(() => null);
  const file = form?.get('file'), check = String(form?.get('check') ?? '');
  if (!(file instanceof Blob) || !requiredChecks(user).includes(check as never)) return Response.json({ error: 'Choose a document for a required verification check.' }, { status: 400 });
  if (!file.size || file.size > MAX) return Response.json({ error: 'This file is larger than 10 MB.' }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? 'jpg' : new TextDecoder('latin1').decode(bytes.slice(0, 5)) === '%PDF-' ? 'pdf' : null;
  if (!type) return Response.json({ error: 'Use a JPG photo or PDF document.' }, { status: 400 });
  const id = crypto.randomUUID().replaceAll('-', '');
  try { await saveVerificationDocument(id, bytes); } catch (e) { console.error('Verification document was not saved', e); return Response.json({ error: 'We could not save your document. Please try again.' }, { status: 500 }); }
  return Response.json({ id, name: file.name.slice(0, 200), type });
}

export async function GET(request: Request) {
  const user = await currentUser();
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!user || !/^[0-9a-f]{32}$/.test(id)) return new Response('Not found', { status: 404 });
  const [users] = await read(find('users'));
  const record = users.find(u => u.verification && Object.values(u.verification).some(c => c?.file === id));
  if (!record || (record.id !== user.id && !canOpen(user, 'verification'))) return new Response('Not found', { status: 404 });
  const bytes = await loadVerificationDocument(id);
  if (!bytes) return new Response('Not found', { status: 404 });
  const pdf = new TextDecoder('latin1').decode(bytes.slice(0, 5)) === '%PDF-';
  const jpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!pdf && !jpg) return new Response('Not found', { status: 404 });
  return new Response(bytes, { headers: { 'Content-Type': pdf ? 'application/pdf' : 'image/jpeg', 'Content-Disposition': 'inline', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
}
