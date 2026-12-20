import type { Settings, User } from './types';

/**
 * Listers (agents and property owners) pay Six Paths in one of two ways:
 * - Percentage: no fixed cost. Six Paths keeps its share of the commission on each deal.
 * - Monthly: a fixed fee for each month. Six Paths takes no share of deals while the month is paid.
 * When a paid month ends without renewal, the percentage plan applies again. Listings stay live.
 */
export type PlanId = 'percentage' | 'monthly';

type Who = Pick<User, 'subscription'>;

/** A month can be renewed this many days before it ends. */
export const RENEW_DAYS = 7;

export const planNow = (u: Who | null | undefined, now = new Date().toISOString()): PlanId =>
  u?.subscription && u.subscription.paidUntil > now ? 'monthly' : 'percentage';

/** The lister's share of a deal, in percent of its value. */
export const listerShare = (s: Settings, plan: PlanId) =>
  plan === 'monthly' ? s.commissionTotal : Math.min(s.agentShare, s.commissionTotal);

/** True when a new month can be paid for: no month is running, or the current one ends soon. */
export const canPayMonth = (u: Who, now = new Date()) =>
  planNow(u, now.toISOString()) === 'percentage' ||
  new Date(u.subscription!.paidUntil).getTime() - now.getTime() <= RENEW_DAYS * 86400000;
