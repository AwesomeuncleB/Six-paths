import { validSignature } from '@/lib/gateway';
import { confirmPayment } from '@/lib/payments';

/**
 * Monnify calls this when money arrives, even if the payer closed the page. Set the address in Monnify's
 * dashboard as the transaction completion webhook. The message is only a hint: `confirmPayment` asks Monnify
 * for the real status. Any reply except 200 makes Monnify try again.
 */
export async function POST(request: Request) {
  const body = await request.arrayBuffer();
  if (!(await validSignature(body, request.headers.get('monnify-signature')))) return new Response('Bad signature', { status: 401 });
  let event: { eventType?: string; eventData?: { paymentReference?: unknown } };
  try { event = JSON.parse(new TextDecoder().decode(body)); } catch { return new Response('Bad body', { status: 400 }); }
  const reference = event?.eventData?.paymentReference;
  if (event?.eventType !== 'SUCCESSFUL_TRANSACTION' || typeof reference !== 'string') return new Response('Ignored');
  try {
    await confirmPayment(reference);
    return new Response('OK');
  } catch (e) {
    console.error('Payment notification failed', e);
    return new Response('Try again', { status: 500 });
  }
}
