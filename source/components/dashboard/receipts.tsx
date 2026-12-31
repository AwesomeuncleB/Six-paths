'use client';
import { useState } from 'react';
import { FileText } from 'lucide-react';
import { PagedPanel } from './paged';
import { Modal, SmallButton, fieldClass, labelClass } from './ui';
import { money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import type { PaymentIntent, Settings } from '@/lib/types';

/** Bank transfers that wait for an admin. The receipt is only a claim: the money must be in the bank account. */
export function ReceiptsPanel({ bank }: { bank: Settings['bank'] }) {
  const [open, setOpen] = useState<{ i: PaymentIntent; payer: string } | null>(null);
  return (
    <>
      <PagedPanel kind="receipts" title="Payments to confirm" description="Bank transfers with a receipt. Look for the money in the bank account first." head={['Sent', 'Client', 'For', 'Amount', '']} empty="No payments are waiting."
        row={(i, p) => [i.manual?.sentAt ? shortDate(i.manual.sentAt) : '', <span key="n" className="font-medium">{p.people[i.userId] ?? 'Unknown'}</span>, i.label, <span key="a" className="tabular font-semibold">{money(i.amount)}</span>,
          <SmallButton key="b" onClick={() => setOpen({ i, payer: p.people[i.userId] ?? 'Unknown' })}>Check</SmallButton>]} />
      {open && <CheckPayment key={open.i.reference} i={open.i} payer={open.payer} bank={bank} onClose={() => setOpen(null)} />}
    </>
  );
}

function CheckPayment({ i, payer, bank, onClose }: { i: PaymentIntent; payer: string; bank: Settings['bank']; onClose: () => void }) {
  const { run, busy } = useAction();
  const [seen, setSeen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const src = `/api/receipts/${i.reference}`;
  return (
    <Modal open onClose={onClose} title={`${money(i.amount)} from ${payer}`} description={i.label}>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {[['Reference', i.reference], ['Name on the account that paid', i.manual?.sender ?? ''], ['Paid into', bank ? `${bank.bank}, ${bank.number}` : 'Not set'], ['Receipt sent', i.manual?.sentAt ? new Date(i.manual.sentAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }) : '']].map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
      </dl>
      {i.manual?.type === 'pdf'
        ? <a href={src} className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm font-medium text-gold-dark hover:underline"><FileText className="size-5" />Download the receipt (PDF)</a>
        // eslint-disable-next-line @next/next/no-img-element
        : <a href={src} target="_blank" rel="noreferrer" title="Open the receipt in a new tab"><img src={src} alt={`Receipt from ${payer}`} className="max-h-[45vh] w-full rounded-xl border border-border bg-muted object-contain" /></a>}
      {!rejecting ? (
        <div className="space-y-3 border-t border-border pt-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={seen} onChange={e => setSeen(e.target.checked)} className="mt-0.5 size-4 accent-gold-dark" /><span>I can see <strong>{money(i.amount)}</strong> from this person <strong>in the bank account</strong>, not only on the receipt.</span></label>
          <div className="flex flex-wrap gap-2">
            <SmallButton disabled={busy || !seen} onClick={async () => { if (await run({ type: 'confirmReceipt', id: i.reference })) onClose(); }}>Confirm payment</SmallButton>
            <SmallButton variant="outline" disabled={busy} onClick={() => setRejecting(true)}>Reject</SmallButton>
          </div>
        </div>
      ) : (
        <form className="space-y-3 border-t border-border pt-4" onSubmit={async e => { e.preventDefault(); if (await run({ type: 'rejectReceipt', id: i.reference, reason })) onClose(); }}>
          <label className={labelClass}>Reason (we send this to them)<input required minLength={5} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. The money is not in our account yet." className={fieldClass} /></label>
          <div className="flex gap-2"><SmallButton variant="danger" disabled={busy || reason.trim().length < 5}>Reject payment</SmallButton><button type="button" onClick={() => setRejecting(false)} className="rounded-lg border border-border bg-card px-3 text-sm hover:border-ink/40">Back</button></div>
        </form>
      )}
    </Modal>
  );
}

/** Where customers send transfers. Only the super admin can change it. */
export function BankPanel({ bank }: { bank: Settings['bank'] }) {
  const { run, busy } = useAction();
  const [f, setF] = useState(bank ?? { bank: '', name: '', number: '' });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="grid max-w-xl gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); const number = f.number.replace(/\s/g, ''); run({ type: 'bankAccount', bank: f.bank, name: f.name, number }, { confirm: { title: 'Is this account correct?', text: `${f.bank}\n${f.name}\n${number}\n\nEvery client sends money to this account from now on. Read the number again from your bank app.`, button: 'Yes, use this account', danger: true } }); }}>
      <label className={labelClass}>Bank<input required maxLength={60} className={fieldClass} value={f.bank} onChange={set('bank')} /></label>
      <label className={labelClass}>Account number<input required inputMode="numeric" pattern="\s*(\d\s*){10}" title="10 digits" className={`${fieldClass} tabular`} value={f.number} onChange={set('number')} /></label>
      <label className={`${labelClass} sm:col-span-2`}>Account name<input required maxLength={100} className={fieldClass} value={f.name} onChange={set('name')} /></label>
      <p className="text-sm text-muted-foreground sm:col-span-2">Check the number twice. Every customer pays into this account. {bank ? '' : 'Transfers are closed until you save it.'}</p>
      <div><SmallButton disabled={busy}>Save bank account</SmallButton></div>
    </form>
  );
}
