# Six Paths

Website for Six Paths Assets Ltd: browse and pay for houses (rent and sale), shortlets, hotel rooms, shop spaces, office spaces and land, with dashboards for tenants and clients, agents, repairers and admins.

## What is in it

- **Browse** by category, city, price, bedrooms and keyword. Each category has its own payment flow:
  - **Rentals** (houses, shops, offices): pay yearly, every 6 months or every 3 months, with no interest. The first payment includes the caution deposit and service charge. Once it is confirmed the space goes off the market, the lease countdown starts, and later instalments wait with a countdown until 30 days before they are due. When a lease ends without renewal, the space goes back on the market by itself (`lib/lifecycle.ts`).
  - **Shortlets**: pay per night for chosen dates, plus a cleaning fee and a refundable caution deposit. Overlapping bookings are rejected.
  - **Sales** (houses and land): outright payment, or a 6 or 12-month plan with no interest. The property is reserved from the deposit and marked sold when fully paid.
  - **Hotels**: pay in full, or pay one night to reserve and settle the balance later.
- **Payment methods**: card, bank transfer, USSD and the Six Paths wallet. Card, transfer and USSD go through Monnify when its keys are set. Without keys they are test payments. See Payments below.
- **Tenant / client dashboard**: account balance, property occupied, rent expiry notice, bills and instalments due, repairs, bookings, purchases and payment history.
- **Agent dashboard**: properties listed under the agent, commission earned, due and pending, and enquiries. New listings need admin approval. Agents and admins open listings inside their dashboard; the client checkout page is only for clients.
- **Repairer dashboard**: job offers, then accept and schedule, start, complete, and get paid after the tenant or admin confirms.
- **Admin dashboard**: payments by category, occupancy, approvals, repair assignment, commission and repair payouts, verification reviews, accounts and commission settings.

## Verification

Each account type has its own checklist (`lib/verification.ts`):

| Account | Checks | Blocks until done |
| --- | --- | --- |
| Client (tenant or buyer) | Email, phone, government ID | Renting or buying |
| Repairer | Email, phone, ID, address | Being assigned jobs |
| Agent | Email, phone, ID, address, agency or company details, written authority to market the property | Listings going live |
| Property owner | Email, phone, ID, address, proof of ownership | Listings going live |

Email and phone use 6-digit codes that expire after 10 minutes, one code a minute at most, cancelled after 5 wrong tries. Every email uses the branded design in `lib/emails.ts`, and new accounts get a welcome email. Email codes go out through Resend when `RESEND_API_KEY` and `EMAIL_FROM` are set. Phone codes are still simulated and shown on screen: add an SMS provider in `lib/messenger.ts` before launch. With `MONNIFY_ENV=live` and no provider, no code is shown. An admin contacts the person and approves the number under Verification. Documents are reviewed by an admin under Verification. Verification documents are stored in Turso in chunks when `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set. Production uploads fail clearly if Turso is not configured; local development uses temporary file storage.

## Photos

Listing photos are free stock images in `public/photos`, with sources in `../IMAGE_CREDITS.md`. `lib/listing-photos.ts` links each photo to its listing. Agents, owners and admins upload photos when they add a listing, or later from the listing in their dashboard. The browser makes each photo smaller first. Photos are saved in the same database as the rest (`lib/photo-store.ts`), and `/api/photos/[id]` shows them. Everybody can add a profile photo from their name in the dashboard menu. A listing with no photo shows a house icon. Replace the stock photos with real photos of each property before launch.

## Addresses and search engines

- `lib/urls.ts` builds every public address: `/rent`, `/hotels/kaduna`, `/properties/3-bedroom-bungalow-barnawa-kaduna-l-rent-1`. The ID at the end finds the listing. A type and city page exists only with 2 or more available listings.
- `proxy.ts` sends old addresses to the new ones in one step, and answers 410 for sold listings when the visitor is not signed in.
- `lib/seo.ts` has the titles, descriptions, share images and structured data.
- `scripts/share-images.mjs` runs before each build and makes the share images in `public/share`.
- **Search engines skip the whole site until `SEARCH_INDEXING=on` is set.** Set it when the real listings are loaded, then deploy again. Set `NEXT_PUBLIC_SITE_URL` if the site gets its own domain.

## Commission

The default commission is 10% of deal value. On listings under an agent, the agent gets 8% and Six Paths gets 2%. On listings Six Paths handles directly, Six Paths gets the full 10%. Agents and property owners choose how they pay Six Paths (`lib/plans.ts`). On the percentage plan, the split above applies. Agents start on commission, with no limit on listings. Property owners and hotels start on the Free plan, with one active listing, and the site asks them to choose a monthly plan when they add more. An agent can choose a monthly plan too, to keep the full commission. On a monthly plan (Starter, Growth or Business), they pay for a month first, keep the full commission, and have room for a number of active listings. Each hotel room counts as one listing. Sold properties and listings that the lister turned off do not count. For more listings than Business there is Enterprise: the lister contacts Six Paths, and the super admin records the agreed plan under People. When an owner's paid month ends, one listing stays on the site and the others are turned off until the lister pays again. The super admin sets the prices and limits under Settings. There is no automatic charge: if a lister does not renew, the percentage plan applies again and the listings stay live.

The repair fee defaults to 0% while that structure is being decided. All three rates can be changed under Admin → Settings.

## Accounts

Sign-up creates client, agent, property owner or repairer accounts. Repairers need admin approval. Passwords are hashed with PBKDF2, and sessions are signed HTTP-only cookies. Demo logins are listed in `../DEMO-ACCOUNTS.md`.

- Phone numbers are saved in one format: `+2348031234567`.
- 5 wrong passwords in a row lock sign-in for 15 minutes.
- **Forgot password** emails a 6-digit code. It works for 10 minutes. A new password signs out every other device. In production this needs Resend. In development, the code is in the server log.
- Demo accounts and sample listings show only on a local copy (`lib/demo.ts`). A hosted site starts empty. Set `DEMO_DATA=on` to bring them back on a test site.
- Admins with a real account also need a 6-digit code from their email at sign-in, once Resend is connected.
- Admin sign-ins and changes are listed in Settings, Admin activity.
- The first admin is the super admin: they change settings, see admin activity, and add sub-admins under Team. Each sub-admin can open only the areas they were given (`lib/access.ts`).
- Set `ADMIN_HOST` to give admins their own address (`lib/hosts.ts`, `proxy.ts`). Admins then sign in only there, and other people only on the main site.
- Signing out ends the session on the server.
- One visitor can send 10 enquiries and create 10 accounts in an hour (`lib/limit.ts`).
- ID numbers are encrypted while they wait for review. After the decision only the last 4 characters are kept.
- Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first real admin. The account is created at its first sign-in.

## Payments

1. The site checks the action, then opens a payment on Monnify for the exact amount (`lib/payments.ts`). The payer pays on Monnify's page, so card details never reach this site.
2. The payer returns to `/payments/[reference]`. Monnify also calls `/api/webhooks/monnify`, even if the payer closed the page.
3. Both ask Monnify for the real status, then run the action once. If the action is no longer possible, for example when somebody else rented the space, the money goes to the payer's wallet.

To set it up:

1. Copy the sandbox API key, secret key and contract code from the Monnify dashboard into `MONNIFY_API_KEY`, `MONNIFY_SECRET_KEY` and `MONNIFY_CONTRACT_CODE`.
2. In Monnify, set the transaction completion webhook to `https://<your address>/api/webhooks/monnify`.
3. Set `NEXT_PUBLIC_SITE_URL` to your address.
4. For real money, change to the live keys and set `MONNIFY_ENV=live`. Payments stay closed until `AUTH_SECRET` and Turso are set. Live data is kept in its own record, which starts empty. Test accounts, listings and wallet balances do not carry over, even in the same database.

