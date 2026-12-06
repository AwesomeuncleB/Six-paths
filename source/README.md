# Six Paths

Website for Six Paths Assets Ltd: browse and pay for houses (rent and sale), shortlets, hotel rooms, shop spaces, office spaces and land, with dashboards for tenants and clients, agents, repairers and admins.

## What is in it

- **Browse** by category, city, price, bedrooms and keyword. Each category has its own payment flow:
  - **Rentals** (houses, shops, offices): pay yearly, every 6 months or every 3 months, with no interest. The first payment includes the caution deposit and service charge. Once it is confirmed the space goes off the market, the lease countdown starts, and later instalments wait with a countdown until 30 days before they are due. When a lease ends without renewal, the space goes back on the market by itself (`lib/lifecycle.ts`).
  - **Shortlets**: pay per night for chosen dates, plus a cleaning fee and a refundable caution deposit. Overlapping bookings are rejected.
  - **Sales** (houses and land): outright payment, or a 6 or 12-month plan with no interest. The property is reserved from the deposit and marked sold when fully paid.
  - **Hotels**: pay in full, or pay one night to reserve and settle the balance later.
- **Payment methods**: card, bank transfer, USSD and the Six Paths wallet. The gateway is simulated (`lib/gateway.ts`). To go live, implement the same `PaymentGateway` interface with Paystack or Flutterwave.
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

Email and phone use 6-digit codes that expire after 10 minutes, one code a minute at most, cancelled after 5 wrong tries. Sending is simulated (`lib/messenger.ts`) and the code is shown on screen; to go live, implement the `Messenger` interface with an email service and an SMS provider. Documents are reviewed by an admin under Verification. Only the file name is recorded for now: connect file storage (for example Vercel Blob, S3 or Cloudflare R2) to keep the files.

## Photos

Listing photos are free stock images from Unsplash, loaded from their CDN (`lib/photos.ts`). If one fails to load, a local image is shown instead. Replace them with real photos of each property before launch.

## Commission

The default commission is 10% of deal value. On listings under an agent, the agent gets 8% and Six Paths gets 2%. On listings Six Paths handles directly, Six Paths gets the full 10%. The repair fee defaults to 0% while that structure is being decided. All three rates can be changed under Admin → Settings.

## Accounts

Sign-up creates client, agent, property owner or repairer accounts. Repairers need admin approval. Passwords are hashed with PBKDF2, and sessions are signed HTTP-only cookies. Demo logins are listed in `../DEMO-ACCOUNTS.md`.

## Data

All data is kept in one JSON document (`lib/store.ts`) and saved to:
1. Cloudflare D1 when running on Workers,
2. Upstash Redis / Vercel KV when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` and `KV_REST_API_TOKEN`) are set, or
3. a temp file for local development.

**On Vercel, connect Upstash Redis.** Serverless functions do not share memory, so without it changes will not persist. Sample data is created on first run (`lib/seed.ts`). To start over locally, delete `sixpaths_store_v5.json` from your temp folder.

## Development

```
npm ci
npm run dev       # http://localhost:3000
npm run build
npm run lint
```

Copy `.env.example` to `.env.local` and set `AUTH_SECRET` for anything beyond local testing.
