'use client';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAction } from '@/lib/client';

export function EnquiryForm({ listingId, defaults, sale }: { listingId: string; defaults?: { name: string; email: string; phone: string }; sale: boolean }) {
  const { run, busy } = useAction();
  const [sent, setSent] = useState(false);
  const [f, setF] = useState({ name: defaults?.name ?? '', email: defaults?.email ?? '', phone: defaults?.phone ?? '', message: sale ? 'I would like to book an inspection.' : '' });
  const input = 'mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';
  if (sent) return <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900"><CheckCircle2 className="size-5" />Thanks, {f.name.split(' ')[0]}. We will call you on {f.phone} shortly.</p>;
  return (
    <form className="grid gap-3 sm:grid-cols-3" onSubmit={async e => { e.preventDefault(); if (await run({ type: 'lead', listingId, ...f })) setSent(true); }}>
      <label className="text-xs font-medium text-muted-foreground">Full name<input required className={input} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label className="text-xs font-medium text-muted-foreground">Email<input required type="email" className={input} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
      <label className="text-xs font-medium text-muted-foreground">Phone<input required minLength={7} className={input} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      <label className="text-xs font-medium text-muted-foreground sm:col-span-3">Message<textarea rows={3} className={`${input} h-auto py-2`} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} /></label>
      <button disabled={busy} className="h-10 rounded-lg bg-ink px-5 text-sm font-medium text-white hover:bg-ink-2 disabled:opacity-50 sm:col-span-3 sm:justify-self-start">{sale ? 'Request inspection' : 'Send enquiry'}</button>
    </form>
  );
}
