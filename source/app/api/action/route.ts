import { z } from 'zod';
import { actionSchema, runAction, type Action } from '@/lib/actions';
import { readSession, userOf } from '@/lib/auth';
import { find, read, type Query } from '@/lib/db';
import { limitsNamed, limitVisitor, visitorNames, visitorOf } from '@/lib/limit';
import { confirmReceipt } from '@/lib/manual';
import { messenger } from '@/lib/messenger';
import { siteOrigin } from '@/lib/origin';
import { needsCheckout, startPayment } from '@/lib/payments';
import { deleteUnused } from '@/lib/photo-store';
import { loadFor } from '@/lib/scope';
import { AppError, change } from '@/lib/store';
import { tick } from '@/lib/tick';

type Session = Awaited<ReturnType<typeof readSession>>;

async function pay(action: Action & { method: 'card' | 'transfer' | 'ussd' }, session: Session, origin: string) {
  const [users] = await read(find('users', { id: session?.userId ?? '' }));
  return startPayment(userOf(users, session)?.id ?? null, action, origin);
}

async function confirm(reference: string, session: Session) {
  const [users] = await read(find('users', { id: session?.userId ?? '' }));
  const admin = userOf(users, session);
  if (!admin) throw new AppError('Please sign in first.');
  return confirmReceipt(admin.id, reference);
}

async function act(action: Action, session: Session, request: Request) {
  const visitor = action.type === 'lead' ? await visitorOf(request) : null;
  const extra: Query[] = action.type === 'lead' ? [limitsNamed(...visitorNames('lead', visitor))] : [];
  return change(w => loadFor(w, session?.userId ?? null, action, ...extra), s => {
    if (action.type === 'lead') limitVisitor(s, 'lead', visitor, 10, 300);
    return runAction(s, userOf(s.users, session)?.id ?? null, action);
  });
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  try {
    const action = actionSchema.parse(await request.json());
    const session = await readSession();
    await tick();
    const { removed, send, ...reply } = needsCheckout(action) ? await pay(action, session, siteOrigin(request)) : action.type === 'confirmReceipt' ? await confirm(action.id, session) : await act(action, session, request);
    if (send) {
      const sent = await messenger.send(send);
      // A code that did not arrive is a failure. For other messages the change itself is done.
      if (!sent.ok && action.type === 'sendCode') return Response.json({ error: sent.error }, { status: 502 });
      if (!sent.ok) reply.message += ' The email could not be sent.';
    }
    if (removed?.length) await Promise.all(removed.map(deleteUnused)).catch(e => console.error('Old photo was not deleted', e));
    if (reply.failed) return Response.json({ error: reply.message }, { status: 400 });
    return Response.json(reply, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof z.ZodError) return Response.json({ error: 'Check the form fields and try again.' }, { status: 400 });
    if (error instanceof AppError) return Response.json({ error: error.message }, { status: 400 });
    console.error('Action failed', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
