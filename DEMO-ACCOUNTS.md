# Demo accounts

Every demo account uses the same password: `Demo@1234`

| Role | Email | What you will see |
| --- | --- | --- |
| Tenant | tenant@sixpaths.demo | Rents a duplex in Kawo with 45 days left (rent expiry notice), wallet balance, bills due, repairs |
| Buyer / guest | client@sixpaths.demo | Land on a 6-month instalment plan, a shortlet booking and a hotel reservation |
| Agent | agent@sixpaths.demo | Listings under the agent, commission earned / due / pending, enquiries |
| Agent (second) | ibrahim@sixpaths.demo | A second agent, for comparing commission |
| Repairer | repairer@sixpaths.demo | Plumbing jobs, scheduling, payouts |
| Repairer (second) | chidi@sixpaths.demo | Electrical repairer |
| Repairer (pending) | fatima@sixpaths.demo | Awaiting admin approval, with ID and address documents waiting for review |
| Admin | admin@sixpaths.demo | Everything: approvals, repairs, payouts, people, commission settings |

All demo accounts except Fatima are already verified. Create a new account to try verification from the start.

The sign-in page also has one-click buttons for these accounts.
On a hosted site, the demo admin is closed unless you set `DEMO_ADMIN=on`. Leave it closed when real people use the site.
Before going live, set `HIDE_DEMO_ACCOUNTS=1`. This removes the buttons and closes the demo accounts. They also close when `MONNIFY_ENV=live`.
