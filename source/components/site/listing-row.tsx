'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** A row of cards that scrolls sideways. The arrow buttons show only when there is more to see. */
export function ListingRow({ title, children }: { title: string; children: React.ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState({ start: true, end: true });
  useEffect(() => {
    const el = list.current!;
    const check = () => setAt({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    const size = new ResizeObserver(check);
    size.observe(el);
    el.addEventListener('scroll', check, { passive: true });
    return () => { size.disconnect(); el.removeEventListener('scroll', check); };
  }, []);
  const move = (d: number) => list.current!.scrollBy({ left: d * list.current!.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const arrow = 'focus-ring flex size-11 cursor-pointer items-center justify-center rounded-chip border border-line bg-surface transition-colors hover:border-text disabled:cursor-default disabled:opacity-40 disabled:hover:border-line';
  return (
    <section aria-label={title}>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {!(at.start && at.end) && (
          <div className="hidden gap-2 sm:flex">
            <button type="button" aria-label={`Back: ${title}`} disabled={at.start} onClick={() => move(-1)} className={arrow}><ChevronLeft className="size-5" strokeWidth={1.5} /></button>
            <button type="button" aria-label={`More: ${title}`} disabled={at.end} onClick={() => move(1)} className={arrow}><ChevronRight className="size-5" strokeWidth={1.5} /></button>
          </div>
        )}
      </div>
      <ul ref={list} className="scroll-x -mx-(--gutter) mt-3 flex snap-x scroll-px-(--gutter) gap-4 px-(--gutter) py-1 lg:gap-6 *:w-[78%] *:shrink-0 *:snap-start sm:*:w-[44%] lg:*:w-[calc((100%-4.5rem)/4)]">
        {children}
      </ul>
    </section>
  );
}
