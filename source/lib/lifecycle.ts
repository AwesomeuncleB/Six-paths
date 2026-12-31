import { adminsFor } from './access';
import { isOwner, nextStep, pauseExtra } from './plans';
import type { Store, User } from './types';

/** Keeps the last 4 characters of an ID number. */
export const mask = (v: string) => (v.startsWith('••••') ? v : `•••• ${v.trim().slice(-4)}`);

/**
 * Changes that happen with time, without anyone clicking: a lease that has run out ends and its space goes back on the
 * market, and a lister whose paid month has ended returns to the percentage plan, after one reminder. `ending` is the people to email about it. lib/tick.ts loads the records for it.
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
  const ending: User[] = [];
  for (const u of s.users) {
    const p = u.subscription;
    if (!p || p.lapseNoted) continue;
    if (p.paidUntil <= now) {
      // We are still checking their receipt for the next month.
      if (s.intents.some(i => i.userId === u.id && i.status === 'Review' && i.action.type === 'payPlan')) continue;
      p.lapseNoted = true;
      const off = isOwner(u) ? pauseExtra(s.listings.filter(l => l.agentId === u.id)) : 0;
      say(u.id, isOwner(u) ? `Your paid month has ended, and you are on the Free plan.${off ? ` We turned off ${off} listing${off === 1 ? '' : 's'}. Pay for a plan to turn ${off === 1 ? 'it' : 'them'} on again.` : ''} Current tenants and bookings stay as they are.` : 'Your paid month has ended, and you are on commission again. All your listings stay on the site.');
    } else if (!p.reminded && nextStep(p)! <= now) {
      p.reminded = true;
      say(u.id, `Your monthly plan ends on ${new Date(p.paidUntil).toLocaleDateString('en-GB')}. Renew it under Plan and billing${isOwner(u) ? ' to keep all your listings on the site' : ' to keep the full commission'}.`);
      ending.push(u);
    }
  }
  return { ending };
}
