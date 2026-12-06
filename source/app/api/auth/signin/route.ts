import { z } from 'zod';
import { setSession, verifyPassword } from '@/lib/auth';
import { getStore } from '@/lib/store';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Enter your email and password.' }, { status: 400 });
  const store = await getStore();
  const user = store.users.find(u => u.email.toLowerCase() === parsed.data.email);
  if (!user || !(await verifyPassword(parsed.data.password, user))) return Response.json({ error: 'That email and password do not match.' }, { status: 401 });
  if (user.status === 'Suspended') return Response.json({ error: 'This account is suspended. Contact Six Paths support.' }, { status: 403 });
  await setSession(user.id);
  return Response.json({ ok: true, role: user.role });
}
