'use client';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Button } from '@/components/ui/button';
import type { ListingPhoto } from '@/lib/listing-photos';
import { NoPhoto } from './photo';

/** How the small photos fill the space beside the large one, by how many there are. */
const spans: Record<number, string[]> = { 1: ['@2xl:col-span-2 @2xl:row-span-2'], 2: ['@2xl:col-span-2', '@2xl:col-span-2'], 3: ['@2xl:col-span-2', '', ''] };

/** One large photo and up to four small ones. In a narrow space the photos scroll sideways. Any photo opens the viewer. */
export function Gallery({ images }: { images: ListingPhoto[] }) {
  const [at, setAt] = useState<number | null>(null);
  const opener = useRef<HTMLElement>(null);
  if (!images.length) return <NoPhoto className="aspect-[2/1] w-full rounded-photo" />;
  const n = images.length;
  const small = Math.min(4, n - 1);
  const go = (d: number) => setAt(i => ((i ?? 0) + d + n) % n);
  const round = 'absolute top-1/2 z-10 -translate-y-1/2 rounded-chip bg-surface text-text hover:bg-cream-2';
  const now = images[at ?? 0];
  return (
    <div className="@container relative">
      <ul className={`scroll-x flex snap-x snap-mandatory gap-2 overflow-hidden rounded-photo max-@2xl:overflow-x-auto ${n > 1 ? '@2xl:grid @2xl:aspect-[2/1] @2xl:grid-cols-4 @2xl:grid-rows-2' : ''}`}>
        {images.map((img, i) => (
          <li key={img.src} className={`relative aspect-[4/3] w-full shrink-0 snap-start bg-cream-2 ${n > 1 ? '@2xl:aspect-auto' : '@2xl:aspect-[2/1]'} ${i === 0 ? 'col-span-2 row-span-2' : i > small ? '@2xl:hidden' : spans[small]?.[i - 1] ?? ''}`}>
            <button type="button" onClick={e => { opener.current = e.currentTarget; setAt(i); }} aria-label={`Open photo ${i + 1} of ${n}: ${img.label}`} className="focus-ring absolute inset-0 cursor-pointer -outline-offset-2 transition-opacity hover:opacity-90">
              <Image src={img.src} alt={img.alt} fill loading={i ? 'lazy' : 'eager'} fetchPriority={i ? 'auto' : 'high'} sizes={i ? '(min-width: 768px) 300px, calc(100vw - 32px)' : '(min-width: 1280px) 600px, (min-width: 768px) 50vw, calc(100vw - 32px)'} className="object-cover" />
              <span className="absolute bottom-3 left-3 rounded-chip bg-surface px-3 py-1 text-sm text-text">{img.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {n > 1 && <Button variant="outline" onClick={e => { opener.current = e.currentTarget; setAt(0); }} className="absolute right-3 top-3 text-sm"><Images strokeWidth={1.5} />View all {n} photos</Button>}

      <Dialog.Root open={at !== null} onOpenChange={v => { if (!v) setAt(null); }}>
        <Dialog.Portal>
          <Dialog.Content aria-describedby={undefined} onCloseAutoFocus={e => { e.preventDefault(); opener.current?.focus(); }} onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }} className="on-dark fixed inset-0 z-60 flex flex-col bg-ink text-white outline-none">
            <div className="flex items-center justify-between gap-4 py-2 pl-4 pr-2">
              <Dialog.Title className="font-semibold" aria-live="polite">{now.label}<span className="tabular ml-2 font-normal text-cream-2">{(at ?? 0) + 1} of {n}</span></Dialog.Title>
              <Dialog.Close asChild><Button variant="outline-dark" size="icon" aria-label="Close photos"><X strokeWidth={1.5} /></Button></Dialog.Close>
            </div>
            <div className="relative min-h-0 flex-1">
              <Image key={now.src} src={now.src} alt={now.alt} fill sizes="100vw" className="object-contain p-2" />
              {n > 1 && <>
                <Button size="icon" aria-label="Previous photo" onClick={() => go(-1)} className={`left-3 ${round}`}><ChevronLeft strokeWidth={1.5} /></Button>
                <Button size="icon" aria-label="Next photo" onClick={() => go(1)} className={`right-3 ${round}`}><ChevronRight strokeWidth={1.5} /></Button>
              </>}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
