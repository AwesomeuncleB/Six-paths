'use client';
import Link from 'next/link';
import { listingPath } from '@/lib/urls';
import { useState } from 'react';
import { AlertTriangle, CalendarClock, CalendarDays, CreditCard, Home, LayoutGrid, Plus, Receipt, ShieldCheck, Wallet, Wrench } from 'lucide-react';
import { VerificationPanel, VerifyBanner } from './verify';
import { verificationProgress } from '@/lib/verification';
import { WaitingPayments, Modal, Panel, Shell, SmallButton, Stat, Table, fieldClass, labelClass, useTab, type NavItem } from './ui';
import { coverOf } from '@/lib/listing-photos';
import { StatusPill } from '@/components/site/listing-card';
import { PayDialog } from '@/components/site/pay-dialog';
import { Photo } from '@/components/site/photo';
import { DAY, daysBetween, money, rentPlans, rentQuote, shortDate, type QuoteLine } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import type { ActionResult } from '@/lib/actions';
import type { TenantView } from '@/lib/views';
import type { Bill, PaymentMethod, RentPlan } from '@/lib/types';

type Due = { key: string; label: string; place: string; amount: number; due: string; pay: (m: PaymentMethod) => ReturnType<ReturnType<typeof useAction>['run']> };
type Checkout = { title: string; lines: QuoteLine[]; dueNow: number; summary?: string; allowWallet?: boolean; pay: (m: PaymentMethod) => Promise<ActionResult | null> };

