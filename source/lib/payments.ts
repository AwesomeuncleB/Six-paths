import { Quote, runAction, type Action, type ActionResult } from './actions';
import { adminsFor } from './access';
import { money } from './catalog';
import { checkoutStatus, newReference, payMode, startCheckout } from './gateway';
import { find, read } from './db';
import { termsOf, withAgreedPrice } from './prices';
import { loadFor } from './scope';
import { AppError, change, Work } from './store';
import { startTransfer } from './manual';
import type { PaymentIntent, PaymentMethod, Store } from './types';

/** The price on the listing now, to keep with a payment. */
export const agreed = (s: Store, listingId: string | null) => { const l = s.listings.find(x => x.id === listingId); return l && termsOf(l); };

/** Does this action need Monnify, or can it run at once? */
export const needsCheckout = (a: Action): a is Action & { method: 'card' | 'transfer' | 'ussd' } => 'method' in a && a.method !== 'wallet' && payMode() !== 'test';

/**
 * Checks the action, then opens a payment on Monnify for its exact amount. Nothing changes until the money
 * is confirmed: the action is kept with the payment and runs in `confirmPayment`.
 */
export async function startPayment(userId: string | null, action: Action & { method: 'card' | 'transfer' | 'ussd' }, origin: string): Promise<ActionResult> {
  if (payMode() === 'closed') throw new AppError('Payments are not open yet. Contact us to pay.');
  const work = new Work();
  await loadFor(work, userId, action);
  const { store } = work;
  const quote = await runAction(store, userId, action, { quote: true }).then(() => null, e => { if (e instanceof Quote) return e; throw e; });
  const user = store.users.find(u => u.id === userId);
  if (quote && user && payMode() === 'manual') return startTransfer(store, user, action, quote);
  if (!quote || !user) throw new AppError('This payment could not start. Please try again.');
  const reference = newReference();
  const amount = Math.round(quote.amount * 100) / 100;
  const checkout = await startCheckout({ reference, amount, label: quote.label, name: user.name, email: user.email, method: action.method, returnUrl: `${origin}/payments/${reference}` })
    .catch(e => { console.error('Checkout did not start', e); throw new AppError('We could not reach the payment page. You have not paid. Please try again.'); });
  await change(async () => {}, s => { s.intents.push({ reference, transaction: checkout.transaction, userId: user.id, action, amount, label: quote.label, listingId: quote.listingId, terms: agreed(store, quote.listingId), status: 'Pending', createdAt: new Date().toISOString() }); });
  return { message: 'Opening the payment page.', reference, checkoutUrl: checkout.url };
}

export type PaymentState = { status: 'paid' | 'credited' | 'waiting' | 'part' | 'failed'; message: string; amount: number; label: string };
const finished = (i: PaymentIntent): PaymentState => ({ status: i.status === 'Credited' ? 'credited' : 'paid', message: i.message ?? '', amount: i.amount, label: i.label });

/** Runs the action of a payment whose money is in. When the action is no longer possible, the money goes to the payer's wallet. */
export async function complete(s: Store, i: PaymentIntent, method: PaymentMethod, extra = 0) {
  const { reference } = i;
  const note = (who: string, text: string) => s.notices.push({ id: crypto.randomUUID().slice(0, 12), userId: who, text, date: new Date().toISOString(), read: false });
  // Run on a copy, so an action that fails part of the way changes nothing.
  const copy = structuredClone(s);
  try {
    const back = withAgreedPrice(copy, i);
    const done = await runAction(copy, i.userId, i.action, { reference, amount: i.amount, method });
    back();
    Object.assign(s, copy);
    Object.assign(s.intents.find(x => x.reference === reference)!, { status: 'Done', message: done.message });
  } catch (e) {
    if (!(e instanceof AppError)) throw e;
    // For example, somebody else rented the space first. The money is real, so it goes to the payer's wallet.
    const payer = s.users.find(u => u.id === i.userId)!;
    payer.wallet += i.amount;
    s.payments.unshift({ id: crypto.randomUUID().slice(0, 12), reference, userId: payer.id, listingId: i.listingId, category: s.listings.find(l => l.id === i.listingId)?.category, kind: 'wallet-topup', label: `Returned to wallet: ${i.label}`, amount: Math.round(i.amount), method, status: 'Successful', date: new Date().toISOString() });
    Object.assign(i, { status: 'Credited', message: `${e.message} We added ${money(i.amount)} to your wallet.` });
    note(payer.id, i.message!);
    adminsFor(s, 'payouts').forEach(a => note(a.id, `${payer.name} paid ${money(i.amount)} for "${i.label}", but it could not be completed. The money is in their wallet.`));
  }
  if (extra) {
    s.users.find(u => u.id === i.userId)!.wallet += extra;
    note(i.userId, `You paid ${money(extra)} more than the price. We added it to your wallet.`);
  }
}

/**
 * Asks Monnify about a payment and, when the money is in, runs its action once. Both the return page and the
 * webhook call this, in any order and any number of times. Pass userId to limit it to that person's payments.
 */
export async function confirmPayment(reference: string, userId?: string): Promise<PaymentState | null> {
  const intent = (await read(find('intents', { id: reference, user_id: userId })))[0][0];
  if (!intent || intent.manual) return null;
  if (intent.status !== 'Pending') return finished(intent);
  const base = { amount: intent.amount, label: intent.label };
  const result = await checkoutStatus(intent.transaction);
  if (result.reference !== reference || !result.naira) throw new Error(`Monnify replied about a different payment: ${reference}`);
  if (result.status === 'PARTIALLY_PAID') return { ...base, status: 'part', message: `We received ${money(result.paid)} of ${money(intent.amount)}. Contact us with your reference to finish this payment.` };
  if (result.status === 'PENDING') return { ...base, status: 'waiting', message: 'We are waiting for your bank. A transfer can take a few minutes.' };
  if (result.status !== 'PAID' && result.status !== 'OVERPAID') return { ...base, status: 'failed', message: 'This payment did not go through. You can try again.' };
  if (result.paid + 0.01 < intent.amount) throw new Error(`Monnify marked ${reference} as paid, but the amount is short.`);

  return change(async w => {
    await w.load(find('intents', { id: reference }));
    await loadFor(w, intent.userId, intent.action);
  }, async s => {
    const i = s.intents.find(x => x.reference === reference);
    if (!i) throw new Error(`Payment ${reference} was lost before it could finish`);
    // The other caller was first.
    if (i.status !== 'Pending') return finished(i);
    await complete(s, i, result.method ?? ('method' in i.action ? i.action.method : 'card'), result.extra);
    return finished(s.intents.find(x => x.reference === reference)!);
  });
}
