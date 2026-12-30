import { z } from 'zod';
import { currentUser } from '@/lib/session';
import { confirmPayment } from '@/lib/payments';

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const input = z.object({ reference: z.string().max(40) }).safeParse(await request.json().catch(() => null));
  const session = await currentUser();
  if (!session) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  if (!input.success) return Response.json({ error: 'Payment not found.' }, { status: 404 });
  try {
    const state = await confirmPayment(input.data.reference, session.user.id);
    return state ? Response.json(state, { headers: { 'Cache-Control': 'no-store' } }) : Response.json({ error: 'Payment not found.' }, { status: 404 });
  } catch (e) {
    console.error('Payment check failed', e);
    return Response.json({ error: 'We could not check this payment. Please try again.' }, { status: 502 });
  }
}
