'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, Menu, X } from 'lucide-react';
import { Logo } from './logo';
import { categories } from '@/lib/catalog';

export function SiteHeader({ user }: { user: { name: string } | null }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const params = useSearchParams();
  const active = path.startsWith('/properties') ? params.get('category') ?? 'all' : '';
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 text-white backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Categories" className="ml-4 hidden items-center gap-1 lg:flex">
          {categories.map(c => (
            <Link key={c.id} href={`/properties?category=${c.id}`} className={`rounded-full px-3 py-1.5 text-sm transition-colors ${active === c.id ? 'bg-white/10 text-gold-light' : 'text-white/75 hover:text-white'}`}>{c.short}</Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          {user ? (
            <Link href="/dashboard" className="btn-gold inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm"><LayoutDashboard className="size-4" />My dashboard</Link>
          ) : (
            <>
              <Link href="/signin" className="rounded-full px-4 py-2 text-sm text-white/85 hover:text-white">Sign in</Link>
              <Link href="/signup" className="btn-gold inline-flex h-9 items-center rounded-full px-4 text-sm">Create account</Link>
            </>
          )}
        </div>
        <button className="ml-auto rounded-md p-2 text-white/85 sm:ml-0 lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-white/10 px-4 pb-4 lg:hidden">
          <nav aria-label="Categories" className="grid grid-cols-2 gap-1 py-3">
            {categories.map(c => <Link key={c.id} onClick={() => setOpen(false)} href={`/properties?category=${c.id}`} className="rounded-lg px-3 py-2 text-sm text-white/85 hover:bg-white/5">{c.label}</Link>)}
          </nav>
          <div className="flex gap-2 sm:hidden">
            {user ? <Link href="/dashboard" className="btn-gold flex h-10 flex-1 items-center justify-center rounded-full text-sm">My dashboard</Link> : <>
              <Link href="/signin" className="flex h-10 flex-1 items-center justify-center rounded-full border border-white/20 text-sm">Sign in</Link>
              <Link href="/signup" className="btn-gold flex h-10 flex-1 items-center justify-center rounded-full text-sm">Create account</Link>
            </>}
          </div>
        </div>
      )}
    </header>
  );
}
