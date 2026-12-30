/**
 * Email and SMS boundary. Every message goes through `send`. The emails themselves are in lib/emails.ts.
 * Email goes out through Resend when RESEND_API_KEY and EMAIL_FROM are set. Until then, and for SMS,
 * nothing is sent. To send SMS, add a provider (Termii, Africa's Talking) in the same way.
 */
type Channel = 'email' | 'sms';
export type Message = { channel: Channel; to: string; subject: string; text: string; html?: string };
const email = () => (process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? { key: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM } : null);

export const messenger = {
  /** When true nothing is really sent, so account verification shows the code on screen. A password reset code must never be shown. */
  simulated: (channel: Channel) => channel === 'sms' || !email(),
  async send({ channel, to, subject, text, html }: Message): Promise<{ ok: true } | { ok: false; error: string }> {
    const cfg = email();
    if (channel === 'sms' || !cfg) return { ok: true };
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: cfg.from, to: [to], subject, text, html }),
    }).catch(() => null);
    if (r?.ok) return { ok: true };
    console.error('Email was not sent', r?.status);
    return { ok: false, error: 'We could not send the email. Please try again.' };
  },
};

export function newCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return n.toString().padStart(6, '0');
}

export async function hashCode(userId: string, code: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${userId}:${code}`));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
