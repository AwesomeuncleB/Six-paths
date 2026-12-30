import { adminListing } from '@/lib/admin-lists';
import { currentUser } from '@/lib/session';

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const { id } = (await request.json().catch(() => ({}))) as { id?: unknown };
  const user = await currentUser();
  const found = user && typeof id === 'string' ? await adminListing(user, id) : null;
  return found ? Response.json(found, { headers: { 'Cache-Control': 'no-store' } }) : Response.json({ error: 'Listing not found.' }, { status: 404 });
}
