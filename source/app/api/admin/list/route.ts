import { adminList, listQuery } from '@/lib/admin-lists';
import { currentUser } from '@/lib/session';

/** POST, so that names and phone numbers that an admin searches for do not end up in address logs. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const input = listQuery.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'Check the search and try again.' }, { status: 400 });
  const user = await currentUser();
  const page = user && (await adminList(user, input.data));
  if (!page) return Response.json({ error: 'You do not have access to this.' }, { status: 403 });
  return Response.json(page, { headers: { 'Cache-Control': 'no-store' } });
}
