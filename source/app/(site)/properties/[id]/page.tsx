import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Bath, BedDouble, Check, FileText, MapPin, Maximize, ShieldCheck, Users } from 'lucide-react';
import { BookingPanel } from '@/components/site/booking-panel';
import { EnquiryForm } from '@/components/site/enquiry-form';
import { ListingCard, StatusPill } from '@/components/site/listing-card';
import { Gallery } from '@/components/site/gallery';
import { categoryOf, flowOf } from '@/lib/catalog';
import { currentUser } from '@/lib/session';
import { getStore } from '@/lib/store';
import { publicListings } from '@/lib/views';
import { isVerified } from '@/lib/verification';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = (await getStore()).listings.find(l => l.id === id);
  return { title: listing?.title ?? 'Listing' };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const store = await getStore();
  const session = await currentUser();
  const me = session?.user;
  const found = store.listings.find(l => l.id === id);
  // Admins and the listing's own agent manage it from their dashboard, not the client page.
  if (found && me && (me.role === 'admin' || found.agentId === me.id)) redirect(`/dashboard?tab=listings&listing=${found.id}`);
  const listing = found && found.status !== 'Pending approval' ? found : null;
  if (!listing) notFound();
  const viewer = me ? { role: me.role, wallet: me.wallet, verified: isVerified(me) } : null;
  const lease = me && store.leases.find(x => x.listingId === listing.id && x.tenantId === me.id && x.status === 'Active');
  const purchase = me && store.purchases.find(x => x.listingId === listing.id && x.userId === me.id);
  const nextBill = lease ? store.bills.filter(b => b.listingId === listing.id && b.userId === me!.id && b.status === 'Due').sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] : undefined;
  const mine = lease
    ? { kind: 'lease' as const, start: lease.start, end: lease.end, next: nextBill ? { label: nextBill.label, amount: nextBill.amount, due: nextBill.dueDate } : null }
    : purchase ? { kind: 'purchase' as const, status: purchase.status, paid: purchase.schedule.filter(x => x.status === 'Paid').reduce((t, x) => t + x.amount, 0), total: purchase.total }
      : null;
  const agent = listing.agentId ? store.users.find(u => u.id === listing.agentId) : null;
  const c = categoryOf(listing.category);
  const flow = flowOf(listing);
  const similar = publicListings(store).filter(l => l.category === listing.category && l.id !== listing.id && l.status === 'Available').slice(0, 4);
  const facts = [
    listing.beds > 0 && { icon: BedDouble, label: `${listing.beds} bedroom${listing.beds > 1 ? 's' : ''}` },
    listing.baths > 0 && { icon: Bath, label: `${listing.baths} bathroom${listing.baths > 1 ? 's' : ''}` },
    listing.size > 0 && { icon: Maximize, label: `${listing.size.toLocaleString()} m²${listing.category === 'land' ? ' plot' : ''}` },
    listing.maxGuests > 0 && { icon: Users, label: `Up to ${listing.maxGuests} guests` },
    listing.detail && { icon: FileText, label: listing.detail },
  ].filter(Boolean) as { icon: typeof Bath; label: string }[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href={`/properties?category=${listing.category}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{c.label}</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <Gallery category={listing.category} images={[{ src: listing.image, label: listing.category === 'shortlet' ? 'Lounge' : 'Outside' }, ...(listing.gallery ?? [])]} />
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-ink px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold-light">{c.label}</span>
            <StatusPill status={listing.status} />
          </div>
          <h1 className="font-display mt-4 text-4xl font-medium leading-tight sm:text-5xl">{listing.title}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-4" />{listing.address}, {listing.city}</p>
          <div className="mt-6 flex flex-wrap gap-3">{facts.map(f => <span key={f.label} className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm"><f.icon className="size-4 text-gold-dark" />{f.label}</span>)}</div>
          <p className="mt-6 max-w-2xl leading-relaxed">{listing.description}</p>
          {listing.amenities.length > 0 && <>
            <h2 className="eyebrow eyebrow-line mt-10 text-gold-dark">Features</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">{listing.amenities.map(a => <li key={a} className="flex items-center gap-2 text-sm"><Check className="size-4 text-gold-dark" />{a}</li>)}</ul>
          </>}
          <div className="gold-frame mt-10 flex items-center gap-4 rounded-2xl bg-card p-5">
            <span className="grid size-11 place-items-center rounded-full bg-ink font-semibold text-gold-light">{agent ? agent.name.split(' ').map(x => x[0]).join('') : <ShieldCheck className="size-5" />}</span>
            <div className="text-sm">
              <p className="font-medium">{agent ? agent.name : 'Six Paths Assets Ltd'}</p>
              <p className="text-muted-foreground">{agent ? 'Listing agent, verified by Six Paths' : 'Managed directly by Six Paths'}</p>
            </div>
          </div>
          {!mine && <section className="mt-8">
            <h2 className="font-semibold">{flow === 'sale' ? 'Book an inspection or ask a question' : 'Ask a question'}</h2>
            <div className="mt-3"><EnquiryForm listingId={listing.id} sale={flow === 'sale'} defaults={me ? { name: me.name, email: me.email, phone: me.phone } : undefined} /></div>
          </section>}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start"><BookingPanel listing={listing} viewer={viewer} mine={mine} /></aside>
      </div>
      {similar.length > 0 && (
        <section className="mt-16">
          <p className="eyebrow eyebrow-line text-gold-dark">You may also like</p>
          <h2 className="font-display mt-3 text-3xl font-medium">More {c.label.toLowerCase()}</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{similar.map(l => <ListingCard key={l.id} listing={l} />)}</div>
        </section>
      )}
    </div>
  );
}
