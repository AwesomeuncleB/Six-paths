'use client';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAction } from '@/lib/client';

export function EnquiryForm({ listingId, defaults, sale }: { listingId: string; defaults?: { name: string; email: string; phone: string }; sale: boolean }) {
  const { run, busy } = useAction();
  const [sent, setSent] = useState(false);
  const [f, setF] = useState({ name: defaults?.name ?? '', email: defaults?.email ?? '', phone: defaults?.phone ?? '', message: sale ? 'I would like to book an inspection.' : '' });
  const input = 'focus-ring mt-1 h-11 w-full rounded-input border border-line-input bg-surface px-3 text-base';
  if (sent) return <p className="flex items-center gap-2 rounded-card border border-success-line bg-success-soft p-4 text-success" role="status"><CheckCircle2 aria-hidden className="size-5 shrink-0" strokeWidth={1.5} />Thanks, {f.name.split(' ')[0]}. We will call you on {f.phone} shortly.</p>;
  return (
    <form className="grid gap-3 sm:grid-cols-3" onSubmit={async e => { e.preventDefault(); if (await run({ type: 'lead', listingId, ...f })) setSent(true); }}>
      <label className="text-sm">Full name<input required autoComplete="name" className={input} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
      <label className="text-sm">Email<input required type="email" autoComplete="email" className={input} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
      <label className="text-sm">Phone<input required type="tel" autoComplete="tel" minLength={7} className={input} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      <label className="text-sm sm:col-span-3">Message<textarea rows={3} className={`${input} h-auto py-2`} value={f.message} onChange={e => setF({ ...f, message: e.target.value })} /></label>
      <Button type="submit" variant="outline" loading={busy} className="sm:col-span-3 sm:justify-self-start">{sale ? 'Request inspection' : 'Send enquiry'}</Button>
    </form>
  );
}
