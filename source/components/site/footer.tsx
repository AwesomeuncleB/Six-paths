import Link from 'next/link';
import { categories, cities } from '@/lib/catalog';
import { company, contactRows, socialLinks } from '@/lib/company';
import { payMode } from '@/lib/gateway';
import { openCounts } from '@/lib/listings';
import { browsePath, hasCityPage } from '@/lib/urls';
import { Logo } from './logo';

const companyLinks = [
  { href: '/about', label: 'About' },
  { href: '/signup?role=agent', label: 'List as an agent' },
  { href: '/signup?role=repairer', label: 'Join as a repairer' },
];
const supportLinks = [
  { href: '/help', label: 'Help' },
  { href: '/contact', label: 'Contact' },
  { href: '/saved', label: 'Saved listings' },
  { href: '/signin', label: 'Sign in' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
];

function Column({ title, links, className }: { title: string; links: { href: string; label: string }[]; className?: string }) {
  return (
    <nav aria-label={title} className={className}>
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <ul className="mt-2">
        {links.map(l => <li key={l.href}><Link href={l.href} className="focus-ring inline-flex min-h-11 items-center rounded-input py-2 underline-offset-4 hover:text-white hover:underline">{l.label}</Link></li>)}
      </ul>
    </nav>
  );
}

export async function SiteFooter() {
  const counts = await openCounts();
  const places = categories.flatMap(c => cities
    .filter(city => hasCityPage(counts, c.id, city))
    .map(city => ({ href: browsePath({ category: c.id, city }), label: `${c.label} in ${city}` })));

  return (
    <footer className="on-dark bg-ink text-cream-2">
      <div className="page-width py-(--section-space)">
        <div className="border-b border-ink-border pb-8">
          <Logo />
          <p className="mt-2 max-w-xl">{company.tagline}</p>
        </div>
        <div className="grid grid-cols-2 gap-x-(--gutter) gap-y-8 pt-8 md:grid-cols-4">
          <Column title="Company" links={companyLinks} />
          <Column title="Categories" links={[...categories.map(c => ({ href: browsePath({ category: c.id }), label: c.label })), ...places]} className="row-span-2 md:row-span-1" />
          <Column title="Support" links={supportLinks} />
          <section aria-label="Contact" className="col-span-2 md:col-span-1">
            <h2 className="text-base font-semibold text-white">Contact</h2>
            <dl className="mt-3 grid gap-4">
              {contactRows.map(r => (
                <div key={r.label}>
                  <dt className="text-sm text-line">{r.label}</dt>
                  <dd>{r.links.length ? r.links.map(l => l.href ? <a key={l.text} href={l.href} className="focus-ring flex min-h-11 w-fit items-center rounded-input underline-offset-4 hover:text-white hover:underline">{l.text}</a> : l.text) : 'To be added'}</dd>
                </div>
              ))}
              {socialLinks.length > 0 && (
                <div>
                  <dt className="text-sm text-line">Follow us</dt>
                  <dd className="flex flex-wrap gap-x-6">{socialLinks.map(l => <a key={l.name} href={l.href} target="_blank" rel="noreferrer" className="focus-ring flex min-h-11 items-center rounded-input underline-offset-4 hover:text-white hover:underline">{l.name}<span className="sr-only"> (new tab)</span></a>)}</dd>
                </div>
              )}
            </dl>
          </section>
        </div>
      </div>
      <div className="border-t border-ink-border">
        <div className="page-width flex flex-wrap gap-x-6 gap-y-1 py-4 text-sm">
          <p>© {new Date().getFullYear()} {company.legalName}.</p>
          {['test', 'sandbox'].includes(payMode()) && <p>Payments run in test mode.</p>}
        </div>
      </div>
    </footer>
  );
}
