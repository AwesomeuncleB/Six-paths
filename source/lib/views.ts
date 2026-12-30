import { publicUser } from './auth';
import { unseal } from './private';
import type { Listing, Store, User } from './types';

/** What each role is allowed to see. Nothing outside these shapes leaves the server. */
async function readable(u: User) {
  const p = publicUser(u);
  if (p.verification?.id?.details) p.verification.id.details = await unseal(p.verification.id.details);
  return p;
}

export async function dashboardView(s: Store, u: User) {
  const byId = new Map(s.listings.map(l => [l.id, l]));
  const listingsFor = (ids: string[]) => [...new Set(ids)].map(id => byId.get(id)).filter(Boolean) as Listing[];
  const notices = s.notices.filter(n => n.userId === u.id).slice(0, 40);
  const payments = s.payments.filter(p => p.userId === u.id);
  const base = { user: await readable(u), notices, payments, settings: s.settings };
  const people = (ids: (string | null)[]) => s.users.filter(x => ids.includes(x.id)).map(x => ({ id: x.id, name: x.name, phone: x.phone, trade: x.trade ?? '' }));

  if (u.role === 'tenant') {
    const leases = s.leases.filter(x => x.tenantId === u.id);
    const bookings = s.bookings.filter(x => x.userId === u.id);
    const purchases = s.purchases.filter(x => x.userId === u.id);
    const bills = s.bills.filter(x => x.userId === u.id);
    const repairs = s.repairs.filter(x => x.reportedBy === u.id);
    const ids = [...leases.map(x => x.listingId), ...bookings.map(x => x.listingId), ...purchases.map(x => x.listingId), ...payments.map(p => p.listingId ?? '')];
    return { ...base, role: 'tenant' as const, leases, bookings, purchases, bills, repairs, listings: listingsFor(ids), people: people(repairs.map(r => r.repairerId)) };
  }
  if (u.role === 'agent') {
    const listings = s.listings.filter(l => l.agentId === u.id);
    const ids = new Set(listings.map(l => l.id));
    const nameOf = (id: string) => s.users.find(x => x.id === id)?.name ?? 'Client';
    // Who is in each of their spaces: names and dates only, no contact details.
    const occupants = [
      ...s.leases.filter(x => ids.has(x.listingId) && x.status === 'Active').map(x => ({ listingId: x.listingId, name: nameOf(x.tenantId), until: x.end as string | null })),
      ...s.purchases.filter(x => ids.has(x.listingId)).map(x => ({ listingId: x.listingId, name: nameOf(x.userId), until: null as string | null })),
    ];
    return { ...base, role: 'agent' as const, listings, occupants, commissions: s.commissions.filter(c => c.agentId === u.id), leads: s.leads.filter(l => ids.has(l.listingId)) };
  }
  if (u.role === 'repairer') {
    const jobs = s.repairs.filter(r => r.repairerId === u.id);
    return { ...base, role: 'repairer' as const, jobs, listings: listingsFor(jobs.map(j => j.listingId)) };
  }
  return {
    ...base,
    role: 'admin' as const,
    listings: s.listings,
    users: await Promise.all(s.users.map(readable)),
    activity: (s.activity ?? []).slice(0, 100),
    allPayments: s.payments,
    leases: s.leases,
    bookings: s.bookings,
    purchases: s.purchases,
    repairs: s.repairs,
    commissions: s.commissions,
    leads: s.leads,
  };
}

export type DashboardView = Awaited<ReturnType<typeof dashboardView>>;
export type TenantView = Extract<DashboardView, { role: 'tenant' }>;
export type AgentView = Extract<DashboardView, { role: 'agent' }>;
export type RepairerView = Extract<DashboardView, { role: 'repairer' }>;
export type AdminView = Extract<DashboardView, { role: 'admin' }>;

/** Listings anyone can browse. */
export const publicListings = (s: Store) => s.listings.filter(l => l.status !== 'Pending approval');
