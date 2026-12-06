import Link from 'next/link';

/** Brand lockup: the gold mark on a transparent background with a live-text wordmark, so it sits cleanly on any surface. */
export function Logo({ href = '/', size = 'md', tagline = false, tone = 'dark' }: { href?: string; size?: 'sm' | 'md' | 'lg'; tagline?: boolean; tone?: 'dark' | 'light' }) {
  const mark = { sm: 'h-8', md: 'h-10', lg: 'h-16' }[size];
  const word = { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }[size];
  return (
    <Link href={href} className="group inline-flex items-center gap-3 outline-none" aria-label="Six Paths home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" className={`${mark} w-auto drop-shadow-[0_2px_10px_rgba(212,166,62,0.25)] transition-transform group-hover:scale-105`} />
      <span className="flex flex-col leading-none">
        <span className={`gold-text whitespace-nowrap font-bold tracking-[0.14em] ${word}`}>SIX PATHS</span>
        {tagline && <span className={`mt-1 text-[0.58rem] font-medium tracking-[0.34em] ${tone === 'dark' ? 'text-gold/80' : 'text-gold-dark'}`}>ASSETS LTD</span>}
      </span>
    </Link>
  );
}
