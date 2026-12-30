import { z } from 'zod';
import { MIN_PASSWORD } from '@/lib/account';
import { hashPassword, setSession } from '@/lib/auth';
import { isDemo } from '@/lib/demo';
import { adminUrl, rightHost } from '@/lib/hosts';
import { siteUrl } from '@/lib/seo';
import { hashCode } from '@/lib/messenger';
import { find } from '@/lib/db';
import { change } from '@/lib/store';

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code from the email.'),
  password: z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters for your password.`).max(200),
});
const MAX_TRIES = 5;

/** Sets a new password, signs out every other device, and signs this one in. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Check the form and try again.' }, { status: 400 });
  const { email, code, password } = parsed.data;
  try {
    const { hash, salt } = await hashPassword(password);
    const now = new Date().toISOString();
    const user = await change(w => w.load(find('users', { email })), async s => {
      const u = s.users[0];
      if (!u?.security?.resetHash || isDemo(email) || u.status === 'Suspended') return null;
      // Wrong codes count for an hour, also across new codes, so asking for more codes gives no extra tries.
      const sec = u.security;
      if (!sec.resetTriesUntil || sec.resetTriesUntil < now) { sec.resetTries = 0; sec.resetTriesUntil = new Date(Date.now() + 3600_000).toISOString(); }
      if (sec.resetTries! >= MAX_TRIES || !sec.resetExpires || sec.resetExpires < now) return null;
      if ((await hashCode(u.id, code)) !== sec.resetHash) { sec.resetTries!++; return null; }
      u.passwordHash = hash;
      u.salt = salt;
      u.security = { sessionsFrom: Date.now(), ended: u.security.ended };
      return { id: u.id, role: u.role };
    });
    if (!user) return Response.json({ error: 'That code is not right, or it has expired. Ask for a new one. After 5 wrong codes, wait an hour.' }, { status: 400 });
    // An admin who used the main site continues at the admin address, and the other way round.
    if (!rightHost(user.role, request.headers.get('host'))) return Response.json({ go: `${user.role === 'admin' ? adminUrl() : siteUrl}/signin` });
    await setSession(user.id);
    return Response.json({ ok: true });
  } catch (e) {
    console.error('Password reset failed', e);
    return Response.json({ error: 'We could not change your password. Please try again.' }, { status: 500 });
  }
}
