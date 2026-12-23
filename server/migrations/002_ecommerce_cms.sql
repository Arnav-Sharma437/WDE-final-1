-- WDE E-commerce & Admin CMS schema extension (002_ecommerce_cms.sql)
-- Portable PostgreSQL DDL. Applied idempotently by scripts/db-migrate.mjs into {{schema}}.
-- Zero dummy data, zero dummy prices. Money is stored in minor units (pence) as bigint, nullable when unset.

create schema if not exists {{schema}};

-- ── 1. Service Categories ──────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.service_categories (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,80}$'),
  name                text not null check (length(trim(name)) > 0 and length(name) <= 160),
  description         text not null default '',
  parent_service_slug text,
  sort_order          integer not null default 0,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists service_categories_sort_idx on {{schema}}.service_categories (sort_order, name);
create index if not exists service_categories_parent_idx on {{schema}}.service_categories (parent_service_slug);

-- ── 2. Services / Products (real WDE disciplines, offerings, add-ons, packages) ────────────────────────
create table if not exists {{schema}}.services (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,120}$'),
  code            text check (code is null or length(code) <= 80), -- original catalog id (e.g. br-brand-strategy)
  number          text,                                            -- discipline number (e.g. '01')
  name            text not null check (length(trim(name)) > 0 and length(name) <= 200),
  short_name      text,
  strapline       text,
  description     text not null default '',
  category_id     uuid references {{schema}}.service_categories (id) on delete set null,
  service_type    text not null default 'offering' check (service_type in ('discipline', 'offering', 'addon', 'package')),
  parent_id       uuid references {{schema}}.services (id) on delete set null,
  unit            text not null default 'per project',
  control         text not null default 'once',
  max_qty         integer not null default 1 check (max_qty between 1 and 999),
  features        jsonb not null default '[]',
  deliverables    jsonb not null default '[]',
  specifications  jsonb not null default '{}',
  sources         jsonb not null default '[]',
  sort_order      integer not null default 0,
  status          text not null default 'published' check (status in ('draft', 'published', 'archived')),
  is_visible      boolean not null default true,
  is_available    boolean not null default true,
  seo_title       text,
  seo_description text,
  seo_slug        text,
  deleted_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists services_category_idx on {{schema}}.services (category_id);
create index if not exists services_parent_idx on {{schema}}.services (parent_id);
create index if not exists services_type_status_idx on {{schema}}.services (service_type, status, is_visible) where deleted_at is null;
create index if not exists services_sort_idx on {{schema}}.services (sort_order, name);

