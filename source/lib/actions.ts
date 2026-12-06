import { z } from 'zod';
import { DAY, categories, flowOf, money, rentPlans, rentQuote, saleQuote, salePlans, stayQuote } from './catalog';
import { gateway, newReference } from './gateway';
import { pickPhoto } from './photos';
import { AppError } from './store';
import type { Listing, PaymentKind, PaymentMethod, Purchase, Store, User } from './types';

const id = z.string().trim().min(1).max(100);
const method = z.enum(['card', 'transfer', 'ussd', 'wallet']);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}/);
const text = (max = 200) => z.string().trim().min(1).max(max);

const listingInput = z.object({
  category: z.enum(categories.map(c => c.id) as [string, ...string[]]),
  title: text(), address: text(), area: text(80), city: z.enum(['Kaduna', 'Abuja', 'Lagos', 'Kano']),
  price: z.number().positive().max(1e12), beds: z.number().int().min(0).max(50), baths: z.number().int().min(0).max(50),
  size: z.number().min(0).max(1e7), description: z.string().trim().max(3000), amenities: z.array(text(60)).max(20),
  extraFee: z.number().min(0).max(1e10), deposit: z.number().min(0).max(1e10), maxGuests: z.number().int().min(0).max(50), detail: z.string().max(100),
  agentId: z.string().max(100).nullable().optional(),
});

export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('lead'), listingId: id, name: text(), email: z.string().email().max(200), phone: z.string().trim().min(7).max(30), message: z.string().max(2000) }),
  z.object({ type: z.literal('readNotices') }),
  z.object({ type: z.literal('topUp'), amount: z.number().min(1000).max(50_000_000), method: method.exclude(['wallet']) }),
  z.object({ type: z.literal('rent'), listingId: id, plan: z.enum(['annual', 'biannual', 'quarterly']), method }),
  z.object({ type: z.literal('renew'), leaseId: id, plan: z.enum(['annual', 'biannual', 'quarterly']), method }),
  z.object({ type: z.literal('stay'), listingId: id, checkIn: date, checkOut: date, count: z.number().int().min(1).max(20), mode: z.enum(['full', 'reserve']), method }),
  z.object({ type: z.literal('buy'), listingId: id, plan: z.enum(['outright', 'installment-6', 'installment-12']), method }),
  z.object({ type: z.literal('payBill'), billId: id, method }),
  z.object({ type: z.literal('payInstallment'), purchaseId: id, itemId: id, method }),
  z.object({ type: z.literal('payBookingBalance'), bookingId: id, method }),
  z.object({ type: z.literal('reportRepair'), listingId: id, category: z.enum(['Plumbing', 'Electrical', 'Painting & finishing', 'Carpentry', 'General repairs']), urgency: z.enum(['Normal', 'Urgent']), description: z.string().trim().min(10).max(2000) }),
  z.object({ type: z.literal('repairStep'), id, to: z.enum(['Accepted', 'Declined', 'In progress', 'Completed']), scheduledFor: date.optional() }),
  z.object({ type: z.literal('confirmRepair'), id }),
  z.object({ type: z.literal('assignRepair'), id, repairerId: id, cost: z.number().min(0).max(1e9) }),
  z.object({ type: z.literal('createListing'), listing: listingInput }),
  z.object({ type: z.literal('listingStatus'), id, status: z.enum(['Available', 'Occupied', 'Reserved', 'Sold', 'Under maintenance']) }),
  z.object({ type: z.literal('leadStatus'), id, status: z.enum(['New', 'Contacted', 'Closed']) }),
  z.object({ type: z.literal('payCommission'), id }),
  z.object({ type: z.literal('payRepair'), id }),
  z.object({ type: z.literal('userStatus'), id, status: z.enum(['Active', 'Suspended']) }),
  z.object({ type: z.literal('settings'), commissionTotal: z.number().min(0).max(50), agentShare: z.number().min(0).max(50), repairFee: z.number().min(0).max(100) }),
]);

export type Action = z.infer<typeof actionSchema>;
export type ActionResult = { message: string; reference?: string };

