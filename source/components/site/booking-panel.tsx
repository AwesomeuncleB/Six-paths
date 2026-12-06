'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Info, LayoutGrid, Lock, ShieldCheck } from 'lucide-react';
import { PayDialog } from './pay-dialog';
import { DAY, categoryOf, daysBetween, flowOf, money, shortDate, rentPlans, rentQuote, salePlans, saleQuote, stayQuote } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import type { Listing, RentPlan, Role, SalePlan } from '@/lib/types';

type Viewer = { role: Role; wallet: number; verified: boolean } | null;
export type Mine =
  | { kind: 'lease'; start: string; end: string; next: { label: string; amount: number; due: string } | null }
  | { kind: 'purchase'; status: 'Completed' | 'In progress'; paid: number; total: number }
  | null;

const dayStr = (offset: number) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

function Option({ checked, onChange, title, detail }: { checked: boolean; onChange: () => void; title: string; detail: string }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors ${checked ? 'border-gold bg-accent ring-1 ring-gold' : 'border-border hover:border-ink/30'}`}>
      <input type="radio" className="mt-1 accent-[#c9952f]" checked={checked} onChange={onChange} />
      <span><span className="block font-medium">{title}</span><span className="text-muted-foreground">{detail}</span></span>
    </label>
  );
}

export function BookingPanel({ listing: l, viewer, mine = null }: { listing: Listing; viewer: Viewer; mine?: Mine }) {
  const flow = flowOf(l);
  const c = categoryOf(l.category);
  const { run } = useAction();
  const [open, setOpen] = useState(false);
  const [rentPlan, setRentPlan] = useState<RentPlan>('annual');
  const [salePlan, setSalePlan] = useState<SalePlan>('outright');
  const [checkIn, setCheckIn] = useState(() => dayStr(1));
  const [checkOut, setCheckOut] = useState(() => dayStr(3));
  const [count, setCount] = useState(flow === 'hotel' ? 1 : Math.min(2, l.maxGuests || 2));
  const [hotelMode, setHotelMode] = useState<'full' | 'reserve'>('full');
  const nights = Math.max(0, Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / DAY));

  const quote = useMemo(() => {
    if (flow === 'rent') return rentQuote(l, rentPlan);
    if (flow === 'sale') return saleQuote(l, salePlan);
    return stayQuote(l, nights || 1, count, hotelMode);
  }, [flow, l, rentPlan, salePlan, nights, count, hotelMode]);

  const available = l.status === 'Available';
  const canPay = viewer?.role === 'tenant';
  const field = 'mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';
  const cta = { rent: `Rent this ${l.category === 'shop' ? 'shop' : l.category === 'office' ? 'office' : 'home'}`, sale: salePlan === 'outright' ? 'Buy now' : 'Pay deposit', shortlet: 'Book stay', hotel: hotelMode === 'reserve' ? 'Reserve room' : 'Book room' }[flow];

  const frame = 'gold-frame rounded-3xl bg-card p-6 shadow-[0_30px_70px_-40px_rgba(12,11,9,0.55)]';
  const price = (
    <p className="font-display tabular mt-1 text-4xl">{money(l.price)}<span className="ml-1 text-base font-normal text-muted-foreground">{c.unit}</span></p>
  );
  const dashLink = <Link href="/dashboard" className="btn-gold mt-5 flex h-11 items-center justify-center gap-2 rounded-lg text-sm"><LayoutGrid className="size-4" />Open my dashboard</Link>;

  // The client who rents or bought it: show what they have, not a checkout.
  if (mine?.kind === 'lease') {
    const total = Math.max(1, daysBetween(mine.start, mine.end));
    const left = Math.max(0, daysBetween(new Date().toISOString(), mine.end));
    return (
      <div className={frame}>
        <p className="eyebrow flex items-center gap-2 text-gold-dark"><CheckCircle2 className="size-4" />Rent paid · your space</p>
        <p className="font-display tabular mt-2 text-5xl">{left}<span className="ml-2 text-base font-normal text-muted-foreground">days left</span></p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="gold-bg h-full rounded-full" style={{ width: `${Math.min(100, ((total - left) / total) * 100)}%` }} /></div>
        <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Lease started</dt><dd>{shortDate(mine.start)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Lease ends</dt><dd className="font-medium">{shortDate(mine.end)}</dd></div>
          {mine.next && <div className="flex justify-between gap-3"><dt className="flex items-center gap-2 text-muted-foreground"><CalendarClock className="size-4" />Next payment</dt><dd className="text-right"><span className="tabular font-medium">{money(mine.next.amount)}</span><span className="block text-xs text-muted-foreground">in {Math.max(0, daysBetween(new Date().toISOString(), mine.next.due))} days</span></dd></div>}
        </dl>
        {dashLink}
      </div>
    );
  }
  if (mine?.kind === 'purchase') {
    return (
      <div className={frame}>
        <p className="eyebrow flex items-center gap-2 text-gold-dark"><CheckCircle2 className="size-4" />{mine.status === 'Completed' ? 'You own this property' : 'Your purchase'}</p>
        <p className="font-display tabular mt-2 text-4xl">{money(mine.paid)}<span className="ml-2 text-base font-normal text-muted-foreground">of {money(mine.total)} paid</span></p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="gold-bg h-full rounded-full" style={{ width: `${Math.min(100, (mine.paid / mine.total) * 100)}%` }} /></div>
        {dashLink}
      </div>
    );
  }

  // Let, sold or reserved by someone else: off the market, nothing to pay.
  if (!available) {
    return (
      <div className={frame}>
        <p className="eyebrow text-gold-dark">{flow === 'sale' ? 'Price' : flow === 'rent' ? 'Rent' : 'Rate'}</p>
        {price}
        <p className="mt-5 flex gap-3 rounded-lg bg-muted p-4 text-sm"><Lock className="mt-0.5 size-4 shrink-0" /><span><strong className="block">Off the market</strong>This space is {l.status.toLowerCase()}. Send an enquiry below and we will tell you when it is free again.</span></p>
      </div>
    );
  }

  return (
    <div className={frame}>
      <p className="eyebrow text-gold-dark">{flow === 'sale' ? 'Price' : flow === 'rent' ? 'Rent' : 'Rate'}</p>
      {price}
      {flow === 'rent' && l.extraFee > 0 && <p className="text-sm text-muted-foreground">+ {money(l.extraFee)} service charge / year</p>}

      <div className="mt-5 space-y-2">
        {flow === 'rent' && rentPlans.map(p => (
          <Option key={p.id} checked={rentPlan === p.id} onChange={() => setRentPlan(p.id)} title={p.label} detail={p.parts === 1 ? `${money(l.price)} once` : `${p.parts} × ${money(l.price / p.parts)}, no interest`} />
        ))}
        {flow === 'sale' && salePlans.map(p => {
          const q = saleQuote(l, p.id);
          return <Option key={p.id} checked={salePlan === p.id} onChange={() => setSalePlan(p.id)} title={p.label} detail={p.months ? `${p.depositPct}% now, then ${money(q.monthly)}/month` : `${money(l.price)} once`} />;
        })}
        {(flow === 'shortlet' || flow === 'hotel') && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-medium text-muted-foreground">Check-in<input type="date" min={dayStr(0)} value={checkIn} onChange={e => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(new Date(new Date(e.target.value).getTime() + DAY).toISOString().slice(0, 10)); }} className={`${field} text-foreground`} /></label>
              <label className="text-xs font-medium text-muted-foreground">Check-out<input type="date" min={checkIn} value={checkOut} onChange={e => setCheckOut(e.target.value)} className={`${field} text-foreground`} /></label>
            </div>
            <label className="block text-xs font-medium text-muted-foreground">{flow === 'hotel' ? 'Rooms' : 'Guests'}
              <select value={count} onChange={e => setCount(Number(e.target.value))} className={`${field} text-foreground`}>
                {Array.from({ length: flow === 'hotel' ? 5 : l.maxGuests || 4 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            {flow === 'hotel' && (
              <div className="space-y-2 pt-1">
                <Option checked={hotelMode === 'full'} onChange={() => setHotelMode('full')} title="Pay in full now" detail="Nothing to pay at the hotel" />
                <Option checked={hotelMode === 'reserve'} onChange={() => setHotelMode('reserve')} title="Reserve with one night" detail="Pay the balance at check-in" />
              </div>
            )}
          </>
        )}
      </div>

      <dl className="mt-5 space-y-1.5 border-t border-border pt-4 text-sm">
        {quote.lines.map(x => <div key={x.label} className="flex justify-between gap-3"><dt className="text-muted-foreground">{x.label}</dt><dd className="tabular">{money(x.amount)}</dd></div>)}
        <div className="flex justify-between gap-3 pt-1 text-base font-semibold"><dt>Due now</dt><dd className="tabular">{money(quote.dueNow)}</dd></div>
      </dl>

      {!viewer ? (
        <Link href={`/signin?next=/properties/${l.id}`} className="btn-gold mt-5 flex h-11 items-center justify-center rounded-lg text-sm">Sign in to {cta.toLowerCase()}</Link>
      ) : !canPay ? (
        <p className="mt-5 flex gap-2 rounded-lg bg-muted p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0" />Payments are made from a client account. You are signed in as {viewer.role === 'admin' ? 'an admin' : `a ${viewer.role}`}.</p>
      ) : !viewer.verified && (flow === 'rent' || flow === 'sale') ? (
        <Link href="/dashboard?tab=verify" className="btn-gold mt-5 flex h-11 items-center justify-center gap-2 rounded-lg text-sm"><ShieldCheck className="size-4" />Verify your account to {flow === 'rent' ? 'rent' : 'buy'}</Link>
      ) : (
        <button disabled={(flow === 'shortlet' || flow === 'hotel') && nights < 1} onClick={() => setOpen(true)} className="btn-gold mt-5 h-11 w-full rounded-lg text-sm disabled:opacity-50">{cta}</button>
      )}
      <p className="mt-3 text-center text-xs text-muted-foreground">{quote.summary}</p>

      {canPay && (
        <PayDialog
          open={open} onClose={() => setOpen(false)} title={cta} lines={quote.lines} dueNow={quote.dueNow} summary={l.title} wallet={viewer!.wallet}
          onPay={method =>
            flow === 'rent' ? run({ type: 'rent', listingId: l.id, plan: rentPlan, method }, { quiet: true })
              : flow === 'sale' ? run({ type: 'buy', listingId: l.id, plan: salePlan, method }, { quiet: true })
                : run({ type: 'stay', listingId: l.id, checkIn, checkOut, count, mode: hotelMode, method }, { quiet: true })}
        />
      )}
    </div>
  );
}
