import { InfoPage } from '@/components/site/info-page';
import { company } from '@/lib/company';

// Placeholder text. Remove the noindex rule when the real text is ready.
export const metadata = {
  title: 'About',
  description: 'About Six Paths Assets Ltd. Real estate, development, management and consultation in Nigeria.',
  alternates: { canonical: '/about' },
  robots: { index: false, follow: true },
};

export default function AboutPage() {
  return (
    <InfoPage path="/about" title="About Six Paths">
      <p>{company.tagline}</p>
      <p>We are writing this page. It will tell you about the company and its team.</p>
    </InfoPage>
  );
}
