# Open questions

Facts and decisions that the redesign needs. Nothing here is guessed in the site.

## Company facts (placeholders until known)

1. Office address, phone number and email for the footer and contact page.
   Put the answers in `source/lib/company.ts`. The site shows "To be added" until then.
2. Text for the About, Contact, Terms, Privacy and Help pages. These 5 pages exist with placeholder text, and search engines do not index them. A lawyer must write or check Terms and Privacy.
3. Are all payment plans interest-free? The sentence "Every plan is interest-free" is on hold. The plan bullets also say "no interest", and so do the listing pages. Should those stay?
4. Are "Development" and "Management" services active today?
5. Do you own a domain? The canonical host needs one final address.

## Conflicts in the brief

6. City pages. The rule is at least 2 real listings for each category and city page. The current data gives only 2 such pages: hotels in Kaduna and shops in Kaduna. The example pages /rent/kaduna, /buy/abuja and /shortlets/abuja do not qualify yet.
7. Demo data. All current listings are samples. Search engines must not index sample listings as real offers. Proposal: build all the SEO work, but keep the site on noindex until real listings are loaded.
8. Cities. Kano has no listings. Lagos has one listing, and it is reserved. The home page text names both cities. Keep them?
9. 410 for rented listings. The site puts a space back on the market when its lease ends. A 410 tells search engines that the page is gone for good. Proposal: use 410 for sold and removed listings only. Use a noindex status page for rented listings.
10. Closed. Header links are 15 px, as a single exception to the type scale.
11. Save button. Built with the proposal: saved listings stay in a cookie on the visitor's device, with a "Saved listings" page. There is no database change. Is that enough, or must they follow the account?
12. Location map. Listings have no coordinates, and no map provider is chosen. Which provider, and may the site show the exact address?
13. "Clean 301, then 410" and redirects must not affect agents and admins, who open listings in the dashboard. This behaviour stays.
14. "List a property" opens the owner sign-up. Agents and admins go to their own listings. Tenants and repairers do not see it, because their accounts cannot add a listing. Is that correct?

## Lister plans

- What is the monthly subscription price? The plan stays closed until an admin sets it under Settings.
- On the monthly plan, Six Paths takes no share of deals. Confirm this, or give the reduced percentage.
- Sale of a property on the monthly plan: should the same rule apply?

## Content to fix

15. The listing "Luxury 2-bed shortlet, Maitama" uses a word that the brief does not allow. Proposal: "2-bedroom shortlet, Maitama".

## Features seen in research, not built

- Map search, price alerts, reviews and ratings, price history, mortgage tools, and date search on the home page. Do you want any of these later?

## Logo

- Nobody has checked the new mark against registered trademarks. Check it before you print signs or register it.

## SEO changes to approve

- RESEARCH.md lists 5 corrections to the brief. The main one: sign-in and sign-up use noindex, and robots.txt does not block them.

## Outside this brief

16. Is AUTH_SECRET set on Vercel? Without it, the app uses a default value that is in the code, and sign-in sessions are not safe. Set it before launch.
17. Create a Turso database and add its URL and token to the host. Without a database, changes on the live site do not persist.
23. Create a Monnify account and add the sandbox keys to the host. Test a payment there before you ask Monnify for live access.
24. Which email address must password reset codes come from? This needs a domain and a Resend account.
25. Which SMS provider do you want for phone codes? Until then, phone codes show on screen, so phone verification proves nothing.
26. The Six Paths wallet holds customer money. Ask a lawyer or Monnify if this needs a licence in Nigeria.

## Photos

18. All photos are stock photos from Unsplash. They do not show the real properties. Real photos are needed before launch.
19. The home page banner and two listing covers are 3D renders. The house in the owner section is one too. The banner house is not in Nigeria. Do you have a photo of a Six Paths property for the banner?
20. A new listing now shows a house icon until it has a photo. Before, the site gave it a random stock photo. The site has no photo upload yet. When do you want it?

## Choices that replace the brief (your request of 20 December 2026)

21. The home page follows the Airbnb pattern. It has a rounded search bar, photo rows, and cards with no box. The small "Flexible rent" labels left the cards. The payment plans are on each listing page.
22. The listing page shows the address with a Google Maps link. An embedded map still needs item 12.
