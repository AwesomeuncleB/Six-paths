import Link from 'next/link';
import { lockupWidth, markPath, markWidth, wordPath, wordX } from './logo-paths';

const heights = { sm: 24, md: 28, lg: 48 };
const colours = { gold: 'text-gold', dark: 'text-ink' };

/** The logo drawing: one flat colour, drawn as paths, so it needs no font and no image request. */
export function LogoArt({ kind = 'horizontal', height = 28, label }: { kind?: 'horizontal' | 'mark'; height?: number; label?: string }) {
  const width = kind === 'mark' ? markWidth : lockupWidth;
  const box = 24;
  return (
    <svg viewBox={`0 0 ${width} ${box}`} width={Math.round(width * height / box)} height={height} fill="currentColor" className="block shrink-0" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path d={markPath} />
      {kind === 'horizontal' && <path transform={`translate(${wordX} 20)`} d={wordPath} />}
    </svg>
  );
}

/** The logo as a link. Use gold on dark areas and dark on light areas. */
export function Logo({ href = '/', size = 'md', colour = 'gold' }: { href?: string; size?: keyof typeof heights; colour?: keyof typeof colours }) {
  return (
    <Link href={href} aria-label="Six Paths home" className={`inline-flex min-h-11 shrink-0 items-center rounded-input focus-ring ${colours[colour]}`}>
      <LogoArt height={heights[size]} />
    </Link>
  );
}
