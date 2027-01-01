import { z } from 'zod';
import { DAY, categories, flowOf, money, rentPlans, rentQuote, saleQuote, salePlans, stayQuote } from './catalog';
import { newReference, payMode } from './gateway';
import { activeUnits, listerShare, offerFor, planNow, planOf, resumePaused, tierIds, tierNow, tiersOf, unitsOf } from './plans';
import { isSamePrice, termsOf } from './prices';
import { hashCode, messenger, newCode, type Message } from './messenger';
import { accountEmail, depositEmail, inviteEmail, paymentEmail, payoutEmail, statusEmail, verifyEmail } from './emails';
import { adminMay, adminsFor, areaIds, areas, isSuper, suspendReasons, type Area } from './access';
import { hashPassword } from './auth';
import { limit } from './limit';
import { mask } from './lifecycle';
import { isListed } from './market';
import { accountText, owe, ownerPays, payeeOf, stayReady } from './owed';
import { MAX_PHOTOS, photoId } from './photos';
import { seal, unseal } from './private';
import { AppError } from './store';
import { checkDefs, isVerified, requiredChecks, verificationProgress, verifyReason } from './verification';
import type { CheckId, Listing, PaymentKind, Payee, PaymentMethod, Purchase, Store, User } from './types';

const id = z.string().trim().min(1).max(100);
const method = z.enum(['card', 'transfer', 'ussd', 'wallet']);
/** A calendar day with no time, such as 2027-05-01. A time here could hide a night from the price. */
const date = z.iso.date();
const text = (max = 200) => z.string().trim().min(1).max(max);

const photos = z.array(z.string().regex(photoId)).max(MAX_PHOTOS).optional();

const listingInput = z.object({
  category: z.enum(categories.map(c => c.id) as [string, ...string[]]),
  title: text(), address: text(), area: text(80), city: z.enum(['Kaduna', 'Abuja', 'Lagos', 'Kano']),
  price: z.number().positive().max(1e12), beds: z.number().int().min(0).max(50), baths: z.number().int().min(0).max(50),
  size: z.number().min(0).max(1e7), description: z.string().trim().max(3000), amenities: z.array(text(60)).max(20),
  extraFee: z.number().min(0).max(1e10), deposit: z.number().min(0).max(1e10), maxGuests: z.number().int().min(0).max(50), detail: z.string().max(100),
  rooms: z.number().int().min(1).max(500).optional(),
  photos,
  agentId: z.string().max(100).nullable().optional(),
});

const account = { bank: text(60), name: text(100), number: z.string().trim().regex(/^\d{10}$/) };

/** The amount that the payer saw. A price can change while somebody reads the page. */
const expect = z.number().min(0).max(1e12).optional();

export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('lead'), listingId: id, name: text(), email: z.string().email().max(200), phone: z.string().trim().min(7).max(30), message: z.string().max(2000) }),
  z.object({ type: z.literal('readNotices') }),
  z.object({ type: z.literal('topUp'), amount: z.number().min(1000).max(50_000_000), method: method.exclude(['wallet']) }),
  z.object({ type: z.literal('rent'), listingId: id, plan: z.enum(['annual', 'biannual', 'quarterly']), method, expect }),
  z.object({ type: z.literal('renew'), leaseId: id, plan: z.enum(['annual', 'biannual', 'quarterly']), method }),
  z.object({ type: z.literal('stay'), listingId: id, checkIn: date, checkOut: date, count: z.number().int().min(1).max(20), mode: z.enum(['full', 'reserve']), method, expect }),
  z.object({ type: z.literal('buy'), listingId: id, plan: z.enum(['outright', 'installment-6', 'installment-12']), method, expect }),
  z.object({ type: z.literal('payBill'), billId: id, method }),
  z.object({ type: z.literal('payInstallment'), purchaseId: id, itemId: id, method }),
  z.object({ type: z.literal('payBookingBalance'), bookingId: id, method }),
  z.object({ type: z.literal('reportRepair'), listingId: id, category: z.enum(['Plumbing', 'Electrical', 'Painting & finishing', 'Carpentry', 'General repairs']), urgency: z.enum(['Normal', 'Urgent']), description: z.string().trim().min(10).max(2000) }),
  z.object({ type: z.literal('repairStep'), id, to: z.enum(['Accepted', 'Declined', 'In progress', 'Completed']), scheduledFor: date.optional() }),
  z.object({ type: z.literal('confirmRepair'), id }),
  z.object({ type: z.literal('assignRepair'), id, repairerId: id, cost: z.number().min(0).max(1e9) }),
  z.object({ type: z.literal('createListing'), listing: listingInput }),
  z.object({ type: z.literal('listingPrice'), id, price: z.number().positive().max(1e11), extraFee: z.number().min(0).max(1e10), deposit: z.number().min(0).max(1e10) }),
  z.object({ type: z.literal('listingActive'), id, active: z.boolean() }),
  z.object({ type: z.literal('listingPhotos'), id, photos: photos.unwrap() }),
  z.object({ type: z.literal('profilePhoto'), photo: z.string().regex(photoId).nullable() }),
  z.object({ type: z.literal('listingStatus'), id, status: z.enum(['Available', 'Occupied', 'Reserved', 'Sold', 'Under maintenance']) }),
  z.object({ type: z.literal('leadStatus'), id, status: z.enum(['New', 'Contacted', 'Closed']) }),
  z.object({ type: z.literal('payCommission'), id }),
  z.object({ type: z.literal('payRepair'), id }),
  z.object({ type: z.literal('addAdmin'), name: text(100), email: z.string().trim().toLowerCase().email().max(200), access: z.array(z.enum(areaIds)).min(1) }),
  z.object({ type: z.literal('adminAccess'), id, access: z.array(z.enum(areaIds)).min(1) }),
  z.object({ type: z.literal('userStatus'), id, status: z.literal('Active') }),
  z.object({ type: z.literal('suspendUser'), id, reason: z.enum(suspendReasons), note: z.string().trim().min(10).max(500) }),
  z.object({ type: z.literal('sendCode'), check: z.enum(['email', 'phone']) }),
  z.object({ type: z.literal('confirmCode'), check: z.enum(['email', 'phone']), code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.') }),
  z.object({ type: z.literal('submitCheck'), check: z.enum(['id', 'address', 'company', 'authority', 'ownership']), details: text(300), file: text(200) }),
  z.object({ type: z.literal('reviewCheck'), userId: id, check: z.enum(['email', 'phone', 'id', 'address', 'company', 'authority', 'ownership']), approve: z.boolean(), note: z.string().trim().max(300).optional() }),
  z.object({ type: z.literal('confirmReceipt'), id }),
  z.object({ type: z.literal('rejectReceipt'), id, reason: z.string().trim().min(5).max(300) }),
  z.object({ type: z.literal('payoutAccount'), ...account }),
  z.object({ type: z.literal('ownerAccount'), id, ...account }),
  z.object({ type: z.literal('payOwner'), id }),
  z.object({ type: z.literal('returnDeposit'), id, back: z.number().int().min(0).max(1e10), reason: z.string().trim().max(300).optional() }),
  z.object({ type: z.literal('bankAccount'), bank: text(60), name: text(100), number: z.string().trim().regex(/^\d{10}$/) }),
  z.object({ type: z.literal('settings'), commissionTotal: z.number().min(0).max(50), agentShare: z.number().min(0).max(50), ownerCommission: z.number().min(0).max(50), repairFee: z.number().min(0).max(100), tiers: z.array(z.object({ id: z.enum(tierIds), price: z.number().int().min(1000).max(50_000_000), limit: z.number().int().min(1).max(10_000) })).length(3) }),
  z.object({ type: z.literal('enterprisePlan'), id, limit: z.number().int().min(1).max(10_000), months: z.number().int().min(1).max(12), amount: z.number().min(1000).max(1e9) }),
  z.object({ type: z.literal('payPlan'), tier: z.enum(tierIds), amount: z.number().int().positive(), method: method.exclude(['wallet']) }),
]);

