import { z } from 'zod';
import { hashPassword, setSession, verifyPassword } from '@/lib/auth';
import { demoData, isDemo } from '@/lib/demo';
import { adminUrl, rightHost } from '@/lib/hosts';
import { siteUrl } from '@/lib/seo';
import { recordActivity } from '@/lib/actions';
import { find, read } from '@/lib/db';
import { count, isOver, limitsNamed, visitorOf } from '@/lib/limit';
import { adminCodeEmail } from '@/lib/emails';
import { hashCode, messenger, newCode } from '@/lib/messenger';
import { AppError, change, changeUser } from '@/lib/store';
import type { User } from '@/lib/types';

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200), code: z.string().trim().max(10).optional() });
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const WRONG = 'That email and password do not match.';

/** The first admin comes from ADMIN_EMAIL and ADMIN_PASSWORD, because a hosted site has no demo admin. It is created once, at its first sign-in. */
async function firstAdmin(email: string, password: string) {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || email !== ADMIN_EMAIL.trim().toLowerCase() || password !== ADMIN_PASSWORD) return;
  const { hash, salt } = await hashPassword(password);
  await change(w => w.load(find('users', { email })), s => {
    if (s.users.length) return;
    s.users.push({ id: 'u-' + crypto.randomUUID().slice(0, 10), name: 'Six Paths Admin', email, phone: '', role: 'admin', status: 'Active', passwordHash: hash, salt, wallet: 0, createdAt: new Date().toISOString() });
  });
}

/**
 * Admins also need a code from their email. Returns what to tell them, or null when the code is right.
 * Wrong codes count for an hour, also across new codes.
 */
async function adminCode(user: User, code: string | undefined): Promise<{ needCode: true } | { error: string } | null> {
  const now = new Date().toISOString();
  if (!code) {
    const sec = user.security;
    // One email a minute at most. The last code still works.
    if (sec?.loginExpires && new Date(sec.loginExpires).getTime() - Date.now() > 9 * 60_000) return { needCode: true };
    const fresh = newCode();
    const loginHash = await hashCode(user.id, fresh);
    await changeUser(user.id, u => {
      u.security = { ...u.security, loginHash, loginExpires: new Date(Date.now() + 10 * 60_000).toISOString() };
    });
    const sent = await messenger.send({ channel: 'email', to: user.email, ...adminCodeEmail(fresh) });
    if (sent.ok) return { needCode: true };
    await changeUser(user.id, u => { u.security = { ...u.security, loginHash: undefined, loginExpires: undefined }; });
    return { error: sent.error };
  }
  const typed = await hashCode(user.id, code);
  return change(w => w.load(find('users', { id: user.id })), s => {
    const sec = (s.users[0].security ??= {});
    if (!sec.loginTriesUntil || sec.loginTriesUntil < now) { sec.loginTries = 0; sec.loginTriesUntil = new Date(Date.now() + 3600_000).toISOString(); }
    if (sec.loginTries! >= MAX_FAILS) return { error: 'Too many wrong codes. Try again in an hour.' };
    if (!sec.loginHash || !sec.loginExpires || sec.loginExpires < now) return { error: 'That code has expired. Go back and sign in again.' };
    if (typed !== sec.loginHash) { sec.loginTries!++; return { error: 'That code is not right.' }; }
    Object.assign(sec, { loginHash: undefined, loginExpires: undefined, loginTries: 0 });
    return null;
  });
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return Response.json({ error: 'Request not allowed' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Enter your email and password.' }, { status: 400 });
  const { email, password, code } = parsed.data;
  const wrong = () => Response.json({ error: WRONG }, { status: 401 });
  if (isDemo(email) && !demoData()) return wrong();
  try {
    const visitor = await visitorOf(request);
    // Stops one visitor from trying a common password on many accounts.
    const name = visitor && `signin:${visitor}`;
    const [[tries], [known]] = await read(limitsNamed(name), find('users', { email }));
    if (isOver(tries, 30, 15)) return Response.json({ error: 'Too many wrong passwords. Try again in 15 minutes.' }, { status: 429 });
    let user = known as User | undefined;
    if (!user) { await firstAdmin(email, password); [[user]] = await read(find('users', { email })); }
    // Do the same work for an unknown email, so the reply time does not show which emails have accounts.
    if (!user) { await hashPassword(password, 'no-account'); if (name) await change(w => w.load(limitsNamed(name)), s => count(s, name)); return wrong(); }
    const locked = user.security?.lockedUntil;
    if (locked && locked > new Date().toISOString()) {
      const minutes = Math.ceil((new Date(locked).getTime() - Date.now()) / 60_000);
      return Response.json({ error: `Too many wrong passwords. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}, or reset your password.` }, { status: 429 });
    }
    if (!(await verifyPassword(password, user))) {
      // One shared demo password: a wrong try must not lock the demo for everybody.
      await change(w => w.load(find('users', { id: user.id }), name && limitsNamed(name)), s => {
        if (name) count(s, name);
        if (isDemo(email)) return;
        const u = s.users[0];
        const fails = (u.security?.fails ?? 0) + 1;
        u.security = { ...u.security, fails: fails >= MAX_FAILS ? 0 : fails, lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : undefined };
      });
      return wrong();
    }
    if (user.status === 'Suspended') return Response.json({ error: 'This account is suspended. Contact Six Paths support.' }, { status: 403 });
    const host = request.headers.get('host');
    if (!rightHost(user.role, host)) {
      if (user.role === 'admin') return Response.json({ go: `${adminUrl()}/signin` });
      return Response.json({ error: `This page is for the Six Paths team. Sign in at ${siteUrl.replace(/^https?:\/\//, '')} instead.` }, { status: 403 });
    }
    if (user.role === 'admin' && !isDemo(email) && !messenger.simulated('email')) {
      const step = await adminCode(user, code);
      if (step) return Response.json(step, { status: 'error' in step ? 401 : 200 });
    }
    if (user.security?.fails) await changeUser(user.id, u => { u.security = { ...u.security, fails: 0 }; });
    if (user.role === 'admin') await change(async () => {}, s => recordActivity(s, user, 'Signed in.'));
    await setSession(user.id);
    return Response.json({ ok: true, role: user.role });
  } catch (e) {
    console.error('Sign-in failed', e);
    return Response.json({ error: e instanceof AppError ? e.message : 'We could not sign you in. Please try again.' }, { status: 500 });
  }
}
