'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Check, CheckCircle2, CircleAlert, Clock, Copy, FileUp, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { money, shortDate } from '@/lib/catalog';
import { shrinkPhoto } from '@/lib/shrink-photo';
import type { PaymentIntent, Settings } from '@/lib/types';

type Payment = { reference: string; amount: number; label: string; status: PaymentIntent['status']; message: string; reason: string; sentAt: string | null; kept: { until: string; over: boolean } | null };

function Row({ label, value, copy }: { label: string; value: string; copy?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-2 last:border-0">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="flex items-center gap-1 text-right font-semibold">
        <span className="tabular break-words">{value}</span>
        {copy && <button type="button" onClick={() => navigator.clipboard.writeText(copy).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => {})} aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`} className="focus-ring grid size-11 shrink-0 cursor-pointer place-items-center rounded-input text-gold-dark hover:text-text">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button>}
      </dd>
    </div>
  );
}

const states = {
  Review: { icon: Clock, tone: 'text-gold-dark', title: 'We are checking your payment', text: 'We will look for the money in our bank account. We email you when we confirm it. If you paid for a property or a stay, we keep it for you until then.' },
  Done: { icon: CheckCircle2, tone: 'text-success', title: 'Payment confirmed', text: '' },
  Credited: { icon: Wallet, tone: 'text-gold-dark', title: 'Your money is in your wallet', text: '' },
};

/** The steps of a bank transfer: the account to pay, the receipt to send, and then the answer. */
export function TransferPayment({ payment: p, bank, name }: { payment: Payment; bank: Settings['bank'] | null; name: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [sender, setSender] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const state = p.status === 'Review' || p.status === 'Done' || p.status === 'Credited' ? states[p.status] : null;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return setError('Add your receipt first.');
    setBusy(true); setError('');
    try {
      const body = new FormData();
      const pdf = file.type === 'application/pdf';
      if (pdf && file.size > 1_500_000) throw new Error('This PDF is too large. Use one under 1.5 MB, or a screenshot.');
      body.set('file', pdf ? file : await shrinkPhoto(file));
      body.set('sender', sender);
      const r = await fetch(`/api/receipts/${p.reference}`, { method: 'POST', body });
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error || 'We could not send your receipt. Please try again.');
      router.refresh();
    } catch (x) { setError(x instanceof Error ? x.message : 'We could not send your receipt. Please try again.'); setBusy(false); }
  }

  const summary = <dl className="rounded-card border border-line bg-surface px-4 py-1"><Row label="For" value={p.label} /><Row label="Amount" value={money(p.amount)} copy={state ? undefined : String(p.amount)} /><Row label="Reference" value={p.reference} copy={state ? undefined : p.reference} /></dl>;

  if (state) return (
    <div className="page-width flex min-h-[60vh] flex-col items-center justify-center py-(--section-space) text-center">
      <state.icon aria-hidden className={`size-12 ${state.tone}`} strokeWidth={1.5} />
      <h1 className="mt-4 text-2xl font-semibold lg:text-3xl">{state.title}</h1>
      <p className="mt-2 max-w-md">{p.message || state.text}</p>
      {p.status === 'Review' && p.sentAt && <p className="mt-1 text-sm text-text-muted">Receipt sent on {shortDate(p.sentAt)}.</p>}
      <div className="mt-6 w-full max-w-md text-left">{summary}</div>
      <Button asChild className="mt-6"><Link href="/dashboard">Open my dashboard</Link></Button>
    </div>
  );

  return (
    <div className="page-width py-(--section-space)">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-semibold lg:text-3xl">Pay by bank transfer</h1>
        <p className="mt-2">Send the money, then upload your receipt. We confirm the payment when we see it in our account.</p>
        {p.status === 'Rejected' && <div role="alert" className="mt-4 flex gap-2 rounded-card border border-error-line bg-error-soft p-4 text-sm text-error"><CircleAlert aria-hidden className="size-5 shrink-0" strokeWidth={1.5} /><span><strong className="block font-semibold">We could not confirm this payment</strong>{p.reason} You can send another receipt below.</span></div>}
        <div className="mt-6">{summary}</div>
        {p.kept && (p.kept.over
          ? <p className="mt-3 rounded-card border border-warning-line bg-warning-soft p-3 text-sm text-warning">We kept this price until {shortDate(p.kept.until)}. If you have not paid, go back to the listing and start again. If you have paid, send your receipt here.</p>
          : <p className="mt-3 text-sm text-text-muted">This price is yours if you send your receipt by {shortDate(p.kept.until)}, even if the price changes. The property is kept for you only after you send the receipt.</p>)}

        <h2 className="mt-8 text-xl font-semibold">1. Send the money</h2>
        {bank ? <dl className="mt-3 rounded-card border border-line bg-surface px-4 py-1"><Row label="Bank" value={bank.bank} /><Row label="Account name" value={bank.name} /><Row label="Account number" value={bank.number} copy={bank.number} /></dl> : <p className="mt-3 rounded-card bg-cream-2 p-4">Our bank account is not set. Contact us to pay.</p>}
        <p className="mt-3 text-sm text-text-muted">Send the exact amount. Put the reference in the description of the transfer. We never ask you to pay into another account.</p>

        <h2 className="mt-8 text-xl font-semibold">2. Upload your receipt</h2>
        <form onSubmit={send} className="mt-3 space-y-4">
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-card border border-dashed border-line-input bg-surface p-4 text-center hover:border-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark">
            <FileUp aria-hidden className="size-6 text-gold-dark" strokeWidth={1.5} />
            <span className="max-w-full truncate font-semibold">{file ? file.name : 'Choose a photo, screenshot or PDF'}</span>
            <span className="text-sm text-text-muted">{file ? 'Choose another file' : 'It must show the amount, the date and the account.'}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={e => { setFile(e.target.files?.[0] ?? null); setError(''); }} />
          </label>
          <label className="block text-sm font-semibold">Name on the account that paid<input required minLength={2} maxLength={100} value={sender} onChange={e => setSender(e.target.value)} className="focus-ring mt-1 h-11 w-full rounded-input border border-line-input bg-surface px-3 text-base font-normal" /></label>
          {error && <p role="alert" className="flex gap-2 rounded-card border border-error-line bg-error-soft p-3 text-sm text-error"><CircleAlert aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />{error}</p>}
          <Button type="submit" className="w-full" loading={busy} disabled={!bank}>Send receipt</Button>
        </form>
      </div>
    </div>
  );
}
