import { currentUser } from '@/lib/session';
import { limit, limitsNamed } from '@/lib/limit';
import { savePhoto } from '@/lib/photo-store';
import { MAX_PHOTO_BYTES } from '@/lib/photos';
import { AppError, change } from '@/lib/store';

/** Saves one JPEG and returns its ID. The photo shows only after an action attaches it to a listing or a profile. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  const tooBig = () => Response.json({ error: 'This photo is too large.' }, { status: 413 });
  if (Number(request.headers.get('content-length')) > MAX_PHOTO_BYTES) return tooBig();
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return tooBig();
  // Look at the file itself, because its name and type can be faked.
  if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return Response.json({ error: 'This file is not a photo.' }, { status: 400 });
  try {
    const name = `photo:${user.id}`;
    await change(w => w.load(limitsNamed(name)), s => limit(s, name, 60));
    const id = crypto.randomUUID().replaceAll('-', '');
    await savePhoto(id, bytes);
    return Response.json({ id });
  } catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.message }, { status: 429 });
    console.error('Photo was not saved', e);
    return Response.json({ error: 'We could not save the photo. Please try again.' }, { status: 500 });
  }
}
