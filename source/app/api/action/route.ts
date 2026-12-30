import { z } from 'zod';
import { actionSchema, runAction } from '@/lib/actions';
import { limitVisitor, visitorOf } from '@/lib/limit';
import { readSession, userOf } from '@/lib/auth';
import { needsCheckout, startPayment } from '@/lib/payments';
import { deletePhoto } from '@/lib/photo-store';
import { usedPhotos } from '@/lib/photos';
import { messenger } from '@/lib/messenger';
import { siteOrigin } from '@/lib/origin';
import { AppError, getStore, updateStore } from '@/lib/store';

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  try {
    const action = actionSchema.parse(await request.json());
    const session = await readSession();
    const visitor = action.type === 'lead' ? await visitorOf(request) : null;
    const result = needsCheckout(action)
      ? await startPayment(userOf(await getStore(), session)?.id ?? null, action, siteOrigin(request))
      : await updateStore(s => {
        if (action.type === 'lead') limitVisitor(s, 'lead', visitor, 10, 300);
        return runAction(s, userOf(s, session)?.id ?? null, action);
      });
    if (result.failed) return Response.json({ error: result.message }, { status: 400 });
    const { removed, mail, ...reply } = result;
    if (mail) await messenger.send({ channel: 'email', ...mail });
    if (removed?.length) {
      const used = usedPhotos(await getStore());
      await Promise.all(removed.filter(id => !used.has(id)).map(deletePhoto)).catch(e => console.error('Old photo was not deleted', e));
    }
    return Response.json(reply, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof z.ZodError) return Response.json({ error: 'Check the form fields and try again.' }, { status: 400 });
    if (error instanceof AppError) return Response.json({ error: error.message }, { status: 400 });
    console.error('Action failed', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
