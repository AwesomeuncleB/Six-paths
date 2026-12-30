import type { Metadata, Viewport } from 'next';
import { Toaster } from '@/components/ui/sonner';
import { PayModeProvider } from '@/components/site/pay-mode';
import { payMode } from '@/lib/gateway';
import { siteUrl } from '@/lib/seo';
import './globals.css';

export const viewport: Viewport = { themeColor: '#ffffff' };

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Six Paths | Homes, shortlets, hotels, shops, offices and land', template: '%s | Six Paths' },
  description: 'Rent, buy, book or lease with Six Paths Assets Ltd. Real estate, development, management and consultation.',
  manifest: '/site.webmanifest',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: '16x16 32x32 48x48' }, { url: '/favicon.svg', type: 'image/svg+xml' }],
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
  openGraph: {
    type: 'website',
    siteName: 'Six Paths',
    locale: 'en_NG',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Six Paths. Real estate, development, management and consultation in Nigeria.' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NG">
      <head>
        <link rel="preload" href="/fonts/inter-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/inter-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <PayModeProvider mode={payMode()}>{children}</PayModeProvider>
        <Toaster position="bottom-right" richColors theme="light" />
      </body>
    </html>
  );
}
