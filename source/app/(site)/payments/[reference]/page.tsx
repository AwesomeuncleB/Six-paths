import { redirect } from 'next/navigation';
import { PaymentStatus } from '@/components/site/payment-status';
import { currentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your payment', robots: { index: false, follow: false } };

/** Monnify sends the payer back here. */
export default async function PaymentPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  if (!(await currentUser())) redirect(`/signin?next=/payments/${encodeURIComponent(reference)}`);
  return <PaymentStatus reference={reference} />;
}
