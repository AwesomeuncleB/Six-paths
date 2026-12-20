import { InfoPage } from '@/components/site/info-page';
import { contactRows } from '@/lib/company';

// Placeholder text. Remove the noindex rule when the real text is ready.
export const metadata = {
  title: 'Contact',
  description: 'How to contact Six Paths Assets Ltd by phone, by email or at the office.',
  alternates: { canonical: '/contact' },
  robots: { index: false, follow: true },
};

export default function ContactPage() {
  return (
    <InfoPage path="/contact" title="Contact">
      <dl className="grid gap-4">
        {contactRows.map(r => (
          <div key={r.label}>
            <dt className="text-sm text-text-muted">{r.label}</dt>
            <dd>{r.value ? (r.href ? <a href={r.href} className="focus-ring inline-flex min-h-11 items-center text-gold-dark underline underline-offset-4">{r.value}</a> : r.value) : 'To be added'}</dd>
          </div>
        ))}
      </dl>
      <p>To ask about a listing, open the listing and send an enquiry.</p>
    </InfoPage>
  );
}
