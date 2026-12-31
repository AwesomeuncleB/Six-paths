import { z } from 'zod';
import { canOpen, isSuper, type Area } from './access';
import { find, howMany, read, tally, type Rows, type Table } from './db';
import { maskPayee, payeeOf } from './owed';
import { peopleWhere, toPeople, type Person } from './people';
import type { Activity, Category, Commission, Lead, Lease, Listing, Owed, Payment, PaymentIntent, PublicUser, Repair, User } from './types';
import { unseal } from './private';
import { readable } from './views';

/** The lists in the admin area. The server searches and sends one page at a time, so a long list does not slow anything down. */
const PAGE = 25;

type Kinds = {
  people: Person; pendingListings: Listing; listings: Listing; leads: Lead; repairs: Repair; commissionsDue: Commission; repairPayouts: Repair; commissions: Commission;
  payments: Payment; receipts: PaymentIntent; ownersDue: Owed; ownersLater: Owed; ownersPaid: Owed; deposits: Owed; expiring: Lease; reviews: PublicUser; activity: Activity;
};
export type ListKind = keyof Kinds;
type Where = Parameters<typeof find>[1];
type Setup = { area: Area | 'super'; table: Table; where: Where; order?: string[] };

export const listQuery = z.object({
  kind: z.enum(['people', 'pendingListings', 'listings', 'leads', 'repairs', 'commissionsDue', 'repairPayouts', 'commissions', 'payments', 'receipts', 'ownersDue', 'ownersLater', 'ownersPaid', 'deposits', 'expiring', 'reviews', 'activity']),
  page: z.number().int().min(1).max(1e6).default(1), q: z.string().max(100).default(''),
  role: z.enum(['all', 'tenant', 'agent', 'owner', 'repairer']).default('all'), status: z.enum(['all', 'Active', 'Pending', 'Suspended']).default('all'), verified: z.enum(['all', 'yes', 'no']).default('all'),
});
export type ListQuery = z.infer<typeof listQuery>;
/** `people` and `places` name the accounts and listings that the rows point to. */
export type ListPage<K extends ListKind = ListKind> = { rows: Kinds[K][]; total: number; page: number; pages: number; people: Record<string, string>; places: Record<string, { title: string; address: string; category: Category }>;
  /** Where to send the money, by the ID of the row. Only lists that pay somebody have it. */
  accounts: Record<string, Account> };
export type Account = { bank: string; name: string; number: string; changedAt: string };

function setup(f: ListQuery): Setup {
  const words = f.q.trim() ? { has: f.q.trim().toLowerCase() } : undefined;
  switch (f.kind) {
    case 'people': return { area: 'people', table: 'users', where: peopleWhere(f) };
    case 'pendingListings': return { area: 'listings', table: 'listings', where: { status: 'Pending approval' }, order: ['created'] };
    case 'listings': return { area: 'listings', table: 'listings', where: { status: { not: 'Pending approval' }, words } };
    case 'leads': return { area: 'listings', table: 'leads', where: {} };
    case 'repairs': return { area: 'repairs', table: 'repairs', where: {} };
    case 'commissionsDue': return { area: 'payouts', table: 'commissions', where: { status: 'Due', agent_id: { not: null } }, order: ['created'] };
    case 'repairPayouts': return { area: 'payouts', table: 'repairs', where: { payout: 'Due' }, order: ['created'] };
    case 'commissions': return { area: 'payouts', table: 'commissions', where: {} };
    case 'payments': return { area: 'payouts', table: 'payments', where: { kind: ['rent', 'shortlet', 'hotel', 'sale', 'installment', 'bill'] } };
    case 'receipts': return { area: 'payouts', table: 'intents', where: { status: 'Review' }, order: ['created'] };
    case 'ownersDue': return { area: 'payouts', table: 'owed', where: { kind: 'owner', status: 'Due', ready: { lt: new Date().toISOString() } }, order: ['ready'] };
    case 'ownersLater': return { area: 'payouts', table: 'owed', where: { kind: 'owner', status: 'Due', ready: { gt: new Date().toISOString() } }, order: ['ready'] };
    case 'ownersPaid': return { area: 'payouts', table: 'owed', where: { kind: 'owner', status: 'Paid', amount: { gt: 0 } } };
    case 'deposits': return { area: 'payouts', table: 'owed', where: { kind: 'deposit', status: 'Held' }, order: ['ready'] };
    case 'expiring': return { area: 'payouts', table: 'leases', where: { status: 'Active', ends: { lt: new Date(Date.now() + 90 * 86400000).toISOString() } }, order: ['ends'] };
    case 'reviews': return { area: 'verification', table: 'users', where: { review: 1 }, order: ['created'] };
    case 'activity': return { area: 'super', table: 'activity', where: {} };
  }
}