export function TenantDashboard({ view }: { view: TenantView }) {
  const { run, busy } = useAction();
  const now = new Date().toISOString();
  const listing = (id: string | null) => view.listings.find(l => l.id === id);
  const lease = view.leases.find(l => l.status === 'Active');
  const home = lease ? listing(lease.listingId) : undefined;
  const daysLeft = lease ? daysBetween(now, lease.end) : 0;
  const leaseDays = lease ? daysBetween(lease.start, lease.end) : 1;

  // A bill only counts as due within 30 days of its date. Later rent instalments wait quietly with a countdown.
  const soon = new Date(new Date(now).getTime() + 30 * DAY).toISOString();
  const billDue = (b: Bill) => ({ key: b.id, label: b.label, place: listing(b.listingId)?.title ?? '', amount: b.amount, due: b.dueDate, pay: (m: PaymentMethod) => run({ type: 'payBill', billId: b.id, method: m }, { quiet: true }) });
  const upcoming: Due[] = view.bills.filter(b => b.status === 'Due' && b.dueDate > soon).map(billDue).sort((a, b) => a.due.localeCompare(b.due));
  const nextRent = home ? upcoming.find(d => view.bills.some(b => b.id === d.key && b.listingId === home.id)) : undefined;
  const dues: Due[] = [
    ...view.bills.filter(b => b.status === 'Due' && b.dueDate <= soon).map(b => ({ key: b.id, label: b.label, place: listing(b.listingId)?.title ?? '', amount: b.amount, due: b.dueDate, pay: (m: PaymentMethod) => run({ type: 'payBill', billId: b.id, method: m }, { quiet: true }) })),
    ...view.purchases.flatMap(p => p.schedule.filter(s => s.status === 'Due').map(s => ({ key: s.id, label: `${s.label} instalment`, place: listing(p.listingId)?.title ?? '', amount: s.amount, due: s.due, pay: (m: PaymentMethod) => run({ type: 'payInstallment', purchaseId: p.id, itemId: s.id, method: m }, { quiet: true }) }))),
    ...view.bookings.filter(b => b.paid < b.total && b.status !== 'Cancelled').map(b => ({ key: b.id, label: 'Hotel balance', place: listing(b.listingId)?.title ?? '', amount: b.total - b.paid, due: b.checkIn, pay: (m: PaymentMethod) => run({ type: 'payBookingBalance', bookingId: b.id, method: m }, { quiet: true }) })),
  ].sort((a, b) => a.due.localeCompare(b.due));
  const outstanding = dues.reduce((s, d) => s + d.amount, 0);
  const openRepairs = view.repairs.filter(r => !['Confirmed'].includes(r.status));

  const items: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'payments', label: 'Payments & wallet', icon: CreditCard, badge: dues.length },
    { id: 'repairs', label: 'Repairs', icon: Wrench, badge: view.repairs.filter(r => r.status === 'Completed').length },
    { id: 'stays', label: 'Bookings & purchases', icon: CalendarDays },
    { id: 'verify', label: 'Verification', icon: ShieldCheck, badge: verificationProgress(view.user).total - verificationProgress(view.user).done },
  ];
  const [tab, setTab] = useTab(items);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [topUp, setTopUp] = useState(false);
  const [renewPlan, setRenewPlan] = useState<RentPlan>('annual');
  const [renewOpen, setRenewOpen] = useState(false);
  const [report, setReport] = useState(false);

  const payDue = (d: Due) => setCheckout({ title: `Pay: ${d.label}`, lines: [{ label: d.place ? `${d.label} · ${d.place}` : d.label, amount: d.amount }], dueNow: d.amount, pay: d.pay });
  const renewQuote = home && lease ? rentQuote({ ...home, price: lease.annualRent }, renewPlan, true) : null;

  const noticeTone = daysLeft <= 30 ? 'bg-red-50 border-red-200 text-red-900' : 'bg-amber-50 border-amber-200 text-amber-900';
  const firstName = view.user.name.split(' ')[0];

  return (
    <Shell user={view.user} notices={view.notices} items={items} tab={tab} setTab={setTab}
      title={tab === 'overview' ? `Welcome, ${firstName}` : items.find(i => i.id === tab)!.label}
      subtitle={home ? home.address : 'Your Six Paths account'}
      actions={<SmallButton onClick={() => setTopUp(true)}><Plus className="size-3.5" />Fund wallet</SmallButton>}>

      {tab === 'overview' && <>
        <VerifyBanner user={view.user} onOpen={() => setTab('verify')} />
        <WaitingPayments list={view.waiting} />
        {lease && daysLeft <= 90 && (
          <div className={`flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${noticeTone}`}>
            <AlertTriangle className="size-5 shrink-0" />
            <p className="flex-1 text-sm"><strong>Rent expiry notice:</strong> your lease at {home?.address} ends on {shortDate(lease.end)}, in <strong>{daysLeft} days</strong>. Renew now to keep your home.</p>
            <SmallButton variant="dark" onClick={() => setRenewOpen(true)}>Renew rent</SmallButton>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat tone="dark" icon={Wallet} label="Account balance" value={money(view.user.wallet)} hint={<button onClick={() => setTopUp(true)} className="font-medium text-gold-light hover:underline">Fund wallet</button>} />
          <Stat tone={lease && daysLeft <= 90 ? 'warn' : 'plain'} icon={CalendarClock} label="Rent expires" value={lease ? `${daysLeft} days` : 'None'} hint={lease ? shortDate(lease.end) : 'No active lease'} />
          <Stat icon={Receipt} label="Outstanding" value={money(outstanding)} hint={`${dues.length} payment${dues.length === 1 ? '' : 's'} due`} />
          <Stat icon={Wrench} label="Open repairs" value={openRepairs.length} hint={openRepairs.length ? `${openRepairs.filter(r => r.status === 'Completed').length} waiting for your confirmation` : 'Nothing pending'} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <Panel title="Property occupied" action={lease && <SmallButton variant="outline" onClick={() => setRenewOpen(true)}>Renew</SmallButton>}>
            {lease && home ? (
              <div className="flex flex-col gap-5 sm:flex-row">
                <Photo src={coverOf(home)?.src} className="h-36 w-full rounded-xl object-cover sm:w-48" />
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <Link href={listingPath(home)} className="font-semibold hover:underline">{home.title}</Link>
                    <p className="text-sm text-muted-foreground">{home.address}, {home.city}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div><dt className="text-muted-foreground">Yearly rent</dt><dd className="tabular font-medium">{money(lease.annualRent)}</dd></div>
                    <div><dt className="text-muted-foreground">Payment plan</dt><dd className="font-medium">{rentPlans.find(p => p.id === lease.plan)?.label}</dd></div>
                    <div><dt className="text-muted-foreground">Lease start</dt><dd>{shortDate(lease.start)}</dd></div>
                    <div><dt className="text-muted-foreground">Lease end</dt><dd>{shortDate(lease.end)}</dd></div>
                    {nextRent && <div className="col-span-2"><dt className="text-muted-foreground">Next rent payment</dt><dd><span className="tabular font-medium">{money(nextRent.amount)}</span> in {daysBetween(now, nextRent.due)} days <span className="text-muted-foreground">({shortDate(nextRent.due)})</span></dd></div>}
                  </dl>
                  <div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="gold-bg h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, ((leaseDays - daysLeft) / leaseDays) * 100))}%` }} /></div>
                    <p className="mt-1 text-xs text-muted-foreground">{Math.max(0, daysLeft)} of {leaseDays} days left</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center">
                <Home className="mx-auto size-8 text-gold-dark" />
                <p className="mt-2 font-medium">You are not renting with Six Paths yet</p>
                <p className="text-sm text-muted-foreground">Find a home, shop or office and pay in the way that suits you.</p>
                <Link href="/rent" className="btn-gold mt-4 inline-flex h-9 items-center rounded-lg px-4 text-sm">Browse rentals</Link>
              </div>
            )}
          </Panel>

          <Panel title="Payments due" description={dues.length ? `${money(outstanding)} in total` : undefined}>
            {dues.length ? (
              <ul className="-my-2 divide-y divide-border">
                {dues.slice(0, 5).map(d => (
                  <li key={d.key} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{d.label}</p>
                      <p className="truncate text-xs text-muted-foreground">{d.place} · due {shortDate(d.due)}</p>
                    </div>
                    <span className="tabular text-sm font-semibold">{money(d.amount)}</span>
                    <SmallButton onClick={() => payDue(d)}>Pay</SmallButton>
                  </li>
                ))}
              </ul>
            ) : <p className="py-6 text-center text-sm text-muted-foreground">Nothing due. You are all paid up.</p>}
          </Panel>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Repairs" action={lease && <SmallButton variant="outline" onClick={() => setReport(true)}><Plus className="size-3.5" />Report</SmallButton>}>
            <RepairList repairs={view.repairs.slice(0, 4)} view={view} onConfirm={id => run({ type: 'confirmRepair', id }, { confirm: { title: 'Is the repair finished?', text: 'Confirm only when the work is done well. The repairer is paid after this.', button: 'Yes, it is finished' } })} busy={busy} />
          </Panel>
          <Panel title="Recent payments" action={<button onClick={() => setTab('payments')} className="text-sm font-medium text-gold-dark hover:underline">See all</button>}>
            <ul className="-my-2 divide-y divide-border">
              {view.payments.slice(0, 5).map(p => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><span className="block truncate">{p.label}</span><span className="text-xs text-muted-foreground">{shortDate(p.date)} · {p.reference}</span></span>
                  <span className="tabular whitespace-nowrap font-medium">{money(p.amount)}</span>
                </li>
              ))}
              {!view.payments.length && <li className="py-6 text-center text-sm text-muted-foreground">No payments yet.</li>}
            </ul>
          </Panel>
        </div>
      </>}

      {tab === 'payments' && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat tone="dark" icon={Wallet} label="Wallet balance" value={money(view.user.wallet)} hint="Use it for rent, bills and bookings" />
          <Stat icon={Receipt} label="Outstanding" value={money(outstanding)} />
          <Stat icon={CreditCard} label="Paid to date" value={money(view.paid)} />
        </div>
        <Panel title="Due now and upcoming">
          <Table head={['Item', 'Property', 'Due', 'Amount', '']} empty="Nothing due."
            rows={[
              ...dues.map(d => [d.label, <span key="p" className="text-muted-foreground">{d.place}</span>, shortDate(d.due), <span key="a" className="tabular font-medium">{money(d.amount)}</span>, <SmallButton key="b" onClick={() => payDue(d)}>Pay</SmallButton>]),
              ...upcoming.map(d => [d.label, <span key="p" className="text-muted-foreground">{d.place}</span>, <span key="d">{shortDate(d.due)}<span className="block text-xs text-muted-foreground">in {daysBetween(now, d.due)} days</span></span>, <span key="a" className="tabular font-medium">{money(d.amount)}</span>, <SmallButton key="b" variant="outline" onClick={() => payDue(d)}>Pay early</SmallButton>]),
            ]} />
        </Panel>
        <Panel title="Payment history" description="Every payment with its reference, for your records.">
          <Table head={['Date', 'Description', 'Method', 'Reference', 'Amount', 'Status']} empty="No payments yet."
            rows={view.payments.map(p => [shortDate(p.date), p.label, <span key="m" className="capitalize">{p.method === 'ussd' ? 'USSD' : p.method}</span>, <span key="r" className="font-mono text-xs">{p.reference}</span>, <span key="a" className="tabular font-medium">{money(p.amount)}</span>, <StatusPill key="s" status={p.status} />])} />
        </Panel>
      </>}

      {tab === 'repairs' && (
        <Panel title="Repair requests" description="Report a problem and follow it until it is fixed." action={lease ? <SmallButton onClick={() => setReport(true)}><Plus className="size-3.5" />Report a repair</SmallButton> : undefined}>
          <RepairList repairs={view.repairs} view={view} onConfirm={id => run({ type: 'confirmRepair', id }, { confirm: { title: 'Is the repair finished?', text: 'Confirm only when the work is done well. The repairer is paid after this.', button: 'Yes, it is finished' } })} busy={busy} detailed />
        </Panel>
      )}

      {tab === 'stays' && <>
        <Panel title="Shortlet and hotel bookings">
          <Table head={['Place', 'Dates', 'Nights', 'Paid', 'Status', '']} empty="No bookings yet."
            rows={view.bookings.map(b => {
              const l = listing(b.listingId);
              return [<Link key="l" href={l ? listingPath(l) : '/properties'} className="font-medium hover:underline">{l?.title}</Link>, `${shortDate(b.checkIn)} to ${shortDate(b.checkOut)}`, b.nights,
                <span key="p" className="tabular">{money(b.paid)} <span className="text-muted-foreground">/ {money(b.total)}</span></span>, <StatusPill key="s" status={b.status} />,
                b.paid < b.total ? <SmallButton key="b" onClick={() => payDue({ key: b.id, label: 'Hotel balance', place: l?.title ?? '', amount: b.total - b.paid, due: b.checkIn, pay: m => run({ type: 'payBookingBalance', bookingId: b.id, method: m }, { quiet: true }) })}>Pay balance</SmallButton> : null];
            })} />
        </Panel>
        {view.purchases.map(p => {
          const l = listing(p.listingId);
          const paid = p.schedule.filter(s => s.status === 'Paid').reduce((s, x) => s + x.amount, 0);
          return (
            <Panel key={p.id} title={l?.title ?? 'Purchase'} description={`${p.plan === 'outright' ? 'Outright purchase' : `${p.plan.split('-')[1]}-month interest-free plan`} · started ${shortDate(p.createdAt)}`} action={<StatusPill status={p.status} />}>
              <div className="mb-4">
                <div className="flex justify-between text-sm"><span className="tabular font-medium">{money(paid)} paid</span><span className="tabular text-muted-foreground">of {money(p.total)}</span></div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted"><div className="gold-bg h-full rounded-full" style={{ width: `${(paid / p.total) * 100}%` }} /></div>
              </div>
              <Table head={['Payment', 'Due date', 'Amount', 'Status', '']} empty=""
                rows={p.schedule.map(s => [s.label, shortDate(s.due), <span key="a" className="tabular">{money(s.amount)}</span>, <StatusPill key="s" status={s.status} />,
                  s.status === 'Due' ? <SmallButton key="b" onClick={() => payDue({ key: s.id, label: `${s.label} instalment`, place: l?.title ?? '', amount: s.amount, due: s.due, pay: m => run({ type: 'payInstallment', purchaseId: p.id, itemId: s.id, method: m }, { quiet: true }) })}>Pay</SmallButton> : null])} />
            </Panel>
          );
        })}
        {!view.purchases.length && <Panel title="Property purchases"><p className="py-4 text-center text-sm text-muted-foreground">No purchases yet. <Link href="/buy" className="text-gold-dark hover:underline">See houses for sale</Link> or <Link href="/properties?category=land" className="text-gold-dark hover:underline">land</Link>.</p></Panel>}
      </>}

      {checkout && <PayDialog open onClose={() => setCheckout(null)} title={checkout.title} lines={checkout.lines} dueNow={checkout.dueNow} summary={checkout.summary} wallet={view.user.wallet} allowWallet={checkout.allowWallet ?? true} onPay={checkout.pay} />}
      {lease && home && renewQuote && (
        <Modal open={renewOpen} onClose={() => setRenewOpen(false)} title="Renew your rent" description={`${home.title} · new end date ${shortDate(new Date(new Date(lease.end).setFullYear(new Date(lease.end).getFullYear() + 1)).toISOString())}`}>
          <div className="space-y-2">
            {rentPlans.map(p => (
              <label key={p.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm ${renewPlan === p.id ? 'border-gold bg-accent ring-1 ring-gold' : 'border-border'}`}>
                <span className="flex items-center gap-3"><input type="radio" className="accent-[#c9952f]" checked={renewPlan === p.id} onChange={() => setRenewPlan(p.id)} /><span className="font-medium">{p.label}</span></span>
                <span className="tabular text-muted-foreground">{p.parts > 1 ? `${p.parts} × ` : ''}{money(lease.annualRent / p.parts)}</span>
              </label>
            ))}
          </div>
          <SmallButton onClick={() => { setRenewOpen(false); setCheckout({ title: 'Renew rent', lines: renewQuote.lines, dueNow: renewQuote.dueNow, summary: renewQuote.summary, pay: m => run({ type: 'renew', leaseId: lease.id, plan: renewPlan, method: m }, { quiet: true }) }); }}>
            Continue to payment · {money(renewQuote.dueNow)}
          </SmallButton>
        </Modal>
      )}
      <TopUpDialog open={topUp} onClose={() => setTopUp(false)} />
      {lease && <ReportRepair open={report} onClose={() => setReport(false)} listingId={lease.listingId} />}
      {tab === 'verify' && <VerificationPanel user={view.user} />}
    </Shell>
  );
}

function RepairList({ repairs, view, onConfirm, busy, detailed = false }: { repairs: TenantView['repairs']; view: TenantView; onConfirm: (id: string) => void; busy: boolean; detailed?: boolean }) {
  if (!repairs.length) return <p className="py-6 text-center text-sm text-muted-foreground">No repairs reported.</p>;
  const steps = ['Reported', 'Assigned', 'Accepted', 'In progress', 'Completed', 'Confirmed'];
  return (
    <ul className="-my-2 divide-y divide-border">
      {repairs.map(r => {
        const person = view.people.find(p => p.id === r.repairerId);
        const at = Math.max(0, steps.indexOf(r.status));
        return (
          <li key={r.id} className="py-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{r.category}{r.urgency === 'Urgent' && <span className="ml-2 text-xs font-semibold text-red-700">URGENT</span>}</p>
                <p className="text-sm text-muted-foreground">{r.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Reported {shortDate(r.createdAt)}{person && ` · ${person.name} (${person.phone})`}{r.scheduledFor && r.status !== 'Confirmed' && ` · visit ${shortDate(r.scheduledFor)}`}
                </p>
              </div>
              <StatusPill status={r.status === 'Completed' ? 'Awaiting your confirmation' : r.status} />
            </div>
            {detailed && (
              <ol className="mt-3 flex gap-1" aria-label="Progress">
                {steps.map((s, i) => <li key={s} title={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'gold-bg' : 'bg-muted'}`} />)}
              </ol>
            )}
            {r.status === 'Completed' && <div className="mt-2"><SmallButton disabled={busy} onClick={() => onConfirm(r.id)}>Confirm it is fixed</SmallButton></div>}
          </li>
        );
      })}
    </ul>
  );
}

