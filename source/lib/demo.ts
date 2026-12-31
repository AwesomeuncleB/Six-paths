import type { Store } from './types';

/**
 * Demo accounts and sample listings are for local work. A hosted site has none: it starts empty, and any that an
 * earlier version saved are removed. DEMO_DATA=on brings them back for a test site, but never with real payments.
 */
export const demoData = () => process.env.MONNIFY_ENV !== 'live' && (process.env.NODE_ENV !== 'production' || process.env.DEMO_DATA === 'on');

export const isDemo = (email: string) => email.toLowerCase().endsWith('@sixpaths.demo');

/** Real listings have random IDs. Sample ones look like l-rent-1. */
const isSample = (listingId: string | null) => !!listingId && /^l-[a-z]+-\d+$/.test(listingId);

/** Removes demo accounts, sample listings and every record that belongs to them. Real accounts and enquiries stay. Returns true when something was removed. */
export function removeDemo(s: Store): boolean {
  const demo = new Set(s.users.filter(u => isDemo(u.email)).map(u => u.id));
  if (!demo.size && !s.listings.some(l => isSample(l.id))) return false;
  const real = (listingId: string | null, ...people: (string | null)[]) => !isSample(listingId) && !people.some(p => p && demo.has(p));
  s.users = s.users.filter(u => !demo.has(u.id));
  s.listings = s.listings.filter(l => real(l.id, l.agentId));
  s.leases = s.leases.filter(x => real(x.listingId, x.tenantId));
  s.bookings = s.bookings.filter(x => real(x.listingId, x.userId));
  s.purchases = s.purchases.filter(x => real(x.listingId, x.userId));
  s.bills = s.bills.filter(x => real(x.listingId, x.userId));
  s.payments = s.payments.filter(x => real(x.listingId, x.userId));
  s.repairs = s.repairs.filter(x => real(x.listingId, x.reportedBy));
  s.commissions = s.commissions.filter(x => real(x.listingId, x.agentId));
  s.owed = s.owed.filter(x => real(x.listingId, x.userId, x.listerId));
  // Somebody real may have asked about a sample listing, so only the two sample enquiries go.
  s.leads = s.leads.filter(x => x.id !== 'lead-1' && x.id !== 'lead-2');
  s.notices = s.notices.filter(x => !demo.has(x.userId));
  s.activity = s.activity.filter(x => !demo.has(x.userId));
  s.intents = s.intents.filter(x => real(x.listingId, x.userId));
  return true;
}