-- ── 3. Service Images ──────────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.service_images (
  id          uuid primary key default gen_random_uuid(),
  service_id  uuid not null references {{schema}}.services (id) on delete cascade,
  url         text not null check (length(trim(url)) > 0 and length(url) <= 2000),
  alt_text    text not null default '' check (length(alt_text) <= 300),
  is_primary  boolean not null default false,
  sort_order  integer not null default 0,
  mime_type   text check (mime_type is null or mime_type ~ '^image/[a-z0-9.+-]+$'),
  size_bytes  integer check (size_bytes is null or size_bytes >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists service_images_service_idx on {{schema}}.service_images (service_id, sort_order);

-- ── 4. Service Variants / Scopes / Packages ────────────────────────────────────────────────────────────
create table if not exists {{schema}}.service_variants (
  id          uuid primary key default gen_random_uuid(),
  service_id  uuid not null references {{schema}}.services (id) on delete cascade,
  scope_id    text not null check (length(trim(scope_id)) > 0 and length(scope_id) <= 80),
  name        text not null check (length(trim(name)) > 0 and length(name) <= 160),
  description text not null default '',
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (service_id, scope_id)
);
create index if not exists service_variants_service_idx on {{schema}}.service_variants (service_id, sort_order);

-- ── 5. Service Pricing (NULL = unset / not priced yet; synced to service_prices when approved) ─────────
create table if not exists {{schema}}.service_catalog_prices (
  id                uuid primary key default gen_random_uuid(),
  service_id        uuid not null references {{schema}}.services (id) on delete cascade,
  variant_id        uuid references {{schema}}.service_variants (id) on delete cascade,
  field_id          text not null unique check (field_id ~ '^[a-z0-9-]{2,80}$'),
  currency          text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  amount_minor      bigint check (amount_minor is null or amount_minor >= 0),
  sale_amount_minor bigint check (sale_amount_minor is null or (sale_amount_minor >= 0 and (amount_minor is null or sale_amount_minor <= amount_minor))),
  discount_label    text check (discount_label is null or length(discount_label) <= 80),
  approved          boolean not null default false,
  updated_by        text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (not approved or amount_minor is not null)
);
create index if not exists service_catalog_prices_service_idx on {{schema}}.service_catalog_prices (service_id);

-- ── 6. Shopping Carts ──────────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.carts (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid references {{schema}}.customers (id) on delete cascade,
  guest_token text unique,
  currency    text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (customer_id is not null or guest_token is not null)
);
create unique index if not exists carts_customer_unique on {{schema}}.carts (customer_id) where customer_id is not null;

create table if not exists {{schema}}.cart_items (
  id          uuid primary key default gen_random_uuid(),
  cart_id     uuid not null references {{schema}}.carts (id) on delete cascade,
  service_id  uuid not null references {{schema}}.services (id) on delete cascade,
  variant_id  uuid references {{schema}}.service_variants (id) on delete set null,
  quantity    integer not null default 1 check (quantity between 1 and 999),
  months      integer not null default 1 check (months between 1 and 36),
  metadata    jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists cart_items_unique_line
  on {{schema}}.cart_items (cart_id, service_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ── 7. E-commerce Orders ───────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.orders (
  id                         uuid primary key default gen_random_uuid(),
  ref                        text not null unique check (ref ~ '^ORD-[A-Z0-9]{6}$'),
  customer_id                uuid not null references {{schema}}.customers (id),
  project_id                 uuid references {{schema}}.projects (id) on delete set null,
  status                     text not null default 'pending'
                               check (status in ('pending', 'awaiting_payment', 'paid', 'in_progress', 'completed', 'cancelled', 'refunded')),
  payment_status             text not null default 'unpaid'
                               check (payment_status in ('unpaid', 'pending', 'succeeded', 'failed', 'cancelled', 'refunded')),
  currency                   text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  subtotal_minor             bigint not null default 0 check (subtotal_minor >= 0),
  tax_label                  text,
  tax_percent                numeric(5, 2),
  tax_minor                  bigint not null default 0 check (tax_minor >= 0),
  discount_minor             bigint not null default 0 check (discount_minor >= 0),
  total_minor                bigint not null default 0 check (total_minor >= 0),
  notes                      text not null default '',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id   text unique,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  paid_at                    timestamptz
);
create index if not exists orders_customer_idx on {{schema}}.orders (customer_id, created_at desc);
create index if not exists orders_status_idx on {{schema}}.orders (status, created_at desc);

create table if not exists {{schema}}.order_items (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references {{schema}}.orders (id) on delete cascade,
  service_id         uuid references {{schema}}.services (id) on delete set null,
  variant_id         uuid references {{schema}}.service_variants (id) on delete set null,
  service_slug       text not null,
  service_name       text not null,
  variant_name       text,
  quantity           integer not null check (quantity between 1 and 999),
  months             integer not null default 1 check (months between 1 and 36),
  unit_amount_minor  bigint not null check (unit_amount_minor >= 0),
  line_amount_minor  bigint not null check (line_amount_minor >= 0),
  created_at         timestamptz not null default now()
);
create index if not exists order_items_order_idx on {{schema}}.order_items (order_id);

-- ── 8. Website Content (CMS) ───────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.cms_content (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique check (key ~ '^[a-z0-9][a-z0-9._-]{0,120}$'),
  section     text not null default 'general' check (length(section) <= 80),
  title       text not null default '',
  body        text not null default '',
  metadata    jsonb not null default '{}',
  status      text not null default 'published' check (status in ('draft', 'published')),
  updated_by  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists cms_content_section_idx on {{schema}}.cms_content (section, key);

-- ── 9. Store Settings ──────────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.store_settings (
  id               boolean primary key default true check (id),
  store_name       text not null default 'Studio We Do Effects' check (length(store_name) <= 160),
  currency         text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  tax_enabled      boolean not null default false,
  tax_label        text not null default 'VAT' check (length(tax_label) <= 20),
  tax_percent      numeric(5, 2) check (tax_percent is null or (tax_percent >= 0 and tax_percent <= 50)),
  tax_inclusive    boolean not null default false,
  support_email    text not null default 'hi@wedoeffects.co.uk',
  support_phone    text not null default '',
  checkout_enabled boolean not null default false,
  updated_by       text,
  updated_at       timestamptz not null default now()
);
insert into {{schema}}.store_settings (id) values (true) on conflict do nothing;

-- ── 10. Admin Activity Logs ────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.admin_activity_logs (
  id          bigserial primary key,
  admin_id    uuid references {{schema}}.customers (id) on delete set null,
  admin_email text not null,
  action      text not null,
  entity_type text not null,
  entity_id   text,
  details     jsonb not null default '{}',
  ip_address  text,
  created_at  timestamptz not null default now()
);
create index if not exists admin_activity_logs_created_idx on {{schema}}.admin_activity_logs (created_at desc);
create index if not exists admin_activity_logs_entity_idx on {{schema}}.admin_activity_logs (entity_type, entity_id);

-- ── Portable RLS lock (only when Supabase roles exist) ─────────────────────────────────────────────────
do $$
declare
  t text;
  has_anon boolean;
  has_auth boolean;
begin
  select exists (select 1 from pg_roles where rolname = 'anon') into has_anon;
  select exists (select 1 from pg_roles where rolname = 'authenticated') into has_auth;
  foreach t in array array[
    'service_categories', 'services', 'service_images', 'service_variants', 'service_catalog_prices',
    'carts', 'cart_items', 'orders', 'order_items', 'cms_content', 'store_settings', 'admin_activity_logs'
  ] loop
    execute format('alter table {{schema}}.%I enable row level security', t);
    if has_anon then
      execute format('revoke all on {{schema}}.%I from anon', t);
    end if;
    if has_auth then
      execute format('revoke all on {{schema}}.%I from authenticated', t);
    end if;
  end loop;
end $$;
