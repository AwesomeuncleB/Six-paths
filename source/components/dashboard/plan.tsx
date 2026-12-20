'use client';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Panel, SmallButton, Table } from './ui';
import { PayDialog } from '@/components/site/pay-dialog';
import { daysBetween, money, shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { canPayMonth, listerShare, planNow, RENEW_DAYS } from '@/lib/plans';
import type { AgentView } from '@/lib/views';

/** Where an agent or owner chooses how to pay Six Paths: a share of each deal, or a monthly fee. */
export function PlanPanel({ view }: { view: AgentView }) {
  const { run } = useAction();
  const [paying, setPaying] = useState(false);
  // Keep the price on the receipt steady while the dashboard refreshes behind it.
  const [amount, setAmount] = useState(0);
  const { settings, user } = view;
  const fee = settings.subscriptionFee ?? 0;
  const plan = planNow(user);
  const until = user.subscription?.paidUntil;
  const share = listerShare(settings, 'percentage');
  const payable = fee > 0 && canPayMonth(user);

  const options = [
    {
      id: 'percentage', title: 'Percentage', price: `${settings.commissionTotal - share}%`, unit: 'of each deal',
      points: ['No monthly cost.', `You keep ${share}% of the deal value.`, 'You pay only when a deal closes.'],
    },
    {
      id: 'monthly', title: 'Monthly subscription', price: fee ? money(fee) : 'Price not set', unit: fee ? '/ month' : '',
      points: ['One fixed cost each month.', `You keep the full ${settings.commissionTotal}% commission.`, 'Six Paths takes no share of your deals.'],
    },
  ];

  return (
    <>
      <Panel title="How you pay Six Paths" description="Choose one plan. It applies to all your listings.">
        <div className="grid gap-4 sm:grid-cols-2">
          {options.map(o => {
            const current = plan === o.id;
            return (
              <div key={o.id} className={`flex flex-col rounded-xl border p-5 ${current ? 'border-gold ring-1 ring-gold' : 'border-border'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{o.title}</h3>
                  {current && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800"><CheckCircle2 className="size-3.5" />Current plan</span>}
                </div>
                <p className="tabular mt-2 text-2xl font-semibold">{o.price} <span className="text-sm font-normal text-muted-foreground">{o.unit}</span></p>
                <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm">{o.points.map(x => <li key={x}>{x}</li>)}</ul>
                {o.id === 'monthly' && (
                  <div className="mt-4 space-y-2 text-sm">
                    {current && until && <p>Paid until <strong>{shortDate(until)}</strong>. {Math.max(0, daysBetween(new Date().toISOString(), until))} days left.</p>}
                    {payable && <SmallButton onClick={() => { setAmount(fee); setPaying(true); }}>{current ? 'Pay for next month' : 'Start monthly plan'}</SmallButton>}
                    {!fee && <p className="text-muted-foreground">This plan opens when Six Paths sets the price.</p>}
                    {current && !payable && fee > 0 && <p className="text-muted-foreground">You can renew {RENEW_DAYS} days before this date.</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">There is no automatic charge. If you do not renew, the percentage plan starts when your paid month ends. Your listings stay live. A change applies to new deals only.</p>
      </Panel>
      <Panel title="Subscription payments">
        <Table head={['Date', 'Description', 'Reference', 'Amount']} empty="No subscription payments yet."
          rows={view.payments.filter(p => p.kind === 'subscription').map(p => [shortDate(p.date), p.label, <span key="r" className="font-mono text-xs">{p.reference}</span>, <span key="a" className="tabular font-medium">{money(p.amount)}</span>])} />
      </Panel>
      <PayDialog open={paying} onClose={() => setPaying(false)} title="Monthly subscription" lines={[{ label: 'One month', amount }]} dueNow={amount}
        allowWallet={false} onPay={m => run({ type: 'payPlan', amount, method: m as 'card' }, { quiet: true })} />
    </>
  );
}
