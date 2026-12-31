import type { Listing, PaymentIntent, Store } from './types';

/**
 * Listers change their own prices at any time, and no admin has to approve it. Clients are protected in another way:
 * a payment that somebody started keeps its price, leases, bookings and purchases never change, and the listing shows
 * the last price.
 */
/** Days that a client who started a payment keeps the price they saw. */
export const KEEP_DAYS = 3;
const DAY = 86400000;

export type Terms = Pick<Listing, 'price' | 'extraFee' | 'deposit'>;
export const termsOf = (l: Terms): Terms => ({ price: l.price, extraFee: l.extraFee, deposit: l.deposit });
const total = (t: Terms) => t.price + t.extraFee + t.deposit;

export const isSamePrice = (a: Terms, b: Terms) => a.price === b.price && a.extraFee === b.extraFee && a.deposit === b.deposit;
/** Is this change a rise? The fees count too, so nobody can raise the cost by moving it into a fee. */
export const isRise = (from: Terms, to: Terms) => to.price > from.price || total(to) > total(from);
/** A change of more than half is often a typing mistake, so the site asks about it. */
export const isBigChange = (from: Terms, to: Terms) => Math.abs(total(to) - total(from)) > total(from) / 2;

const priced = ['rent', 'buy', 'stay'];
export const keptUntil = (i: Pick<PaymentIntent, 'createdAt'>) => new Date(i.createdAt).getTime() + KEEP_DAYS * DAY;
/** Is the price that this payer saw still theirs? A receipt that arrives in time keeps it for good. */
export const priceKept = (i: PaymentIntent) => !!i.terms && priced.includes(i.action.type) && (!!i.terms.locked || keptUntil(i) > Date.now());

/** Puts the price that the payer agreed to on the listing while their action runs. Call the result to put today's price back. */
export function withAgreedPrice(s: Store, i: PaymentIntent) {
  const l = s.listings.find(x => x.id === i.listingId);
  if (!l || !priceKept(i)) return () => {};
  const today = termsOf(l);
  Object.assign(l, termsOf(i.terms!));
  return () => { Object.assign(l, today); };
}
