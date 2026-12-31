'use client';
import { useState } from 'react';
import { Tag } from 'lucide-react';
import { SmallButton, fieldClass, labelClass } from './ui';
import { categoryOf, flowOf, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { isBigChange, isRise, KEEP_DAYS, termsOf } from '@/lib/prices';
import type { Listing } from '@/lib/types';

/** Changes the price of a listing. It asks before it saves. */
export function PricePanel({ listing: l, admin = false }: { listing: Listing; admin?: boolean }) {
  const { run, busy } = useAction();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(termsOf(l));
  const flow = flowOf(l), live = l.status !== 'Pending approval';
  const same = f.price === l.price && f.extraFee === l.extraFee && f.deposit === l.deposit;
  const fields = [
    { k: 'price' as const, label: `Price (₦) ${categoryOf(l.category).unit}`, show: true },
    { k: 'extraFee' as const, label: flow === 'shortlet' ? 'Cleaning fee (₦)' : 'Service charge / year (₦)', show: flow === 'rent' || flow === 'shortlet' },
    { k: 'deposit' as const, label: 'Caution deposit (₦)', show: flow === 'rent' || flow === 'shortlet' },
  ].filter(x => x.show);
  const lines = fields.filter(x => f[x.k] !== l[x.k]).map(x => `${x.label.replace(' (₦)', '')}: ${money(l[x.k])} to ${money(f[x.k])}`);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const text = [lines.join('\n'), live && `The new price shows on the site at once. A client who started to pay in the last ${KEEP_DAYS} days keeps the old price.`, isBigChange(l, f) && 'This is a very large change. Check that you typed the correct number.'].filter(Boolean).join('\n\n');
    if (await run({ type: 'listingPrice', id: l.id, ...f }, { confirm: { title: isRise(l, f) ? 'Raise this price?' : 'Lower this price?', text, button: 'Change price', danger: isBigChange(l, f) } })) setOpen(false);
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      {!open ? <SmallButton variant="outline" onClick={() => { setF(termsOf(l)); setOpen(true); }}><Tag className="size-3.5" />Change price</SmallButton> : (
        <form onSubmit={save} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">{fields.map(x => <label key={x.k} className={labelClass}>{x.label}<input required={x.k === 'price'} type="number" min={x.k === 'price' ? 1 : 0} step="any" className={`${fieldClass} tabular`} value={f[x.k] || ''} placeholder="0" onChange={e => setF({ ...f, [x.k]: Number(e.target.value) })} /></label>)}</div>
          {live && <p className="text-xs text-muted-foreground">Clients see the last price for 90 days after a change.</p>}
          <div className="flex gap-2"><SmallButton disabled={busy || same || !f.price}>Change price</SmallButton><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border bg-card px-3 text-sm hover:border-ink/40">Cancel</button></div>
        </form>
      )}
      {!!l.priceLog?.length && <p className="mt-2 text-xs text-muted-foreground">Before: {l.priceLog.slice(0, 3).map(p => `${money(p.price)} until ${shortDate(p.at)}${admin ? ` (changed by ${p.by})` : ''}`).join(', ')}.</p>}
    </div>
  );
}
