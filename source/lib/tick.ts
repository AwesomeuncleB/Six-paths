import { find, prune, read } from './db';
import { planEndsEmail } from './emails';
import { settle } from './lifecycle';
import { messenger } from './messenger';
import { isOwner, tierNow } from './plans';
import { change } from './store';

const DAY = 86400000;
const g = globalThis as unknown as { __sixpathsTick?: number };

/** Runs the changes that happen with time. Pages and actions call it, and it works at most once a minute, so it needs no scheduled job. */
export async function tick() {
  const at = Date.now();
  if (at - (g.__sixpathsTick ?? 0) < 60_000) return;
  g.__sixpathsTick = at;
  try {
    const now = new Date(at).toISOString();
    const [leases, users] = await read(find('leases', { status: 'Active', ends: { lt: now } }, { limit: 200 }), find('users', { lapses: { lt: now } }, { limit: 200 }));
    if (leases.length || users.length) {
      const places = leases.map(l => l.listingId);
      const { ending } = await change(w => w.load(find('leases', { listing_id: places, status: 'Active' }), find('listings', { id: places }), find('users', { id: users.map(u => u.id) }), find('users', { role: 'admin' }),
        find('listings', { agent_id: users.map(u => u.id), status: { not: 'Sold' } }), find('intents', { user_id: users.map(u => u.id), status: 'Review' })), s => settle(s, now));
      for (const u of ending) await messenger.send({ channel: 'email', to: u.email, ...planEndsEmail(tierNow({}, u)?.name ?? 'monthly', u.subscription!.paidUntil, isOwner(u)) });
    }
    const before = (days: number) => new Date(at - days * DAY).toISOString();
    await Promise.all([prune('limits', { last: { lt: at - 3600_000 } }), prune('intents', { status: 'Pending', created: { lt: before(30) } }), prune('notices', { created: { lt: before(180) } })]);
  } catch (e) {
    // The next call tries again. The page itself must still open.
    g.__sixpathsTick = 0;
    console.error('Timed changes failed', e);
  }
}
