import { adminsFor } from './access';
import { demoData, removeDemo } from './demo';
import type { Store } from './types';

/** Keeps the last 4 characters of an ID number. */
export const mask = (v: string) => (v.startsWith('••••') ? v : `•••• ${v.trim().slice(-4)}`);

/**
 * Time-based changes that happen without anyone clicking: a lease that has run out ends
 * and its space goes back on the market, and a lister whose paid month has ended returns to
 * the percentage plan. Runs on every read and write of the store, so it
 * behaves like a scheduled job without needing one. Returns true when something changed.
 */
export function settle(s: Store, now = new Date().toISOString()): boolean {
  let changed = !demoData() && removeDemo(s);
  for (const lease of s.leases) {
    if (lease.status !== 'Active' || lease.end > now) continue;
    lease.status = 'Ended';
    changed = true;
    const l = s.listings.find(x => x.id === lease.listingId);
    const stillLet = s.leases.some(x => x !== lease && x.listingId === lease.listingId && x.status === 'Active');
    if (l && l.status === 'Occupied' && !stillLet) l.status = 'Available';
    const say = (userId: string, text: string) =>
      s.notices.unshift({ id: crypto.randomUUID().slice(0, 12), userId, text, date: now, read: false });
    say(lease.tenantId, `Your lease at ${l?.address ?? 'your property'} has ended.`);
    adminsFor(s, 'listings').forEach(u => say(u.id, `${l?.title ?? 'A space'} is back on the market after its lease ended.`));
  }
  for (const u of s.users) {
    // ID numbers are not needed after the decision.
    const id = u.verification?.id;
    if (id?.details && (id.status === 'Verified' || id.status === 'Rejected') && !id.details.startsWith('••••') && !id.details.startsWith('enc:')) {
      id.details = mask(id.details);
      changed = true;
    }
    if (!u.subscription || u.subscription.lapseNoted || u.subscription.paidUntil > now) continue;
    u.subscription.lapseNoted = true;
    changed = true;
    s.notices.unshift({ id: crypto.randomUUID().slice(0, 12), userId: u.id, text: 'Your paid month has ended. The percentage plan now applies to new deals. You can start the monthly plan again at any time.', date: now, read: false });
  }
  return changed;
}