export function TopUpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { run } = useAction();
  const [amount, setAmount] = useState(50000);
  const [stage, setStage] = useState<'amount' | 'pay'>('amount');
  const close = () => { onClose(); setTimeout(() => setStage('amount'), 200); };
  if (stage === 'pay') return <PayDialog open={open} onClose={close} title="Fund wallet" lines={[{ label: 'Wallet top-up', amount }]} dueNow={amount} allowWallet={false} onPay={m => run({ type: 'topUp', amount, method: m as Exclude<PaymentMethod, 'wallet'> }, { quiet: true })} />;
  return (
    <Modal open={open} onClose={close} title="Fund your wallet" description="Use your balance for rent, bills, instalments and bookings.">
      <div className="flex flex-wrap gap-2">{[20000, 50000, 100000, 250000].map(a => <button key={a} onClick={() => setAmount(a)} className={`rounded-full border px-3 py-1.5 text-sm ${amount === a ? 'border-gold bg-accent' : 'border-border'}`}>{money(a)}</button>)}</div>
      <label className={labelClass}>Amount (₦)<input type="number" min={1000} step={1000} value={amount} onChange={e => setAmount(Number(e.target.value))} className={fieldClass} /></label>
      <SmallButton disabled={!(amount >= 1000)} onClick={() => setStage('pay')}>Continue · {money(amount || 0)}</SmallButton>
    </Modal>
  );
}

