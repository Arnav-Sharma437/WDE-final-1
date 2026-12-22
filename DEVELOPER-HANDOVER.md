# Developer handover

Studio We Do Effects website, handed over 23 Nov 2026. Read [README.md](README.md) for the full detail; this page is the short version.

## Set up in five minutes

```bash
git clone <repository-url> && cd we-do-effects-website
npm ci                       # Node 22.18+ (Vercel: Node 24)
npm run dev                  # http://localhost:5173: site and API, local data in .data/ (git-ignored)
npm run build                # all checks + TypeScript + client and SSR builds + prerender + homepage baseline
npm run preview              # serve the production build with the API on http://localhost:4173
```

Local data: Supabase variables in `.env.local` with `DB_SCHEMA=wde_local` (see `.env.example`). Local admin: create an account, then `node --env-file=.env.local scripts/admin-role.mjs grant <email> wde_local`.
Booking, quote and payment system: see `docs/booking-system.md`.

## Architecture

```
Browser: prerendered React pages (src/) ── fetch /api/* ──► server/app.ts (one handler: Request → Response)
           │  cart in localStorage                                   │
           │  homepage 3D journey (src/experience)                   ├─ auth.ts       accounts, sessions (scrypt, HttpOnly cookie)
           │                                                         ├─ settings.ts   prices, VAT, deposit, availability (admin-approved)
Vercel: dist/ static files + api/index.ts (Function) ─────────────►  ├─ bookings.ts   availability, projects, bookings (no overlaps: DB constraint)
                                                                     ├─ payments.ts   Stripe Checkout, signed webhook (pending: Stripe not installed)
                                                                     ├─ quotes.ts     custom quotes, secure payment links
                                                                     ├─ email.ts      Resend (pending), every attempt logged
                                                                     └─ db.ts         Supabase Postgres (server/schema.sql)
```

- **Pricing:** structure in `src/pricing/catalog.ts` (offerings, add-ons, optional packages: 119 price fields); maths in `src/pricing/engine.ts`, shared by browser and server. Amounts only come from admin-approved settings, and the server recalculates everything.
- **Pages:** every route is prerendered (`src/entry-server.tsx`, `scripts/prerender.mjs`). Dynamic data uses query parameters (`?ref=`, `?id=`), so no server rewrites are needed.
- **Stale files after a deploy:** handled in `src/lib/staleBuild.ts`. Enabling Vercel Skew Protection (Pro plan) is still recommended.

## Deployment

- **Vercel project:** `wde-uk-website`, connected to GitHub `yuvikachadha05-lgtm/WDE-UK-Website`; a push to `main` deploys https://wde-uk-website.vercel.app.
- **Config:** `vercel.json` (build, clean URLs, headers, `/api/*` rewrite) and `.vercelignore` (keeps docs out of uploads; keeps `docs/baseline`, which the build checks).
- **Domain:** `www.wedoeffects.co.uk` is **not** connected; connect it only with the owner's approval. A commercial site should be on the Vercel **Pro** plan.

## Remaining work

| # | Task | Notes |
|---|---|---|
| 1 | **Stripe and Resend** | Accept their Vercel Marketplace terms and install them; then the webhook and a Stripe test payment. Full checklist: `docs/booking-system.md`. |
| 2 | **Admin account** | Create the studio account on the site, then grant the role with `scripts/admin-role.mjs`. |
| 3 | **Studio approvals in /admin** | Prices, VAT, payment mode, publish availability, switch on online payment. |
| 4 | **Email domain** | Verify `wedoeffects.co.uk` in Resend so customer emails can be delivered. |
| 5 | **Live payments** | Only at launch: claim the Stripe account, verify the business, live keys, `STRIPE_LIVE_PAYMENTS=enabled`. |
| 6 | **Legal** | Replace the draft Privacy and Terms (`src/pages/LegalPage.tsx`) with reviewed text covering accounts, bookings and payments. |
| 7 | **Copy review** | The offering descriptions in `scripts/once/offering-copy.mjs` (reflected in `catalog.ts`) are drafts for the studio to approve. |
| 8 | **Before launch** | Vercel Pro plus Skew Protection; the domain (with approval); real-device checks (iOS Safari, Android Chrome); performance check of the 3D homepage on low-end phones. |

## Rules that protect approved work

- **Homepage:** `npm run build` fails if the homepage changes (`scripts/homepage-baseline.mjs`). Only after the client approves a change, re-record with `node scripts/homepage-baseline.mjs --write --render` (needs the production preview running) and log it in `docs/baseline/homepage/CHANGELOG.md`.
- **Journey:** cameras and timing are locked by `npm run check:baseline`.
- **Artwork:** journey textures are checksummed against `brand/source` (`npm run check:assets`). Never edit approved artwork. Scene 07 "Be Found." stays exactly as it is.
- **Logo:** the WDE logo comes only from `brand/originals/WDE_Logo_Master.webp`, through `src/content/logo.ts` and `<Logo>`. Never redraw or recolour it.
- **Content:** no production services (photography, video, audio) and no prices in copy (`npm run check:content`).

## Not in this repository (on purpose)

- `node_modules/`, `dist/`, `dist-ssr/` (generated).
- `.env*` (secrets; the template is `.env.example`) and `.vercel/` (local link).
- `.data/` (local and QA test data, including test prices).
- `docs/asset-audit/` (an inventory of the owner's local folders, with personal and other clients' files).
- `brand/archive/` (superseded logo files).
- The client's raw content file (`reference/WDE-Content-Data.json`, which holds provisional prices) used by the one-off generators in `scripts/once/`. Their outputs are committed.