export type Action = z.infer<typeof actionSchema>;
/** `failed` reports an error after saving a change (e.g. counting a wrong code), which a thrown error would undo. `removed` lists photos that are no longer needed, and `send` is a message to send, both after the change is saved. `checkoutUrl` is Monnify's page, where the payer goes next. */
export type ActionResult = { message: string; reference?: string; failed?: boolean; checkoutUrl?: string; removed?: string[]; send?: Message };

function fail(m: string): never {
  throw new AppError(m);
}
const areaLabel = (id: Area) => areas.find(x => x.id === id)!.label;
const activeOf = (s: Store, userId: string) => activeUnits(s.listings.filter(l => l.agentId === userId));
/** Stops when a lister has no room in their plan for this many more units. */
function needRoom(s: Store, lister: User | null | undefined, units: number, mine: boolean) {
  if (!lister) return;
  const plan = planOf(s.settings, lister), used = activeOf(s, lister.id), left = Math.max(0, plan.limit - used);
  if (units <= left) return;
  const more = tiersOf(s.settings).find(t => t.limit >= used + units);
  const need = `This needs ${units} place${units === 1 ? '' : 's'}, and ${mine ? 'your' : `the ${lister.name}`} ${plan.name} plan has ${left} left.`;
  if (!mine) fail(`${need} Ask them to turn off a listing or change plan.`);
  const off = used ? 'Turn off another listing' : '';
  const move = more ? `${off ? 'move' : 'Move'} to ${more.name} under Plan and billing` : `${off ? 'contact' : 'Contact'} us about an Enterprise plan`;
  fail(`${need} ${[off, move].filter(Boolean).join(', or ')}.`);
}
/** Gives the place back when a payment is confirmed or rejected. */
export const dropHold = (s: Store, ref: string) => s.listings.forEach(l => { if (l.holds?.some(h => h.ref === ref)) { l.holds = l.holds.filter(h => h.ref !== ref); if (!l.holds.length) l.holds = undefined; } });
const payeeFrom = async (a: { bank: string; name: string; number: string }): Promise<Payee> => ({ bank: a.bank, name: a.name, last4: a.number.slice(-4), number: await seal(a.number), changedAt: nowIso() });
const uid = () => crypto.randomUUID().slice(0, 12);
const nowIso = () => new Date().toISOString();
const addMonths = (iso: string, months: number) => { const d = new Date(iso); d.setMonth(d.getMonth() + months); return d.toISOString(); };

/** Verification is open to accounts still waiting for approval, so they can get approved. */
function needSelf(user: User | null): User {
  if (!user) fail('Please sign in first.');
  if (user!.status === 'Suspended') fail('Your account is suspended.');
  if (user!.role === 'admin') fail('Admin accounts do not need verification.');
  return user!;
}

function needVerified(u: User) {
  if (!isVerified(u)) fail(`Please finish verifying your account before you ${verifyReason(u)}. Open Verification in your dashboard.`);
}

function setCheck(u: User, check: CheckId, patch: Partial<NonNullable<User['verification']>[CheckId]>) {
  u.verification ??= {};
  u.verification[check] = { status: 'Not started', ...u.verification[check], ...patch, updatedAt: nowIso() };
}

function notify(s: Store, userId: string, text: string) {
  s.notices.push({ id: uid(), userId, text, date: nowIso(), read: false });
}
const notifyAdmins = (s: Store, area: Area, text: string) => adminsFor(s, area).forEach(a => notify(s, a.id, text));

/** How a card, transfer or USSD payment runs. Without it, the payment is a test payment. A `reference` belongs to a payment that already keeps a place. */
export type Pay = { quote: true; reference?: string } | { quote?: false; reference: string; amount: number; method: PaymentMethod };
/** Thrown by a quote run at the point of payment: every check has passed and nothing has changed yet. */
export class Quote extends Error {
  constructor(public amount: number, public label: string, public listingId: string | null) { super('Quote'); }
}

async function charge(pay: Pay | undefined, s: Store, user: User, amount: number, m: PaymentMethod, kind: PaymentKind, label: string, listingId: string | null) {
  let reference = newReference();
  if (m === 'wallet') {
    if (user.wallet < amount) fail(`Your wallet balance (${money(user.wallet)}) is not enough. Top up or choose another method.`);
    user.wallet -= amount;
  } else if (pay?.quote) {
    throw new Quote(amount, label, listingId);
  } else if (pay) {
    if (Math.abs(pay.amount - amount) > 0.01) fail('The price changed after you paid.');
    reference = pay.reference;
    m = pay.method;
  } else if (payMode() !== 'test') {
    fail('Card, transfer and USSD payments are not open yet.');
  }
  s.payments.unshift({ id: uid(), reference, userId: user.id, listingId, category: s.listings.find(l => l.id === listingId)?.category, kind, label, amount: Math.round(amount), method: m, status: 'Successful', date: nowIso() });
  return reference;
}

function addCommission(s: Store, l: Listing, deal: string, value: number, status: 'Pending' | 'Due') {
  const { commissionTotal } = s.settings;
  // The lister's plan on the day of the deal sets the split.
  const lister = s.users.find(u => u.id === l.agentId), agentPct = l.agentId ? listerShare(s.settings, planNow(lister)) : 0;
  // An owner who lists their own property earns no commission. The money is in their payout (lib/owed.ts).
  const own = lister?.lister === 'owner', agentAmount = own ? 0 : Math.round((value * agentPct) / 100);
  s.commissions.unshift({
    id: uid(), agentId: l.agentId, listingId: l.id, deal, dealValue: value,
    agentAmount, companyAmount: Math.round((value * (own ? ownerPays(s.settings, lister) : commissionTotal - agentPct)) / 100),
    status: own && status === 'Due' ? 'Paid' : status, date: nowIso(),
  });
  if (l.agentId && !own) notify(s, l.agentId, `New ${status === 'Due' ? '' : 'pending '}commission of ${money(agentAmount)} on ${l.title}.`);
}

