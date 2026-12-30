import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth';
import { isAdminHost } from '@/lib/hosts';
import { siteUrl } from '@/lib/seo';
import { getStore } from '@/lib/store';
import { browsePath, cityFromSlug, hasCityPage, listingFromSlug, listingPath, typeFromSlug, type BrowseValues } from '@/lib/urls';
import { categories } from '@/lib/catalog';

export const config = { matcher: ['/((?!_next/|api/|.*\\..*).*)'] };

/** The only pages that the admin address has. The rest of the site opens at its own address. */
const adminPages = ['dashboard', 'signin', 'forgot-password'];

/** Splits the admin address from the site, sends old and incorrect addresses to the correct one in one step, and answers 410 for sold listings. */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const [first, second, third] = pathname.split('/').filter(Boolean);
  const go = (path: string, status: 301 | 307) => {
    const url = new URL(path, request.url);
    const response = NextResponse.redirect(url, status);
    // A permanent redirect is kept for an hour only, so a renamed listing does not stay stuck in a browser.
    response.headers.set('Cache-Control', status === 301 ? 'public, max-age=3600' : 'no-store');
    return response;
  };

  if (isAdminHost(request.headers.get('host'))) {
    if (!first) return go('/dashboard', 307);
    if (!adminPages.includes(first)) return NextResponse.redirect(`${siteUrl}${pathname}${request.nextUrl.search}`, 307);
    const response = NextResponse.next();
    response.headers.set('X-Robots-Tag', 'noindex');
    return response;
  }
  if (!first) return NextResponse.next();
  const values = Object.fromEntries(searchParams) as BrowseValues;

  if (first === 'properties' && !second) {
    const { category, city } = values;
    const type = categories.find(c => c.id === category)?.id;
    if (!type) return NextResponse.next();
    const known = city && cityFromSlug(city);
    return go(browsePath({ ...values, city: known || undefined }, !!known && hasCityPage((await getStore()).listings, type, known)), 301);
  }

  if (first === 'properties') {
    if (third) return NextResponse.next();
    const listing = listingFromSlug((await getStore()).listings, second);
    if (!listing || listing.status === 'Pending approval') return NextResponse.next();
    // A signed-in buyer can still open the listing they bought.
    if (listing.status === 'Sold' && !request.cookies.has(SESSION_COOKIE)) return NextResponse.rewrite(new URL('/sold', request.url), { status: 410 });
    const right = listingPath(listing);
    return pathname === right ? NextResponse.next() : go(`${right}${request.nextUrl.search}`, 301);
  }

  const type = typeFromSlug(first);
  const named = second ?? values.city;
  const city = named && cityFromSlug(named);
  if (!type || third || !city) return NextResponse.next();
  const exists = hasCityPage((await getStore()).listings, type, city);
  const right = browsePath({ ...values, category: type, city }, exists);
  if (second && exists) return second === city.toLowerCase() ? NextResponse.next() : go(right, 301);
  // The number of listings in a city changes, so these two are temporary.
  return !second && !exists ? NextResponse.next() : go(right, 307);
}
