import Link from 'next/link';
import { BedDouble, Bath, Camera, Maximize, MapPin, Users } from 'lucide-react';
import { categoryOf, compactMoney, flowOf, money } from '@/lib/catalog';
import type { Listing } from '@/lib/types';
import { Photo } from './photo';

export function StatusPill({ status }: { status: string }) {
  const tone = /Available|Active|Successful|Paid|Confirmed|Completed|Contacted/.test(status)
    ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
    : /Due|Pending|Reserved|Assigned|Reported|New|Upcoming|In progress|Accepted|maintenance|approval/.test(status)
      ? 'bg-amber-50 text-amber-800 ring-amber-200'
      : /Suspended|Declined|Failed|Cancelled|Urgent/.test(status)
        ? 'bg-red-50 text-red-700 ring-red-200'
        : 'bg-stone-100 text-stone-700 ring-stone-200';
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tone}`}>{status}</span>;
}

export function priceLabel(l: Listing) {
  const c = categoryOf(l.category);
  return { amount: money(l.price), unit: c.unit };
}

export function ListingCard({ listing: l }: { listing: Listing }) {
  const c = categoryOf(l.category);
  const flow = flowOf(l);
  return (
    <Link href={`/properties/${l.id}`} className="lux-card group flex flex-col overflow-hidden rounded-2xl bg-card shadow-[0_1px_0_rgba(12,11,9,0.04),0_18px_40px_-32px_rgba(12,11,9,0.45)] ring-1 ring-border hover:ring-gold/50">
      <div className="relative aspect-[4/3] overflow-hidden bg-ink">
        <Photo src={l.image} category={l.category} className="h-full w-full object-cover" />
        <div className="img-shade absolute inset-0" />
        <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold-light">{c.label}</span>
        <span className="absolute right-4 top-4">{l.status !== 'Available' ? <StatusPill status={l.status} /> : <span className="glass rounded-full px-3 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-white/90">{flow === 'sale' ? 'Plans available' : flow === 'rent' ? 'Flexible rent' : 'Instant booking'}</span>}</span>
        <p className="font-display tabular absolute inset-x-4 bottom-4 whitespace-nowrap text-2xl leading-none text-white">{l.price >= 1e7 ? compactMoney(l.price) : money(l.price)}<span className="ml-1.5 font-sans text-xs text-white/70">{c.unit}</span></p>
        {!!l.gallery?.length && <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 text-xs text-white/85"><Camera className="size-3.5" />{l.gallery.length + 1}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-display line-clamp-2 text-lg font-medium leading-snug transition-colors group-hover:text-gold-dark">{l.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0 text-gold-dark" />{l.area}, {l.city}</p>
        <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-3 text-xs uppercase tracking-[0.1em] text-muted-foreground">
          {l.beds > 0 && <span className="inline-flex items-center gap-1.5"><BedDouble className="size-4" />{l.beds} bed</span>}
          {l.baths > 0 && <span className="inline-flex items-center gap-1.5"><Bath className="size-4" />{l.baths} bath</span>}
          {l.size > 0 && <span className="inline-flex items-center gap-1.5"><Maximize className="size-3.5" />{l.size.toLocaleString()} m²</span>}
          {l.maxGuests > 0 && flow === 'shortlet' && <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{l.maxGuests} guests</span>}
        </div>
      </div>
    </Link>
  );
}