function ReportRepair({ open, onClose, listingId }: { open: boolean; onClose: () => void; listingId: string }) {
  const { run, busy } = useAction();
  const [f, setF] = useState({ category: 'Plumbing', urgency: 'Normal', description: '' });
  return (
    <Modal open={open} onClose={onClose} title="Report a repair" description="Tell us what is wrong. We assign a vetted repairer and keep you updated.">
      <form className="space-y-3" onSubmit={async e => { e.preventDefault(); if (await run({ type: 'reportRepair', listingId, category: f.category as 'Plumbing', urgency: f.urgency as 'Normal', description: f.description })) { onClose(); setF({ ...f, description: '' }); } }}>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass}>Type<select className={fieldClass} value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{['Plumbing', 'Electrical', 'Painting & finishing', 'Carpentry', 'General repairs'].map(c => <option key={c}>{c}</option>)}</select></label>
          <label className={labelClass}>Urgency<select className={fieldClass} value={f.urgency} onChange={e => setF({ ...f, urgency: e.target.value })}><option>Normal</option><option>Urgent</option></select></label>
        </div>
        <label className={labelClass}>What is the problem?<textarea required minLength={10} rows={4} className={`${fieldClass} h-auto py-2`} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="e.g. The kitchen tap has been dripping since Monday" /></label>
        <SmallButton disabled={busy}>Send report</SmallButton>
      </form>
    </Modal>
  );
}

