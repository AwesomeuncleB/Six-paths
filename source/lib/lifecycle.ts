import { adminsFor } from './access';
import type { Store } from './types';

/** Keeps the last 4 characters of an ID number. */
export const mask = (v: string) => (v.startsWith('••••') ? v : `•••• ${v.trim().slice(-4)}`);

/**
 * Changes that happen with time, without anyone clicking: a lease that has run out ends and its space goes back on the
 * market, and a lister whose paid month has ended returns to the percentage plan. lib/tick.ts loads the records for it.
 */
export function settle(s: Store, now = new Date().toISOString()) {
  const say = (userId: string, text: string) => s.notices.push({ id: crypto.randomUUID().slice(0, 12), userId, text, date: now, read: false });
  for (const lease of s.leases) {
    if (lease.status !== 'Active' || lease.end > now) continue;
    lease.status = 'Ended';
    const l = s.listings.find(x => x.id === lease.listingId);
    const stillLet = s.leases.some(x => x !== lease && x.listingId === lease.listingId && x.status === 'Active');
    if (l) l.changedAt = lease.end;
    if (l && l.status === 'Occupied' && !stillLet) l.status = 'Available';
    say(lease.tenantId, `Your lease at ${l?.address ?? 'your property'} has ended.`);
    adminsFor(s, 'listings').forEach(u => say(u.id, `${l?.title ?? 'A space'} is back on the market after its lease ended.`));
  }
  for (const u of s.users) {
    if (!u.subscription || u.subscription.lapseNoted || u.subscription.paidUntil > now) continue;
    u.subscription.lapseNoted = true;
    say(u.id, 'Your paid month has ended. The percentage plan now applies to new deals. You can start the monthly plan again at any time.');
  }
}
