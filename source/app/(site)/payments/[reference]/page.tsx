import { notFound, redirect } from 'next/navigation';
import { PaymentStatus } from '@/components/site/payment-status';
import { TransferPayment } from '@/components/site/transfer-payment';
import { find, read } from '@/lib/db';
import { keptUntil, priceKept } from '@/lib/prices';
import { currentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your payment', robots: { index: false, follow: false } };

/** Bank transfers finish here. Monnify also sends the payer back here. */
export default async function PaymentPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await currentUser();
  if (!user) redirect(`/signin?next=/payments/${encodeURIComponent(reference)}`);
  const [[i], [meta]] = await read(find('intents', { id: reference, user_id: user.id }), find('meta'));
  if (!i) notFound();
  if (!i.manual) return <PaymentStatus reference={reference} />;
  return <TransferPayment key={i.status} name={user.name} bank={meta.settings.bank ?? null}
    payment={{ reference, amount: i.amount, label: i.label, status: i.status, message: i.message ?? '', reason: i.manual.reason ?? '', sentAt: i.manual.sentAt ?? null, kept: i.terms && i.listingId && !i.terms.locked && ['rent', 'buy', 'stay'].includes(i.action.type) ? { until: new Date(keptUntil(i)).toISOString(), over: !priceKept(i) } : null }} />;
}
