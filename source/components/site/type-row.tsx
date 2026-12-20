import Link from 'next/link';
import { BedDouble, Building2, ConciergeBell, House, KeyRound, LandPlot, LayoutGrid, Store, type LucideIcon } from 'lucide-react';
import { categories } from '@/lib/catalog';
import type { Category } from '@/lib/types';

const icons: Record<Category, LucideIcon> = {
  'house-rent': KeyRound, 'house-sale': House, shortlet: BedDouble, hotel: ConciergeBell, shop: Store, office: Building2, land: LandPlot,
};

/** The row of listing types with icons. Browse passes `active` and gets an "All" link. Home leaves it out. */
export function TypeRow({ href, count, active }: { href: (c: Category | null) => string; count: (c: Category | null) => number; active?: Category | null }) {
  const items: { id: Category | null; label: string }[] = [...(active === undefined ? [] : [{ id: null, label: 'All' }]), ...categories];
  return (
    <nav aria-label="Browse by type" className="border-b border-line">
      <ul className="scroll-x -mx-(--gutter) flex px-(--gutter) lg:justify-between">
        {items.map(c => {
          const Icon = c.id ? icons[c.id] : LayoutGrid;
          return (
            <li key={c.label} className="shrink-0">
              <Link href={href(c.id)} aria-current={active === c.id ? 'page' : undefined} className="focus-ring flex flex-col items-center gap-2 rounded-t-input border-b-2 border-transparent px-4 py-3 text-sm text-text-muted -outline-offset-2 transition-colors hover:border-line-input hover:text-text aria-[current=page]:border-text aria-[current=page]:font-semibold aria-[current=page]:text-text">
                <Icon aria-hidden className="size-6" strokeWidth={1.5} />
                <span>{c.label} <span className="font-normal">({count(c.id)})</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
