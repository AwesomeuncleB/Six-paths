import { after } from 'next/server';
import { z } from 'zod';
import { adminsFor } from '@/lib/access';
import { MIN_PASSWORD, normalizePhone } from '@/lib/account';
import { hashPassword, setSession } from '@/lib/auth';
import { isDemo } from '@/lib/demo';
import { find, read } from '@/lib/db';
import { isOver, limitsNamed, limitVisitor, visitorNames, visitorOf } from '@/lib/limit';
import { welcomeEmail } from '@/lib/emails';
import { messenger } from '@/lib/messenger';
import { AppError, change } from '@/lib/store';

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().max(30).transform((v, ctx) => normalizePhone(v) ?? (ctx.addIssue({ code: 'custom', message: 'Enter a phone number such as 0803 123 4567.' }), z.NEVER)),
  password: z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters for your password.`).max(200),
  role: z.enum(['tenant', 'agent', 'owner', 'repairer']),
  trade: z.string().trim().max(60).optional(),
});

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Check the form and try again.' }, { status: 400 });
  const input = parsed.data;
  if (input.role === 'repairer' && !input.trade) return Response.json({ error: 'Choose your trade.' }, { status: 400 });
  // Kept for the first admin. See ADMIN_EMAIL in the sign-in route.
  if (isDemo(input.email) || input.email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) return Response.json({ error: 'This email cannot be used to create an account.' }, { status: 400 });
  try {
    const visitor = await visitorOf(request);
    // Checked first as well, because hashing a password is slow work that a bot could use against the site.
    const names = visitorNames('signup', visitor);
    const [asked] = await read(limitsNamed(...names));
    if (visitor && isOver(asked.find(l => l.id === names[0]), 10)) throw new AppError('Too many requests. Please try again in an hour.');
    const { hash, salt } = await hashPassword(input.password);
    const user = await change(w => w.load(find('users', { email: input.email }), find('users', { role: 'admin' }), limitsNamed(...names)), s => {
      limitVisitor(s, 'signup', visitor, 10, 200);
      if (s.users.some(u => u.email.toLowerCase() === input.email)) throw new AppError('An account with this email already exists. Sign in instead.');
      // Repairers are vetted before they can take jobs; tenants and agents can start right away.
      // Owners listing their own property use the agent workspace, with ownership proof instead of agency papers.
      const role = input.role === 'owner' ? ('agent' as const) : input.role;
      const u = {
        id: 'u-' + crypto.randomUUID().slice(0, 10), name: input.name, email: input.email, phone: input.phone, role,
        lister: input.role === 'owner' ? ('owner' as const) : input.role === 'agent' ? ('agent' as const) : undefined,
        status: input.role === 'repairer' ? ('Pending' as const) : ('Active' as const), passwordHash: hash, salt, wallet: 0,
        trade: input.role === 'repairer' ? input.trade : undefined, rating: input.role === 'repairer' ? 0 : undefined, createdAt: new Date().toISOString(),
      };
      s.users.push(u);
      const roleName = { tenant: 'client', agent: 'agent', owner: 'property owner', repairer: 'repairer' }[input.role];
      adminsFor(s, 'people').forEach(a => s.notices.unshift({ id: crypto.randomUUID().slice(0, 12), userId: a.id, text: `New ${roleName} account: ${u.name}${u.status === 'Pending' ? ' (needs approval)' : ''}.`, date: u.createdAt, read: false }));
      return u;
    });
    await setSession(user.id);
    // Sent after the reply, so a slow email service does not hold up the sign-up.
    after(() => messenger.send({ channel: 'email', to: user.email, ...welcomeEmail(user) }));
    return Response.json({ ok: true, role: user.role });
  } catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.message }, { status: 409 });
    console.error('Sign-up failed', e);
    return Response.json({ error: 'We could not create your account. Please try again.' }, { status: 500 });
  }
}