## Data

Each kind of record has its own table (`lib/db.ts`): users, listings, payments, leases, bookings, purchases, bills, repairs, commissions, enquiries, notices, payment intents, admin activity and limits. A row keeps the whole record as JSON, and the values that pages search or sort by in their own indexed columns.

- **Turso** holds the tables when `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set. A hosted site needs it.
- **A temp file** holds them for local work. To start over, delete `sixpaths_store_tables.json` from your temp folder.

How code uses it:

- Pages ask for the rows they need with `read(find(...), tally(...))`. All the questions in one call are one trip to the database.
- Changes go through `change` in `lib/store.ts`. It loads some records, runs the change, and saves everything together or not at all. If somebody else changed one of the records first, it starts again.
- `lib/scope.ts` lists what each action loads. An action cannot see a record that was not loaded, so add new needs there.
- `lib/tick.ts` does the work that comes with time, such as ending leases. It runs at most once a minute, when somebody uses the site.

The tables are made on first use. If the database has the single record that earlier versions used (`workspace`), it is copied into the tables once, and the old record stays as a backup. Live payments use their own tables, which start empty.

Dashboards show the newest 200 records of each kind for one person. Admin lists load 25 at a time. `vercel.json` keeps the server in Frankfurt, near the database.

## Bank transfers

A hosted site uses these until Monnify is live (`lib/manual.ts`):

1. The payer gets the bank account and a reference at `/payments/[reference]`, sends the money, and uploads the receipt.
2. The property, the dates or the rooms are kept for the payer while the receipt is checked.
3. An admin with access to payments looks for the money in the bank account, then confirms or rejects the payment under Payments. Only a confirmation starts the lease, booking, plan or top-up.
4. If the place is no longer available at that moment, the money goes to the payer's wallet.

Only the payer and those admins can open a receipt. The first time a hosted site starts with this version, it removes the test payments from before and what came from them. A copy stays in the table `test_backup`.

## Owners' money

Clients pay Six Paths, and Six Paths pays the owner (`lib/owed.ts`). Each payment leaves a row in `owed` with the owner's part. The commission for the whole deal comes out of the first payment. Caution deposits are kept apart, and go back to the client or, for damage, to the owner. Money for a stay is ready one day after check-in.

The site records payouts. It does not send money. An owner adds their own bank account under their name, and an agent adds the property owner's account on each listing. Account numbers are locked with `AUTH_SECRET`, and only admins who handle payments see them in full.

## Prices

Agents and owners change their own prices at any time, without an approval (`lib/prices.ts`). The listing shows the last price for 90 days. A client who started to pay keeps the price they saw for 3 days, or for good when they send a receipt in that time. Leases, bookings and purchases never change. Buttons that matter ask first (`confirm` in `lib/client.ts`).

## Development

```
npm ci
npm run dev       # http://localhost:3000
npm run build
npm run lint
```

Copy `.env.example` to `.env.local` and set `AUTH_SECRET` for anything beyond local testing.
