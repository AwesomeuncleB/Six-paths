# Research

Date: 20 December 2026. We copy patterns only. We do not copy layouts, text, images, code or brand elements.

## How each site was checked

| Site | Evidence |
|---|---|
| Airbnb | Opened: home, Abuja page, one listing. Page source read. Listing seen at phone width. |
| Rightmove | Opened: Manchester sale and rent pages, page 2, two listings. Page source read. |
| Booking.com | Opened: Abuja city page. Page source read. Hotel pages refused automated visits. |
| Knight Frank | Opened: home and services pages. Page source read. |
| Zillow, Zoopla, Idealista, Domain | The sites refused automated visits. URL and title patterns come from search results. |
| Realtor.com, Savills, CBRE | The sites refused automated visits. Savills and CBRE have some search-result evidence. |

Each row has one label:

- **Verified**: seen on the page or in its source.
- **Search result**: seen in a search result, not on the page.
- **Unverified**: from general knowledge. Not checked in this research.

Not tested: speed on a slow connection. We noted the size of the page HTML instead.

## Airbnb

| What they do | What we adopt | What we skip |
|---|---|---|
| City page URL `/abuja-nigeria/stays`. The h1 is "Vacation rentals in Abuja". (Verified) | A plain h1 with type and city. | Counts and superlatives in titles. |
| The search panel sits beside one photo. Fields have visible labels. (Verified) | A white search panel beside one photo, with no overlay. | Date fields on the home search. |
| Listing order: photos, title, facts, highlights, rooms, amenities, dates, reviews, map, host. (Verified) | Photos, title, facts, description, features, agent, map. | Reviews and ratings. We have none. |
| On a phone, a fixed bar holds the price area and one button. (Verified) | A fixed bottom bar with the price and one button. | The "Get the app" banner. |
| JSON-LD type `VacationRental` on a shortlet. `BreadcrumbList` and `ItemList` on the city page. (Verified) | Breadcrumb data, and an accommodation type for shortlets. | `AggregateRating`. |
| The HTML is about 940 KB for one listing. (Verified) | Nothing. | Heavy pages. |

## Booking.com

| What they do | What we adopt | What we skip |
|---|---|---|
| City page URL `/city/ng/abuja.html`. Breadcrumb: Home, Hotels, Nigeria, Abuja. (Verified) | Breadcrumbs on every inner page. | The country level. We work in one country. |
| The title shows the lowest price in Naira. (Verified) | Naira on every page. | "10 best" claims in titles. |
| Each price has its basis beside it: "1 night, 2 adults". (Verified) | The period is always beside the price. | Review scores. |
| An h2 gives the place and the real count. (Verified) | A result count from real data. | "Most booked" claims. |
| Each hotel has a short plain description. (Verified) | Two or three factual sentences on each page. | Guest quotes. |
| Filters sit at the left on desktop. (Unverified) | Filters above the grid. Seven categories do not need a sidebar. | Long filter lists. |

## Zillow

| What they do | What we adopt | What we skip |
|---|---|---|
| City URL `/austin-tx/`. Type URL `/austin-tx-78704/houses/`. (Search result) | Short, lowercase, hyphenated URLs. | Postcode pages. |
| Pages use a path: `/austin-tx/2_p/`. (Search result) | Each page of results has its own URL. | Their URL style. We use `?page=2`. |
| Titles give place, type and count. (Search result) | Place and type in titles. | Counts in titles. They go out of date. |
| Listing pages lead with price, beds, baths and area in one row. (Unverified) | One facts row near the top. | Price estimates and mortgage tools. |

## Realtor.com

| What they do | What we adopt | What we skip |
|---|---|---|
| Results URLs hold the place in the path. (Unverified) | The city in the path. | Upper-case letters and underscores. |
| Facts sit in grouped lists on the listing page. (Unverified) | Features as a plain two-column list. | Price history and school data. |

## Rightmove

| What they do | What we adopt | What we skip |
|---|---|---|
| URLs `/property-for-sale/Manchester.html` and `/property-to-rent/Manchester.html`. (Verified) | Separate pages for rent and buy in each city. | The `.html` ending and capitals. |
| Listing title: "Studio apartment for rent in" plus street, area, city and postcode. (Verified) | Type, action, area and city in the title. | The brand only in the description. We add it to the title. |
| The listing h1 is only the address. (Verified) | The address sits below the h1. | An h1 with no property type. |
| Listing order: photos, address, price, letting details, facts, key features, description. (Verified) | Price and letting details come before the description. | Long blocks of capital letters in descriptions. |
| A deposit is shown as its own line, with an explanation. (Verified) | A plain price table with rent, charges and deposit. | Nothing. |
| A results row has price, address, type, beds, baths and date added. (Verified) | The same facts, in the card order from the brief. | Coloured "Featured" banners. |
| A result count and a sort menu sit above the results. (Verified) | Both. | Alerts and map view. |
| Page 2 has the same title as page 1. Its canonical points to page 1. (Verified) | Nothing. Google advises against this. | This pattern. |
| The footer groups links by resource, search, location and company. (Verified) | City and category links in the footer. | Links to pages that do not exist. |
| No JSON-LD in the pages that we read. (Verified) | Nothing. | This gap. We add JSON-LD. |

## Zoopla

| What they do | What we adopt | What we skip |
|---|---|---|
| URL order is action, type, place: `/for-sale/houses/manchester/`. (Search result) | Action first, then city: `/rent/kaduna`. | A type level. Our stock is too small. |
| Titles read "Houses for sale in Manchester - Zoopla". (Search result) | "Houses for rent in Kaduna" as the base pattern. | Nothing. |
| Extra pages exist for bedrooms and auctions. (Search result) | Nothing yet. | Thin pages for each filter. |

