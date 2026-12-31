import { company } from './company';
import { adminUrl } from './hosts';
import { siteUrl } from './seo';
import type { User } from './types';
import { checkDefs, requiredChecks } from './verification';

/** Every email that Six Paths sends. Each one has a plain text copy, for people whose email app does not show designs. */
export type Email = { subject: string; text: string; html: string };

type Content = {
  subject: string;
  /** The grey line that an inbox shows after the subject. */
  preview: string;
  title: string;
  body: string[];
  code?: string;
  steps?: { title: string; items: string[] };
  /** `base` is for the admin address, which can differ from the site. */
  button?: { label: string; path: string; base?: string };
  note?: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const p = (s: string, style = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1a1712;${style}">${esc(s)}</p>`;

/** Email apps ignore style sheets and flexible layouts, so this uses tables and inline styles. The colours match app/tokens.css. */
function build({ subject, preview, title, body, code, steps, button, note }: Content): Email {
  const url = button && `${button.base ?? siteUrl}${button.path}`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f8f5ee;font-family:Inter,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f5ee"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e9e2d2;border-radius:16px">
<tr><td style="padding:24px 24px 20px;border-bottom:1px solid #e9e2d2"><a href="${siteUrl}" style="font-size:20px;font-weight:600;color:#0c0b09;text-decoration:none"><img src="${siteUrl}/email-logo.png" width="154" height="28" alt="${company.name}" style="display:block;border:0"></a></td></tr>
<tr><td style="padding:32px 24px 16px">
<h1 style="margin:0 0 16px;font-size:24px;line-height:32px;font-weight:600;color:#1a1712">${esc(title)}</h1>
${body.map(x => p(x)).join('\n')}
${code ? `<p style="margin:8px 0 24px;padding:16px;background:#f1ece0;border-radius:8px;text-align:center;font-size:32px;line-height:40px;font-weight:600;letter-spacing:8px;color:#1a1712">${code}</p>` : ''}
${steps ? `${p(steps.title, 'font-weight:600;margin-bottom:8px')}<ol style="margin:0 0 24px;padding-left:24px;font-size:16px;line-height:28px;color:#1a1712">${steps.items.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
${button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr><td style="background:#d4a63e;border-radius:8px"><a href="${url}" style="display:inline-block;padding:12px 24px;font-size:16px;line-height:20px;font-weight:600;color:#0c0b09;text-decoration:none">${esc(button.label)}</a></td></tr></table>` : ''}
${note ? p(note, 'font-size:14px;line-height:21px;color:#6f675a') : ''}
</td></tr></table>
<p style="margin:16px 0 0;font-size:13px;line-height:20px;color:#6f675a">${esc(company.legalName)}<br>${esc(company.tagline)}</p>
</td></tr></table></body></html>`;
  const text = [title, ...body, code, steps && [steps.title, ...steps.items.map((x, i) => `${i + 1}. ${x}`)].join('\n'), button && `${button.label}: ${url}`, note, company.legalName].filter(Boolean).join('\n\n');
  return { subject, text, html };
}

const minutes = 'It works for 10 minutes.';

export const verifyEmail = (code: string) => build({
  subject: `${code} is your Six Paths code`, preview: minutes, title: 'Confirm your email', body: [`Enter this code on the Verification page. ${minutes}`], code,
  note: 'If you did not ask for this code, ignore this email.',
});

export const resetEmail = (code: string) => build({
  subject: 'Reset your Six Paths password', preview: `Your code is inside. ${minutes}`, title: 'Reset your password', body: [`Enter this code to set a new password. ${minutes}`], code,
  note: 'If you did not ask for this, ignore this email. Your password has not changed.',
});

export const adminCodeEmail = (code: string) => build({
  subject: 'Your Six Paths admin code', preview: `Your sign-in code is inside. ${minutes}`, title: 'Admin sign-in', body: [`Enter this code to finish signing in. ${minutes}`], code,
  note: 'If you did not sign in, somebody knows your password. Reset it now.',
});

export const inviteEmail = (name: string, access: string[]) => build({
  subject: 'You are now on the Six Paths team', preview: 'Set your password to start.', title: 'You are now an admin', body: [`${name}, the super admin added you to the Six Paths team. You can open: ${access.join(', ')}.`],
  steps: { title: 'How to start', items: ['Open the page below and enter this email address.', 'Enter the code that we send you.', 'Choose a password.'] },
  button: { label: 'Set my password', path: '/forgot-password', base: adminUrl() },
  note: 'If you did not expect this, ignore this email.',
});

export const accountEmail = (account: string) => build({
  subject: 'Your payout account changed', preview: 'Check that you did this.', title: 'Your payout account changed', body: [`We now pay you into ${account}.`, 'If you did not make this change, reset your password and contact us at once.'],
  button: { label: 'Contact us', path: '/contact' },
});
export const payoutEmail = (amount: string, label: string, to: string) => build({
  subject: `We sent ${amount}`, preview: label, title: `We sent ${amount}`, body: [`This is for ${label}.`, `Paid to: ${to}`, 'Your bank can take a short time to show it.'], button: { label: 'Open my dashboard', path: '/dashboard' },
});
export const depositEmail = (label: string, text: string) => build({
  subject: 'Your caution deposit', preview: label, title: 'Your caution deposit', body: [text], button: { label: 'Open my dashboard', path: '/dashboard' }, note: 'If you do not agree, contact us.',
});

type Paid = { label: string; amount: string; reference: string; note?: string };
export const paymentEmail = (kind: 'confirmed' | 'credited' | 'rejected', { label, amount, reference, note = '' }: Paid) => build({
  confirmed: { subject: 'We confirmed your payment', preview: `${amount} received.`, title: 'Payment confirmed', body: [`We received ${amount} for "${label}".`, note, `Reference: ${reference}`], button: { label: 'Open my dashboard', path: '/dashboard' } },
  credited: { subject: 'Your payment is in your wallet', preview: `${amount} received.`, title: 'Your money is in your wallet', body: [`We received ${amount} for "${label}".`, note, `Reference: ${reference}`], button: { label: 'Open my dashboard', path: '/dashboard' } },
  rejected: { subject: 'We could not confirm your payment', preview: 'See the reason and what to do.', title: 'We could not confirm your payment', body: [`This is about ${amount} for "${label}".`, `Reason: ${note}`, `Reference: ${reference}`, 'If you paid, open the payment and send the correct receipt.'], button: { label: 'Open this payment', path: `/payments/${reference}` } },
}[kind]);
export const receiptEmail = (who: string, { label, amount, reference }: Paid) => build({
  subject: `Payment to check: ${amount}`, preview: `${who} sent a receipt.`, title: 'A payment is waiting for you', body: [`${who} sent a receipt of ${amount} for "${label}".`, `Reference: ${reference}`, 'Look for the money in the bank account before you confirm it.'],
  button: { label: 'Check the payment', path: `/signin?next=${encodeURIComponent('/dashboard?tab=payouts')}`, base: adminUrl() },
});

export const planEndsEmail = (plan: string, until: string, owner: boolean) => build({
  subject: `Your ${plan} plan ends soon`, preview: 'Renew it to keep your places.', title: `Your ${plan} plan ends on ${new Date(until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`,
  body: owner
    ? ['Renew it for another month to keep all your listings on the site. If you do not renew, you move to the Free plan. It has room for one active listing, and we turn off the others until you pay for a plan.', 'Current tenants and bookings stay as they are.']
    : ['Renew it for another month to keep the full commission. If you do not renew, you go back to commission, and Six Paths keeps its share of each deal. All your listings stay on the site.'],
  button: { label: 'Renew my plan', path: `/signin?next=${encodeURIComponent('/dashboard?tab=plan')}` },
});

/** The admin's own note stays inside the dashboard. The person gets the reason only. */
export const statusEmail = (kind: 'approved' | 'open' | 'suspended', reason = '') => build({
  approved: { subject: 'Your Six Paths account is approved', preview: 'You can start now.', title: 'Your account is approved', body: ['You can now use your Six Paths dashboard.'], button: { label: 'Open my dashboard', path: '/dashboard' } },
  open: { subject: 'Your Six Paths account is open again', preview: 'You can sign in now.', title: 'Your account is open again', body: ['You can sign in and use your account as before.'], button: { label: 'Sign in', path: '/signin' } },
  suspended: { subject: 'Your Six Paths account is suspended', preview: 'You cannot sign in for now.', title: 'Your account is suspended', body: [`Reason: ${reason}.`, 'You cannot sign in for now, and any listings you have are hidden. If you think this is a mistake, contact us.'], button: { label: 'Contact us', path: '/contact' } },
}[kind]);

export function welcomeEmail(u: Pick<User, 'name' | 'role' | 'lister'>) {
  // The name comes from a public form. Use it only when it looks like a name, so nobody can send adverts through this email.
  const first = u.name.trim().split(/\s+/)[0];
  const hello = /^[\p{L}'’-]{2,20}$/u.test(first) ? `, ${first}` : '';
  const kind = u.role === 'agent' && u.lister === 'owner' ? 'owner' : u.role;
  const [intro, last] = {
    tenant: ['You can now save listings and book shortlets and hotels. To rent or buy, verify your account first.', 'Choose a property and pay in the way that suits you.'],
    agent: ['You can now add listings and follow your enquiries and commission in one place.', 'Add your first listing. We check it before it goes live.'],
    owner: ['You can now list your home, shop, office or land with Six Paths.', 'Add your first listing. We check it before it goes live.'],
    repairer: ['Thank you for joining. We will check your account before you can take jobs.', 'Accept jobs from your dashboard after we approve you.'],
    admin: ['', ''],
  }[kind];
  return build({
    subject: 'Welcome to Six Paths', preview: 'Your account is ready. Here is what to do next.', title: `Welcome${hello}`, body: [intro],
    steps: { title: 'What to do next', items: [...requiredChecks(u).map(c => ({
      email: 'Confirm your email.', phone: 'Confirm your phone number.', id: 'Add your government-issued ID.', address: 'Add your address.',
      company: 'Add your agency or company details.', authority: 'Add your written authority to market the property.', ownership: 'Add your proof of ownership.',
    })[c] ?? checkDefs[c].label), last] },
    button: { label: 'Verify my account', path: `/signin?next=${encodeURIComponent('/dashboard?tab=verify')}` },
    note: 'If you did not create this account, use "Forgot password" on the sign-in page to take control of it.',
  });
}