function fail(m: string): never {
  throw new AppError(m);
}
const uid = () => crypto.randomUUID().slice(0, 12);
const nowIso = () => new Date().toISOString();
const addMonths = (iso: string, months: number) => { const d = new Date(iso); d.setMonth(d.getMonth() + months); return d.toISOString(); };

function notify(s: Store, userId: string, text: string) {
  s.notices.unshift({ id: uid(), userId, text, date: nowIso(), read: false });
  if (s.notices.length > 300) s.notices.length = 300;
}
const admins = (s: Store) => s.users.filter(u => u.role === 'admin');
const notifyAdmins = (s: Store, text: string) => admins(s).forEach(a => notify(s, a.id, text));

async function charge(s: Store, user: User, amount: number, m: PaymentMethod, kind: PaymentKind, label: string, listingId: string | null) {
  if (m === 'wallet') {
    if (user.wallet < amount) fail(`Your wallet balance (${money(user.wallet)}) is not enough. Top up or choose another method.`);
    user.wallet -= amount;
  }
  const r = await gateway.charge({ amount, method: m, email: user.email, description: label });
  if (!r.ok) fail(r.error);
  const reference = (r as { reference: string }).reference;
  s.payments.unshift({ id: uid(), reference, userId: user.id, listingId, kind, label, amount: Math.round(amount), method: m, status: 'Successful', date: nowIso() });
  return reference;
}

function addCommission(s: Store, l: Listing, deal: string, value: number, status: 'Pending' | 'Due') {
  const { commissionTotal, agentShare } = s.settings;
  const agentPct = l.agentId ? Math.min(agentShare, commissionTotal) : 0;
  s.commissions.unshift({
    id: uid(), agentId: l.agentId, listingId: l.id, deal, dealValue: value,
    agentAmount: Math.round((value * agentPct) / 100), companyAmount: Math.round((value * (commissionTotal - agentPct)) / 100),
    status, date: nowIso(),
  });
  if (l.agentId) notify(s, l.agentId, `New ${status === 'Due' ? '' : 'pending '}commission of ${money((value * agentPct) / 100)} on ${l.title}.`);
}

function getListing(s: Store, listingId: string, flow?: string) {
  const l = s.listings.find(x => x.id === listingId) ?? fail('Listing not found.');
  if (flow && flowOf(l) !== flow) fail('This listing does not support that payment.');
  return l;
}

function need(user: User | null, ...roles: User['role'][]): User {
  if (!user) fail('Please sign in first.');
  if (user!.status !== 'Active') fail('Your account is not active yet.');
  if (roles.length && !roles.includes(user!.role)) fail('Your account cannot do that.');
  return user!;
}

