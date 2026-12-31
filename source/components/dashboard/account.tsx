'use client';
import { useState } from 'react';
import { Landmark } from 'lucide-react';
import { SmallButton, fieldClass, labelClass } from './ui';
import { shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import type { Payee } from '@/lib/types';

/** A bank account that Six Paths pays into: the person's own, or the property owner's when `listing` is set. */
export function AccountPanel({ payee, listing, title, text }: { payee?: Payee; listing?: { id: string }; title: string; text: string }) {
  const { run, busy } = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ bank: '', name: '', number: '' });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const number = f.number.replace(/\s/g, ''), to = { bank: f.bank, name: f.name, number };
    const confirm = { title: 'Is this account correct?', text: `${f.bank}\n${f.name}\n${number}\n\nWe send money to this account. Money that goes to a wrong account can be lost.`, button: 'Yes, use this account' };
    if (await run(listing ? { type: 'ownerAccount', id: listing.id, ...to } : { type: 'payoutAccount', ...to }, { confirm })) { setOpen(false); setF({ bank: '', name: '', number: '' }); }
  }

  return (
    <div className="border-t border-border pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Landmark className="size-4 text-gold-dark" />{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">{text}</p>
      {payee && <p className="mt-2 text-sm"><strong>{payee.name}</strong>, {payee.bank}, ending <span className="tabular">{payee.last4}</span><span className="block text-xs text-muted-foreground">Added {shortDate(payee.changedAt)}</span></p>}
      {!open ? <div className="mt-2"><SmallButton variant={payee ? 'outline' : 'gold'} onClick={() => setOpen(true)}>{payee ? 'Change account' : 'Add account'}</SmallButton></div> : (
        <form onSubmit={save} className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>Bank<input required maxLength={60} className={fieldClass} value={f.bank} onChange={set('bank')} /></label>
          <label className={labelClass}>Account number<input required inputMode="numeric" autoComplete="off" pattern="\s*(\d\s*){10}" title="10 digits" className={`${fieldClass} tabular`} value={f.number} onChange={set('number')} /></label>
          <label className={`${labelClass} sm:col-span-2`}>Name on the account<input required minLength={2} maxLength={100} className={fieldClass} value={f.name} onChange={set('name')} /></label>
          <div className="flex gap-2 sm:col-span-2"><SmallButton disabled={busy}>Save account</SmallButton><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border bg-card px-3 text-sm hover:border-ink/40">Cancel</button></div>
        </form>
      )}
    </div>
  );
}
