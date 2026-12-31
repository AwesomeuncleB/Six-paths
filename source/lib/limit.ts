import { sign } from './auth';
import { find } from './db';
import { AppError } from './store';
import type { Limit, Store } from './types';

/** Slows down bots. Counts are kept in the database, so they hold across servers. A refused request is not saved. */
const HOUR = 3600_000;

/** Loads the counts with these names. Do this before `limit` or `count`. */
export const limitsNamed = (...names: (string | null)[]) => find('limits', { id: names.filter(n => n !== null) });

export const isOver = (l: Limit | undefined, max: number, minutes = 60) => (l?.times ?? []).filter(t => t > Date.now() - minutes * 60_000).length >= max;

/** Older times are dropped after an hour, so do not check a longer time than that. */
export function count(s: Store, name: string) {
  let l = s.limits.find(x => x.id === name);
  if (!l) s.limits.push((l = { id: name, times: [] }));
  l.times = [...l.times.filter(t => t > Date.now() - HOUR), Date.now()];
}

export function limit(s: Store, name: string, max: number, message = 'Too many requests. Please try again in an hour.') {
  if (isOver(s.limits.find(x => x.id === name), max)) throw new AppError(message);
  count(s, name);
}

/** The names that `limitVisitor` counts under. */
export const visitorNames = (name: string, visitor: string | null) => [visitor && `${name}:${visitor}`, name];
/** A limit for one visitor and a wider one for everybody, in case a bot changes its address. */
export function limitVisitor(s: Store, name: string, visitor: string | null, each: number, all: number) {
  if (visitor) limit(s, `${name}:${visitor}`, each);
  limit(s, name, all);
}

/** A short code for the visitor's network address, or null when it is unknown. The address itself is not saved. */
export async function visitorOf(request: Request) {
  const h = request.headers;
  // Read only the header that the host itself sets. A visitor can fake the others.
  const ip = process.env.VERCEL ? h.get('x-real-ip') : process.env.RENDER ? h.get('cf-connecting-ip') : process.env.NETLIFY ? h.get('x-nf-client-connection-ip') : h.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  return ip ? (await sign(`ip:${ip}`)).slice(0, 16) : null;
}
