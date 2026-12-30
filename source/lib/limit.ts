import { sign } from './auth';
import { AppError } from './store';
import type { Store } from './types';

/**
 * Slows down bots. Counts are kept in the store, so they hold across servers. A refused request is not saved.
 */
const HOUR = 3600_000;
const recent = (s: Store, name: string, minutes: number) => (s.limits?.[name] ?? []).filter(t => t > Date.now() - minutes * 60_000);

export const isOver = (s: Store, name: string, max: number, minutes = 60) => recent(s, name, minutes).length >= max;

/** Keep `minutes` at 60 or less: older times are dropped. */
export function count(s: Store, name: string) {
  const limits = Object.fromEntries(Object.entries(s.limits ?? {}).map(([k, v]) => [k, v.filter(t => t > Date.now() - HOUR)] as const).filter(([, v]) => v.length));
  limits[name] = [...(limits[name] ?? []), Date.now()];
  s.limits = limits;
}

export function limit(s: Store, name: string, max: number, message = 'Too many requests. Please try again in an hour.') {
  if (isOver(s, name, max)) throw new AppError(message);
  count(s, name);
}

/** A limit for one visitor and a wider one for everybody, in case a bot changes its address. */
export function limitVisitor(s: Store, name: string, visitor: string | null, each: number, all: number) {
  if (visitor) limit(s, `${name}:${visitor}`, each);
  limit(s, name, all);
}

/** A short code for the visitor's network address, or null when it is unknown. The address itself is not saved. */
export async function visitorOf(request: Request) {
  const h = request.headers;
  // Read only the header that the host itself sets. A visitor can fake the others.
  const ip = process.env.VERCEL ? h.get('x-real-ip') : process.env.NETLIFY ? h.get('x-nf-client-connection-ip') : h.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  return ip ? (await sign(`ip:${ip}`)).slice(0, 16) : null;
}