function getListing(s: Store, listingId: string, flow?: string) {
  const l = s.listings.find(x => x.id === listingId) ?? fail('Listing not found.');
  if (flow && flowOf(l) !== flow) fail('This listing does not support that payment.');
  return l;
}

const heldMessage = (l: Listing, u: User, ref?: string) => (l.holds?.some(h => h.ref !== ref && h.userId === u.id)
  ? 'You already sent a payment for this. We are checking it.' : 'Somebody has paid for this, and we are checking the payment. Please try again later.');
/** Stops when somebody else's payment for this listing is being checked. */
function needFree(l: Listing, u: User, ref?: string) {
  if (l.holds?.some(h => h.ref !== ref)) fail(heldMessage(l, u, ref));
}

/** A listing by a suspended person is off the market until the account opens again. */
function needOpen(l: Listing) {
  if (!isListed(l)) fail('This listing is not available right now.');
}

function need(user: User | null, ...roles: User['role'][]): User {
  if (!user) fail('Please sign in first.');
  if (user!.status !== 'Active') fail('Your account is not active yet.');
  if (roles.length && !roles.includes(user!.role)) fail('Your account cannot do that.');
  return user!;
}

/** Runs one action, and keeps a record of everything an admin changes. */
export async function runAction(s: Store, userId: string | null, a: Action, pay?: Pay): Promise<ActionResult> {
  const user = s.users.find(u => u.id === userId);
  if (user?.role === 'admin' && !adminMay(user, a.type)) fail('You do not have access to this. Ask the super admin.');
  const expected = 'expect' in a ? a.expect : undefined;
  const checkPrice = (amount: number) => { if (expected !== undefined && Math.abs(amount - expected) > 1) fail('The price changed while you were on this page. Refresh the page to see the new price.'); };
  const result = await perform(s, userId, a, pay).catch(e => { if (e instanceof Quote) checkPrice(e.amount); throw e; });
  const paid = s.payments.find(p => p.reference === result.reference);
  if (!pay && result.reference && paid) checkPrice(paid.amount);
  if (user?.role !== 'admin' || result.failed || a.type === 'readNotices') return result;
  const about = 'id' in a ? s.listings.find(l => l.id === a.id)?.title ?? s.leads.find(l => l.id === a.id)?.name : a.type === 'createListing' ? s.listings[0].title : undefined;
  const more = a.type === 'payCommission' || a.type === 'payRepair' ? `${s.payments[0].label}, ${money(s.payments[0].amount)}.`
    : a.type === 'settings' ? `Commission ${a.commissionTotal}%, agent ${a.agentShare}%, repairs ${a.repairFee}%, ${tiersOf(s.settings).map(t => `${t.name} ${money(t.price)} for ${t.limit} listings`).join(', ')}.` : '';
  recordActivity(s, user, `${about ? `${about}: ` : ''}${result.message} ${more}`.trim());
  return result;
}

export function recordActivity(s: Store, user: User, text: string) {
  s.activity.push({ id: uid(), userId: user.id, name: user.name, text, date: nowIso() });
}

