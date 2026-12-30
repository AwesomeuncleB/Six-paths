import { z } from 'zod';
import { canOpen } from '@/lib/access';
import { findPeople } from '@/lib/people';
import { currentUser } from '@/lib/session';

const query = z.object({
  q: z.string().max(100).default(''), role: z.enum(['all', 'tenant', 'agent', 'owner', 'repairer']).default('all'),
  status: z.enum(['all', 'Active', 'Pending', 'Suspended']).default('all'), verified: z.enum(['all', 'yes', 'no']).default('all'), page: z.number().int().min(1).max(1e6).default(1),
});

/** POST, so that names and phone numbers that an admin searches for do not end up in address logs. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const session = await currentUser();
  if (!session || !canOpen(session.user, 'people')) return Response.json({ error: 'You do not have access to this.' }, { status: 403 });
  const input = query.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'Check the search and try again.' }, { status: 400 });
  return Response.json(findPeople(session.store, input.data), { headers: { 'Cache-Control': 'no-store' } });
}
