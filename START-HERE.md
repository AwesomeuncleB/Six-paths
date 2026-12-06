# Six Paths Smart-House website

This bundle contains the website recreated from SixPathsSmartHouse-release.apk.

## Included files

- source/: complete React, TypeScript and Vinext project, original brand assets and fonts, sample property photos, database schema and migration, and verification checks.
- deployment/sixpaths-smart-house.tar.gz: the built deployment package used for the published website.

## Run or edit the project

1. Extract this ZIP and open the source folder.
2. Install Node.js 22.13 or later.
3. Run npm ci to install the dependencies.
4. Run npm run dev for development, or npm run build for a production build.
5. Configure and apply the included D1 database migration when deploying on a compatible Cloudflare Workers host.

The website uses a server and a database. Its saved workspace requires the DB binding and the migration in source/drizzle/. The .openai/hosting.json file preserves the existing Sites identity.

The source/README.md contains implementation details and the test command.

## Demo scope

Includes browsing and booking for houses (rent and sale), shortlets, hotel rooms, shop spaces, office spaces and land, with a separate payment flow for each. It also has sign-up and sign-in, and dashboards for tenants and clients, agents, repairers and admins. Demo logins are in DEMO-ACCOUNTS.md.

Listings and accounts are sample data. Payments run in test mode, so no real money moves. Payment gateway, bank payouts, external messaging and identity checks are not connected yet.

On Vercel, connect Upstash Redis so data persists (see source/README.md).
