'use client';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Photo } from './photo';
import type { Category } from '@/lib/types';

/** Main photo with room thumbnails. The first image is the outside view. */
export function Gallery({ images, category }: { images: { src: string; label: string }[]; category: Category }) {
  const [i, setI] = useState(0);
  // Warm the browser cache so switching photos is instant.
  useEffect(() => {
    images.slice(1).forEach(img => { const pre = new Image(); pre.src = img.src; });
  }, [images]);
  const go = (d: number) => setI((i + d + images.length) % images.length);
  const current = images[i];
  return (
    <div>
      <div className="gold-frame group relative overflow-hidden rounded-3xl bg-ink shadow-[0_40px_80px_-50px_rgba(12,11,9,0.7)]">
        <Photo key={current.src} src={current.src} category={category} eager className="fade-up aspect-[16/10] w-full object-cover" />
        <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold-light">{current.label}</span>
        {images.length > 1 && <>
          <span className="glass absolute right-4 top-4 rounded-full px-3 py-1 text-xs text-white/90">{i + 1} / {images.length}</span>
          <button onClick={() => go(-1)} aria-label="Previous photo" className="glass absolute left-4 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"><ChevronLeft className="size-5" /></button>
          <button onClick={() => go(1)} aria-label="Next photo" className="glass absolute right-4 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"><ChevronRight className="size-5" /></button>
        </>}
      </div>
      {images.length > 1 && (
        <div className="scroll-x mt-3 flex gap-3">
          {images.map((img, n) => (
            <button key={img.src} onClick={() => setI(n)} aria-label={`Show ${img.label}`} aria-current={n === i}
              className={`group/t relative h-20 w-28 shrink-0 overflow-hidden rounded-xl ring-2 transition sm:h-24 sm:w-36 ${n === i ? 'ring-gold' : 'ring-transparent opacity-75 hover:opacity-100'}`}>
              <Photo src={img.src.replace('w=1200', 'w=400')} category={category} className="h-full w-full object-cover" />
              <span className="img-shade absolute inset-0" />
              <span className="absolute bottom-1.5 left-2 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-white">{img.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
