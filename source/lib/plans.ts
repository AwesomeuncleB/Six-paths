import type { Listing, Settings, User } from './types';

/**
 * Listers (agents and property owners) pay Six Paths in one of two ways:
 * - `percentage`: no fixed cost. Six Paths keeps its share of each deal. Everybody starts here. For agents this is
 *   Commission, with no limit on listings, because each deal pays for itself. For property owners and hotels this is Free,
 *   with room for one active listing.
 * - Monthly: Starter, Growth or Business. The lister pays for a month first, and then has room for a number of active
 *   listings. Six Paths takes no share of deals while the month is paid.
 * - Enterprise: for more listings than Business. The lister contacts Six Paths, and the super admin records the agreed
 *   price and number of listings.
 * When a paid month ends without renewal, that applies again. An agent keeps every listing. For an owner, one listing
 * stays live, and the others are turned off until the owner pays for a plan (`paused`).
 */
export type PlanId = 'percentage' | 'monthly';
export const tierIds = ['tier-1', 'tier-2', 'tier-3'] as const;
export type TierId = (typeof tierIds)[number];
export type Tier = { id: TierId; name: string; price: number; limit: number };
/** The paid plan that somebody has now. */
export type PaidPlan = Omit<Tier, 'id'> & { id: TierId | 'enterprise' };

const defaults: Tier[] = [
  { id: 'tier-1', name: 'Starter', price: 10_000, limit: 10 },
  { id: 'tier-2', name: 'Growth', price: 20_000, limit: 30 },
  { id: 'tier-3', name: 'Business', price: 25_000, limit: 80 },
];
/** The tiers, with the prices and limits that the super admin set. */
export const tiersOf = (s: Pick<Settings, 'tiers'>): Tier[] => defaults.map(t => ({ ...t, ...s.tiers?.find(x => x.id === t.id) }));

/** Active listings of an owner without a monthly plan. */
export const FREE_LISTINGS = 1;

type Counted = Pick<Listing, 'category' | 'rooms' | 'status' | 'off'>;
/** The places that one listing takes. Each room of a hotel is a unit of its own. */
export const unitsOf = (l: Pick<Listing, 'category' | 'rooms'>) => (l.category === 'hotel' ? l.rooms ?? 1 : 1);
/** An active listing takes places in a plan. A sold property and a listing that its lister turned off do not. */
export const isActive = (l: Counted) => l.status !== 'Sold' && !l.off;
export const activeUnits = (listings: Counted[]) => listings.reduce((t, l) => t + (isActive(l) ? unitsOf(l) : 0), 0);

type Who = Pick<User, 'subscription'>;
type Lister = Pick<User, 'subscription' | 'lister'>;
/** Agents bring properties of other people and earn commission. Owners list their own. */
export const isOwner = (u: Pick<User, 'lister'>) => u.lister === 'owner';

/** A month can be renewed this many days before it ends. */
export const RENEW_DAYS = 7;
const DAY = 86400000;

/** When to look at a paid month again: at the reminder, then at the end. Null when there is nothing left to do. */
export const nextStep = (p: User['subscription']) =>
  !p || p.lapseNoted ? null : p.reminded ? p.paidUntil : new Date(new Date(p.paidUntil).getTime() - RENEW_DAYS * DAY).toISOString();

export const planNow = (u: Who | null | undefined, now = new Date().toISOString()): PlanId =>
  u?.subscription && u.subscription.paidUntil > now ? 'monthly' : 'percentage';

/** The tier that is paid for now, or null on the percentage plan. A month from before the tiers counts as the largest one. */
export function tierNow(s: Pick<Settings, 'tiers'>, u: Who): PaidPlan | null {
  if (planNow(u) === 'percentage') return null;
  const { tier, limit, price } = u.subscription!;
  if (tier === 'enterprise') return { id: tier, name: 'Enterprise', price: price ?? 0, limit: limit ?? 0 };
  const tiers = tiersOf(s);
  return tiers.find(t => t.id === u.subscription!.tier) ?? tiers[2];
}

/** The plan that a lister has now, with its room. */
export const planOf = (s: Pick<Settings, 'tiers'>, u: Lister): { name: string; limit: number } => tierNow(s, u) ?? (isOwner(u) ? { name: 'Free', limit: FREE_LISTINGS } : { name: 'Commission', limit: Infinity });

/** Turns off the listings that do not fit in the free plan. The oldest one that is on the market stays. Returns how many. */
export function pauseExtra(listings: Listing[]) {
  const active = listings.filter(isActive).sort((a, b) => Number(b.status === 'Available') - Number(a.status === 'Available') || a.createdAt.localeCompare(b.createdAt));
  let room = FREE_LISTINGS, count = 0;
  for (const l of active) {
    if (unitsOf(l) <= room) { room -= unitsOf(l); continue; }
    l.off = true; l.paused = true; count++;
  }
  return count;
}
/** Turns those listings on again, as many as fit. */
export function resumePaused(listings: Listing[], limit: number) {
  let room = limit - activeUnits(listings);
  for (const l of listings) if (l.paused && unitsOf(l) <= room) { room -= unitsOf(l); l.off = undefined; l.paused = undefined; }
}

/** The lister's share of a deal, in percent of its value. */
export const listerShare = (s: Settings, plan: PlanId) =>
  plan === 'monthly' ? s.commissionTotal : Math.min(s.agentShare, s.commissionTotal);

export type Offer = { kind: 'start' | 'renew' | 'upgrade'; due: number; credit: number } | { kind: 'no'; reason: string };

/**
 * What a lister pays for a tier today. A move to a larger tier starts a new month at once, and the unused days of the
 * old month come off the price. A smaller tier can start only when the paid month has ended.
 */
export function offerFor(s: Pick<Settings, 'tiers'>, u: Who, tier: Tier, used: number, now = Date.now()): Offer {
  if (used > tier.limit) return { kind: 'no', reason: `You have ${used} active listings. This plan has room for ${tier.limit}. Turn some off first.` };
  const current = tierNow(s, u);
  if (!current) return { kind: 'start', due: tier.price, credit: 0 };
  const left = new Date(u.subscription!.paidUntil).getTime() - now;
  if (tier.id === current.id) return left <= RENEW_DAYS * DAY ? { kind: 'renew', due: tier.price, credit: 0 } : { kind: 'no', reason: `You can renew ${RENEW_DAYS} days before the month ends.` };
  if (tier.limit < current.limit) return { kind: 'no', reason: 'You can move to a smaller plan when your paid month ends.' };
  const credit = Math.min(tier.price - 100, Math.floor(((u.subscription!.price ?? 0) / 30) * Math.max(0, Math.floor(left / DAY))));
  return { kind: 'upgrade', due: tier.price - credit, credit };
}