async function perform(s: Store, userId: string | null, a: Action, pay?: Pay): Promise<ActionResult> {
  const user = s.users.find(u => u.id === userId) ?? null;

  switch (a.type) {
    case 'lead': {
      const l = getListing(s, a.listingId);
      s.leads.unshift({ id: uid(), listingId: l.id, name: a.name, email: a.email, phone: a.phone, message: a.message, status: 'New', createdAt: nowIso() });
      if (l.agentId) notify(s, l.agentId, `New enquiry from ${a.name} on ${l.title}.`);
      notifyAdmins(s, 'listings', `New enquiry from ${a.name} on ${l.title}.`);
      return { message: 'Thanks. We will call you shortly.' };
    }
    case 'readNotices': {
      const u = user ?? fail('Please sign in first.');
      s.notices.forEach(n => { if (n.userId === u.id) n.read = true; });
      return { message: 'All caught up' };
    }
    case 'sendCode': {
      const u = needSelf(user);
      const c = u.verification?.[a.check];
      if (c?.status === 'Verified') fail('Already verified.');
      // One code a minute at most.
      if (c?.codeExpires && new Date(c.codeExpires).getTime() - Date.now() > 9 * 60_000) fail('A code was just sent. Wait a minute before asking for another.');
      limit(s, `code:${u.id}:${a.check}`, 5);
      const channel = a.check === 'email' ? 'email' : 'sms';
      if (messenger.simulated(channel) && !['test', 'sandbox'].includes(payMode())) {
        // Real money and no way to send codes: showing the code would prove nothing, so a person checks instead.
        if (c?.status === 'Submitted') fail('We are already checking this.');
        const to = a.check === 'email' ? u.email : u.phone;
        setCheck(u, a.check, { status: 'Submitted', details: to });
        notifyAdmins(s, 'verification', `Contact ${u.name} on ${to} to confirm it, then approve it under Verification.`);
        return { message: `We will contact you on ${to} to confirm it.` };
      }
      const code = newCode();
      setCheck(u, a.check, { status: 'Code sent', attempts: 0, codeHash: await hashCode(u.id, code), codeExpires: new Date(Date.now() + 10 * 60_000).toISOString() });
      const where = a.check === 'email' ? u.email : u.phone;
      const send = { channel, to: where, ...(a.check === 'email' ? verifyEmail(code) : { subject: '', text: `Your Six Paths code is ${code}. It expires in 10 minutes.` }) } as const;
      return { send, message: messenger.simulated(a.check === 'email' ? 'email' : 'sms') ? `Test mode: no ${a.check === 'email' ? 'email' : 'SMS'} was sent. Your code is ${code}.` : `Code sent to ${where}.` };
    }
    case 'confirmCode': {
      const u = needSelf(user);
      const c = u.verification?.[a.check];
      if (!c?.codeHash || !c.codeExpires) fail('Ask for a code first.');
      if (c.codeExpires < nowIso()) fail('That code has expired. Ask for a new one.');
      if ((await hashCode(u.id, a.code)) !== c.codeHash) {
        // Five wrong tries and the code is cancelled. The count must be saved, so this returns instead of throwing.
        const attempts = (c.attempts ?? 0) + 1;
        if (attempts >= 5) {
          setCheck(u, a.check, { status: 'Not started', codeHash: undefined, codeExpires: undefined, attempts: 0 });
          return { message: 'Too many wrong codes. That code is cancelled. Ask for a new one.', failed: true };
        }
        setCheck(u, a.check, { attempts });
        return { message: `That code is not right. ${5 - attempts} tr${5 - attempts === 1 ? 'y' : 'ies'} left.`, failed: true };
      }
      setCheck(u, a.check, { status: 'Verified', codeHash: undefined, codeExpires: undefined, details: a.check === 'email' ? u.email : u.phone });
      if (isVerified(u)) notify(s, u.id, 'Your account is fully verified.');
      return { message: `${a.check === 'email' ? 'Email' : 'Phone number'} verified.` };
    }
    case 'submitCheck': {
      const u = needSelf(user);
      if (!requiredChecks(u).includes(a.check)) fail('This check is not needed for your account.');
      if (u.verification?.[a.check]?.status === 'Verified') fail('Already verified.');
      setCheck(u, a.check, { status: 'Submitted', details: a.check === 'id' ? await seal(a.details) : a.details, file: a.file, note: undefined });
      notifyAdmins(s, 'verification', `${u.name} sent "${checkDefs[a.check].label}" for review.`);
      return { message: 'Sent for review. We usually check documents within one working day.' };
    }
    case 'reviewCheck': {
      need(user, 'admin');
      const target = s.users.find(x => x.id === a.userId) ?? fail('User not found.');
      const c = target.verification?.[a.check];
      if (!c || c.status !== 'Submitted') fail('Nothing is waiting for review here.');
      if (!a.approve && !a.note) fail('Give a reason so they know what to fix.');
      setCheck(target, a.check, { status: a.approve ? 'Verified' : 'Rejected', note: a.approve ? undefined : a.note, ...(a.check === 'id' && c.details ? { details: mask(await unseal(c.details)) } : {}) });
      const label = checkDefs[a.check].label;
      notify(s, target.id, a.approve ? `${label}: approved.` : `${label}: not approved. ${a.note}`);
      if (a.approve && isVerified(target)) notify(s, target.id, 'Your account is fully verified.');
      const p = verificationProgress(target);
      return { message: `${label} ${a.approve ? 'approved' : 'rejected'}. ${target.name} has ${p.done} of ${p.total} checks done.` };
    }
    case 'topUp': {
      const u = need(user);
      const reference = await charge(pay, s, u, a.amount, a.method, 'wallet-topup', 'Wallet top-up', null);
      u.wallet += a.amount;
      return { message: `${money(a.amount)} added to your wallet.`, reference };
    }
    case 'rent': {
      const u = need(user, 'tenant');
      needVerified(u);
      const l = getListing(s, a.listingId, 'rent');
      if (l.status !== 'Available') fail('This space is no longer available.');
      needOpen(l);
      needFree(l, u, pay?.reference);
      const q = rentQuote(l, a.plan);
      const plan = rentPlans.find(p => p.id === a.plan)!;
      const reference = await charge(pay, s, u, q.dueNow, a.method, 'rent', `${l.title}: ${q.lines[0].label}`, l.id);
      const start = nowIso();
      const deal = uid();
      owe(s, l, { deal, userId: u.id, reference, label: `${l.title}: first payment`, paid: q.dueNow, value: l.price, deposit: l.deposit, depositUntil: addMonths(start, 12) });
      s.leases.unshift({ id: deal, listingId: l.id, tenantId: u.id, start, end: addMonths(start, 12), annualRent: l.price, plan: a.plan, status: 'Active' });
      for (let i = 1; i < plan.parts; i++) {
        s.bills.push({ id: uid(), deal, userId: u.id, listingId: l.id, label: `Rent, months ${i * plan.months + 1} to ${(i + 1) * plan.months}`, amount: l.price / plan.parts, dueDate: addMonths(start, i * plan.months), status: 'Due' });
      }
      l.status = 'Occupied';
      addCommission(s, l, `${categories.find(c => c.id === l.category)!.short} lease`, l.price, 'Due');
      notify(s, u.id, `Welcome home! Your lease for ${l.address} runs until ${new Date(addMonths(start, 12)).toLocaleDateString('en-GB')}.`);
      notifyAdmins(s, 'payouts', `${u.name} rented ${l.title} (${money(q.dueNow)} paid).`);
      return { message: `Payment confirmed. Your lease runs until ${new Date(addMonths(start, 12)).toLocaleDateString('en-GB')} and the space is now off the market.`, reference };
    }
    case 'renew': {
      const u = need(user, 'tenant');
      const lease = s.leases.find(x => x.id === a.leaseId && x.tenantId === u.id && x.status === 'Active') ?? fail('This lease has ended. Rent the space again if it is still available.');
      const l = getListing(s, lease.listingId);
      if (new Date(lease.end).getTime() > new Date(addMonths(nowIso(), 12)).getTime()) fail('You have already renewed this lease. You can renew again in its last 12 months.');
      const owed = s.bills.find(b => b.userId === u.id && b.listingId === l.id && b.status === 'Due' && (b.label.startsWith('Rent') || b.dueDate < nowIso()));
      if (owed) fail(`Pay "${owed.label}" (${money(owed.amount)}) before you renew.`);
      const q = rentQuote({ ...l, price: lease.annualRent }, a.plan, true);
      const plan = rentPlans.find(p => p.id === a.plan)!;
      const reference = await charge(pay, s, u, q.dueNow, a.method, 'rent', `Renewal: ${l.title}`, l.id);
      const start = lease.end;
      lease.end = addMonths(start, 12);
      // A renewal is a new deal with its own commission. The deposit stays with us until the new end.
      const deal = `${lease.id}:${start.slice(0, 10)}`;
      owe(s, l, { deal, userId: u.id, reference, label: `${l.title}: renewal`, paid: q.dueNow, value: lease.annualRent });
      s.owed.filter(o => o.kind === 'deposit' && o.deal === lease.id && o.status === 'Held').forEach(o => { o.ready = lease.end; });
      lease.plan = a.plan;
      for (let i = 1; i < plan.parts; i++) {
        s.bills.push({ id: uid(), deal, userId: u.id, listingId: l.id, label: `Rent renewal, months ${i * plan.months + 1} to ${(i + 1) * plan.months}`, amount: lease.annualRent / plan.parts, dueDate: addMonths(start, i * plan.months), status: 'Due' });
      }
      addCommission(s, l, 'Lease renewal', lease.annualRent, 'Due');
      notifyAdmins(s, 'payouts', `${u.name} renewed ${l.title}.`);
      return { message: `Renewed. Your lease now runs until ${new Date(lease.end).toLocaleDateString('en-GB')}.`, reference };
    }
    case 'stay': {
      const u = need(user, 'tenant');
      const l = getListing(s, a.listingId);
      const flow = flowOf(l);
      if (flow !== 'shortlet' && flow !== 'hotel') fail('This listing cannot be booked by the night.');
      if (l.status !== 'Available') fail('This listing is not taking bookings right now.');
      needOpen(l);
      const nights = Math.round((new Date(a.checkOut).getTime() - new Date(a.checkIn).getTime()) / DAY);
      if (nights < 1 || nights > 90) fail('Choose between 1 and 90 nights.');
      if (new Date(a.checkIn).getTime() < Date.now() - DAY) fail('Check-in cannot be in the past.');
      if (flow === 'shortlet' && l.maxGuests && a.count > l.maxGuests) fail(`This shortlet hosts up to ${l.maxGuests} guests.`);
      const clash = s.bookings.some(b => b.listingId === l.id && b.status !== 'Cancelled' && flow === 'shortlet' && a.checkIn < b.checkOut.slice(0, 10) && a.checkOut > b.checkIn.slice(0, 10));
      if (clash) fail('Those dates are already booked. Try other dates.');
      const held = (l.holds ?? []).filter(h => h.ref !== pay?.reference && h.from! < a.checkOut && h.to! > a.checkIn);
      if (held.length && flow === 'shortlet') fail(heldMessage(l, u, pay?.reference));
      if (flow === 'hotel') {
        const rooms = l.rooms ?? 1;
        const taken = Array.from({ length: nights }, (_, i) => new Date(new Date(a.checkIn).getTime() + i * DAY).toISOString().slice(0, 10))
          .map(day => s.bookings.filter(b => b.listingId === l.id && b.status !== 'Cancelled' && b.checkIn.slice(0, 10) <= day && b.checkOut.slice(0, 10) > day)
            .reduce((t, b) => t + b.rooms, 0) + held.filter(h => h.from! <= day && h.to! > day).reduce((t, h) => t + (h.rooms ?? 1), 0));
        const free = rooms - Math.max(...taken);
        if (a.count > free) fail(free > 0 ? `Only ${free} room${free === 1 ? ' is' : 's are'} free on those dates.` : 'Those dates are fully booked. Try other dates.');
      }
      const q = stayQuote(l, nights, a.count, flow === 'hotel' ? a.mode : 'full');
      const reference = await charge(pay, s, u, q.dueNow, a.method, flow, `${nights} night${nights > 1 ? 's' : ''}, ${l.title}`, l.id);
      const full = q.dueNow >= q.total;
      const deal = uid(), value = l.price * nights * (flow === 'hotel' ? a.count : 1);
      owe(s, l, { deal, userId: u.id, reference, label: `${l.title}: ${nights} night${nights > 1 ? 's' : ''}`, paid: q.dueNow, value, ready: stayReady(a.checkIn), deposit: flow === 'shortlet' ? l.deposit : 0, depositUntil: new Date(a.checkOut).toISOString() });
      s.bookings.unshift({ id: deal, listingId: l.id, userId: u.id, checkIn: new Date(a.checkIn).toISOString(), checkOut: new Date(a.checkOut).toISOString(), nights, guests: flow === 'shortlet' ? a.count : 0, rooms: flow === 'hotel' ? a.count : 1, total: q.total, paid: q.dueNow, status: full ? 'Confirmed' : 'Reserved', createdAt: nowIso() });
      addCommission(s, l, `${flow === 'hotel' ? 'Hotel' : 'Shortlet'}, ${nights} night${nights > 1 ? 's' : ''}`, l.price * nights * (flow === 'hotel' ? a.count : 1), full ? 'Due' : 'Pending');
      notify(s, u.id, `Booking ${full ? 'confirmed' : 'reserved'}: ${l.title}, ${nights} night${nights > 1 ? 's' : ''}.`);
      notifyAdmins(s, 'payouts', `${u.name} booked ${l.title} for ${nights} night${nights > 1 ? 's' : ''}.`);
      return { message: full ? 'Booking confirmed.' : 'Room reserved. Pay the balance before or at check-in.', reference };
    }
    case 'payBookingBalance': {
      const u = need(user);
      const b = s.bookings.find(x => x.id === a.bookingId && x.userId === u.id) ?? fail('Booking not found.');
      if (b.paid >= b.total) fail('This booking is already paid.');
      const l = getListing(s, b.listingId);
      const reference = await charge(pay, s, u, b.total - b.paid, a.method, 'hotel', `Balance: ${l.title}`, l.id);
      owe(s, l, { deal: b.id, userId: u.id, reference, label: `${l.title}: balance`, paid: b.total - b.paid, ready: stayReady(b.checkIn) });
      b.paid = b.total;
      b.status = 'Confirmed';
      s.commissions.filter(c => c.listingId === l.id && c.status === 'Pending').slice(0, 1).forEach(c => (c.status = c.agentAmount || !c.agentId ? 'Due' : 'Paid'));
      return { message: 'Balance paid. Your stay is confirmed.', reference };
    }
    case 'buy': {
      const u = need(user, 'tenant');
      needVerified(u);
      const l = getListing(s, a.listingId, 'sale');
      if (l.status !== 'Available') fail('This property is no longer available.');
      needOpen(l);
      needFree(l, u, pay?.reference);
      const q = saleQuote(l, a.plan);
      const plan = salePlans.find(p => p.id === a.plan)!;
      const reference = await charge(pay, s, u, q.dueNow, a.method, 'sale', `${l.title}: ${q.lines[0].label}`, l.id);
      const start = nowIso();
      const schedule: Purchase['schedule'] = [{ id: uid(), label: plan.months ? 'Initial deposit' : 'Full payment', due: start, amount: q.dueNow, status: 'Paid' }];
      for (let i = 1; i <= plan.months; i++) {
        const last = i === plan.months;
        schedule.push({ id: uid(), label: `Month ${i}`, due: addMonths(start, i), amount: last ? l.price - q.dueNow - q.monthly * (plan.months - 1) : q.monthly, status: i === 1 ? 'Due' : 'Upcoming' });
      }
      const deal = uid();
      owe(s, l, { deal, userId: u.id, reference, label: `${l.title}: ${plan.months ? 'initial deposit' : 'full price'}`, paid: q.dueNow, value: l.price });
      s.purchases.unshift({ id: deal, listingId: l.id, userId: u.id, plan: a.plan, total: l.price, schedule, status: plan.months ? 'In progress' : 'Completed', createdAt: start });
      l.status = plan.months ? 'Reserved' : 'Sold';
      addCommission(s, l, `${l.category === 'land' ? 'Land' : 'House'} sale${plan.months ? `, ${plan.months}-month plan` : ''}`, l.price, plan.months ? 'Pending' : 'Due');
      notifyAdmins(s, 'payouts', `${u.name} ${plan.months ? 'started a payment plan for' : 'bought'} ${l.title}.`);
      return { message: plan.months ? 'Deposit received. The property is reserved for you.' : 'Payment received. Title transfer has started.', reference };
    }
    case 'payInstallment': {
      const u = need(user);
      const p = s.purchases.find(x => x.id === a.purchaseId && x.userId === u.id) ?? fail('Plan not found.');
      const item = p.schedule.find(x => x.id === a.itemId) ?? fail('Payment not found.');
      if (item.status === 'Paid') fail('Already paid.');
      const l = getListing(s, p.listingId);
      const reference = await charge(pay, s, u, item.amount, a.method, 'installment', `${item.label}: ${l.title}`, l.id);
      owe(s, l, { deal: p.id, userId: u.id, reference, label: `${l.title}: ${item.label.toLowerCase()}`, paid: item.amount });
      item.status = 'Paid';
      const next = p.schedule.find(x => x.status === 'Upcoming');
      if (next && !p.schedule.some(x => x.status === 'Due')) next.status = 'Due';
      if (p.schedule.every(x => x.status === 'Paid')) {
        p.status = 'Completed';
        l.status = 'Sold';
        s.commissions.filter(c => c.listingId === l.id && c.status === 'Pending').forEach(c => (c.status = c.agentAmount || !c.agentId ? 'Due' : 'Paid'));
        notify(s, u.id, `Congratulations, ${l.title} is fully paid. Title transfer has started.`);
      }
      return { message: `${item.label} paid.`, reference };
    }
    case 'payBill': {
      const u = need(user);
      const b = s.bills.find(x => x.id === a.billId && x.userId === u.id) ?? fail('Bill not found.');
      if (b.status === 'Paid') fail('This bill is already paid.');
      const reference = await charge(pay, s, u, b.amount, a.method, 'bill', b.label, b.listingId);
      const place = s.listings.find(x => x.id === b.listingId);
      if (place) owe(s, place, { deal: b.deal ?? b.id, userId: u.id, reference, label: `${place.title}: ${b.label.toLowerCase()}`, paid: b.amount });
      b.status = 'Paid';
      return { message: `${b.label} paid.`, reference };
    }
    case 'reportRepair': {
      const u = need(user, 'tenant', 'admin');
      const l = getListing(s, a.listingId);
      if (u.role === 'tenant' && !s.leases.some(x => x.listingId === l.id && x.tenantId === u.id && x.status === 'Active')) fail('You can only report repairs for a property you rent.');
      s.repairs.unshift({ id: uid(), listingId: l.id, reportedBy: u.id, category: a.category, urgency: a.urgency, description: a.description, status: 'Reported', repairerId: null, scheduledFor: '', cost: 0, payout: 'Not due', createdAt: nowIso(), history: [{ status: 'Reported', date: nowIso() }] });
      notifyAdmins(s, 'repairs', `${a.urgency === 'Urgent' ? 'URGENT: ' : ''}${a.category} repair reported at ${l.address}.`);
      return { message: 'Repair reported. We will assign a repairer shortly.' };
    }
    case 'assignRepair': {
      need(user, 'admin');
      const r = s.repairs.find(x => x.id === a.id) ?? fail('Repair not found.');
      if (!['Reported', 'Declined'].includes(r.status)) fail('This repair is already assigned.');
      const rep = s.users.find(x => x.id === a.repairerId && x.role === 'repairer' && x.status === 'Active') ?? fail('Choose an active repairer.');
      if (!isVerified(rep)) fail(`${rep.name} has not finished verification yet.`);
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
      if (a.to === 'Declined') { r.repairerId = null; notifyAdmins(s, 'repairs', `${u.name} declined a ${r.category.toLowerCase()} job. Reassign it.`); }
      r.status = a.to; r.history.push({ status: a.to, date: nowIso() });
      if (a.to === 'Accepted') notify(s, r.reportedBy, `${u.name} will visit on ${new Date(r.scheduledFor).toLocaleDateString('en-GB')} for your ${r.category.toLowerCase()} repair.`);
      if (a.to === 'Completed') { notify(s, r.reportedBy, `${u.name} marked your ${r.category.toLowerCase()} repair complete. Please confirm.`); notifyAdmins(s, 'repairs', `${u.name} completed a ${r.category.toLowerCase()} job.`); }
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
      if (input.category === 'hotel' && !input.rooms) fail('Enter how many rooms of this type you have.');
      const lister = u.role === 'admin' && input.agentId ? s.users.find(x => x.id === input.agentId && x.role === 'agent') : null;
      if (u.role === 'admin' && input.agentId && lister?.status !== 'Active') fail('Choose an active agent.');
      needRoom(s, u.role === 'agent' ? u : lister, unitsOf(input as Listing), u.role === 'agent');
      const l: Listing = {
        ...input, category: input.category as Listing['category'], id: uid(),
        image: '',
        agentId: u.role === 'agent' ? u.id : input.agentId || null,
        status: u.role === 'agent' ? 'Pending approval' : 'Available', featured: false, createdAt: nowIso(),
      };
      s.listings.unshift(l);
      if (u.role === 'agent') notifyAdmins(s, 'listings', `${u.name} submitted "${l.title}" for approval.`);
      return { message: u.role === 'agent' ? 'Submitted. Six Paths will review it shortly.' : 'Listing published.' };
    }
    case 'listingPrice': {
      const u = need(user, 'agent', 'admin');
      const l = getListing(s, a.id);
      if (u.role === 'agent' && l.agentId !== u.id) fail('Listing not found.');
      if (l.status === 'Sold') fail('This property is sold.');
      const to = termsOf(a), was = termsOf(l);
      if (isSamePrice(was, to)) fail('This is already the price.');
      if (l.status !== 'Pending approval') l.priceLog = [{ ...was, at: nowIso(), by: u.name }, ...(l.priceLog ?? [])].slice(0, 20);
      Object.assign(l, to);
      if (u.role === 'admin' && l.agentId) notify(s, l.agentId, `Six Paths changed the price of "${l.title}" from ${money(was.price)} to ${money(l.price)}.`);
      return { message: was.price === l.price ? 'The fees are changed.' : `The price is now ${money(l.price)}. It was ${money(was.price)}.` };
    }
    case 'listingActive': {
      const u = need(user, 'agent', 'admin');
      const l = getListing(s, a.id);
      if (u.role === 'agent' && l.agentId !== u.id) fail('Listing not found.');
      if (l.status === 'Sold') fail('This property is sold.');
      if (a.active === !l.off) return { message: a.active ? 'This listing is already active.' : 'This listing is already off.' };
      if (a.active) needRoom(s, s.users.find(x => x.id === l.agentId), unitsOf(l), u.role === 'agent');
      l.off = a.active ? undefined : true;
      l.paused = undefined;
      if (u.role === 'admin' && l.agentId) notify(s, l.agentId, `Six Paths turned "${l.title}" ${a.active ? 'on' : 'off'}.`);
      return { message: a.active ? `${l.title} is active again.` : `${l.title} is off. It no longer shows on the site or takes a place in your plan.` };
    }
    case 'listingPhotos': {
      const u = need(user, 'agent', 'admin');
      const l = getListing(s, a.id);
      if (u.role === 'agent' && l.agentId !== u.id) fail('Listing not found.');
      const removed = (l.photos ?? []).filter(p => !a.photos.includes(p));
      l.photos = [...new Set(a.photos)];
      if (u.role === 'agent' && l.status !== 'Pending approval') notifyAdmins(s, 'listings', `${u.name} changed the photos of ${l.title}.`);
      return { message: 'Photos saved.', removed };
    }
    case 'profilePhoto': {
      const u = user ?? fail('Please sign in first.');
      const removed = u.photo && u.photo !== a.photo ? [u.photo] : [];
      u.photo = a.photo ?? undefined;
      return { message: a.photo ? 'Profile photo saved.' : 'Profile photo removed.', removed };
    }
    case 'listingStatus': {
      need(user, 'admin');
      const l = getListing(s, a.id);
      const wasPending = l.status === 'Pending approval';
      const lister = l.agentId ? s.users.find(x => x.id === l.agentId) : null;
      if (wasPending && a.status === 'Available' && lister && !isVerified(lister)) fail(`${lister.name} has not finished verification, so this listing cannot go live yet.`);
      // A sale that fell through takes its place in the plan again.
      if (l.status === 'Sold' && a.status !== 'Sold' && !l.off) needRoom(s, lister, unitsOf(l), false);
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
    case 'addAdmin': {
      need(user, 'admin');
      if (s.users.some(x => x.email.toLowerCase() === a.email)) fail('An account with this email already exists. Use another email for this admin.');
      const access = [...new Set(a.access)];
      // Nobody knows this password. The new admin sets their own with a code from their email.
      const { hash, salt } = await hashPassword(crypto.randomUUID() + crypto.randomUUID());
      s.users.push({ id: 'u-' + crypto.randomUUID().slice(0, 10), name: a.name, email: a.email, phone: '', role: 'admin', access, status: 'Active', passwordHash: hash, salt, wallet: 0, createdAt: nowIso() });
      return { send: { channel: 'email', to: a.email, ...inviteEmail(a.name, access.map(areaLabel)) }, message: messenger.simulated('email') ? `${a.name} is added. No email was sent, because email is not set up. Ask them to use "Forgot password" on the sign-in page.` : `${a.name} is added. We sent an invitation to ${a.email}.` };
    }
    case 'adminAccess': {
      need(user, 'admin');
      const target = s.users.find(x => x.id === a.id && x.role === 'admin') ?? fail('Admin not found.');
      if (isSuper(target)) fail('A super admin always has full access.');
      target.access = [...new Set(a.access)];
      notify(s, target.id, `Your access changed. You can now open: ${target.access.map(areaLabel).join(', ')}.`);
      return { message: `${target.name} can now open: ${target.access.map(areaLabel).join(', ')}.` };
    }
    case 'userStatus': {
      const u = need(user, 'admin');
      const target = s.users.find(x => x.id === a.id) ?? fail('User not found.');
      if (target.id === u.id) fail('You cannot change your own account.');
      if (target.role === 'admin' && (!isSuper(u) || isSuper(target))) fail('You cannot change this account.');
      const back = target.status === 'Suspended';
      target.status = 'Active';
      target.suspension = undefined;
      s.listings.forEach(l => { if (l.agentId === target.id) l.hidden = undefined; });
      notify(s, target.id, back ? 'Your account is open again.' : 'Your account is approved. Welcome to Six Paths.');
      return { message: `${target.name} is now active.`, send: { channel: 'email', to: target.email, ...statusEmail(back ? 'open' : 'approved') } };
    }
    case 'suspendUser': {
      const u = need(user, 'admin');
      const target = s.users.find(x => x.id === a.id) ?? fail('User not found.');
      if (target.id === u.id) fail('You cannot change your own account.');
      if (target.role === 'admin' && (!isSuper(u) || isSuper(target))) fail('You cannot change this account.');
      if (target.status === 'Suspended') fail('This account is already suspended.');
      target.status = 'Suspended';
      s.listings.forEach(l => { if (l.agentId === target.id) l.hidden = true; });
      target.suspension = { reason: a.reason, note: a.note, by: u.name, at: nowIso() };
      return { message: `${target.name} is suspended. Reason: ${a.reason}.`, send: { channel: 'email', to: target.email, ...statusEmail('suspended', a.reason) } };
    }
    case 'enterprisePlan': {
      need(user, 'admin');
      const u = s.users.find(x => x.id === a.id && x.role === 'agent') ?? fail('Agent or owner not found.');
      if (u.status !== 'Active') fail('This account is not active.');
      const used = activeOf(s, u.id);
      if (used > a.limit) fail(`${u.name} has ${used} active listings. Enter a limit of at least ${used}.`);
      const paidUntil = addMonths(tierNow(s.settings, u)?.id === 'enterprise' ? u.subscription!.paidUntil : nowIso(), a.months);
      const reference = newReference(), label = `Enterprise plan, ${a.months} month${a.months === 1 ? '' : 's'}`;
      s.payments.unshift({ id: uid(), reference, userId: u.id, listingId: null, kind: 'subscription', label, amount: Math.round(a.amount), method: 'transfer', status: 'Successful', date: nowIso() });
      u.subscription = { paidUntil, tier: 'enterprise', price: Math.round(a.amount / a.months), limit: a.limit };
      resumePaused(s.listings.filter(l => l.agentId === u.id), a.limit);
      const day = new Date(paidUntil).toLocaleDateString('en-GB'), told = `Your Enterprise plan is paid until ${day}. It has room for ${a.limit} active listings.`;
      notify(s, u.id, told);
      return { message: `${u.name} is on Enterprise until ${day}, with ${a.limit} active listings.`, reference, send: { channel: 'email', to: u.email, ...paymentEmail('confirmed', { label, amount: money(a.amount), reference, note: told }) } };
    }
    case 'payPlan': {
      const u = need(user, 'agent');
      const tier = tiersOf(s.settings).find(t => t.id === a.tier)!;
      const paid = !!pay && !pay.quote;
      const offer = offerFor(s.settings, u, tier, activeOf(s, u.id));
      // An admin can confirm a transfer days later. The month was paid for, so the checks of the day do not stop it.
      const same = tierNow(s.settings, u)?.id === tier.id;
      if (offer.kind === 'no' && !paid) fail(offer.reason);
      // The unused days get fewer at midnight, so a price from a moment ago can differ by one day.
      const oneDay = Math.ceil((u.subscription?.price ?? 0) / 30);
      if (offer.kind !== 'no' && !paid && Math.abs(a.amount - offer.due) > (offer.credit ? oneDay : 0)) fail('The price has changed. Refresh the page and try again.');
      const now = nowIso();
      const paidUntil = addMonths(same ? u.subscription!.paidUntil : now, 1);
      const reference = await charge(pay, s, u, a.amount, a.method, 'subscription', `${tier.name} plan, one month`, null);
      u.subscription = { paidUntil, tier: tier.id, price: tier.price };
      resumePaused(s.listings.filter(l => l.agentId === u.id), tier.limit);
      const day = new Date(paidUntil).toLocaleDateString('en-GB');
      notify(s, u.id, `Your ${tier.name} plan is paid until ${day}. It has room for ${tier.limit} active listings.`);
      notifyAdmins(s, 'payouts', `${u.name} paid ${money(a.amount)} for the ${tier.name} plan.`);
      return { message: `Your ${tier.name} plan is paid until ${day}. You now have room for ${tier.limit} active listings.`, reference };
    }
    // lib/manual.ts runs this one, because it runs the payer's own action.
    case 'confirmReceipt': return fail('This payment could not be confirmed here.');
    case 'rejectReceipt': {
      const admin = need(user, 'admin');
      const i = s.intents.find(x => x.reference === a.id && x.manual) ?? fail('Payment not found.');
      if (i.status !== 'Review') fail('Somebody already handled this payment.');
      const payer = s.users.find(u => u.id === i.userId) ?? fail('User not found.');
      i.status = 'Rejected';
      i.manual = { ...i.manual, reason: a.reason, by: admin.name };
      dropHold(s, i.reference);
      notify(s, payer.id, `We could not confirm your payment of ${money(i.amount)} for "${i.label}". ${a.reason}`);
      return { message: `Payment ${i.reference} rejected.`, send: { channel: 'email', to: payer.email, ...paymentEmail('rejected', { label: i.label, amount: money(i.amount), reference: i.reference, note: a.reason }) } };
    }
    case 'payoutAccount': {
      const u = need(user, 'tenant', 'agent', 'repairer');
      const changed = !!u.payee;
      u.payee = await payeeFrom(a);
      notify(s, u.id, `Your bank account for payouts is now ${accountText(u.payee)}. If you did not do this, contact us at once.`);
      return { message: `We will pay you into ${accountText(u.payee)}.`, send: changed ? { channel: 'email', to: u.email, ...accountEmail(accountText(u.payee)) } : undefined };
    }
    case 'ownerAccount': {
      const u = need(user, 'agent', 'admin');
      const l = getListing(s, a.id);
      if (u.role === 'agent' && l.agentId !== u.id) fail('Listing not found.');
      l.payee = await payeeFrom(a);
      if (u.role === 'admin' && l.agentId) notify(s, l.agentId, `Six Paths changed the owner's bank account for "${l.title}" to ${accountText(l.payee)}.`);
      return { message: `The owner's money for ${l.title} goes to ${accountText(l.payee)}.` };
    }
    case 'payOwner': {
      const admin = need(user, 'admin');
      const o = s.owed.find(x => x.id === a.id && x.kind === 'owner') ?? fail('Payout not found.');
      if (o.status !== 'Due') fail('This is already paid.');
      if (o.ready > nowIso()) fail(`You can pay this out from ${new Date(o.ready).toLocaleDateString('en-GB')}.`);
      const l = s.listings.find(x => x.id === o.listingId), lister = s.users.find(x => x.id === o.listerId);
      const to = payeeOf(l, lister) ?? fail('There is no bank account for this owner yet. Ask the lister to add it.');
      o.status = 'Paid'; o.paidAt = nowIso(); o.paidTo = `${to.name}, ${accountText(to)}`;
      s.payments.unshift({ id: uid(), reference: newReference(), userId: o.listerId ?? admin.id, listingId: o.listingId, kind: 'owner-payout', label: `Owner payout: ${o.label}`, amount: o.amount, method: 'payout', status: 'Successful', date: nowIso() });
      if (!lister) return { message: `${money(o.amount)} to ${o.paidTo} is recorded.` };
      notify(s, lister.id, `We paid ${money(o.amount)} to ${o.paidTo} for ${o.label}.`);
      return { message: `${money(o.amount)} to ${o.paidTo} is recorded.`, send: { channel: 'email', to: lister.email, ...payoutEmail(money(o.amount), o.label, o.paidTo) } };
    }
    case 'returnDeposit': {
      need(user, 'admin');
      const o = s.owed.find(x => x.id === a.id && x.kind === 'deposit') ?? fail('Deposit not found.');
      if (o.status !== 'Held') fail('This deposit is already returned.');
      if (a.back > o.amount) fail(`The deposit is ${money(o.amount)}.`);
      const kept = o.amount - a.back, client = s.users.find(x => x.id === o.userId) ?? fail('User not found.');
      if (kept && (a.reason ?? '').length < 5) fail('Give the reason for the part that you keep back.');
      o.status = 'Returned'; o.paidAt = nowIso(); o.returned = a.back; o.reason = kept ? a.reason : undefined;
      if (a.back) s.payments.unshift({ id: uid(), reference: newReference(), userId: client.id, listingId: o.listingId, kind: 'deposit-return', label: o.label, amount: a.back, method: 'payout', status: 'Successful', date: nowIso() });
      // The part for damage belongs to the owner.
      if (kept) s.owed.push({ ...o, id: uid(), deal: `${o.deal}:deposit`, kind: 'owner', label: `${o.label}: ${a.reason}`, paid: kept, amount: kept, status: 'Due', ready: nowIso(), date: nowIso(), paidAt: undefined, returned: undefined, reason: undefined });
      const told = kept ? `We returned ${money(a.back)} of your ${money(o.amount)} caution deposit. Reason: ${a.reason}` : `We returned your caution deposit of ${money(o.amount)}.`;
      notify(s, client.id, told);
      return { message: `${client.name}: ${money(a.back)} returned${kept ? `, ${money(kept)} for the owner` : ''}.`, send: { channel: 'email', to: client.email, ...depositEmail(o.label, told) } };
    }
    case 'bankAccount': {
      need(user, 'admin');
      s.settings = { ...s.settings, bank: { bank: a.bank, name: a.name, number: a.number } };
      return { message: `Customers now pay into ${a.bank}, account ending ${a.number.slice(-4)}.` };
    }
    case 'settings': {
      need(user, 'admin');
      if (a.agentShare > a.commissionTotal) fail("The agent's share cannot be more than the total commission.");
      const byId = tierIds.map(t => a.tiers.find(x => x.id === t) ?? fail('Enter a price and a limit for each plan.'));
      if (byId.some((t, i) => i && (t.price <= byId[i - 1].price || t.limit <= byId[i - 1].limit))) fail('Each plan must cost more and hold more listings than the one before it.');
      s.settings = { ...s.settings, commissionTotal: a.commissionTotal, agentShare: a.agentShare, ownerCommission: a.ownerCommission, repairFee: a.repairFee, tiers: byId };
      return { message: 'Settings saved. They apply to new deals.' };
    }
  }
}
