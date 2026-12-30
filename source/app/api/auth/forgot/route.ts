import { z } from 'zod';
import { isDemo } from '@/lib/auth';
import { hashCode, messenger, newCode } from '@/lib/messenger';
import { count, isOver } from '@/lib/limit';
import { getStore, updateStore } from '@/lib/store';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(200) });
const MINUTES = 10;

/** Emails a 6-digit reset code. The reply is the same when there is no account, so nobody can test which emails are registered. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Enter your email address.' }, { status: 400 });
  const dev = process.env.NODE_ENV !== 'production';
  if (messenger.simulated('email') && !dev) return Response.json({ error: 'Password reset is not open yet. Contact Six Paths.' }, { status: 503 });
  const { email } = parsed.data;
  const reply = Response.json({ ok: true });
  try {
    const user = (await getStore()).users.find(u => u.email.toLowerCase() === email);
    if (!user || user.status === 'Suspended' || isDemo(email)) return reply;
    if (isOver(await getStore(), `forgot:${user.id}`, 5)) return reply;
    // One email a minute, and 5 an hour, at most.
    if (user.security?.resetExpires && new Date(user.security.resetExpires).getTime() - Date.now() > (MINUTES - 1) * 60_000) return reply;
    const code = newCode();
    const resetHash = await hashCode(user.id, code);
    await updateStore(s => {
      count(s, `forgot:${user.id}`);
      const u = s.users.find(x => x.id === user.id)!;
      u.security = { ...u.security, resetHash, resetExpires: new Date(Date.now() + MINUTES * 60_000).toISOString() };
    });
    if (dev && messenger.simulated('email')) console.log(`Password reset code for ${email}: ${code}`);
    await messenger.send({ channel: 'email', to: user.email, subject: 'Reset your Six Paths password', text: `Your password reset code is ${code}. It expires in ${MINUTES} minutes.\n\nIf you did not ask for this, ignore this email. Your password has not changed.` });
  } catch (e) {
    console.error('Password reset email failed', e);
  }
  return reply;
}
