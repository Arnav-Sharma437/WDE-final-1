# WDE – Backend Audit Report & API Documentation

## 1. Existing Project Audit

### Already implemented & reused (no unnecessary rebuild)
- **API runtime (`api/index.ts`, `server/app.ts`):** Single `handle(Request) → Response` handler running locally in Vite and in production as a Vercel Function.
- **Database (`server/db.ts`, `server/schema.sql`):** Portable PostgreSQL via the `postgres` npm package with `AsyncLocalStorage` schema isolation (`DB_SCHEMA` / `DEMO_SCHEMA`).
- **Authentication (`server/auth.ts`):** `scrypt` password hashing, HttpOnly `SameSite=Lax` cookies, SHA-256 hashed session tokens, DB-backed rate limiting, `requireUser`, `requireAdmin`.
- **Bookings, Quotes & Pricing (`server/bookings.ts`, `server/quotes.ts`, `server/settings.ts`):** Consultation availability with PostgreSQL GiST exclusion constraint (no double bookings), server-side quote calculation, draft/sent/void quote lifecycle.
- **Stripe (`server/stripe.ts`, `server/payments.ts`):** Direct HTTPS API (no SDK bloat), Checkout Sessions, HMAC-SHA256 webhook signature verification, idempotency keys, `stripe_events` replay protection.
- **Email (`server/email.ts`, `server/notify.ts`):** Resend HTTPS API with `email_log` tracking and non-blocking failures.
- **Demo Mode (`server/demo.ts`):** Isolated schema (`wde_c6_demo`) with simulated payments.

### Added in this update (strictly backend-only, frontend untouched)
1. **E-commerce & CMS Migration:** `server/migrations/002_ecommerce_cms.sql`
   - `service_categories`, `services`, `service_images`, `service_variants`, `service_catalog_prices`
   - `carts`, `cart_items`, `orders`, `order_items`
   - `cms_content`, `store_settings`, `admin_activity_logs`
   - Portable RLS guard (only revokes from `anon`/`authenticated` if those roles exist).
2. **Migration Runner:** Updated `scripts/db-migrate.mjs` to apply `server/schema.sql` and all `server/migrations/*.sql` idempotently. Supports local PostgreSQL without forced SSL.
3. **Real Services Seed Script:** `scripts/seed-services.mjs`
   - Imports **all 6 disciplines, 24 categories, 77 offerings, 9 add-ons, 29 packages, 3 variants, and 117 unpriced (`NULL`) price fields** directly from `src/content/services.ts` and `src/pricing/catalog.ts`.
   - Zero dummy services. Zero dummy prices.
4. **Admin CMS Module (`server/cms.ts`)** & **E-commerce Module (`server/ecommerce.ts`)**, mounted into `server/app.ts`.

### Conflicts / Notes
- `node_modules` was not installed in the workspace environment during this run, so `tsc` and live DB integration tests could not be executed here.
- Existing `service_prices` table is kept in sync automatically whenever an admin updates a price via `PUT /api/admin/services/:id/price` (for `fieldId` ≤ 60 chars).
- Frontend files in `src/` were **not modified**.

---

## 2. New API Endpoints

### Public Catalog & Store
- `GET /api/services` — Query params: `category`, `type`, `search`
- `GET /api/services/:idOrSlug`
- `GET /api/categories`
- `GET /api/content`
- `GET /api/store-settings`

### Customer Cart & Orders (`requireUser`)
- `GET /api/cart`
- `POST /api/cart/items` — `{ serviceId, variantId?, quantity?, months? }`
- `DELETE /api/cart/items/:id`
- `DELETE /api/cart`
- `GET /api/orders`
- `POST /api/orders` — `{ notes? }` (strictly rejects with `422 unpriced_service` if any item lacks an approved price)
- `GET /api/orders/:ref` (`ORD-XXXXXX`)

### Admin CMS (`requireAdmin`, all mutations logged in `admin_activity_logs`)
- `GET /api/admin/dashboard`
- `GET /api/admin/categories` | `POST /api/admin/categories` | `PUT /api/admin/categories/:id` | `DELETE /api/admin/categories/:id`
- `GET /api/admin/services` | `POST /api/admin/services` | `GET /api/admin/services/:idOrSlug` | `PUT /api/admin/services/:id` | `DELETE /api/admin/services/:id?hard=true`
- `POST /api/admin/services/:id/images` | `DELETE /api/admin/images/:id`
- `PUT /api/admin/services/:id/price` — supports `amountMinor: null`, `saleAmountMinor`, `discountLabel`, `currency`, `approved`
- `GET /api/admin/orders` | `GET /api/admin/orders/:ref` | `POST /api/admin/orders/:ref/status`
- `GET /api/admin/customers` | `GET /api/admin/customers/:id`
- `GET /api/admin/payments`
- `GET /api/admin/content` | `PUT /api/admin/content/:key`
- `GET /api/admin/store-settings` | `PUT /api/admin/store-settings`

*(All existing `/api/config`, `/api/quote`, `/api/availability`, `/api/auth/*`, `/api/me`, `/api/bookings/*`, `/api/payments/*`, `/api/quotes/*`, `/api/account/*`, `/api/admin/settings`, `/api/admin/availability`, `/api/admin/projects/*`, `/api/admin/bookings/*`, `/api/demo/*` routes remain intact.)*

---

## 3. Setup & Deployment (`wde-final-1`)

```bash
npm ci
# Copy .env.example to .env.local and fill in POSTGRES_URL_NON_POOLING (or DATABASE_URL)
node --env-file=.env.local scripts/db-migrate.mjs wde_local
node --env-file=.env.local scripts/seed-services.mjs wde_local
# After registering an admin account on the site:
node --env-file=.env.local scripts/admin-role.mjs grant <email> wde_local
```

### Verification Performed
- `node scripts/seed-services.mjs --dry-run` — **Passed** (6 disciplines, 24 categories, 77 offerings, 9 add-ons, 29 packages, 3 variants, 117 unpriced NULL price fields).
- Live PostgreSQL / Stripe / Resend / `tsc` tests — **Not yet run in this environment** (`node_modules` and DB/API env vars are not present locally).
