import { Fragment } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { absolute } from '@/lib/seo';
import { JsonLd } from './json-ld';

/** Home, then the pages above this one, then this page. The last step has no link. */
export function Breadcrumb({ steps, current, path }: { steps?: { label: string; href: string }[]; current: string; path: string }) {
  const above = [{ label: 'Home', href: '/' }, ...(steps ?? [])];
  return (
    <nav aria-label="Breadcrumb">
      <ol className="scroll-x flex items-center gap-2 text-sm whitespace-nowrap text-text-muted">
        {above.map(s => (
          <Fragment key={s.href}>
            <li><Link href={s.href} className="focus-ring inline-flex min-h-11 items-center rounded-input underline underline-offset-4 hover:text-text">{s.label}</Link></li>
            <li aria-hidden><ChevronRight className="size-4" strokeWidth={1.5} /></li>
          </Fragment>
        ))}
        <li aria-current="page" className="truncate">{current}</li>
      </ol>
      <JsonLd data={[{ '@type': 'BreadcrumbList', itemListElement: [...above, { label: current, href: path }].map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.label, item: absolute(s.href) })) }]} />
    </nav>
  );
}
