'use client';
import { useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { parseSaved, SAVED_COOKIE } from '@/lib/saved';

const read = () => document.cookie.split('; ').find(c => c.startsWith(`${SAVED_COOKIE}=`))?.slice(SAVED_COOKIE.length + 1) ?? '';
const subscribe = (fn: () => void) => { window.addEventListener('saved-change', fn); return () => window.removeEventListener('saved-change', fn); };

export function SaveButton({ id, title, onPhoto = false, className = '' }: { id: string; title: string; onPhoto?: boolean; className?: string }) {
  const router = useRouter();
  const saved = parseSaved(useSyncExternalStore(subscribe, read, () => '')).includes(id);
  function toggle() {
    const ids = parseSaved(read());
    const next = saved ? ids.filter(x => x !== id) : [id, ...ids].slice(0, 50);
    document.cookie = `${SAVED_COOKIE}=${encodeURIComponent(next.join(','))}; path=/; max-age=${next.length ? 31536000 : 0}; samesite=lax`;
    window.dispatchEvent(new Event('saved-change'));
    toast(saved ? 'Listing removed from saved listings.' : 'Listing saved on this device.', saved ? undefined : { action: { label: 'View saved', onClick: () => router.push('/saved') } });
    router.refresh();
  }
  return (
    <button type="button" onClick={toggle} aria-pressed={saved} aria-label={`Save ${title}`} className={`focus-ring flex size-11 cursor-pointer items-center justify-center rounded-chip ${onPhoto ? 'text-white' : 'border border-line bg-surface text-text transition-colors hover:border-text'} ${className}`}>
      <Heart className={`${onPhoto ? 'size-6' : 'size-5'} ${saved ? 'fill-gold' : onPhoto ? 'fill-ink/50' : ''}`} strokeWidth={onPhoto ? 2 : 1.5} />
    </button>
  );
}
