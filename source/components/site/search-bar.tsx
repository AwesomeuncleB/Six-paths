'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, Search } from 'lucide-react';
import { categories, cities } from '@/lib/catalog';
import { browsePath } from '@/lib/urls';

type Values = { category?: string; city?: string; q?: string };

/** One rounded bar on a wide screen, one panel on a phone. A plain GET form, so it also works before the script loads. */
export function SearchBar({ values = {}, keep = {} }: { values?: Values; keep?: Record<string, string | undefined> }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const search: Record<string, string> = {};
    new FormData(e.currentTarget).forEach((v, k) => { const t = String(v).trim(); if (t) search[k] = t; });
    start(() => router.push(browsePath(search)));
  }
  const part = 'block cursor-pointer rounded-input border border-line-input px-4 py-2 text-sm font-semibold transition-colors hover:bg-cream has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-gold-dark md:rounded-chip md:border-0 md:px-6';
  const line = 'md:relative md:before:absolute md:before:inset-y-3 md:before:left-0 md:before:w-px md:before:bg-line';
  const field = 'block h-6 w-full cursor-pointer truncate border-0 bg-transparent p-0 text-base font-normal text-text outline-none placeholder:text-text-muted';
  return (
    <form action="/properties" onSubmit={submit} role="search" aria-label="Find a property"
      className="grid grid-cols-2 gap-2 rounded-photo border border-line bg-surface p-3 text-text shadow-float md:grid-cols-[1fr_1fr_1.4fr_auto] md:items-center md:gap-0 md:rounded-chip md:p-2">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <label className={part}>Type
        <select key={values.category} name="category" defaultValue={values.category ?? ''} className={`${field} -ml-1`}>
          <option value="">All types</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </label>
      <label className={`${part} ${line}`}>City
        <select key={values.city} name="city" defaultValue={values.city ?? ''} className={`${field} -ml-1`}>
          <option value="">All cities</option>
          {cities.map(c => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className={`${part} ${line} col-span-2 md:col-span-1`}>Area or keyword
        <input key={values.q} name="q" type="search" defaultValue={values.q} className={`${field} cursor-text`} placeholder="For example, Barnawa" autoComplete="off" />
      </label>
      <button type="submit" disabled={busy} className="focus-ring col-span-2 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-card bg-gold px-6 font-semibold text-ink transition-colors hover:bg-gold-light md:col-span-1 md:rounded-chip">
        {busy ? <LoaderCircle aria-hidden className="size-5 animate-spin" strokeWidth={1.5} /> : <Search aria-hidden className="size-5" strokeWidth={2} />}Search
      </button>
    </form>
  );
}
