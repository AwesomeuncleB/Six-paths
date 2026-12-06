import { z } from 'zod';
import { actionSchema, runAction } from '@/lib/actions';
import { sessionUserId } from '@/lib/auth';
import { AppError, updateStore } from '@/lib/store';

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  try {
    const action = actionSchema.parse(await request.json());
    const userId = await sessionUserId();
    const result = await updateStore(s => runAction(s, userId, action));
    if (result.failed) return Response.json({ error: result.message }, { status: 400 });
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof z.ZodError) return Response.json({ error: 'Check the form fields and try again.' }, { status: 400 });
    if (error instanceof AppError) return Response.json({ error: error.message }, { status: 400 });
    console.error('Action failed', error);
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
