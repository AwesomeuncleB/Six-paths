'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { categories, cities } from '@/lib/catalog';

export function SearchBar() {
  const router = useRouter();
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('all');
  const [q, setQ] = useState('');
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (category !== 'all') p.set('category', category);
    if (city !== 'all') p.set('city', city);
    if (q.trim()) p.set('q', q.trim());
    router.push(`/properties?${p}`);
  }
  const select = 'h-12 w-full appearance-none bg-transparent px-4 text-sm text-white outline-none [&>option]:text-black';
  return (
    <form onSubmit={submit} className="grid overflow-hidden rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur sm:grid-cols-[1fr_1fr_1.4fr_auto]">
      <label className="border-b border-white/10 sm:border-b-0 sm:border-r">
        <span className="sr-only">Type</span>
        <select className={select} value={category} onChange={e => setCategory(e.target.value)}>
          <option value="all">All types</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <label className="border-b border-white/10 sm:border-b-0 sm:border-r">
        <span className="sr-only">City</span>
        <select className={select} value={city} onChange={e => setCity(e.target.value)}>
          <option value="all">All cities</option>
          {cities.map(c => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>
        <span className="sr-only">Area or keyword</span>
        <input className="h-12 w-full bg-transparent px-4 text-sm text-white outline-none placeholder:text-white/45" placeholder="Area or keyword, e.g. Barnawa, pool" value={q} onChange={e => setQ(e.target.value)} />
      </label>
      <button className="btn-gold m-1.5 inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm sm:h-auto"><Search className="size-4" />Search</button>
    </form>
  );
}
