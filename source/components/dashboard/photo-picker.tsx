'use client';
import { useId, useState } from 'react';
import { ImagePlus, LoaderCircle, Star, X } from 'lucide-react';
import { MAX_PHOTOS, photoUrl } from '@/lib/photos';
import { uploadPhoto } from '@/lib/shrink-photo';

/** Adds, removes and orders the photos of a listing. Photos upload at once, but they show on the site only after the form is saved. */
export function PhotoPicker({ value, onChange, onBusy }: { value: string[]; onChange: (ids: string[]) => void; onBusy?: (busy: boolean) => void }) {
  const id = useId();
  const [left, setLeft] = useState(0);
  const [error, setError] = useState('');
  const room = MAX_PHOTOS - value.length;

  async function add(files: File[]) {
    setError(files.length > room ? `You can add ${MAX_PHOTOS} photos at most.` : '');
    const chosen = files.slice(0, room);
    let ids = value;
    onBusy?.(true);
    // One at a time, so a slow phone connection is not blocked.
    for (const [i, file] of chosen.entries()) {
      setLeft(chosen.length - i);
      try { ids = [...ids, await uploadPhoto(file)]; onChange(ids); } catch (e) { setError(e instanceof Error ? e.message : 'We could not save the photo.'); }
    }
    setLeft(0);
    onBusy?.(false);
  }

  const small = 'focus-ring absolute grid size-8 cursor-pointer place-items-center rounded-chip bg-surface text-text shadow-float hover:bg-cream-2';
  return (
    <div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((p, i) => (
          <li key={p} className="relative aspect-[4/3] overflow-hidden rounded-card bg-cream-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p)} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0
              ? <span className="absolute bottom-1 left-1 rounded-chip bg-surface px-2 py-0.5 text-xs font-semibold">Main photo</span>
              : <button type="button" disabled={!!left} onClick={() => onChange([p, ...value.filter(x => x !== p)])} aria-label={`Make photo ${i + 1} the main photo`} title="Make this the main photo" className={`${small} bottom-1 left-1`}><Star className="size-4" /></button>}
            <button type="button" disabled={!!left} onClick={() => onChange(value.filter(x => x !== p))} aria-label={`Remove photo ${i + 1}`} title="Remove" className={`${small} right-1 top-1`}><X className="size-4" /></button>
          </li>
        ))}
        {room > 0 && (
          <li>
            <label htmlFor={id} className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-card border border-dashed border-line-input text-center text-sm hover:border-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark">
              {left ? <LoaderCircle className="size-5 animate-spin" /> : <ImagePlus className="size-5 text-gold-dark" />}
              {left ? `${left} left` : 'Add photos'}
              <input id={id} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={!!left} className="sr-only" onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) add(files); }} />
            </label>
          </li>
        )}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
      <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_PHOTOS} photos. The first one is the main photo. Use only photos of this property.</p>
    </div>
  );
}
