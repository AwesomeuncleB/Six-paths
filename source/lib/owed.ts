import { planNow, listerShare } from './plans';
import type { Listing, Owed, Payee, Settings, Store, User } from './types';

/**
 * Clients pay Six Paths. This file works out what part of each payment belongs to the property owner:
 *
 * - The commission for the whole deal comes out of the first payment, and out of the next ones when the first is too
 *   small. So the money for the agent's commission is always there. The rest of the payment is the owner's, fees too.
 * - A caution deposit stays with Six Paths. It goes back to the client at the end, or in part to the owner for damage.
 * - Rent and sales are ready to pay out at once. A stay is ready one day after check-in, so a guest who finds a problem
 *   still has their money with us.
 *
 * Nothing is recorded for a property of Six Paths itself: one with no lister and no owner's account.
 */
const DAY = 86400000;
const id = () => crypto.randomUUID().slice(0, 12);

/** The part of a deal that does not go to the owner, in percent. An owner who lists their own property pays only the share of Six Paths. */
export const ownerPays = (s: Settings, lister: Pick<User, 'lister' | 'subscription'> | null | undefined) =>
  lister?.lister === 'owner' ? (planNow(lister) === 'monthly' ? 0 : Math.min(s.ownerCommission ?? 2, 50)) : s.commissionTotal;

export const stayReady = (checkIn: string) => new Date(new Date(checkIn).getTime() + DAY).toISOString();

type Money = {
  deal: string; userId: string; reference: string; label: string;
  /** Everything the client paid now, with the deposit. */
  paid: number;
  /** The value of the whole deal, on its first payment only. */
  value?: number;
  ready?: string;
  deposit?: number; depositUntil?: string;
};

/** Records what one payment leaves for the owner, and the deposit that we keep for the client. */
export function owe(s: Store, l: Listing, m: Money) {
  if (!l.agentId && !l.payee) return;
  const lister = s.users.find(u => u.id === l.agentId), now = new Date().toISOString();
  const before = s.owed.filter(o => o.kind === 'owner' && o.deal === m.deal);
  const left = m.value !== undefined ? Math.round((m.value * ownerPays(s.settings, lister)) / 100) : before.length ? Math.min(...before.map(o => o.commissionLeft)) : 0;
  const deposit = Math.round(m.deposit ?? 0), paid = Math.round(m.paid) - deposit;
  const commission = Math.min(left, paid), amount = paid - commission;
  const base = { listingId: l.id, listerId: l.agentId, userId: m.userId, deal: m.deal, reference: m.reference, date: now };
  // A row with nothing to pay out still tells the next payment how much commission is left.
  s.owed.push({ ...base, id: id(), kind: 'owner', label: m.label, paid, commission, commissionLeft: left - commission, amount, status: amount ? 'Due' : 'Paid', ready: m.ready ?? now });
  if (deposit) s.owed.push({ ...base, id: id(), kind: 'deposit', label: `Caution deposit, ${l.title}`, paid: deposit, commission: 0, commissionLeft: 0, amount: deposit, status: 'Held', ready: m.depositUntil ?? now });
}

/** The account that gets the owner's money: the one on the listing, or the lister's own when they are the owner. */
export const payeeOf = (l: Pick<Listing, 'payee'> | undefined, lister: Pick<User, 'lister' | 'payee'> | null | undefined): Payee | null =>
  l?.payee ?? (lister?.lister === 'owner' ? lister.payee ?? null : null);

/** What a person may see of an account: never the full number. */
export const maskPayee = (p: Payee | undefined): Payee | undefined => p && { bank: p.bank, name: p.name, last4: p.last4, changedAt: p.changedAt };
export const accountText = (p: Payee) => `${p.bank}, account ending ${p.last4}`;
/** A new account number is a common sign of fraud, so an admin gets a warning for this many days. */
export const NEW_ACCOUNT_DAYS = 7;
export const isNewAccount = (p: Pick<Payee, 'changedAt'>) => Date.now() - new Date(p.changedAt).getTime() < NEW_ACCOUNT_DAYS * DAY;
export type { Owed };
