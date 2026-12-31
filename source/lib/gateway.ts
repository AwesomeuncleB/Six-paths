import { hasDatabase } from './db';
import { demoData } from './demo';
import type { PaymentMethod } from './types';

/**
 * Card, transfer and USSD payments through Monnify. The payer pays on Monnify's page, so card details never
 * reach this site. Set MONNIFY_API_KEY, MONNIFY_SECRET_KEY and MONNIFY_CONTRACT_CODE to turn it on, and
 * MONNIFY_ENV=live for real money. lib/payments.ts starts and confirms each payment.
 *
 * manual: real money by bank transfer. The payer sends a receipt and an admin confirms it (lib/manual.ts). This is
 *   what a hosted site uses until Monnify is live. live: real money through Monnify. closed: real payments were asked
 *   for, but the site is not safe to take money yet.
 * On a local copy or a test site only (lib/demo.ts): test, where every payment succeeds and no money moves, and
 *   sandbox, which is Monnify's test system.
 */
export type PayMode = 'test' | 'sandbox' | 'manual' | 'live' | 'closed';

function config() {
  const { MONNIFY_API_KEY: key, MONNIFY_SECRET_KEY: secret, MONNIFY_CONTRACT_CODE: contract, MONNIFY_BASE_URL } = process.env;
  const live = process.env.MONNIFY_ENV === 'live';
  return key && secret && contract ? { key, secret, contract, live, base: live ? 'https://api.monnify.com' : MONNIFY_BASE_URL || 'https://sandbox.monnify.com' } : null;
}

export function payMode(): PayMode {
  const cfg = config();
  if (demoData()) return cfg ? 'sandbox' : 'test';
  // Live was asked for, so missing keys must not fall back to something else.
  if (process.env.MONNIFY_ENV === 'live' && !cfg) return 'closed';
  if (process.env.AUTH_SECRET && hasDatabase()) return cfg?.live ? 'live' : 'manual';
  console.error('Payments are closed: set AUTH_SECRET and connect a database before you take real money.');
  return 'closed';
}

export function newReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'SP-' + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => chars[b % chars.length]).join('');
}

let token: { value: string; until: number } | null = null;

async function call<T>(path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<T> {
  const r = await fetch(config()!.base + path, { ...init, cache: 'no-store', signal: AbortSignal.timeout(20_000) });
  const data = (await r.json().catch(() => null)) as { requestSuccessful?: boolean; responseMessage?: string; responseBody?: T } | null;
  if (r.status === 401) token = null;
  if (!r.ok || !data?.requestSuccessful || !data.responseBody) throw new Error(`Monnify ${r.status}: ${data?.responseMessage ?? 'no reply'}`);
  return data.responseBody;
}

async function authorization() {
  const { key, secret } = config()!;
  if (!token || token.until < Date.now()) {
    const t = await call<{ accessToken: string; expiresIn: number }>('/api/v1/auth/login', { method: 'POST', headers: { Authorization: `Basic ${btoa(`${key}:${secret}`)}` } });
    token = { value: t.accessToken, until: Date.now() + (t.expiresIn - 60) * 1000 };
  }
  return { Authorization: `Bearer ${token.value}`, 'Content-Type': 'application/json' };
}

/** Creates a payment and returns the address of Monnify's page. It stays open for 40 minutes. */
export async function startCheckout(p: { reference: string; amount: number; label: string; name: string; email: string; method: PaymentMethod; returnUrl: string }) {
  // USSD has no list of its own here: the page then shows every method that the Monnify account allows.
  const methods = p.method === 'card' ? ['CARD'] : p.method === 'transfer' ? ['ACCOUNT_TRANSFER'] : undefined;
  const r = await call<{ transactionReference: string; checkoutUrl: string }>('/api/v1/merchant/transactions/init-transaction', {
    method: 'POST',
    headers: await authorization(),
    body: JSON.stringify({
      amount: p.amount, currencyCode: 'NGN', contractCode: config()!.contract, paymentReference: p.reference, paymentDescription: p.label,
      customerName: p.name, customerEmail: p.email, redirectUrl: p.returnUrl, paymentMethods: methods,
    }),
  });
  return { transaction: r.transactionReference, url: r.checkoutUrl };
}

/** Asks Monnify what happened to a payment. This is the only proof of payment that the site accepts. */
export async function checkoutStatus(transaction: string) {
  const r = await call<{ paymentReference: string; paymentStatus: string; amountPaid: string | number; totalPayable?: string | number; paymentMethod?: string; currency?: string; currencyCode?: string }>(
    `/api/v2/transactions/${encodeURIComponent(transaction)}`, { headers: await authorization() });
  const method: PaymentMethod | null = r.paymentMethod === 'CARD' ? 'card' : r.paymentMethod === 'ACCOUNT_TRANSFER' ? 'transfer' : r.paymentMethod === 'USSD' ? 'ussd' : null;
  const paid = Number(r.amountPaid) || 0;
  return {
    reference: r.paymentReference, status: r.paymentStatus, paid, method, naira: (r.currency ?? r.currencyCode ?? 'NGN') === 'NGN',
    extra: r.paymentStatus === 'OVERPAID' && r.totalPayable ? Math.max(0, paid - Number(r.totalPayable)) : 0,
  };
}

/** Live notifications carry an HMAC-SHA512 of the body, made with the secret key. The sandbox does not sign. */
export async function validSignature(body: ArrayBuffer, signature: string | null) {
  const cfg = config();
  if (!cfg) return false;
  if (!cfg.live) return true;
  const hex = signature?.trim() ?? '';
  if (!/^[0-9a-f]{128}$/i.test(hex)) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(cfg.secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['verify']);
  return crypto.subtle.verify('HMAC', key, Uint8Array.from(hex.match(/../g)!, h => parseInt(h, 16)), body);
}
