import { cookies } from 'next/headers';
import type { PublicUser, User } from './types';

export const SESSION_COOKIE = 'sp_session';
const SESSION_DAYS = 7;
const enc = new TextEncoder();

function secret() {
  // Set AUTH_SECRET in the hosting environment. The fallback only keeps local development working.
  return process.env.AUTH_SECRET || 'six-paths-local-development-secret-change-me';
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

async function sign(value: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(value)));
}

export async function createSessionToken(userId: string) {
  const payload = `${userId}.${Date.now() + SESSION_DAYS * 86400000}`;
  return `${payload}.${await sign(payload)}`;
}

export async function readSessionToken(token: string | undefined) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  if (Number(exp) < Date.now()) return null;
  return (await sign(`${userId}.${exp}`)) === sig ? userId : null;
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

export async function sessionUserId() {
  return readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export function publicUser(u: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, salt, ...rest } = u;
  if (!u.verification) return rest;
  // Strip one-time code hashes: they must never reach the browser.
  const verification = Object.fromEntries(Object.entries(u.verification).map(([k, c]) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { codeHash, codeExpires, ...safe } = c!;
    return [k, safe];
  }));
  return { ...rest, verification };
}
