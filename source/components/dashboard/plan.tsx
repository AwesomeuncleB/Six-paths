'use client';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Panel, SmallButton, Table } from './ui';
import { PayDialog } from '@/components/site/pay-dialog';
import { daysBetween, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { listerShare, offerFor, tierNow, tiersOf, type Tier } from '@/lib/plans';
import type { AgentView } from '@/lib/views';

type Bill = { tier: Tier; due: number; credit: number };
const verb = { start: 'Choose', renew: 'Renew', upgrade: 'Move to' };

/** How much room is left in the paid tier. */
export function Room({ used, limit }: { used: number; limit: number }) {
  return (
    <div>
      <p className="text-sm"><strong className="tabular">{used} of {limit}</strong > active listings used</p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${used >= limit ? 'bg-danger' : 'bg-gold'}`} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></div>
    </div>
  );
}

/** Where an agent or owner chooses how to pay Six Paths: a share of each deal, or a monthly plan. */
export function PlanPanel({ view }: { view: AgentView }) {
  const { run } = useAction();
  // The bill keeps its numbers while the dashboard refreshes behind the receipt.
  const [bill, setBill] = useState<Bill | null>(null);
  const [open, setOpen] = useState(false);
  const { settings, user, used } = view;
  const current = tierNow(settings, user);
  const share = listerShare(settings, 'percentage');
  const card = (on: boolean) => `flex flex-col rounded-xl border p-5 ${on ? 'border-gold ring-1 ring-gold' : 'border-border'}`;
  const now = <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-emerald-800"><CheckCircle2 className="size-3.5" />Your plan</span>;

  return (
    <>
      <Panel title="How you pay Six Paths" description="Pay a share of each deal, or a fixed price each month.">
        {current && <div className="mb-5 grid gap-4 rounded-xl bg-muted p-4 sm:grid-cols-2"><p className="text-sm">Your {current.name} plan is paid until <strong>{shortDate(user.subscription!.paidUntil)}</strong>. {Math.max(0, daysBetween(new Date().toISOString(), user.subscription!.paidUntil))} days left.</p><Room used={used} limit={current.limit} /></div>}
        <div className={card(!current)}>
          <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Percentage</h3>{!current && now}</div>
          <p className="tabular mt-2 text-2xl font-semibold">{settings.commissionTotal - share}% <span className="text-sm font-normal text-muted-foreground">of each deal</span></p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm"><li>No monthly cost and no limit on listings.</li><li>You keep {share}% of the deal value.</li><li>You pay only when a deal closes.</li></ul>
        </div>
        <h3 className="mt-6 font-semibold">Monthly plans</h3>
        <p className="text-sm text-muted-foreground">You pay for the month first. You keep the full {settings.commissionTotal}% commission on every deal.</p>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {tiersOf(settings).map(t => {
            const offer = offerFor(settings, user, t, used);
            return (
              <div key={t.id} className={card(current?.id === t.id)}>
                <div className="flex items-center justify-between gap-2"><h4 className="font-semibold">{t.name}</h4>{current?.id === t.id && now}</div>
                <p className="tabular mt-2 text-2xl font-semibold">{money(t.price)} <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
                <p className="mt-2 flex-1 text-sm">Up to {t.limit} active listings</p>
                <div className="mt-4 text-sm">
                  {offer.kind === 'no' ? <p className="text-muted-foreground">{offer.reason}</p> : <>
                    <SmallButton onClick={() => { setBill({ tier: t, due: offer.due, credit: offer.credit }); setOpen(true); }}>{verb[offer.kind]} {t.name}</SmallButton>
                    {offer.credit > 0 && <p className="mt-2 text-muted-foreground">Pay {money(offer.due)} today. Your unused days take {money(offer.credit)} off.</p>}
                  </>}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">There is no automatic charge. If you do not renew, the percentage plan starts when your paid month ends. Your listings stay live. </p>
        <p className="mt-2 text-sm text-muted-foreground">How we count: each active property is one listing, and each hotel room is one listing. Sold properties and listings that you turned off do not count.</p>
      </Panel>
      <Panel title="Subscription payments">
        <Table head={['Date', 'Description', 'Reference', 'Amount']} empty="No subscription payments yet."
          rows={view.payments.filter(p => p.kind === 'subscription').map(p => [shortDate(p.date), p.label, <span key="r" className="font-mono text-xs">{p.reference}</span>, <span key="a" className="tabular font-medium">{money(p.amount)}</span>])} />
      </Panel>
      {bill && <PayDialog open={open} onClose={() => setOpen(false)} title={`${bill.tier.name} plan, one month`} lines={[{ label: `${bill.tier.name}, up to ${bill.tier.limit} active listings`, amount: bill.tier.price }, ...(bill.credit ? [{ label: 'Unused days of your current month', amount: -bill.credit }] : [])]} dueNow={bill.due}
        allowWallet={false} onPay={m => run({ type: 'payPlan', tier: bill.tier.id, amount: bill.due, method: m as 'card' }, { quiet: true })} />}
    </>
  );
}
