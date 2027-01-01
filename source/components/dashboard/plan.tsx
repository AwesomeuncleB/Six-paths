'use client';
import { useState } from 'react';
import { CheckCircle2, Phone } from 'lucide-react';
import { Modal, Panel, SmallButton, Table } from './ui';
import { PayDialog } from '@/components/site/pay-dialog';
import { daysBetween, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { company, dialable } from '@/lib/company';
import { FREE_LISTINGS, isOwner, listerShare, offerFor, planOf, tierNow, tiersOf, type Tier } from '@/lib/plans';
import type { AgentView } from '@/lib/views';

type Bill = { tier: Tier; due: number; credit: number };
const verb = { start: 'Choose', renew: 'Renew', upgrade: 'Move to' };

/** How much room is left in the paid tier. */
export function Room({ used, limit }: { used: number; limit: number }) {
  return (
    <div>
      <p className="text-sm"><strong className="tabular">{limit === Infinity ? used : `${used} of ${limit}`}</strong > active listing{limit === Infinity ? `${used === 1 ? '' : 's'}. There is no limit.` : 's used'}</p>
      {limit !== Infinity && <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${used >= limit ? 'bg-danger' : 'bg-gold'}`} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></div>}
    </div>
  );
}

/** How to ask for an Enterprise plan. */
export function EnterpriseContact() {
  return <a href={`tel:${dialable(company.phones[0])}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold hover:border-ink/40"><Phone className="size-3.5" />Call {company.phones[0]}</a>;
}

/** Opens in place of the form for a new listing when the plan is full. */
export function UpgradeDialog({ view, open, onClose, onPlans, onListings }: { view: AgentView; open: boolean; onClose: () => void; onPlans: () => void; onListings: () => void }) {
  const plan = planOf(view.settings, view.user), more = tiersOf(view.settings).filter(t => t.limit > plan.limit), business = tiersOf(view.settings)[2];
  return (
    <Modal open={open} onClose={onClose} title="Choose a plan to add more" description={`You use ${view.used} of ${plan.limit} active listing${plan.limit === 1 ? '' : 's'} in the ${plan.name} plan.`}>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {more.map(t => <li key={t.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm"><span><span className="block font-semibold">{t.name}</span><span className="text-muted-foreground">Up to {t.limit} active listings</span></span><span className="tabular whitespace-nowrap font-semibold">{money(t.price)} <span className="font-normal text-muted-foreground">/ month</span></span></li>)}
        <li className="flex items-center justify-between gap-4 px-4 py-3 text-sm"><span><span className="block font-semibold">Enterprise</span><span className="text-muted-foreground">More than {business.limit} active listings</span></span><EnterpriseContact /></li>
      </ul>
      <div className="flex flex-wrap gap-2">
        {more.length > 0 && <SmallButton onClick={onPlans}>See plans</SmallButton>}
        <SmallButton variant="outline" onClick={onListings}>Turn off a listing instead</SmallButton>
      </div>
    </Modal>
  );
}

/** Where an agent or owner chooses how to pay Six Paths: a share of each deal, or a monthly plan. */
export function PlanPanel({ view }: { view: AgentView }) {
  const { run } = useAction();
  // The bill keeps its numbers while the dashboard refreshes behind the receipt.
  const [bill, setBill] = useState<Bill | null>(null);
  const [open, setOpen] = useState(false);
  const { settings, user, used } = view;
  const business = tiersOf(settings)[2], owner = isOwner(user);
  const current = tierNow(settings, user);
  const share = listerShare(settings, 'percentage');
  const fee = owner ? settings.ownerCommission ?? 5 : settings.commissionTotal - share;
  const card = (on: boolean) => `flex flex-col rounded-xl border p-5 ${on ? 'border-gold ring-1 ring-gold' : 'border-border'}`;
  const now = <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-emerald-800"><CheckCircle2 className="size-3.5" />Your plan</span>;

  return (
    <>
      <Panel title="How you pay Six Paths" description="Pay a share of each deal, or a fixed price each month.">
        {!current && <div className="mb-5 rounded-xl bg-muted p-4"><Room used={used} limit={planOf(settings, user).limit} /></div>}
        {current && <div className="mb-5 grid gap-4 rounded-xl bg-muted p-4 sm:grid-cols-2"><p className="text-sm">Your {current.name} plan is paid until <strong>{shortDate(user.subscription!.paidUntil)}</strong>. {Math.max(0, daysBetween(new Date().toISOString(), user.subscription!.paidUntil))} days left.</p><Room used={used} limit={current.limit} /></div>}
        <div className={card(!current)}>
          <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{owner ? 'Free' : 'Commission'}</h3>{!current && now}</div>
          <p className="tabular mt-2 text-2xl font-semibold">{money(0)} <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm"><li>{owner ? `${FREE_LISTINGS} active listing.` : 'No limit on listings.'}</li><li>Six Paths keeps {fee}% of each deal, and you keep {100 - fee}%.</li><li>You pay only when a deal closes.</li></ul>
        </div>
        <h3 className="mt-6 font-semibold">Monthly plans</h3>
        <p className="text-sm text-muted-foreground">You pay for the month first. {owner ? 'Six Paths then takes no commission on your deals.' : `You keep the full ${settings.commissionTotal}% commission on every deal.`}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
          <div className={card(current?.id === 'enterprise')}>
            <div className="flex items-center justify-between gap-2"><h4 className="font-semibold">Enterprise</h4>{current?.id === 'enterprise' && now}</div>
            <p className="mt-2 text-2xl font-semibold">Contact us</p>
            <p className="mt-2 flex-1 text-sm">{current?.id === 'enterprise' ? `Up to ${current.limit} active listings` : `For more than ${business.limit} active listings. We agree the price and the number of listings with you.`}</p>
            <div className="mt-4"><EnterpriseContact /></div>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">There is no automatic charge. {owner ? 'If you do not renew, you move to the Free plan when your paid month ends. One listing stays on the site, and we turn off the others until you pay for a plan.' : 'If you do not renew, you go back to commission when your paid month ends. All your listings stay on the site.'} </p>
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