## Idealista

| What they do | What we adopt | What we skip |
|---|---|---|
| One pattern serves many cities and types. (Search result) | One template for every category and city page. | Nothing. |
| Sort URLs such as `?ordenado-por=` appear in search results. (Search result) | Nothing. | Sort URLs in the index. Ours point to the clean page. |

## Domain

| What they do | What we adopt | What we skip |
|---|---|---|
| City URL `/sale/melbourne-vic-3000/`. House URL `/sale/melbourne-vic-3000/house/`. (Search result) | Action, then place. | The type level. |
| Several copies of one city page appear with different counts. (Search result) | Nothing. | Duplicate pages. We use one URL for each page. |

## Knight Frank

| What they do | What we adopt | What we skip |
|---|---|---|
| Dark header, plain mark, and a lot of white space. (Verified) | A flat dark header and a simple mark. | The large banner photo. |
| "Global services": flat tinted cards with a heading and one or two sentences. No icons or numbers. (Verified) | Four plain service cards for "What we do". | The carousel. All four cards stay visible. |
| Section heading on the left, "View all" on the right. (Verified) | The same for "Featured listings". | Nothing. |
| Navigation separates property search, services, research and contact. (Verified) | Listings in the header. Company pages in the footer. | Large menus. |
| The title names the service and the company. (Verified) | The same for our company pages. | Broad claims such as "integrated solutions". |

## Savills and CBRE

| What they do | What we adopt | What we skip |
|---|---|---|
| Savills has separate pages for consultancy, development and project management. (Search result) | Short text for each service on the home page. | Service pages, until you supply real content. |
| CBRE groups services by client need, such as "Manage properties and portfolios". (Search result) | Say who each service is for. | Corporate jargon. |

## 10 design decisions

1. The home hero has a search panel beside one photo. No text sits on a photo. (Airbnb)
2. The price and its period always sit together. (Booking.com)
3. The listing title states the property type. The address is below it. (Rightmove, improved)
4. One facts row sits near the top of each listing. (Airbnb, Rightmove)
5. Costs appear in a plain table. The caution deposit has its own row. (Rightmove)
6. On a phone, a fixed bar shows the price and one button. (Airbnb)
7. Every field has a visible label. (Airbnb)
8. The result count and sort menu sit above the results. (Rightmove)
9. "What we do" is four flat text cards. No icons, numbers or carousel. (Knight Frank)
10. Trust comes from facts: a named agent, a verification status and clear costs. We show no ratings or counts that we cannot prove.

## 10 SEO decisions

1. Category and city URLs use action, then city: `/rent/kaduna`. (Zoopla, Domain)
2. Listing title pattern: "{Type} for {rent or sale} in {area}, {city} | Six Paths". (Rightmove)
3. Category title pattern: "{Category} in {city} | Six Paths". No counts and no "best". (Zoopla)
4. The h1 names the category and city in plain words. (Airbnb)
5. Each page of results has its own URL, title and self-canonical. This follows Google, not Rightmove.
6. Filter and sort URLs point their canonical to the clean page. They stay out of the sitemap.
7. Each description is built from the real facts of the page. (Rightmove repeats the title. We do not.)
8. Breadcrumbs appear on the page and in JSON-LD. (Booking.com, Airbnb)
9. JSON-LD holds only facts that the page shows. No ratings or reviews.
10. The main content stays in the server HTML, and the page stays light. The pages that we read were 214 KB to 1.3 MB of HTML alone.

## Corrections to the brief

1. `numberOfBathroomRooms` does not exist on schema.org. The correct name is `numberOfBathroomsTotal`.
2. Floor size, rooms and bathrooms do not belong to `RealEstateListing`. They belong to the home itself. We nest an accommodation inside the listing.
3. Google removed the sitelinks search box in November 2024. `SearchAction` is harmless, but it brings no Google feature.
4. A page that robots.txt blocks cannot show its noindex to Google. For sign-in and sign-up, use noindex and do not block them in robots.txt. Keep the block for `/api` and `/dashboard`.
5. Google's vacation rental results need a Hotel Center connection. Shortlet data alone does not qualify.

## Sources

- Airbnb: https://www.airbnb.com/abuja-nigeria/stays
- Booking.com: https://www.booking.com/city/ng/abuja.html
- Rightmove: https://www.rightmove.co.uk/property-for-sale/Manchester.html and https://www.rightmove.co.uk/property-to-rent/Manchester.html
- Knight Frank: https://www.knightfrank.com/services
- Zillow (search results): https://www.zillow.com/austin-tx/
- Zoopla (search results): https://www.zoopla.co.uk/for-sale/houses/manchester/
- Idealista (search results): https://www.idealista.com/en/venta-viviendas/madrid-madrid/
- Domain (search results): https://www.domain.com.au/sale/melbourne-vic-3000/house/
- Savills (search results): https://www.savills.co.uk/services/consultancy.aspx
- CBRE (search results): https://www.cbre.com/services
- Google, pagination: https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading
- Google, sitelinks search box: https://developers.google.com/search/blog/2024/10/sitelinks-search-box
- Google, vacation rentals: https://developers.google.com/search/docs/appearance/structured-data/vacation-rental
- Schema.org: https://schema.org/RealEstateListing and https://schema.org/numberOfBathroomsTotal
