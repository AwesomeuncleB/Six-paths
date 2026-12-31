import { InfoPage } from '@/components/site/info-page';
import { contactRows, socialLinks } from '@/lib/company';

// Placeholder text. Remove the noindex rule when the real text is ready.
export const metadata = {
  title: 'Contact',
  description: 'How to contact Six Paths Assets Ltd by phone, by email or at the office.',
  alternates: { canonical: '/contact' },
  robots: { index: false, follow: true },
};

const link = 'focus-ring flex min-h-11 w-fit items-center rounded-input text-gold-dark underline underline-offset-4 hover:text-text';

export default function ContactPage() {
  return (
    <InfoPage path="/contact" title="Contact">
      <dl className="grid gap-4">
        {contactRows.map(r => (
          <div key={r.label}>
            <dt className="text-sm text-text-muted">{r.label}</dt>
            <dd>{r.links.length ? r.links.map(l => l.href ? <a key={l.text} href={l.href} className={link}>{l.text}</a> : l.text) : 'To be added'}</dd>
          </div>
        ))}
        {socialLinks.length > 0 && (
          <div>
            <dt className="text-sm text-text-muted">Follow us</dt>
            <dd className="flex flex-wrap gap-x-6">{socialLinks.map(l => <a key={l.name} href={l.href} target="_blank" rel="noreferrer" className={link}>{l.name}<span className="sr-only"> (new tab)</span></a>)}</dd>
          </div>
        )}
      </dl>
      <p>To ask about a listing, open the listing and send an enquiry.</p>
    </InfoPage>
  );
}
