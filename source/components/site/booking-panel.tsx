'use client';
import Link from 'next/link';
import { listingPath } from '@/lib/urls';
import { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Info, LayoutGrid, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
    <label className={`flex cursor-pointer items-start gap-3 rounded-card border p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark ${checked ? 'border-text bg-cream ring-1 ring-text' : 'border-line hover:border-line-input'}`}>
      <input type="radio" className="mt-0.5 size-5 shrink-0 accent-ink outline-none" checked={checked} onChange={onChange} />
      <span><span className="block font-semibold">{title}</span><span className="text-sm text-text-muted">{detail}</span></span>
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
  const field = 'focus-ring mt-1 h-11 w-full rounded-input border border-line-input bg-surface px-3 text-base font-normal';
  const cta = { rent: `Rent this ${l.category === 'shop' ? 'shop' : l.category === 'office' ? 'office' : 'home'}`, sale: salePlan === 'outright' ? 'Buy now' : 'Pay deposit', shortlet: 'Book stay', hotel: hotelMode === 'reserve' ? 'Reserve room' : 'Book room' }[flow];

  const frame = 'rounded-photo border border-line bg-surface p-4 text-text shadow-float sm:p-6';
  const price = (
    <p className="tabular text-2xl font-semibold">{money(l.price)}<span className="ml-1 text-base font-normal text-text-muted">{c.unit}</span></p>
  );
  const dashLink = <Button asChild className="mt-6 w-full"><Link href="/dashboard"><LayoutGrid strokeWidth={1.5} />Open my dashboard</Link></Button>;

  // The client who rents or bought it: show what they have, not a checkout. While the payment window is open, keep it there so the receipt stays.
  if (mine?.kind === 'lease' && !open) {
    const total = Math.max(1, daysBetween(mine.start, mine.end));
    const left = Math.max(0, daysBetween(new Date().toISOString(), mine.end));
    return (
      <div className={frame}>
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4" />You rent this listing</p>
        <p className="tabular mt-2 text-4xl font-semibold">{left}<span className="ml-2 text-base font-normal text-text-muted">days left</span></p>
        <div className="mt-4 h-2 overflow-hidden rounded-chip bg-cream-2"><div className="h-full rounded-chip bg-gold" style={{ width: `${Math.min(100, ((total - left) / total) * 100)}%` }} /></div>
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-text-muted">Lease started</dt><dd>{shortDate(mine.start)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-text-muted">Lease ends</dt><dd className="font-semibold">{shortDate(mine.end)}</dd></div>
          {mine.next && <div className="flex justify-between gap-3"><dt className="flex items-center gap-2 text-text-muted"><CalendarClock className="size-4" />Next payment</dt><dd className="text-right"><span className="tabular font-semibold">{money(mine.next.amount)}</span><span className="block text-sm text-text-muted">in {Math.max(0, daysBetween(new Date().toISOString(), mine.next.due))} days</span></dd></div>}
        </dl>
        {dashLink}
      </div>
    );
  }
  if (mine?.kind === 'purchase' && !open) {
    return (
      <div className={frame}>
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4" />{mine.status === 'Completed' ? 'You own this property' : 'Your purchase'}</p>
        <p className="tabular mt-2 text-3xl font-semibold">{money(mine.paid)}<span className="ml-2 text-base font-normal text-text-muted">of {money(mine.total)} paid</span></p>
        <div className="mt-4 h-2 overflow-hidden rounded-chip bg-cream-2"><div className="h-full rounded-chip bg-gold" style={{ width: `${Math.min(100, (mine.paid / mine.total) * 100)}%` }} /></div>
        {dashLink}
      </div>
    );
  }

  // Let, sold or reserved by someone else: off the market, nothing to pay.
  if (!available && !open) {
    return (
      <div className={frame}>
        {price}
        <p className="mt-4 flex gap-3 rounded-card bg-cream-2 p-4 text-sm"><Lock className="mt-0.5 size-4 shrink-0" /><span><strong className="block font-semibold">Off the market</strong>This listing is {l.status.toLowerCase()}. Send a question on this page. We will tell you when it is free again.</span></p>
      </div>
    );
  }

  return (
    <div className={frame}>
      {price}
      {flow === 'rent' && l.extraFee > 0 && <p className="text-sm text-text-muted">Plus {money(l.extraFee)} service charge each year</p>}

      <div className="mt-4 space-y-2">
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
              <label className="text-sm">Check-in<input type="date" min={dayStr(0)} value={checkIn} onChange={e => { setCheckIn(e.target.value); if (e.target.value >= checkOut) setCheckOut(new Date(new Date(e.target.value).getTime() + DAY).toISOString().slice(0, 10)); }} className={field} /></label>
              <label className="text-sm">Check-out<input type="date" min={checkIn} value={checkOut} onChange={e => setCheckOut(e.target.value)} className={field} /></label>
            </div>
            <label className="block text-sm">{flow === 'hotel' ? 'Rooms' : 'Guests'}
              <select value={count} onChange={e => setCount(Number(e.target.value))} className={field}>
                {Array.from({ length: flow === 'hotel' ? Math.min(5, l.rooms ?? 1) : l.maxGuests || 4 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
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

      <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
        {quote.lines.map(x => <div key={x.label} className="flex justify-between gap-3"><dt className="text-text-muted">{x.label}</dt><dd className="tabular">{money(x.amount)}</dd></div>)}
        <div className="flex justify-between gap-3 pt-1 text-base font-semibold"><dt>Due now</dt><dd className="tabular">{money(quote.dueNow)}</dd></div>
      </dl>

      {!viewer ? (
        <Button asChild className="mt-6 w-full"><Link href={`/signin?next=${listingPath(l)}`}>Sign in to {cta.toLowerCase()}</Link></Button>
      ) : !canPay ? (
        <p className="mt-4 flex gap-2 rounded-card bg-cream-2 p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0" />Payments are made from a client account. You are signed in as {viewer.role === 'admin' ? 'an admin' : `a ${viewer.role}`}.</p>
      ) : !viewer.verified && (flow === 'rent' || flow === 'sale') ? (
        <Button asChild className="mt-6 w-full"><Link href="/dashboard?tab=verify"><ShieldCheck strokeWidth={1.5} />Verify your account to {flow === 'rent' ? 'rent' : 'buy'}</Link></Button>
      ) : (
        <Button disabled={(flow === 'shortlet' || flow === 'hotel') && nights < 1} onClick={() => setOpen(true)} className="mt-6 w-full">{cta}</Button>
      )}
      <p className="mt-3 text-center text-sm text-text-muted">{quote.summary}</p>

      {canPay && (
        <PayDialog
          open={open} onClose={() => setOpen(false)} title={cta} lines={quote.lines} dueNow={quote.dueNow} summary={l.title} wallet={viewer!.wallet}
          onPay={method =>
            flow === 'rent' ? run({ type: 'rent', listingId: l.id, plan: rentPlan, method, expect: quote.dueNow }, { quiet: true })
              : flow === 'sale' ? run({ type: 'buy', listingId: l.id, plan: salePlan, method, expect: quote.dueNow }, { quiet: true })
                : run({ type: 'stay', listingId: l.id, checkIn, checkOut, count, mode: hotelMode, method, expect: quote.dueNow }, { quiet: true })}
        />
      )}
    </div>
  );
}
