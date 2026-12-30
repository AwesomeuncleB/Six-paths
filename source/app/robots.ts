import type { MetadataRoute } from 'next';
import { absolute } from '@/lib/seo';

/** Sign-in and filter pages are not blocked here. A search engine must open them to read their noindex rule. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: ['/', '/api/photos/'], disallow: ['/api/', '/dashboard'] }, sitemap: absolute('/sitemap.xml') };
}
