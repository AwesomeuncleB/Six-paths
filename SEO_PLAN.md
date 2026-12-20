# SEO plan (approved and built, 20 December 2026)

## Address map

| Page | Now | New |
|---|---|---|
| All listings | /properties | /properties (no change) |
| Houses for rent | /properties?category=house-rent | /rent |
| Houses for sale | /properties?category=house-sale | /buy |
| Shortlets | /properties?category=shortlet | /shortlets |
| Hotel rooms | /properties?category=hotel | /hotels |
| Shops | /properties?category=shop | /shops |
| Offices | /properties?category=office | /offices |
| Land | /properties?category=land | /land |
| Type and city | ?category=hotel&city=Kaduna | /hotels/kaduna |
| Listing | /properties/l-rent-1 | /properties/3-bedroom-bungalow-barnawa-kaduna-l-rent-1 |

A type and city page exists only with 2 or more available listings. Today that gives /hotels/kaduna and /shops/kaduna. With fewer, the address sends visitors to the type page for that city, for example /rent?city=Lagos, with a temporary redirect (307).

## Redirects (301, one step)

- Each old type address goes to its new address.
- Each old listing address goes to its new address. A wrong title part also goes to the correct one. The ID at the end finds the listing.
- Extra filters stay on the address, for example ?max=5000000.
- Dashboard links do not change. Agents and admins still open listings in the dashboard.

## What search engines see

| Page | Index? | In sitemap? |
|---|---|---|
| Home, all listings, type pages, type and city pages | Yes | Yes |
| Available listings | Yes | Yes, with the last change date |
| Pages with price, bedroom, order or keyword filters | No (noindex, follow) | No |
| Rented or reserved listings | No. The page stays and shows its status | No |
| Sold listings | 410 (gone). A signed-in buyer still sees the page | No |
| Addresses that never had a listing | 404 | No |
| Dashboard, sign in, sign up, saved, pages with placeholder text | No | No |

## robots.txt

```
User-agent: *
Disallow: /api/
Disallow: /dashboard
Sitemap: https://<final address>/sitemap.xml
```

Sign-in pages are not blocked here. Search engines must open a page to read its noindex tag.

## On each page

- One title and one description of its own, one main address (canonical), and a share image per listing.
- Structured data: company, site, breadcrumb, and listing with price. No ratings.

## Until real listings are loaded

All listings are samples. The site stays out of search results until SEARCH_INDEXING=on is set on Vercel and the site is deployed again.
