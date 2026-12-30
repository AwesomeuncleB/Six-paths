'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Clock, LoaderCircle, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { money } from '@/lib/catalog';
import { postJson } from '@/lib/client';
import type { PaymentState } from '@/lib/payments';

const looks = {
  paid: { icon: CheckCircle2, title: 'Payment successful', tone: 'text-success' },
  credited: { icon: Wallet, title: 'Your money is in your wallet', tone: 'text-gold-dark' },
  waiting: { icon: Clock, title: 'Waiting for your payment', tone: 'text-gold-dark' },
  part: { icon: CircleAlert, title: 'Part of the payment arrived', tone: 'text-warning' },
  failed: { icon: CircleAlert, title: 'Payment not completed', tone: 'text-error' },
};
const TRIES = 12;

/** Checks the payment with the server, again every 5 seconds for a minute while the bank is slow. */
export function PaymentStatus({ reference }: { reference: string }) {
  const [state, setState] = useState<PaymentState | null>(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  const check = useCallback(() => postJson<PaymentState>('/api/payments/confirm', { reference })
    .then(r => { setState(r); setError(''); }, e => setError(e instanceof Error ? e.message : 'We could not check this payment.'))
    .finally(() => setTries(n => n + 1)), [reference]);

  const open = !state || state.status === 'waiting';
  useEffect(() => {
    if (!open || error || tries >= TRIES) return;
    const t = setTimeout(check, tries ? 5000 : 0);
    return () => clearTimeout(t);
  }, [open, error, tries, check]);

  const look = state && looks[state.status];
  const Icon = error ? CircleAlert : look ? look.icon : LoaderCircle;
  const again = () => { setError(''); setTries(0); };
  return (
    <div className="page-width flex min-h-[60vh] flex-col items-center justify-center py-(--section-space) text-center">
      <Icon aria-hidden className={`size-12 ${error ? 'text-error' : look ? look.tone : 'animate-spin text-text-muted'}`} strokeWidth={1.5} />
      <div role="status">
        <h1 className="mt-4 text-2xl font-semibold lg:text-3xl">{error ? 'We could not check this payment' : look ? look.title : 'Checking your payment'}</h1>
        <p className="mt-2 max-w-md">{error || state?.message || 'This takes a few seconds. Keep this page open.'}</p>
      </div>
      <dl className="mt-6 w-full max-w-md space-y-2 rounded-card border border-line bg-surface p-4 text-left text-sm">
        {state && <>
          <div className="flex justify-between gap-4"><dt className="text-text-muted">For</dt><dd className="text-right">{state.label}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-text-muted">Amount</dt><dd className="tabular font-semibold">{money(state.amount)}</dd></div>
        </>}
        <div className="flex justify-between gap-4"><dt className="text-text-muted">Reference</dt><dd className="font-mono">{reference}</dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild><Link href="/dashboard">Open my dashboard</Link></Button>
        {(error || (state?.status === 'waiting' && tries >= TRIES)) && <Button variant="outline" onClick={again}>Check again</Button>}
      </div>
    </div>
  );
}
