'use client';
import { useState } from 'react';
import { House } from 'lucide-react';

/** A plain frame with a house icon, for listings that have no photo. */
export function NoPhoto({ className = '' }: { className?: string }) {
  return <div role="img" aria-label="No photo yet" className={`flex items-center justify-center bg-cream-2 text-text-muted ${className}`}><House className="size-12" strokeWidth={1} /></div>;
}

/** Photo in the gallery and dashboards. Shows the plain frame when there is no photo or it cannot load. */
export function Photo({ src, className, eager = false }: { src?: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <NoPhoto className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={className} loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} />;
}
