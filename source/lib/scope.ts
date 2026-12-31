import type { Action } from './actions';
import { find, type Query, type Table } from './db';
import { limitsNamed } from './limit';
import type { Work } from './store';

const byId = <K extends Table>(table: K, ...ids: (string | null | false | undefined)[]) => find(table, { id: ids.filter(x => !!x) as string[] });

/** The record that an action names, other than a listing. */
function target(a: Action): Query | null {
  switch (a.type) {
    case 'renew': return byId('leases', a.leaseId);
    case 'payBookingBalance': return byId('bookings', a.bookingId);
    case 'payInstallment': return byId('purchases', a.purchaseId);
    case 'payBill': return byId('bills', a.billId);
    case 'assignRepair': case 'repairStep': case 'confirmRepair': case 'payRepair': return byId('repairs', a.id);
    case 'rejectReceipt': return byId('intents', a.id);
    case 'payOwner': case 'returnDeposit': return byId('owed', a.id);
    case 'payCommission': return byId('commissions', a.id);
    case 'listingStatus': case 'listingPhotos': case 'listingActive': case 'listingPrice': case 'ownerAccount': return byId('listings', a.id);
    case 'leadStatus': return byId('leads', a.id);
    default: return null;
  }
}

/**
 * Loads what an action reads or changes, and nothing else. When an action starts to look at something new, add it here:
 * an action cannot see a record that was not loaded.
 */
export async function loadFor(w: Work, userId: string | null, a: Action, ...extra: Query[]) {
  await w.load(
    find('meta'), find('users', { role: 'admin' }),
    byId('users', userId, 'userId' in a && a.userId, a.type === 'assignRepair' && a.repairerId, ['userStatus', 'suspendUser', 'adminAccess', 'enterprisePlan'].includes(a.type) && 'id' in a && a.id),
    'listingId' in a && byId('listings', a.listingId),
    target(a),
    a.type === 'addAdmin' && find('users', { email: a.email }),
    a.type === 'createListing' && a.listing.agentId && byId('users', a.listing.agentId),
    a.type === 'readNotices' && userId && find('notices', { user_id: userId, read: 0 }),
    a.type === 'sendCode' && limitsNamed(`code:${userId}:${a.check}`),
    (a.type === 'userStatus' || a.type === 'suspendUser') && find('listings', { agent_id: a.id }),
    a.type === 'reportRepair' && find('leases', { listing_id: a.listingId, tenant_id: userId, status: 'Active' }),
    // Every stay that ends after this one starts. Dates are full times, so the plain day sorts before them.
    a.type === 'stay' && find('bookings', { listing_id: a.listingId, status: { not: 'Cancelled' }, check_out: { gt: a.checkIn } }),
    ...extra,
  );
  // Two people must not book the last room together: the second save fails and starts again.
  if (a.type === 'stay') w.lock('listings', a.listingId);

  const s = w.store;
  const place = s.leases[0]?.listingId ?? s.bookings[0]?.listingId ?? s.purchases[0]?.listingId ?? s.bills[0]?.listingId ?? s.repairs[0]?.listingId ?? s.commissions[0]?.listingId ?? s.leads[0]?.listingId ?? s.intents[0]?.listingId ?? s.owed[0]?.listingId;
  await w.load(
    !s.listings.length && place && byId('listings', place),
    s.listings[0]?.agentId && byId('users', s.listings[0].agentId),
    a.type === 'renew' && place && find('bills', { user_id: userId, listing_id: place, status: 'Due' }),
    (a.type === 'payBookingBalance' || a.type === 'payInstallment') && place && find('commissions', { listing_id: place, status: 'Pending' }),
  );
  // What earlier payments of the same deal left for the owner.
  const deals = [a.type === 'payBookingBalance' && a.bookingId, a.type === 'payInstallment' && a.purchaseId, a.type === 'renew' && a.leaseId, a.type === 'payBill' && s.bills[0]?.deal].filter(x => !!x) as string[];
  if (deals.length) await w.load(find('owed', { deal: deals }));
  if ((a.type === 'payOwner' || a.type === 'returnDeposit') && s.owed[0]) await w.load(byId('users', s.owed[0].userId, s.owed[0].listerId));
  if (a.type === 'rejectReceipt' && s.intents[0]) await w.load(byId('users', s.intents[0].userId));
  const lister = s.listings[0]?.agentId;
  if (lister && !s.users.some(u => u.id === lister)) await w.load(byId('users', lister));
  // Every plan limits active listings, so these actions need to count them. The lock stops two actions at the same
  // moment from both taking the last place.
  const owner = a.type === 'payPlan' ? userId : a.type === 'enterprisePlan' ? a.id : a.type === 'createListing' ? (s.users.find(u => u.id === userId)?.role === 'agent' ? userId : a.listing.agentId) : a.type === 'listingActive' || a.type === 'listingStatus' ? lister : null;
  if (owner) {
    w.lock('users', owner);
    await w.load(find('listings', { agent_id: owner, status: { not: 'Sold' } }));
  }
}
