# Booking, quote and payment system

Status on 3 Dec 2026: this is a **prototype for internal testing**. Supabase is connected. Stripe and Resend are
built into the code but **pending**: their Vercel Marketplace terms have not been accepted, so they are not
installed. Until they are, online payment is off and emails are logged as "skipped".

## Demo mode (for presentations before approval)

Open `/demo` and choose **Start the demo**. A banner on every page then says it is a demonstration.

- **Separate data:** every request in demo mode reads and writes only the separate `wde_demo` schema, with its own customers, sessions, projects, bookings, quotes and payments. It never reaches real records in `public`, and demo records are deleted after 7 days.
- **Demo data:**
  - sample consultation times (the client's prototype window, Mon–Fri, UK time);
  - "demo amounts" of £1.00 per item for Branding, Packaging, Graphic Designing and Digital & Social, and "Demo VAT" 20%: test data, not WDE prices;
  - Website and Ads & Campaigns stay "Custom quote", so the quote journey can be shown.
- **Customer:** "Continue as demo customer" (one click, no personal data, rate-limited).
- **Payment:** while Stripe isn't connected, a labelled simulation offers a successful payment, a declined card and a cancel. It runs through the same server-side amounts and status changes, and is stored as provider `demo`; no money moves. Once Stripe is installed in test mode, demo payments use real Stripe **test** Checkout, and the webhook routes them back to the demo records (`metadata.env = demo`).
- **Quote journey:** on the confirmation page, "Simulate the studio sending a quote" plays the studio's part and opens the secure quote link.
- **Never in demo mode:** the studio admin (refused), emails (logged as "not sent"), live Stripe keys.
- **Setup:** `node --env-file=<env> scripts/demo-seed.mjs wde_demo`. It refuses any schema whose name doesn't contain "demo". Locally, set `DEMO_SCHEMA=wde_local_demo`.

## Customer journey

```
Services → Project → Book consultation (date, time, details, review) → Confirm → Payment → Confirmation
```

The server decides which of two paths applies, using approved prices only.

| | Fixed price | Custom quote |
|---|---|---|
| When | Every selected service has an approved price, the total is above zero, and online payment is active | Anything else, including any "Custom quote" service |
| On booking | The time is **held** (`hold_minutes`, 45 by default). The project is `awaiting_payment` | The time is **reserved** as a request. The project is `awaiting_quote` |
| Payment | The project total, calculated on the server, through Stripe Checkout | The studio writes a quote in /admin and sends it. The customer pays through a secure link, `/pay/quote?q=…&t=…` (valid for 30 days) |
| Confirmed when | Stripe's **signed webhook** reports the payment | The studio confirms the consultation; the payment is confirmed by Stripe's webhook |

Customers need an account (email and password) to book, and only ever see their own records. Quote links work
without signing in: they carry a 32-byte secret, and only its SHA-256 hash is stored.

## Architecture

- **Database:** Supabase Postgres, reached only from the server (`server/db.ts`).
  - The schema is in `server/schema.sql` and is applied by `scripts/db-migrate.mjs [schema]`, which can safely be run again.
  - **Tables:** customers, sessions, rate_limits, pricing_settings, service_prices, availability_settings, blocked_dates, blocked_slots, projects, project_items, bookings, booking_events, quotes, payments, stripe_events and email_log.
  - **No double bookings:** an exclusion constraint on each booking's time range refuses overlapping consultations.
  - **No duplicate payments:** unique indexes allow one open checkout and one successful payment per project or quote.
  - **Locked down:** row-level security is on for every table, with no policies, and the Supabase API roles (`anon`, `authenticated`) have no privileges.
- **Time:** bookings are stored as exact instants. Europe/London and the clock changes are handled by the time-zone database (`server/time.ts`). Times that don't exist when the clocks go forward are never offered.
- **Stripe:** HTTPS API with no SDK (`server/stripe.ts`, `server/payments.ts`).
  - **Amounts:** always calculated on the server.
  - **Duplicate charges:** each Checkout Session is created with an idempotency key. If a customer cancels and starts again, the old session is expired at Stripe first, so it can't also be paid.
  - **Webhooks:** the signature is verified (HMAC-SHA256, 5-minute tolerance) and events are de-duplicated by id. The amount and currency must match.
  - **Second payments:** a second payment for an already-paid project is recorded as `duplicate`, for a refund.
  - **Live keys:** refused unless `STRIPE_LIVE_PAYMENTS=enabled`.
- **Email:** Resend's HTTPS API (`server/email.ts`, `server/notify.ts`). Every attempt is logged in `email_log`; with no key it's logged as `skipped`. Sending never blocks a booking or a payment.
- **Admin** (`/admin`):
  - **Who:** accounts with `role = 'admin'`, granted only with `scripts/admin-role.mjs grant <email> [schema]`. Registering never grants it.
  - **What it manages:**
    - projects and their bookings;
    - consultation actions: confirm, decline, cancel, mark as held;
    - project statuses (except "payment successful", which only the webhook sets);
    - quotes: draft, send, withdraw;
    - service prices, VAT and the payment mode (full or deposit);
    - availability: working days, start times, notice, how far ahead, the payment hold, closed dates and blocked times;
    - the setup status and the email log.

## To do before public launch

| # | Item | Who |
|---|---|---|
| 1 | Accept the Vercel Marketplace terms for **Stripe** and **Resend**, then install both on `wde-uk-website` (`vercel integration add stripe --no-claim`, `vercel integration add resend/resend-email`) | Owner |
| 2 | Create the Stripe webhook endpoint `https://wde-uk-website.vercel.app/api/payments/webhook/stripe` with the five events listed in `.env.example`, and set `STRIPE_WEBHOOK_SECRET` | Developer |
| 3 | Run the Stripe **test-mode** payment end to end, with test card 4242 4242 4242 4242 | Developer |
| 4 | Verify `wedoeffects.co.uk` in Resend (DNS records), then set `EMAIL_FROM`. Until then, Resend delivers only to the Resend account owner's address | Owner (DNS) |
| 5 | Create the studio admin account on the site, then grant the role: `node --env-file=<env> scripts/admin-role.mjs grant <email>` | Owner and developer |
| 6 | In /admin: approve service prices, VAT, the payment mode; publish availability; switch on online payment | Owner |
| 7 | Live payments: claim the Stripe account, complete Stripe's business verification, use live keys and set `STRIPE_LIVE_PAYMENTS=enabled` | Owner, **only when launching** |
| 8 | Legal: privacy notice and terms for bookings and payments (the current pages are drafts) | Owner |

## Tests (local, against the `wde_local` schema)

- `apitest.mjs` (31 checks):
  - access control and cross-site protection;
  - availability, closed dates and blocked times;
  - the custom-quote journey, and duplicate submissions returning the same booking;
  - overlapping and simultaneous double bookings;
  - privacy;
  - quotes and secure links;
  - unsigned webhooks;
  - the email log.
- `paytest.mts` (22 checks): the real server code with a dummy Stripe key and a local webhook secret.
  - Checkout fails safely, with one open checkout per project.
  - Forged and stale signatures are refused.
  - Verified success confirms the booking, and duplicate events are recognised.
  - Duplicate payments are flagged, and amount mismatches are rejected.
  - Declined cards, expired checkouts and expired holds are handled.
- `journeytest.mjs` (17 checks, desktop and phone): the real pages, from service to project to booking to confirmation to account, then the admin project view and the quote link page.

None of these can replace the real Stripe test payment (item 3), which needs the Stripe sandbox.