/** One page of a list, or null when this admin cannot open it. */
export async function adminList(u: User, f: ListQuery): Promise<ListPage | null> {
  const { area, table, where, order = ['-created'] } = setup(f);
  if (area === 'super' ? !isSuper(u) : !canOpen(u, area)) return null;
  const at = (page: number) => find(table, where, { order, limit: PAGE, offset: (page - 1) * PAGE });
  const [first, count] = await read(at(f.page), tally(table, where));
  const total = howMany(count), pages = Math.max(1, Math.ceil(total / PAGE)), page = Math.min(f.page, pages);
  const rows = (f.page > pages ? (await read(at(page)))[0] : first) as Rows[Table][];

  const base = { total, page, pages, people: {}, places: {}, accounts: {} };
  if (f.kind === 'people') return { ...base, rows: await toPeople(rows as User[]) };
  if (f.kind === 'reviews') return { ...base, rows: await Promise.all((rows as User[]).map(readable)) };
  if (f.kind === 'activity') return { ...base, rows: rows as Activity[] };
  const refs = rows as { agentId?: string | null; userId?: string; tenantId?: string; repairerId?: string | null; listerId?: string | null; listingId?: string | null }[];
  const ids = (list: (string | null | undefined)[]) => [...new Set(list.filter(x => !!x))] as string[];
  const [people, places] = await read(find('users', { id: ids(refs.flatMap(r => [r.agentId, r.userId, r.tenantId, r.repairerId, r.listerId])) }), find('listings', { id: ids(refs.map(r => r.listingId)) }));
  // Full account numbers go only to admins who handle payments, and only for money that must go out.
  const accounts: Record<string, Account> = {};
  if (['ownersDue', 'deposits', 'commissionsDue', 'repairPayouts'].includes(f.kind)) {
    for (const row of refs as (typeof refs[number] & { id: string })[]) {
      const who = (x?: string | null) => people.find(p => p.id === x);
      const to = f.kind === 'ownersDue' ? payeeOf(places.find(l => l.id === row.listingId), who(row.listerId)) : who(row.agentId ?? row.repairerId ?? row.userId)?.payee;
      if (to?.number) accounts[row.id] = { bank: to.bank, name: to.name, number: await unseal(to.number), changedAt: to.changedAt };
    }
  }
  return {
    ...base, accounts, rows: rows.map(x => ('payee' in x ? { ...x, payee: maskPayee(x.payee) } : x)) as ListPage['rows'],
    people: Object.fromEntries(people.map(p => [p.id, p.name])), places: Object.fromEntries(places.map(l => [l.id, { title: l.title, address: l.address, category: l.category }])),
  };
}

/** One listing with what an admin wants to know about it. */
export async function adminListing(u: User, id: string) {
  const money = canOpen(u, 'payouts');
  if (!canOpen(u, 'listings') && !canOpen(u, 'repairs') && !money) return null;
  const [[listing], leads, [lease], [sale], paid, earned] = await read(
    find('listings', { id }), tally('leads', { listing_id: id }, ['status']), find('leases', { listing_id: id, status: 'Active' }, { limit: 1 }), find('purchases', { listing_id: id }, { order: ['-created'], limit: 1 }),
    tally('payments', { listing_id: id, kind: ['rent', 'shortlet', 'hotel', 'sale', 'installment', 'bill'] }, [], 'amount'), tally('commissions', { listing_id: id, status: { not: 'Pending' } }, [], 'company_amount'));
  if (!listing) return null;
  listing.payee = maskPayee(listing.payee);
  const holder = lease?.tenantId ?? sale?.userId ?? '';
  const [people] = await read(find('users', { id: [listing.agentId ?? '', holder] }));
  const name = (x: string | null) => people.find(p => p.id === x)?.name ?? null;
  return {
    listing, agent: name(listing.agentId), ownLister: people.some(p => p.id === listing.agentId && p.lister === 'owner'), leads: { all: howMany(leads), fresh: howMany(leads.filter(l => l.by[0] === 'New')) },
    holder: name(holder), sold: !lease && !!sale, until: lease?.end ?? null, money: money ? { income: paid[0].sum, commission: earned[0].sum } : null,
  };
}
export type AdminListing = NonNullable<Awaited<ReturnType<typeof adminListing>>>;
