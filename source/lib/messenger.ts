/**
 * Email and SMS boundary for one-time verification codes. Every code goes through `messenger.send`.
 * Today this is a simulation: nothing is sent, and the code is shown on screen so the flow can be tested.
 * To go live, implement the same interface with an email service (Resend, SendGrid) and an SMS
 * provider (Termii, Africa's Talking, Twilio), set `simulated: false`, and export it here instead.
 */
export interface Messenger {
  /** When true the caller may show the code to the user, because nothing was really sent. */
  simulated: boolean;
  send(input: { channel: 'email' | 'sms'; to: string; text: string }): Promise<{ ok: true } | { ok: false; error: string }>;
}

const simulated: Messenger = {
  simulated: true,
  async send() {
    return { ok: true };
  },
};

export const messenger: Messenger = simulated;

export function newCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return n.toString().padStart(6, '0');
}

export async function hashCode(userId: string, code: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${userId}:${code}`));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
