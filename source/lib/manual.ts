import { canOpen, adminsFor } from './access';
import { dropHold, Quote, recordActivity, runAction, type Action, type ActionResult } from './actions';
import { money } from './catalog';
import { find, read } from './db';
import { paymentEmail, receiptEmail } from './emails';
import { newReference } from './gateway';
import { limit, limitsNamed } from './limit';
import type { Message } from './messenger';
import { agreed, complete } from './payments';
import { removeFile, savePhoto } from './photo-store';
import { keptUntil, priceKept, withAgreedPrice } from './prices';
import { loadFor } from './scope';
import { AppError, change } from './store';
import type { PaymentIntent, Store, User } from './types';

/**
 * Payments by bank transfer, checked by a person. The payer gets the bank account and a reference, sends the money, and
 * uploads the receipt. The place is then kept for them. An admin looks for the money in the bank account and confirms
 * the payment, and only then does the action run. Statuses: Pending (no receipt yet), Review, then Done, Credited or
 * Rejected. After a rejection the payer can send another receipt.
 */
const now = () => new Date().toISOString();
const facts = (i: PaymentIntent) => ({ label: i.label, amount: money(i.amount), reference: i.reference });

/** Opens a transfer. The same request again gives the same payment, so nobody ends up with many references. */
export async function startTransfer(store: Store, user: User, action: Action, quote: Quote): Promise<ActionResult> {
  if (!store.settings.bank) throw new AppError('Payments are not open yet. Contact us to pay.');
  const amount = Math.round(quote.amount * 100) / 100, key = JSON.stringify(action);
  const reference = await change(w => w.load(find('intents', { user_id: user.id, status: 'Pending' })), s => {
    const open = s.intents.filter(i => i.manual);
    const same = open.find(i => i.amount === amount && keptUntil(i) > Date.now() && JSON.stringify(i.action) === key);
    if (same) return same.reference;
    if (open.length >= 20) throw new AppError('You have too many unfinished payments. Finish one of them first.');
    const fresh = newReference();
    s.intents.push({ reference: fresh, transaction: '', userId: user.id, action, amount, label: quote.label, listingId: quote.listingId, terms: agreed(store, quote.listingId), status: 'Pending', manual: {}, createdAt: now() });
    return fresh;
  });
  return { message: 'Opening the payment page.', reference, checkoutUrl: `/payments/${reference}` };
}

export type Receipt = { bytes: Uint8Array; type: 'jpg' | 'pdf'; sender: string };

/** Saves a receipt, keeps the place for the payer and tells the admins. Returns the emails to send. */
export async function sendReceipt(payer: User, reference: string, r: Receipt): Promise<Message[]> {
  const [[found]] = await read(find('intents', { id: reference, user_id: payer.id }));
  if (!found?.manual) throw new AppError('Payment not found.');
  // The first letter keeps receipts out of the public photo address, which takes only plain photo IDs.
  const file = `r${crypto.randomUUID().replaceAll('-', '')}`;
  const count = `receipt:${payer.id}`;
  await savePhoto(file, r.bytes);
  try {
    const { old, mail } = await change(async w => {
      await w.load(find('intents', { id: reference }), limitsNamed(count));
      await loadFor(w, payer.id, found.action);
    }, async s => {
      const i = s.intents.find(x => x.reference === reference)!;
      if (i.status === 'Done' || i.status === 'Credited') throw new AppError('We already confirmed this payment.');
      limit(s, count, 20);
      const before = i.manual?.receipt;
      i.manual = { receipt: file, type: r.type, sender: r.sender, sentAt: now() };
      i.status = 'Review';
      dropHold(s, reference);
      // Keep the place only when it is still free. If it is not, the money goes to the wallet when an admin confirms it.
      if (i.terms && priceKept(i)) i.terms.locked = true;
      const copy = structuredClone(s);
      withAgreedPrice(copy, i);
      const free = await runAction(copy, payer.id, i.action, { quote: true, reference }).then(() => false, e => e instanceof Quote && Math.abs(e.amount - i.amount) < 0.01);
      const l = s.listings.find(x => x.id === i.listingId);
      if (free && l && ['rent', 'buy', 'stay'].includes(i.action.type)) {
        l.holds = [...(l.holds ?? []), { ref: reference, userId: payer.id, ...(i.action.type === 'stay' ? { from: i.action.checkIn, to: i.action.checkOut, rooms: l.category === 'hotel' ? i.action.count : 1 } : {}) }];
      }
      const admins = adminsFor(s, 'payouts').filter(a => a.status === 'Active');
      admins.forEach(a => s.notices.push({ id: crypto.randomUUID().slice(0, 12), userId: a.id, text: `${payer.name} sent a receipt of ${money(i.amount)} for "${i.label}". Check the bank account, then confirm it under Payments.`, date: now(), read: false }));
      return { old: before, mail: admins.slice(0, 5).map(a => ({ channel: 'email' as const, to: a.email, ...receiptEmail(payer.name, facts(i)) })) };
    });
    if (old) await removeFile(old).catch(e => console.error('Old receipt was not deleted', e));
    return mail;
  } catch (e) {
    await removeFile(file).catch(() => {});
    throw e;
  }
}

/** An admin saw the money in the bank account. Runs the payer's action once. */
export async function confirmReceipt(adminId: string, reference: string): Promise<ActionResult> {
  const [[found]] = await read(find('intents', { id: reference }));
  if (!found?.manual) throw new AppError('Payment not found.');
  return change(async w => {
    await w.load(find('intents', { id: reference }));
    await loadFor(w, found.userId, found.action);
  }, async s => {
    const admin = s.users.find(u => u.id === adminId);
    if (!admin || !canOpen(admin, 'payouts')) throw new AppError('You do not have access to this. Ask the super admin.');
    const i = s.intents.find(x => x.reference === reference)!;
    if (i.status !== 'Review') throw new AppError('Somebody already handled this payment.');
    await complete(s, i, 'transfer');
    dropHold(s, reference);
    const done = s.intents.find(x => x.reference === reference)!, payer = s.users.find(u => u.id === done.userId)!;
    done.manual = { ...done.manual, by: admin.name };
    const credited = done.status === 'Credited';
    recordActivity(s, admin, `Confirmed payment ${reference}: ${money(done.amount)} from ${payer.name} for ${done.label}.`);
    return {
      message: credited ? `Confirmed. It could not be completed, so ${money(done.amount)} is in ${payer.name}'s wallet.` : `Payment of ${money(done.amount)} confirmed.`,
      send: { channel: 'email' as const, to: payer.email, ...paymentEmail(credited ? 'credited' : 'confirmed', { ...facts(done), note: done.message }) },
    };
  });
}
