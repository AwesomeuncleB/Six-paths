import type { PaymentMethod } from './types';

/**
 * Payment gateway boundary. Every checkout goes through `gateway.charge`.
 * Today this is a simulation that always succeeds. To go live, implement the same interface
 * with Paystack or Flutterwave (initialize the transaction, redirect, then verify the webhook)
 * and export it here instead.
 */
export interface PaymentGateway {
  name: string;
  charge(input: { amount: number; method: PaymentMethod; email: string; description: string }): Promise<{ ok: true; reference: string } | { ok: false; error: string }>;
}

const simulated: PaymentGateway = {
  name: 'simulated',
  async charge({ amount }) {
    if (!(amount > 0)) return { ok: false, error: 'Nothing to pay.' };
    return { ok: true, reference: newReference() };
  },
};

export function newReference() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return 'SP-' + Array.from(bytes, b => chars[b % chars.length]).join('');
}

export const gateway: PaymentGateway = simulated;