export async function runAction(s: Store, userId: string | null, a: Action): Promise<ActionResult> {
  const user = s.users.find(u => u.id === userId) ?? null;

  switch (a.type) {
    case 'lead': {
      const l = getListing(s, a.listingId);
      s.leads.unshift({ id: uid(), listingId: l.id, name: a.name, email: a.email, phone: a.phone, message: a.message, status: 'New', createdAt: nowIso() });
      if (l.agentId) notify(s, l.agentId, `New enquiry from ${a.name} on ${l.title}.`);
      notifyAdmins(s, `New enquiry from ${a.name} on ${l.title}.`);
      return { message: 'Thanks. We will call you shortly.' };
    }
    case 'readNotices': {
      const u = user ?? fail('Please sign in first.');
      s.notices.forEach(n => { if (n.userId === u.id) n.read = true; });
      return { message: 'All caught up' };
    }
    case 'topUp': {
      const u = need(user);
      const reference = await charge(s, u, a.amount, a.method, 'wallet-topup', 'Wallet top-up', null);
      u.wallet += a.amount;
      return { message: `${money(a.amount)} added to your wallet.`, reference };
    }
    case 'rent': {
      const u = need(user, 'tenant');
      const l = getListing(s, a.listingId, 'rent');
      if (l.status !== 'Available') fail('This space is no longer available.');
      const q = rentQuote(l, a.plan);
      const plan = rentPlans.find(p => p.id === a.plan)!;
      const reference = await charge(s, u, q.dueNow, a.method, 'rent', `${l.title}: ${q.lines[0].label}`, l.id);
      const start = nowIso();
      s.leases.unshift({ id: uid(), listingId: l.id, tenantId: u.id, start, end: addMonths(start, 12), annualRent: l.price, plan: a.plan, status: 'Active' });
      for (let i = 1; i < plan.parts; i++) {
        s.bills.push({ id: uid(), userId: u.id, listingId: l.id, label: `Rent, months ${i * plan.months + 1}–${(i + 1) * plan.months}`, amount: l.price / plan.parts, dueDate: addMonths(start, i * plan.months), status: 'Due' });
      }
      l.status = 'Occupied';
      addCommission(s, l, `${categories.find(c => c.id === l.category)!.short} lease`, l.price, 'Due');
      notify(s, u.id, `Welcome home! Your lease for ${l.address} runs until ${new Date(addMonths(start, 12)).toLocaleDateString('en-GB')}.`);
      notifyAdmins(s, `${u.name} rented ${l.title} (${money(q.dueNow)} paid).`);
      return { message: 'Payment successful. The space is yours.', reference };
    }
    case 'renew': {
      const u = need(user, 'tenant');
      const lease = s.leases.find(x => x.id === a.leaseId && x.tenantId === u.id) ?? fail('Lease not found.');
      const l = getListing(s, lease.listingId);
      const q = rentQuote({ ...l, price: lease.annualRent }, a.plan, true);
      const plan = rentPlans.find(p => p.id === a.plan)!;
      const reference = await charge(s, u, q.dueNow, a.method, 'rent', `Renewal: ${l.title}`, l.id);
      const start = lease.end;
      lease.end = addMonths(start, 12);
      lease.plan = a.plan;
      for (let i = 1; i < plan.parts; i++) {
        s.bills.push({ id: uid(), userId: u.id, listingId: l.id, label: `Rent renewal, months ${i * plan.months + 1}–${(i + 1) * plan.months}`, amount: lease.annualRent / plan.parts, dueDate: addMonths(start, i * plan.months), status: 'Due' });
      }
      addCommission(s, l, 'Lease renewal', lease.annualRent, 'Due');
      notifyAdmins(s, `${u.name} renewed ${l.title}.`);
      return { message: `Renewed. Your lease now runs until ${new Date(lease.end).toLocaleDateString('en-GB')}.`, reference };
    }
    case 'stay': {
      const u = need(user, 'tenant');
      const l = getListing(s, a.listingId);
      const flow = flowOf(l);
      if (flow !== 'shortlet' && flow !== 'hotel') fail('This listing cannot be booked by the night.');
      if (l.status !== 'Available') fail('This listing is not taking bookings right now.');
      const nights = Math.round((new Date(a.checkOut).getTime() - new Date(a.checkIn).getTime()) / DAY);
      if (nights < 1 || nights > 90) fail('Choose between 1 and 90 nights.');
      if (new Date(a.checkIn).getTime() < Date.now() - DAY) fail('Check-in cannot be in the past.');
      if (flow === 'shortlet' && l.maxGuests && a.count > l.maxGuests) fail(`This shortlet hosts up to ${l.maxGuests} guests.`);
      const clash = s.bookings.some(b => b.listingId === l.id && b.status !== 'Cancelled' && flow === 'shortlet' && a.checkIn < b.checkOut.slice(0, 10) && a.checkOut > b.checkIn.slice(0, 10));
      if (clash) fail('Those dates are already booked. Try other dates.');
      const q = stayQuote(l, nights, a.count, flow === 'hotel' ? a.mode : 'full');
      const reference = await charge(s, u, q.dueNow, a.method, flow, `${nights} night${nights > 1 ? 's' : ''}, ${l.title}`, l.id);
      const full = q.dueNow >= q.total;
      s.bookings.unshift({ id: uid(), listingId: l.id, userId: u.id, checkIn: new Date(a.checkIn).toISOString(), checkOut: new Date(a.checkOut).toISOString(), nights, guests: flow === 'shortlet' ? a.count : 0, rooms: flow === 'hotel' ? a.count : 1, total: q.total, paid: q.dueNow, status: full ? 'Confirmed' : 'Reserved', createdAt: nowIso() });
      addCommission(s, l, `${flow === 'hotel' ? 'Hotel' : 'Shortlet'}, ${nights} night${nights > 1 ? 's' : ''}`, l.price * nights * (flow === 'hotel' ? a.count : 1), full ? 'Due' : 'Pending');
      notify(s, u.id, `Booking ${full ? 'confirmed' : 'reserved'}: ${l.title}, ${nights} night${nights > 1 ? 's' : ''}.`);
      notifyAdmins(s, `${u.name} booked ${l.title} for ${nights} night${nights > 1 ? 's' : ''}.`);
      return { message: full ? 'Booking confirmed.' : 'Room reserved. Pay the balance before or at check-in.', reference };
    }
    case 'payBookingBalance': {
      const u = need(user);
      const b = s.bookings.find(x => x.id === a.bookingId && x.userId === u.id) ?? fail('Booking not found.');
      if (b.paid >= b.total) fail('This booking is already paid.');
      const l = getListing(s, b.listingId);
      const reference = await charge(s, u, b.total - b.paid, a.method, 'hotel', `Balance: ${l.title}`, l.id);
      b.paid = b.total;
      b.status = 'Confirmed';
      s.commissions.filter(c => c.listingId === l.id && c.status === 'Pending').slice(0, 1).forEach(c => (c.status = 'Due'));
      return { message: 'Balance paid. Your stay is confirmed.', reference };
    }
    case 'buy': {
      const u = need(user, 'tenant');
      const l = getListing(s, a.listingId, 'sale');
      if (l.status !== 'Available') fail('This property is no longer available.');
      const q = saleQuote(l, a.plan);
      const plan = salePlans.find(p => p.id === a.plan)!;
      const reference = await charge(s, u, q.dueNow, a.method, 'sale', `${l.title}: ${q.lines[0].label}`, l.id);
      const start = nowIso();
      const schedule: Purchase['schedule'] = [{ id: uid(), label: plan.months ? 'Initial deposit' : 'Full payment', due: start, amount: q.dueNow, status: 'Paid' }];
      for (let i = 1; i <= plan.months; i++) {
        const last = i === plan.months;
        schedule.push({ id: uid(), label: `Month ${i}`, due: addMonths(start, i), amount: last ? l.price - q.dueNow - q.monthly * (plan.months - 1) : q.monthly, status: i === 1 ? 'Due' : 'Upcoming' });
      }
      s.purchases.unshift({ id: uid(), listingId: l.id, userId: u.id, plan: a.plan, total: l.price, schedule, status: plan.months ? 'In progress' : 'Completed', createdAt: start });
      l.status = plan.months ? 'Reserved' : 'Sold';
      addCommission(s, l, `${l.category === 'land' ? 'Land' : 'House'} sale${plan.months ? `, ${plan.months}-month plan` : ''}`, l.price, plan.months ? 'Pending' : 'Due');
      notifyAdmins(s, `${u.name} ${plan.months ? 'started a payment plan for' : 'bought'} ${l.title}.`);
      return { message: plan.months ? 'Deposit received. The property is reserved for you.' : 'Payment received. Title transfer has started.', reference };
    }
    case 'payInstallment': {
      const u = need(user);
      const p = s.purchases.find(x => x.id === a.purchaseId && x.userId === u.id) ?? fail('Plan not found.');
      const item = p.schedule.find(x => x.id === a.itemId) ?? fail('Payment not found.');
      if (item.status === 'Paid') fail('Already paid.');
      const l = getListing(s, p.listingId);
      const reference = await charge(s, u, item.amount, a.method, 'installment', `${item.label}: ${l.title}`, l.id);
      item.status = 'Paid';
      const next = p.schedule.find(x => x.status === 'Upcoming');
      if (next && !p.schedule.some(x => x.status === 'Due')) next.status = 'Due';
      if (p.schedule.every(x => x.status === 'Paid')) {
        p.status = 'Completed';
        l.status = 'Sold';
        s.commissions.filter(c => c.listingId === l.id && c.status === 'Pending').forEach(c => (c.status = 'Due'));
        notify(s, u.id, `Congratulations, ${l.title} is fully paid. Title transfer has started.`);
      }
      return { message: `${item.label} paid.`, reference };
    }
    case 'payBill': {
      const u = need(user);
      const b = s.bills.find(x => x.id === a.billId && x.userId === u.id) ?? fail('Bill not found.');
      if (b.status === 'Paid') fail('This bill is already paid.');
      const reference = await charge(s, u, b.amount, a.method, 'bill', b.label, b.listingId);
      b.status = 'Paid';
      return { message: `${b.label} paid.`, reference };
    }
    case 'reportRepair': {
      const u = need(user, 'tenant', 'admin');
      const l = getListing(s, a.listingId);
      if (u.role === 'tenant' && !s.leases.some(x => x.listingId === l.id && x.tenantId === u.id && x.status === 'Active')) fail('You can only report repairs for a property you rent.');
      s.repairs.unshift({ id: uid(), listingId: l.id, reportedBy: u.id, category: a.category, urgency: a.urgency, description: a.description, status: 'Reported', repairerId: null, scheduledFor: '', cost: 0, payout: 'Not due', createdAt: nowIso(), history: [{ status: 'Reported', date: nowIso() }] });
      notifyAdmins(s, `${a.urgency === 'Urgent' ? 'URGENT: ' : ''}${a.category} repair reported at ${l.address}.`);
      return { message: 'Repair reported. We will assign a repairer shortly.' };
    }
    case 'assignRepair': {
      need(user, 'admin');
      const r = s.repairs.find(x => x.id === a.id) ?? fail('Repair not found.');
      if (!['Reported', 'Declined'].includes(r.status)) fail('This repair is already assigned.');
      const rep = s.users.find(x => x.id === a.repairerId && x.role === 'repairer' && x.status === 'Active') ?? fail('Choose an active repairer.');
      r.repairerId = rep.id; r.cost = a.cost; r.status = 'Assigned'; r.history.push({ status: 'Assigned', date: nowIso() });
      const l = getListing(s, r.listingId);
      notify(s, rep.id, `New job: ${r.category.toLowerCase()} at ${l.address}${r.urgency === 'Urgent' ? ' (urgent)' : ''}.`);
      notify(s, r.reportedBy, `${rep.name} has been assigned to your ${r.category.toLowerCase()} repair.`);
      return { message: `Assigned to ${rep.name}.` };
    }
    case 'repairStep': {
      const u = need(user, 'repairer');
      const r = s.repairs.find(x => x.id === a.id && x.repairerId === u.id) ?? fail('Job not found.');
      const allowed: Record<string, string[]> = { Assigned: ['Accepted', 'Declined'], Accepted: ['In progress'], 'In progress': ['Completed'] };
      if (!allowed[r.status]?.includes(a.to)) fail('This job has changed. Refresh and try again.');
      if (a.to === 'Accepted') { if (!a.scheduledFor) fail('Pick a visit date.'); r.scheduledFor = new Date(a.scheduledFor!).toISOString(); }
      if (a.to === 'Declined') { r.repairerId = null; notifyAdmins(s, `${u.name} declined a ${r.category.toLowerCase()} job. Reassign it.`); }
      r.status = a.to; r.history.push({ status: a.to, date: nowIso() });
      if (a.to === 'Accepted') notify(s, r.reportedBy, `${u.name} will visit on ${new Date(r.scheduledFor).toLocaleDateString('en-GB')} for your ${r.category.toLowerCase()} repair.`);
      if (a.to === 'Completed') { notify(s, r.reportedBy, `${u.name} marked your ${r.category.toLowerCase()} repair complete. Please confirm.`); notifyAdmins(s, `${u.name} completed a ${r.category.toLowerCase()} job.`); }
      return { message: `Job ${a.to.toLowerCase()}.` };
    }
    case 'confirmRepair': {
      const u = need(user, 'tenant', 'admin');
      const r = s.repairs.find(x => x.id === a.id) ?? fail('Repair not found.');
      if (u.role === 'tenant' && r.reportedBy !== u.id) fail('Repair not found.');
      if (r.status !== 'Completed') fail('This repair is not waiting for confirmation.');
      r.status = 'Confirmed'; r.payout = 'Due'; r.history.push({ status: 'Confirmed', date: nowIso() });
      if (r.repairerId) notify(s, r.repairerId, `Your ${r.category.toLowerCase()} job was confirmed. Payout of ${money(r.cost * (1 - s.settings.repairFee / 100))} is due.`);
      return { message: 'Thanks for confirming.' };
    }
    case 'payRepair': {
      need(user, 'admin');
      const r = s.repairs.find(x => x.id === a.id) ?? fail('Repair not found.');
      if (r.payout !== 'Due' || !r.repairerId) fail('This payout is not due.');
      const amount = Math.round(r.cost * (1 - s.settings.repairFee / 100));
      r.payout = 'Paid';
      s.payments.unshift({ id: uid(), reference: newReference(), userId: r.repairerId, listingId: r.listingId, kind: 'repair-payout', label: `${r.category} job payout`, amount, method: 'payout', status: 'Successful', date: nowIso() });
      notify(s, r.repairerId, `${money(amount)} paid to your bank for the ${r.category.toLowerCase()} job.`);
      return { message: 'Payout recorded.' };
    }
    case 'payCommission': {
      need(user, 'admin');
      const c = s.commissions.find(x => x.id === a.id) ?? fail('Commission not found.');
      if (c.status !== 'Due' || !c.agentId) fail('This commission is not due.');
      c.status = 'Paid';
      s.payments.unshift({ id: uid(), reference: newReference(), userId: c.agentId, listingId: c.listingId, kind: 'commission-payout', label: `Commission: ${c.deal}`, amount: c.agentAmount, method: 'payout', status: 'Successful', date: nowIso() });
      notify(s, c.agentId, `Commission of ${money(c.agentAmount)} paid to your bank.`);
      return { message: 'Commission paid out.' };
    }
    case 'createListing': {
      const u = need(user, 'agent', 'admin');
      const input = a.listing;
      const l: Listing = {
        ...input, category: input.category as Listing['category'], id: uid(),
        image: pickPhoto(input.category as Listing['category'], s.listings.filter(x => x.category === input.category).length),
        agentId: u.role === 'agent' ? u.id : input.agentId || null,
        status: u.role === 'agent' ? 'Pending approval' : 'Available', featured: false, createdAt: nowIso(),
      };
      s.listings.unshift(l);
      if (u.role === 'agent') notifyAdmins(s, `${u.name} submitted "${l.title}" for approval.`);
      return { message: u.role === 'agent' ? 'Submitted. Six Paths will review it shortly.' : 'Listing published.' };
    }
    case 'listingStatus': {
      need(user, 'admin');
      const l = getListing(s, a.id);
      const wasPending = l.status === 'Pending approval';
      l.status = a.status;
      if (wasPending && l.agentId) notify(s, l.agentId, `"${l.title}" is approved and now live.`);
      return { message: `Listing marked ${a.status.toLowerCase()}.` };
    }
    case 'leadStatus': {
      const u = need(user, 'agent', 'admin');
      const lead = s.leads.find(x => x.id === a.id) ?? fail('Enquiry not found.');
      if (u.role === 'agent' && getListing(s, lead.listingId).agentId !== u.id) fail('Enquiry not found.');
      lead.status = a.status;
      return { message: 'Updated.' };
    }
    case 'userStatus': {
      const u = need(user, 'admin');
      const target = s.users.find(x => x.id === a.id) ?? fail('User not found.');
      if (target.id === u.id) fail('You cannot change your own account.');
      target.status = a.status;
      notify(s, target.id, a.status === 'Active' ? 'Your account is approved. Welcome to Six Paths.' : 'Your account has been suspended. Contact support.');
      return { message: `${target.name} is now ${a.status.toLowerCase()}.` };
    }
    case 'settings': {
      need(user, 'admin');
      if (a.agentShare > a.commissionTotal) fail("The agent's share cannot be more than the total commission.");
      s.settings = { commissionTotal: a.commissionTotal, agentShare: a.agentShare, repairFee: a.repairFee };
      return { message: 'Settings saved. They apply to new deals.' };
    }
  }
}
