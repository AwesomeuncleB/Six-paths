'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Menu, X } from 'lucide-react';
import { Logo } from './logo';
import { categories } from '@/lib/catalog';

export function SiteHeader({ user }: { user: { name: string } | null }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const params = useSearchParams();
  const active = path.startsWith('/properties') ? params.get('category') ?? 'all' : '';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const clear = path === '/' && !scrolled && !open;
  return (
    <header className={`sticky top-0 z-40 text-white transition-[background-color,border-color] duration-300 ${clear ? 'border-b border-transparent bg-transparent' : 'border-b border-gold/15 bg-ink/90 backdrop-blur-xl'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Categories" className="ml-2 hidden items-center gap-0.5 xl:flex">
          {categories.map(c => (
            <Link key={c.id} href={`/properties?category=${c.id}`} className={`relative px-3 py-2 text-[0.8rem] uppercase tracking-[0.14em] transition-colors after:absolute after:inset-x-3 after:-bottom-0.5 after:h-px after:origin-left after:bg-gold after:transition-transform ${active === c.id ? 'text-gold-light after:scale-x-100' : 'text-white/75 after:scale-x-0 hover:text-white hover:after:scale-x-100'}`}>{c.short}</Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          {user ? (
            <Link href="/dashboard" className="btn-gold inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-5 text-sm"><LayoutDashboard className="size-4" />My dashboard</Link>
          ) : (
            <>
              <Link href="/signin" className="whitespace-nowrap rounded-full px-4 py-2 text-sm text-white/85 hover:text-white">Sign in</Link>
              <Link href="/signup" className="btn-gold inline-flex h-10 items-center whitespace-nowrap rounded-full px-5 text-sm">Create account</Link>
            </>
          )}
        </div>
        <button className="ml-auto rounded-md p-2 text-white/85 sm:ml-0 xl:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-white/10 px-4 pb-4 xl:hidden">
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
