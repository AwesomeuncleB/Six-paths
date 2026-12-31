'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ImagePlus, MapPin } from 'lucide-react';
import { PhotoPicker } from './photo-picker';
import { Modal, SmallButton } from './ui';
import { useAction } from '@/lib/client';
import { Gallery } from '@/components/site/gallery';
import { photosOf } from '@/lib/listing-photos';
import { StatusPill } from '@/components/site/listing-card';
import { categoryOf, money } from '@/lib/catalog';
import type { Listing } from '@/lib/types';

/** Which listing is open, kept in the URL (?listing=id) so links from the public site land on it. */
export function useListingParam() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('listing');
  const go = (next: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (next) p.set('listing', next); else p.delete('listing');
    router.replace(`/dashboard${p.size ? `?${p}` : ''}`, { scroll: false });
  };
  return [id, (next: string) => go(next), () => go(null)] as const;
}

function EditPhotos({ listing: l, onDone }: { listing: Listing; onDone: () => void }) {
  const { run, busy } = useAction();
  const [photos, setPhotos] = useState(l.photos ?? []);
  const [uploading, setUploading] = useState(false);
  return (
    <div>
      <PhotoPicker value={photos} onChange={setPhotos} onBusy={setUploading} />
      <div className="mt-3 flex gap-2">
        <SmallButton disabled={busy || uploading} onClick={async () => { if (await run({ type: 'listingPhotos', id: l.id, photos })) onDone(); }}>Save photos</SmallButton>
        <SmallButton variant="outline" disabled={busy || uploading} onClick={onDone}>Cancel</SmallButton>
      </div>
    </div>
  );
}

/** A listing as the people who manage it see it: inside the dashboard, without the client checkout. */
export function ListingSheet({ listing: l, onClose, facts, children }: {
  listing: Listing | undefined; onClose: () => void; facts: [string, ReactNode][]; children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  if (!l) return null;
  const c = categoryOf(l.category);
  return (
    <Modal open onClose={() => { setEditing(false); onClose(); }} title={l.title} description={`${c.label} · ${l.city}`} wide>
      <div>
        {editing ? <EditPhotos listing={l} onDone={() => setEditing(false)} /> : <>
          <Gallery images={photosOf(l)} />
          <div className="mt-3"><SmallButton variant="outline" onClick={() => setEditing(true)}><ImagePlus className="size-3.5" />{l.photos?.length ? 'Change photos' : 'Add photos'}</SmallButton></div>
        </>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-display tabular text-2xl">{money(l.price)}<span className="ml-1 text-sm font-normal text-muted-foreground">{c.unit}</span></p>
          <StatusPill status={l.off ? 'Off' : l.status} />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4" />{l.address}, {l.city}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4 text-sm">
          {facts.map(([k, v]) => <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{l.description}</p>
        {children}
      </div>
    </Modal>
  );
}
