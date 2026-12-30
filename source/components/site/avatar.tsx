import Image from 'next/image';
import { photoUrl } from '@/lib/photos';

/** A person's profile photo, or their initials when they have none. */
export function Avatar({ name, photo, size = 36, className = '' }: { name: string; photo?: string; size?: number; className?: string }) {
  if (photo) return <Image src={photoUrl(photo)} alt="" width={size} height={size} sizes={`${size}px`} className={`shrink-0 rounded-chip object-cover ${className}`} style={{ width: size, height: size }} />;
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-chip bg-gold font-semibold text-ink ${className}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>
      {name.trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase()}
    </span>
  );
}
