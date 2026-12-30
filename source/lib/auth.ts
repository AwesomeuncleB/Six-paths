import { cookies } from 'next/headers';
import type { PublicUser, Store, User } from './types';

export const SESSION_COOKIE = 'sp_session';
const SESSION_DAYS = 7;
const enc = new TextEncoder();

/**
 * Signs sessions and locks ID details. Set AUTH_SECRET in the hosting environment. Without it, the database
 * token is used, because it is also secret. The last fallback is in public code, so production never uses it.
 */
function secret() {
  const { AUTH_SECRET, TURSO_AUTH_TOKEN, UPSTASH_REDIS_REST_TOKEN, KV_REST_API_TOKEN } = process.env;
  const value = AUTH_SECRET || TURSO_AUTH_TOKEN || UPSTASH_REDIS_REST_TOKEN || KV_REST_API_TOKEN;
  if (value) return value;
  return process.env.NODE_ENV === 'production' ? null : 'six-paths-local-development-secret-change-me';
}

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');

export async function hashPassword(password: string, salt?: string) {
  const s = salt || toHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(s), iterations: 100000 }, key, 256);
  return { hash: toHex(bits), salt: s };
}

export async function verifyPassword(password: string, user: Pick<User, 'passwordHash' | 'salt'>) {
  const { hash } = await hashPassword(password, user.salt);
  if (hash.length !== user.passwordHash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ user.passwordHash.charCodeAt(i);
  return diff === 0;
}

export async function sign(value: string) {
  const s = secret();
  if (!s) throw new Error('Sign-in is closed: set AUTH_SECRET in the hosting environment.');
  const key = await crypto.subtle.importKey('raw', enc.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(value)));
}

export async function createSessionToken(userId: string) {
  const payload = `${userId}.${Date.now() + SESSION_DAYS * 86400000}`;
  return `${payload}.${await sign(payload)}`;
}

export async function readSessionToken(token: string | undefined) {
  if (!token || !secret()) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  if (Number(exp) < Date.now()) return null;
  if ((await sign(`${userId}.${exp}`)) !== sig) return null;
  return { userId, expires: Number(exp), startedAt: Number(exp) - SESSION_DAYS * 86400000 };
}

export async function setSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed cookie. Always pass it through `userOf`, which checks the account. */
export async function readSession() {
  return readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/** The account behind a session, or null when it is suspended, closed, or its password changed after sign-in. */
export function userOf(store: Store, session: Awaited<ReturnType<typeof readSession>>) {
  const user = session && store.users.find(u => u.id === session.userId);
  if (!user || user.status === 'Suspended' || (isDemo(user.email) && !demoOpen(user.email))) return null;
  if (user.security?.ended?.includes(session.expires)) return null;
  return session.startedAt < (user.security?.sessionsFrom ?? 0) ? null : user;
}

/**
 * The demo password is public, so demo accounts close when they are hidden or when real money moves.
 * The demo admin can read every enquiry and account, so on a hosted site it also needs DEMO_ADMIN=on.
 */
export const isDemo = (email: string) => email.toLowerCase().endsWith('@sixpaths.demo');
export const demoOpen = (email = '') =>
  process.env.HIDE_DEMO_ACCOUNTS !== '1' && process.env.MONNIFY_ENV !== 'live' &&
  (!email.toLowerCase().startsWith('admin@') || process.env.NODE_ENV !== 'production' || process.env.DEMO_ADMIN === 'on');

export function publicUser(u: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, salt, security, ...rest } = u;
  if (!u.verification) return rest;
  // Strip one-time code hashes: they must never reach the browser.
  const verification = Object.fromEntries(Object.entries(u.verification).map(([k, c]) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { codeHash, codeExpires, ...safe } = c!;
    return [k, safe];
  }));
  return { ...rest, verification };
}
