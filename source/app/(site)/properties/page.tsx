import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import { ListingCard } from '@/components/site/listing-card';
import { categories, categoryOf, cities } from '@/lib/catalog';
import { photoPool, unsplash } from '@/lib/photos';
import { getStore } from '@/lib/store';
import { publicListings } from '@/lib/views';
import type { Category } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Browse' };

type Params = { category?: string; city?: string; q?: string; max?: string; beds?: string; sort?: string; show?: string };

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const category = categories.some(c => c.id === sp.category) ? (sp.category as Category) : null;
  const all = publicListings(await getStore());
  const q = (sp.q ?? '').toLowerCase().trim();
  const max = Number(sp.max) || 0;
  const beds = Number(sp.beds) || 0;
  let list = all.filter(l =>
    (!category || l.category === category) &&
    (!sp.city || sp.city === 'all' || l.city === sp.city) &&
    (!max || l.price <= max) &&
    (!beds || l.beds >= beds) &&
    (sp.show === 'all' || l.status === 'Available') &&
    (!q || [l.title, l.area, l.city, l.address, l.description, ...l.amenities].join(' ').toLowerCase().includes(q)),
  );
  if (sp.sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
  else if (sp.sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
  else if (sp.sort === 'new') list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  else list = [...list].sort((a, b) => Number(b.featured) - Number(a.featured));

  const meta = category ? categoryOf(category) : null;
  const hasBeds = !category || ['house-rent', 'house-sale', 'shortlet'].includes(category);
  const link = (cat: string | null) => {
    const p = new URLSearchParams();
    if (cat) p.set('category', cat);
    if (sp.city) p.set('city', sp.city);
    if (sp.q) p.set('q', sp.q);
    return `/properties${p.size ? `?${p}` : ''}`;
  };
  const countFor = (cat: Category | null) => all.filter(l => (!cat || l.category === cat) && l.status === 'Available').length;
  const field = 'h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30';

  return (
    <>
    <section className="grain relative overflow-hidden bg-ink text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={unsplash(photoPool[category ?? 'house-sale'][category ? 0 : 1]).replace('w=1200', 'w=2000')} alt="" className="slow-zoom absolute inset-0 h-full w-full object-cover opacity-45" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/30" />
      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6">
        <p className="eyebrow eyebrow-line fade-up text-gold-light">{meta ? 'Collection' : 'Browse'}</p>
        <h1 className="font-display fade-up d1 mt-4 text-4xl font-medium sm:text-6xl">{meta ? meta.label : 'All spaces'}</h1>
        <p className="fade-up d2 mt-3 max-w-xl text-white/70">{meta ? meta.blurb : 'Homes, shortlets, hotel rooms, shops, offices and land across Kaduna, Abuja, Lagos and Kano.'}</p>
      </div>
    </section>
    <div className="relative mx-auto -mt-10 max-w-7xl px-4 pb-20 sm:px-6">
      <nav aria-label="Property type" className="scroll-x -mx-4 flex gap-2 px-4 sm:mx-0 sm:px-0">
        <Link href={link(null)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${!category ? 'border-gold bg-ink text-gold-light shadow-lg' : 'border-border bg-card shadow-sm hover:border-gold/60'}`}>All <span className="ml-1 opacity-60">{countFor(null)}</span></Link>
        {categories.map(c => (
          <Link key={c.id} href={link(c.id)} className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${category === c.id ? 'border-gold bg-ink text-gold-light shadow-lg' : 'border-border bg-card shadow-sm hover:border-gold/60'}`}>
            {c.label} <span className="ml-1 opacity-60">{countFor(c.id)}</span>
          </Link>
        ))}
      </nav>

      <form method="get" className="gold-frame mt-5 grid gap-3 rounded-2xl bg-card p-5 shadow-[0_20px_50px_-35px_rgba(12,11,9,0.45)] sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto]">
        {category && <input type="hidden" name="category" value={category} />}
        <label className="text-xs font-medium text-muted-foreground">Keyword<input name="q" defaultValue={sp.q} placeholder="Area, street, feature" className={`${field} mt-1 font-normal text-foreground`} /></label>
        <label className="text-xs font-medium text-muted-foreground">City
          <select name="city" defaultValue={sp.city ?? 'all'} className={`${field} mt-1 font-normal text-foreground`}><option value="all">All cities</option>{cities.map(c => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="text-xs font-medium text-muted-foreground">Max price{meta?.unit ? ` (${meta.unit.replace('/ ', 'per ')})` : ''}
          <input name="max" type="number" min={0} step={1000} defaultValue={sp.max} placeholder="Any" className={`${field} mt-1 font-normal text-foreground`} />
        </label>
        {hasBeds ? (
          <label className="text-xs font-medium text-muted-foreground">Bedrooms
            <select name="beds" defaultValue={sp.beds ?? ''} className={`${field} mt-1 font-normal text-foreground`}><option value="">Any</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}+</option>)}</select>
          </label>
        ) : <span className="hidden lg:block" />}
        <label className="text-xs font-medium text-muted-foreground">Sort
          <select name="sort" defaultValue={sp.sort ?? ''} className={`${field} mt-1 font-normal text-foreground`}><option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="new">Newest</option></select>
        </label>
        <button className="btn-gold inline-flex h-10 items-center justify-center gap-2 self-end rounded-lg px-5 text-sm"><SlidersHorizontal className="size-4" />Apply</button>
      </form>

      <div className="mt-6 flex items-center justify-between text-sm text-muted-foreground">
        <p>{list.length} {list.length === 1 ? 'result' : 'results'}</p>
        <Link className="hover:underline" href={`${link(category)}${link(category).includes('?') ? '&' : '?'}show=${sp.show === 'all' ? 'available' : 'all'}`}>{sp.show === 'all' ? 'Only show available' : 'Include let, sold and reserved'}</Link>
      </div>

      {list.length ? (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map(l => <ListingCard key={l.id} listing={l} />)}</div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <p className="font-semibold">Nothing matches those filters yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Try another city, a higher budget, or clear the keyword.</p>
          <Link href={link(category).split('?')[0] + (category ? `?category=${category}` : '')} className="mt-4 inline-block text-sm font-medium text-gold-dark hover:underline">Clear filters</Link>
        </div>
      )}
    </div>
    </>
  );
}
