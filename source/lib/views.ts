import { canOpen, isSuper, type Area } from './access';
import { publicUser } from './auth';
import { find, howMany, read, tally, totalOf } from './db';
import { forVisitors } from './market';
import { maskPayee } from './owed';
import { activeUnits } from './plans';
import { unseal } from './private';
import type { Category, PaymentIntent, User } from './types';

/** Lists on a dashboard show the newest records up to this number. Totals count everything. */
const MANY = 200;
const newest = { order: ['-created'], limit: MANY };
const unique = (ids: (string | null | undefined)[]) => [...new Set(ids.filter(x => !!x))] as string[];

/** Bank transfers that are not finished, for the person who pays. */
const waiting = (list: PaymentIntent[]) => list.filter(i => i.manual).map(i => ({ reference: i.reference, label: i.label, amount: i.amount, status: i.status, at: i.manual!.sentAt ?? i.createdAt }));
export type Waiting = ReturnType<typeof waiting>;

export async function readable(u: User) {
  const p = publicUser(u);
  if (p.verification?.id?.details) p.verification.id.details = await unseal(p.verification.id.details);
  return p;
}

/** What each role is allowed to see. Nothing outside these shapes leaves the server. */
export async function dashboardView(u: User) {
  const mine = { user_id: u.id };
  const notices = find('notices', mine, { order: ['-created'], limit: 40 });
  const payments = find('payments', mine, newest);
  const unfinished = find('intents', { ...mine, status: ['Pending', 'Review', 'Rejected'] }, { order: ['-created'], limit: 20 });
  const paidByKind = tally('payments', mine, ['kind'], 'amount');
  const user = await readable(u);

  if (u.role === 'tenant') {
    const [n, p, kinds, [meta], leases, bookings, purchases, bills, repairs, open] = await read(notices, payments, paidByKind, find('meta'),
      find('leases', { tenant_id: u.id }, { order: ['-ends'], limit: MANY }), find('bookings', mine, newest), find('purchases', mine, newest), find('bills', mine, { order: ['due'], limit: MANY }), find('repairs', { reported_by: u.id }, newest), unfinished);
    const [listings, people] = await read(
      find('listings', { id: unique([leases, bookings, purchases, p].flat().map(x => x.listingId)) }), find('users', { id: unique(repairs.map(r => r.repairerId)) }));
    return { user, notices: n, payments: p, settings: meta.settings, role: 'tenant' as const, waiting: waiting(open), leases, bookings, purchases, bills, repairs, listings: listings.map(forVisitors),
      paid: totalOf(kinds.filter(k => !['wallet-topup', 'deposit-return'].includes(String(k.by[0])))), people: people.map(x => ({ id: x.id, name: x.name, phone: x.phone, trade: x.trade ?? '' })) };
  }
  if (u.role === 'agent') {
    const [n, p, [meta], listings, commissions, status, perListing, open, owed, owedSums, later] = await read(notices, payments, find('meta'), find('listings', { agent_id: u.id }, newest), find('commissions', { agent_id: u.id }, newest),
      tally('commissions', { agent_id: u.id }, ['status'], 'agent_amount'), tally('commissions', { agent_id: u.id }, ['listing_id'], 'agent_amount'), unfinished,
      find('owed', { kind: 'owner', lister_id: u.id }, newest), tally('owed', { kind: 'owner', lister_id: u.id }, ['status', 'listing_id'], 'amount'), tally('owed', { kind: 'owner', lister_id: u.id, status: 'Due', ready: { gt: new Date().toISOString() } }, [], 'amount'));
    const ids = listings.map(l => l.id);
    // Owners earn their payouts. Agents earn commission.
    const owner = u.lister === 'owner', sumOf = (st: string) => totalOf(owedSums.filter(x => x.by[0] === st));
    const live = listings.filter(l => !l.off && l.status !== 'Pending approval');
    const [leads, leases, sales] = await read(find('leads', { listing_id: ids }, newest), find('leases', { listing_id: ids, status: 'Active' }), find('purchases', { listing_id: ids }));
    // Who is in each of their spaces: names and dates only, no contact details.
    const [people] = await read(find('users', { id: unique([...leases.map(x => x.tenantId), ...sales.map(x => x.userId)]) }));
    const nameOf = (id: string) => people.find(x => x.id === id)?.name ?? 'Client';
    const occupants = [
      ...leases.map(x => ({ listingId: x.listingId, name: nameOf(x.tenantId), until: x.end as string | null })),
      ...sales.map(x => ({ listingId: x.listingId, name: nameOf(x.userId), until: null as string | null })),
    ];
    return { user, notices: n, payments: p, settings: meta.settings, role: 'agent' as const, waiting: waiting(open), used: activeUnits(listings), listings: listings.map(l => ({ ...forVisitors(l), priceLog: l.priceLog, payee: maskPayee(l.payee) })), occupants, commissions, leads,
      owner, owed, needsAccount: owner ? !u.payee && live.length > 0 : live.some(l => !l.payee) || !u.payee,
      totals: (owner ? { Paid: sumOf('Paid'), Due: sumOf('Due') - totalOf(later), Pending: totalOf(later) } : Object.fromEntries(status.map(x => [x.by[0], x.sum]))) as Partial<Record<string, number>>,
      earned: Object.fromEntries(owner ? ids.map(id => [id, totalOf(owedSums.filter(x => x.by[1] === id))]) : perListing.map(x => [x.by[0], x.sum])) as Partial<Record<string, number>> };
  }
  if (u.role === 'repairer') {
    const [n, p, kinds, [meta], jobs] = await read(notices, payments, paidByKind, find('meta'), find('repairs', { repairer_id: u.id }, newest));
    const [listings] = await read(find('listings', { id: unique(jobs.map(j => j.listingId)) }));
    return { user, notices: n, payments: p, settings: meta.settings, role: 'repairer' as const, jobs, listings, paid: totalOf(kinds.filter(k => k.by[0] === 'repair-payout')) };
  }

  // Admins get totals here. Their lists load by themselves, one page at a time (lib/admin-lists.ts).
  // A sub-admin gets only the areas they can open.
  const can = (area: Area) => canOpen(u, area);
  const boss = isSuper(u);
  const [n, [meta], admins, kinds, categories, earned, places, jobs, payouts, dueCommissions, pendingPeople, reviews, newLeads, repairers, agents, receipts, ownersNow, ownersAll, deposits, toAgents] = await read(
    notices, find('meta'), find('users', { role: 'admin' }),
    tally('payments', {}, ['kind'], 'amount'), tally('payments', {}, ['kind', 'category'], 'amount'), tally('commissions', { status: { not: 'Pending' } }, [], 'company_amount'),
    tally('listings', {}, ['status', 'category']), tally('repairs', {}, ['status']), tally('repairs', { payout: 'Due' }), tally('commissions', { status: 'Due', agent_id: { not: null } }),
    tally('users', { status: 'Pending' }), tally('users', { review: 1 }), tally('leads', { status: 'New' }),
    find('users', { role: 'repairer', status: 'Active', verified: can('repairs') ? 1 : -1 }, { limit: MANY }), find('users', { role: 'agent', status: can('listings') ? 'Active' : '' }, { limit: 500 }), tally('intents', { status: 'Review' }),
    tally('owed', { kind: 'owner', status: 'Due', ready: { lt: new Date().toISOString() } }, [], 'amount'), tally('owed', { kind: 'owner', status: 'Due' }, [], 'amount'), tally('owed', { kind: 'deposit', status: 'Held' }, [], 'amount'),
    tally('commissions', { status: 'Due', agent_id: { not: null } }, [], 'agent_amount'));
  // Money from clients. Top-ups are counted when they are spent, and payouts go the other way.
  const income = (k: unknown) => !['wallet-topup', 'commission-payout', 'repair-payout', 'subscription', 'owner-payout', 'deposit-return'].includes(String(k));
  const rentals = places.filter(x => ['house-rent', 'shop', 'office'].includes(String(x.by[1])) && x.by[0] !== 'Pending approval');
  const jobsWith = (...s: string[]) => howMany(jobs.filter(x => s.includes(String(x.by[0]))));
  return {
    user, notices: n, settings: meta.settings, role: 'admin' as const, boss,
    admins: await Promise.all(admins.filter(x => boss || x.id === u.id).map(readable)),
    repairers: repairers.map(x => ({ id: x.id, name: x.name, trade: x.trade ?? '' })),
    agents: agents.map(x => ({ id: x.id, name: x.name })),
    badges: {
      pendingListings: can('listings') ? howMany(places.filter(x => x.by[0] === 'Pending approval')) : 0, newLeads: can('listings') ? howMany(newLeads) : 0,
      repairs: can('repairs') ? jobsWith('Reported', 'Declined', 'Completed') : 0, payouts: can('payouts') ? howMany(payouts) + howMany(dueCommissions) + howMany(ownersNow) : 0, receipts: can('payouts') ? howMany(receipts) : 0,
      people: can('people') ? howMany(pendingPeople) : 0, reviews: can('verification') ? howMany(reviews) : 0,
    },
    // Money in the bank account that is not Six Paths' own.
    holding: can('payouts') ? { owners: totalOf(ownersNow), later: totalOf(ownersAll) - totalOf(ownersNow), deposits: totalOf(deposits), agents: totalOf(toAgents) } : null,
    overview: can('payouts') ? {
      revenue: totalOf(kinds.filter(k => income(k.by[0]))), payments: howMany(kinds.filter(k => income(k.by[0]))), subscriptions: totalOf(kinds.filter(k => k.by[0] === 'subscription')),
      commission: totalOf(earned), rentals: howMany(rentals), occupied: howMany(rentals.filter(x => x.by[0] === 'Occupied')),
      openRepairs: howMany(jobs) - jobsWith('Confirmed'), unassigned: jobsWith('Reported'),
      byCategory: Object.fromEntries((['house-rent', 'house-sale', 'shortlet', 'hotel', 'shop', 'office', 'land'] as Category[]).map(c => [c, totalOf(categories.filter(x => x.by[1] === c && income(x.by[0])))])) as Record<Category, number>,
    } : null,
  };
}

export type DashboardView = Awaited<ReturnType<typeof dashboardView>>;
export type TenantView = Extract<DashboardView, { role: 'tenant' }>;
export type AgentView = Extract<DashboardView, { role: 'agent' }>;
export type RepairerView = Extract<DashboardView, { role: 'repairer' }>;
export type AdminView = Extract<DashboardView, { role: 'admin' }>;
