'use client';
import { useState } from 'react';
import { CheckCircle2, CreditCard, Landmark, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { methods, money, type QuoteLine } from '@/lib/catalog';
import type { ActionResult } from '@/lib/actions';
import type { PaymentMethod } from '@/lib/types';

const methodIcon = { card: CreditCard, transfer: Landmark, ussd: Smartphone, wallet: Wallet };

/**
 * Checkout used by every payment in the app. The gateway is simulated (see lib/gateway.ts), so no card
 * or bank details are collected here; a live gateway would take over at the "Pay" step with its own hosted page.
 */
export function PayDialog({ open, onClose, title, lines, dueNow, summary, wallet, allowWallet = true, onPay }: {
  open: boolean; onClose: () => void; title: string; lines: QuoteLine[]; dueNow: number; summary?: string;
  wallet?: number; allowWallet?: boolean; onPay: (m: PaymentMethod) => Promise<ActionResult | null>;
}) {
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [stage, setStage] = useState<'choose' | 'paying' | 'done'>('choose');
  const [result, setResult] = useState<ActionResult | null>(null);
  const options = methods.filter(m => m.id !== 'wallet' || (allowWallet && wallet !== undefined));
  const short = method === 'wallet' && (wallet ?? 0) < dueNow;

  async function pay() {
    setStage('paying');
    const r = await onPay(method);
    if (r) { setResult(r); setStage('done'); } else setStage('choose');
  }
  function close() {
    onClose();
    setTimeout(() => { setStage('choose'); setResult(null); }, 200);
  }

  return (
    <Dialog open={open} onOpenChange={v => { if (!v && stage !== 'paying') close(); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
        {stage === 'done' && result ? (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto size-14 text-success" />
            <DialogTitle className="mt-3 text-xl">Payment successful</DialogTitle>
            <DialogDescription className="mt-1">{result.message}</DialogDescription>
            <dl className="mx-auto mt-5 max-w-xs space-y-1 rounded-card bg-cream-2 p-4 text-sm">
              <div className="flex justify-between"><dt className="text-text-muted">Amount</dt><dd className="tabular font-semibold">{money(dueNow)}</dd></div>
              {result.reference && <div className="flex justify-between"><dt className="text-text-muted">Reference</dt><dd className="font-mono">{result.reference}</dd></div>}
              <div className="flex justify-between"><dt className="text-text-muted">Method</dt><dd>{methods.find(m => m.id === method)?.label}</dd></div>
            </dl>
            <Button onClick={close} className="mt-6 w-full">Done</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              {summary && <DialogDescription>{summary}</DialogDescription>}
            </DialogHeader>
            <div className="rounded-card border border-line">
              {lines.map(l => (
                <div key={l.label} className="flex items-start justify-between gap-4 border-b border-line px-4 py-2.5 text-sm last:border-0">
                  <span>{l.label}{l.note && <span className="block text-sm text-text-muted">{l.note}</span>}</span>
                  <span className="tabular whitespace-nowrap">{money(l.amount)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-b-card bg-ink px-4 py-3 text-white">
                <span className="text-sm">Pay now</span>
                <span className="tabular text-xl font-semibold text-gold">{money(dueNow)}</span>
              </div>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Pay with</legend>
              <div className="grid grid-cols-2 gap-2">
                {options.map(m => {
                  const Icon = methodIcon[m.id];
                  return (
                    <label key={m.id} className={`flex cursor-pointer flex-col gap-1 rounded-card has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark border p-3 text-sm transition-colors ${method === m.id ? 'border-text bg-cream ring-1 ring-text' : 'border-line hover:border-line-input'}`}>
                      <input type="radio" name="method" className="sr-only" checked={method === m.id} onChange={() => setMethod(m.id)} />
                      <span className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-gold-dark" />{m.label}</span>
                      <span className="text-sm text-text-muted">{m.id === 'wallet' ? `Balance ${money(wallet ?? 0)}` : m.hint}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <p className="text-sm text-text-muted">
              {method === 'card' && 'You will confirm on the secure card page.'}
              {method === 'transfer' && 'A one-time account number is generated for this payment. Your payment is confirmed once the transfer lands.'}
              {method === 'ussd' && 'You will get a short code to dial from the phone number linked to your bank.'}
              {method === 'wallet' && (short ? 'Your wallet balance is too low. Top up from your dashboard or choose another method.' : 'The amount is taken from your Six Paths wallet straight away.')}
            </p>
            <div className="flex items-start gap-2 rounded-card border border-warning-line bg-warning-soft p-3 text-sm text-warning"><ShieldCheck className="mt-0.5 size-4 shrink-0" />Test mode: no real money moves. The payment is recorded as successful.</div>
            <Button onClick={pay} disabled={short} loading={stage === 'paying'} className="w-full">Pay {money(dueNow)}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
