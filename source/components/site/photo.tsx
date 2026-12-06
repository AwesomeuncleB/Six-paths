'use client';
import { useState } from 'react';
import { fallbackPhoto } from '@/lib/photos';
import type { Category } from '@/lib/types';

/** Listing image that falls back to a local picture if the remote photo cannot load. */
export function Photo({ src, category, className, eager = false }: { src: string; category: Category; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={failed ? fallbackPhoto[category] : src} alt="" className={className} loading={eager ? 'eager' : 'lazy'} onError={() => !failed && setFailed(true)} />;
}
