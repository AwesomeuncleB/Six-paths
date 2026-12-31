import { canOpen } from '@/lib/access';
import { find, read } from '@/lib/db';
import { sendReceipt } from '@/lib/manual';
import { messenger } from '@/lib/messenger';
import { loadPhoto } from '@/lib/photo-store';
import { currentUser } from '@/lib/session';
import { AppError } from '@/lib/store';

const MAX = 1_500_000;
type Context = { params: Promise<{ reference: string }> };

/** The payer sends the receipt of a bank transfer: a JPEG or a PDF, and the name on the account that paid. */
export async function POST(request: Request, { params }: Context) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  if (Number(request.headers.get('content-length')) > MAX + 10_000) return Response.json({ error: 'This file is too large. Use one under 1.5 MB.' }, { status: 413 });
  const form = await request.formData().catch(() => null);
  const file = form?.get('file'), sender = String(form?.get('sender') ?? '').trim().slice(0, 100);
  if (!(file instanceof Blob) || sender.length < 2) return Response.json({ error: 'Add your receipt and the name on the account that paid.' }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: 'This file is too large. Use one under 1.5 MB.' }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Look at the file itself, because its name and type can be faked.
  const type = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff ? 'jpg' : new TextDecoder('latin1').decode(bytes.slice(0, 5)) === '%PDF-' ? 'pdf' : null;
  if (!type || bytes.length < 100) return Response.json({ error: 'Use a photo or a PDF of your receipt.' }, { status: 400 });
  try {
    const mail = await sendReceipt(user, (await params).reference, { bytes, type, sender });
    await Promise.all(mail.map(m => messenger.send(m)));
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.message }, { status: 400 });
    console.error('Receipt was not saved', e);
    return Response.json({ error: 'We could not save your receipt. Please try again.' }, { status: 500 });
  }
}

/** Only the payer and the admins who handle payments can open a receipt. */
export async function GET(_: Request, { params }: Context) {
  const user = await currentUser();
  const [[i]] = user ? await read(find('intents', { id: (await params).reference })) : [[]];
  const file = i?.manual?.receipt && user && (i.userId === user.id || canOpen(user, 'payouts')) ? await loadPhoto(i.manual.receipt) : null;
  if (!file || !i) return new Response('Not found', { status: 404 });
  const pdf = i.manual!.type === 'pdf';
  return new Response(file, {
    headers: {
      'Content-Type': pdf ? 'application/pdf' : 'image/jpeg', 'Content-Disposition': `${pdf ? 'attachment' : 'inline'}; filename="${i.reference}.${pdf ? 'pdf' : 'jpg'}"`,
      'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'private, no-store',
    },
  });
}
