# Studio We Do Effects website

> **This is the `concept-06` branch: WDE Website Concept 6** (Concept 5 with the client's changes), a separate design concept with its own branch, Vercel project, database schemas and links. It never replaces the other sites.
>
> | | Main website | Demo website | Branch | Vercel project | Database schemas |
> |---|---|---|---|---|---|
> | Concept 6 (this branch) | https://wde-uk-concept-06.vercel.app | https://wde-uk-concept-06.vercel.app/demo | `concept-06` | `wde-uk-concept-06` | `wde_c6`, `wde_c6_demo` |
> | Concept 5 | https://wde-uk-concept-05.vercel.app | https://wde-uk-concept-05.vercel.app/demo | `concept-05` | `wde-uk-concept-05` | `wde_c5`, `wde_c5_demo` |
> | Concept 4 | https://wde-uk-concept-04.vercel.app | https://wde-uk-concept-04.vercel.app/demo | `concept-04` | `wde-uk-concept-04` | `wde_c4`, `wde_c4_demo` |
> | Concept 3 | https://wde-uk-concept-03.vercel.app | https://wde-uk-concept-03.vercel.app/demo | `concept-03` | `wde-uk-concept-03` | `wde_c3`, `wde_c3_demo` |
> | Concept 02 | https://wde-uk-concept-02.vercel.app | https://wde-uk-concept-02.vercel.app/demo | `concept-02` | `wde-uk-concept-02` | `wde_c2`, `wde_c2_demo` |
> | Original website | https://wde-uk-website.vercel.app | https://wde-uk-website.vercel.app/demo | `main` | `wde-uk-website` | its own schemas |
>
> Concept 6 = Concept 5 plus: a header that turns black or white to match the page, lowercase headings, white instead of cream, blue service links, Concept 4's service page and calculator in black and white, and free placeholder photos (`public/c6/work/SOURCES.md`) in place of the studio's work until it is supplied.
>
> Concept 5 in short: "WE DO" opens like two doors on studio footage, then drops onto each of the six services, each shown in a layout taken from a reference site (`src/components/c5/HomeJourney.tsx`, `src/styles/c5.css`, storyboard plan in `docs/concept-05-plan.md`). Service pages open with a scroll reveal and a configurator with a live preview. Mood photographs are free Unsplash photos (`public/c5/mood/SOURCES.md`), never presented as client work. The demo uses €1 demo prices; real payments and emails are off. Pushing this branch deploys only the Concept 6 project (`scripts/vercel-ignore.mjs`).

The new website of **Studio We Do Effects**, a creative marketing agency (Southall, London). It has:
- a homepage built around a scroll-driven 3D journey (an opening, nine service scenes and a finale);
- nine service pages where customers choose individual offerings;
- a project cart, consultation booking with an advance deposit, customer accounts and a studio admin.

> Status (23 Nov 2026): design and front end are complete and approved for handover. **No prices are published, real payments are off, and the database, payment provider and email are not connected yet.** See [Integrations still to configure](#15-integrations-still-to-configure) and [DEVELOPER-HANDOVER.md](DEVELOPER-HANDOVER.md).

---

## 1. What the website is

| Area | Routes |
|---|---|
| Homepage: the 3D journey "The Movement", then the services list | `/` |
| All services | `/services` |
| Nine service pages: individual offerings, add-ons, optional packages | `/services/:slug` |
| Project cart and review | `/project` |
| Consultation booking (date, time, details, review) | `/book` |
| Advance deposit and confirmation | `/book/deposit?ref=`, `/book/confirmation?ref=` |
| Customer account (profile, projects, bookings, payments, receipts) | `/account`, `/account/receipt?id=` |
| Studio admin (prices, VAT, deposit, payments switch, availability, bookings) | `/admin` |
| About, Contact, Privacy (draft), Terms (draft) | `/about`, `/contact`, `/privacy`, `/terms` |

Every page is prerendered to static HTML at build time, then hydrated. The API runs as one Vercel Function.

## 2. Technology stack

- **Front end:** React 19, React Router 8 (data router, lazy routes), TypeScript 7, Vite 8.
- **3D:** Three.js 0.187 with @react-three/fiber 9; GSAP 3 ScrollTrigger drives the scroll.
- **Styling:** plain CSS with design tokens (`src/styles/tokens.css`); no CSS framework.
- **Fonts:** Fontsource packages (Cormorant Garamond, Cormorant SC, Manrope, JetBrains Mono), self-hosted.
- **API:** framework-free, using Web `Request → Response` handlers in `server/`. Served by `api/index.ts` on Vercel, and by a Vite plugin locally.
- **Database:** Supabase Postgres (Vercel Marketplace), server-side only; schema in `server/schema.sql`. See `docs/booking-system.md`.
- **Payments:** Stripe Checkout (HTTPS API, signed webhooks), **test mode only; pending** until the Stripe integration is installed.
- **Email:** Resend, **pending** until the Resend integration is installed (emails are logged as skipped meanwhile).
- **Tooling:** Node ≥ 22.18 (scripts import `.ts` files directly), `sharp` for the asset pipeline, headless Chrome for the render scripts.

## 3. Project folder structure

```
api/index.ts              Vercel Function entry: every /api/* request (vercel.json rewrite) → server/app.ts
server/                   The API: app.ts (routes), auth.ts, bookings.ts, payments.ts, settings.ts, store.ts, http.ts
src/
  main.tsx                Browser entry (hydration, stale-build recovery)
  entry-server.tsx        Build-time renderer used by scripts/prerender.mjs; lists every prerendered path
  app/                    Routes, root layout, error boundary
  pages/                  One file per page (ServicePage, ProjectPage, BookPage, BookingPages, AccountPage, AdminPage…)
  components/             layout (header, footer), pricing (shop), account, booking (calendar), site, seo, brand (Logo)
  pricing/                catalog.ts (what can be bought), engine.ts (all calculations), types.ts
  project/                ProjectContext (cart), SiteContext (settings + signed-in customer)
  content/                Site copy and data: services, service details, visuals, homepage, booking, logo, site
  experience/             The homepage journey: Journey.tsx (DOM layers), Stage.tsx (3D canvas), driver.ts (scroll),
                          data/ (journey.ts = camera and timing, scenes.ts, assets.ts), stations/ (S01–S09), world/, three/
  styles/                 tokens.css, typography.css, base.css, site.css (all pages except the journey), fonts.css
  lib/                    api.ts (browser API client), staleBuild.ts (recovery after a redeploy)
public/                   Served files: journey textures (public/journey), logo files, service images, icons
brand/                    Approved source artwork (checksummed) the journey textures are built from
scripts/                  Build checks, prerender, asset pipeline, renders; scripts/once = one-off generators
docs/                     Reports and baselines (see section 16)
```

## 4. Install

```bash
git clone <repository-url>
cd we-do-effects-website
npm ci            # Node 22.18+ (Vercel uses Node 24)
cp .env.example .env.local   # optional for local work; see section 13
```

## 5. Run locally

```bash
npm run dev       # http://localhost:5173 (pass --port to change): site + API (Supabase, schema from DB_SCHEMA in .env.local)
```

- The API runs inside the Vite dev server (`vite.config.ts`, plugin `wde-api`) exactly as on Vercel.
- Local data: put the Supabase variables in `.env.local` with `DB_SCHEMA=wde_local` (created by `node --env-file=.env.local scripts/db-migrate.mjs wde_local`), so local testing never touches production records.
- To try the admin, create an account, then `node --env-file=.env.local scripts/admin-role.mjs grant <email> wde_local`.

## 6. Build for production

```bash
npm run build     # design checks → TypeScript → Vite client build → SSR build → prerender → homepage baseline check
npm run preview   # serves dist/ with the API (http://localhost:4173)
```

The build fails if any of these checks fails:
- **Design checks (`check:design`):** design tokens, colour contrast (WCAG AA), content rules (no production services, no prices in copy), the journey (holds, reversibility, matched cuts), artwork checksums and budget, website-render currency, and the journey camera baseline.
- **Homepage baseline:** the homepage files and the prerendered homepage must match `docs/baseline/homepage/`.

## 7. The nine service pages

`src/pages/ServicePage.tsx` renders every service from data. Its sections:
1. Hero (the service's 3D scene image).
2. **Choose what you need**, the shop (`src/components/pricing/Configurator.tsx`).
3. Overview.
4. What's included.
5. Approach.
6. The work (gallery).
7. **Explore other services** (links to the other eight, All services, Your project, Your account).
8. Call to action.

Where each part comes from:
- **Copy:** `src/content/services.ts`, `serviceDetails.ts`, `serviceVisuals.ts`, all from the client's content.
- **Shop structure:** `src/pricing/catalog.ts`, generated by `scripts/once/gen-offerings.mjs` from `scripts/once/offering-copy.mjs` (categories, descriptions and inclusions: **draft copy for the studio to review**). The source content file it reads is not in this repository; edit `catalog.ts` directly for small changes.

## 8. Pricing catalogue and pricing engine

**Structure** (`src/pricing/catalog.ts`). For each service:
- **categories**;
- **offerings**, each bought on its own: a unit (per page, per design, per month…) and a control:
  - `quantity`: 1 to max units;
  - `once`: one piece of work;
  - `monthly`: number of months;
  - `scope`: a priced option, such as an ecommerce site's catalogue size;
- optional **add-ons**;
- optional **packages** (bundles).

**Price fields.** Every offering, scope option, add-on and package id is a price field: **119 in total** (the full list is in `docs/customer-journey/PRICE-FIELDS.md`).
- Amounts are **not in the code**. The studio enters them in `/admin` (GBP, stored in pence) and marks each approved.
- Customers only ever receive approved amounts. Anything else shows "Price pending approval", and totals that depend on it read "To be quoted".

**Engine** (`src/pricing/engine.ts`). One calculation, used by the browser and the server:
- line = unit price × quantity, or × months for monthly items;
- service subtotals, then VAT if configured and approved, then the total;
- deposit = a fixed amount or a percentage, then the balance.
- **The server recalculates every amount** from the selections and its own price book (`POST /api/quote`, bookings, deposits). It never trusts a price from the browser.

## 9. The cart

- **Where it lives:** `src/project/ProjectContext.tsx`. One line per selected item: service, item id, quantity, months, scope and note. It is stored in the browser (`localStorage`, key `wde.cart.v2`), so it survives page changes and reloads.
- **No prices are stored.** Every view recalculates them.
- `/project` groups lines by service, with inline quantity, months or scope controls, removal, per-service subtotals and the estimate. When the API is reachable it shows the server's calculation.

## 10. Meeting booking

- **Availability:** studio-configured in `/admin`: working days, times, notice, horizon, closed dates and hold minutes. **Nothing is offered until it is published.** Unpublished availability shows "Online scheduling opens soon" with the studio's contact details.
- **Steps:** meeting type → calendar date → available time (taken slots show as booked; the server claims slots atomically) → sign in or create an account → details → review.
- **Request, not confirmed:** `POST /api/bookings` validates everything, recalculates the estimate and records the booking as a request. The studio confirms or declines it in `/admin`.
- **Deposits:** with deposits active, the slot is held for the configured minutes while the customer pays (`/book/deposit`):
  - one provider order per booking, so retries can't charge twice;
  - "paid" only after the server verifies the provider's signature and the provider's own payment record (or a signed webhook);
  - receipts are issued on payment.
- Code: `server/bookings.ts`, `server/payments.ts`, `src/pages/BookPage.tsx`, `src/pages/BookingPages.tsx`.

## 11. Customer accounts

- **Sign-in:** email and password. Passwords are hashed with scrypt; sessions are random tokens in an HttpOnly, SameSite=Lax (and Secure) cookie, and the store keeps only a hash of each token. Sign-in attempts are rate-limited.
- **Cross-site protection:** every state-changing request must carry the `X-WDE: 1` header and a matching Origin.
- **Privacy:** customers can read only their own records. Others get "not found".
- **Pages:** profile, projects (with price breakdown), bookings, payments and receipts (`src/pages/AccountPage.tsx`).
- **Not built yet:** email verification and password reset, which need an email provider.

## 12. Admin panel

- **Access:** `/admin`, only for accounts with the admin role, granted server-side with `scripts/admin-role.mjs` (registering never grants it).
- **Projects:** bookings, statuses, custom quotes (sent as secure Stripe payment links), payments and the email log.
- **What the studio sets and approves:**
  - every price field;
  - currency (GBP);
  - VAT (on/off, rate, inclusive or not);
  - the advance deposit (fixed or percentage);
  - the online deposits switch;
  - availability (publish).
- **Bookings:** confirm or decline them.
- **Draft preview:** admins can tick "Preview draft prices" to see unapproved prices on the pages. These are never shown to customers.
- **Code:** `src/pages/AdminPage.tsx`, `server/app.ts` (`/api/admin/*`).

## 13. Environment variables

None are needed for the static site. The API needs:

| Variable | Needed for | Notes |
|---|---|---|
| `POSTGRES_URL_NON_POOLING`, `POSTGRES_URL` (+ other `SUPABASE_*`) | **Accounts, bookings, quotes, payments, admin** | Set by the Vercel Marketplace "Supabase" integration (connected). The server uses the session pooler. |
| `DB_SCHEMA` | Local only | `wde_local` for local testing; production uses `public` (the default) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Online payment (**pending**) | From the Stripe Marketplace sandbox (test mode). Live keys are refused unless `STRIPE_LIVE_PAYMENTS=enabled`. |
| `RESEND_API_KEY`, `EMAIL_FROM`, `STUDIO_NOTIFY_EMAIL` | Email (**pending**) | From the Resend integration; `EMAIL_FROM` after the domain is verified |
| `SITE_URL` | Optional | Public address used in email links |

The template is in `.env.example`. Never commit real values.

## 14. Vercel deployment

- **Project:** `wde-uk-website` on Vercel (account `yuvikachadha05-lgtm`), connected to GitHub `yuvikachadha05-lgtm/WDE-UK-Website`: every push to `main` deploys to https://wde-uk-website.vercel.app.
- **`vercel.json`:** framework Vite, `npm ci`, `npm run build`, output `dist`, `cleanUrls`, no trailing slash, security headers, and a rewrite of `/api/*` to the function `api/index.ts`.
- **Deploying:** `vercel deploy` (preview) and `vercel deploy --prod` (production), or connect the GitHub repository in the Vercel dashboard for automatic deployments.
- **`.vercelignore`:** keeps review documents out of deployment uploads; `docs/baseline` stays, because the build checks it.
- **Skew Protection:** recommended (it stops stale-file errors right after a deploy), but it is a Pro feature. Until then the site recovers by itself (`src/lib/staleBuild.ts`).
- **Plan:** a commercial website should move from Hobby to the **Pro** plan (Vercel's Hobby terms are for non-commercial use).
- **Domain:** `www.wedoeffects.co.uk` is **not** connected. Connect it only with the owner's approval.

## 15. Integrations still to configure

| Integration | State | To do |
|---|---|---|
| Database (Supabase) | **Connected** | Schema `public` migrated |
| Payments (Stripe, test mode) | Code ready, **pending** | Accept the Stripe Marketplace terms, install, add the webhook; see `docs/booking-system.md` |
| Email (Resend) | Code ready, **pending** | Accept the Resend Marketplace terms, install, verify the domain |
| Admin access | Code ready | Create the studio account, then grant the role with `scripts/admin-role.mjs` |
| Prices, VAT, availability | Admin ready, nothing approved | The studio enters and approves them in `/admin` |
| Legal | Drafts | Privacy and Terms need legal review; the privacy notice must cover accounts, bookings and payments |

## 16. Important files to understand before editing

| File | Why |
|---|---|
| `src/experience/data/journey.ts` | The whole journey as a pure function of scroll: cameras, timing, type. Changes here move approved animation, and `npm run check:baseline` will fail. |
| `src/experience/data/scenes.ts`, `assets.ts` | Scene objects and type zones; every journey texture with its checksummed source |
| `src/pricing/catalog.ts`, `engine.ts` | What can be bought and how it is priced (shared by browser and server) |
| `server/app.ts` | Every API route |
| `server/payments.ts` | Deposit rules: never trust a browser amount; verify with the provider |
| `src/project/ProjectContext.tsx` | The cart |
| `scripts/homepage-baseline.mjs`, `docs/baseline/` | The approved homepage. The build refuses an unapproved homepage change; re-record with `--write --render` only after client approval, and log it in `docs/baseline/homepage/CHANGELOG.md` |
| `DESIGN-SYSTEM.md`, `src/styles/tokens.css` | Brand colours, type and spacing; only the seven brand colours appear in the 3D scenes |

Reports in `docs/`:
- `art-direction/README.md`: homepage art direction and realism, before and after;
- `customer-journey/README.md`: the shop, cart, booking, deposit and account, with screenshots (their prices are **labelled QA test values**);
- `customer-journey/PRICE-FIELDS.md`: all 119 price fields;
- `baseline/homepage/CHANGELOG.md`: every approved homepage change;
- `logo-update/README.md`, `finishing-review/`, `FINAL-REPORT.md`, and scene proposals and reviews.
