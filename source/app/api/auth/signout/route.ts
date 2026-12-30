import { clearSession, readSession } from '@/lib/auth';
import { updateStore } from '@/lib/store';

/** Ends the session on the server too, so a copied cookie stops working. */
export async function POST() {
  const session = await readSession();
  await clearSession();
  if (session) await updateStore(s => {
    const u = s.users.find(x => x.id === session.userId);
    if (u) u.security = { ...u.security, ended: [...(u.security?.ended ?? []).filter(t => t > Date.now()), session.expires] };
  }).catch(e => console.error('Session was not ended', e));
  return Response.json({ ok: true });
}
