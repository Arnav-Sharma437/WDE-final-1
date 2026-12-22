-- WDE UK website · booking, quote and payment database (Supabase Postgres).
-- Applied by scripts/db-migrate.mjs into one schema ({{schema}}: "public" in production, "wde_local" for local
-- testing). Idempotent: safe to run again. Money is stored in minor units (pence) as bigint.
--
-- Access: the website's server connects as the database owner (POSTGRES_URL, server-side only). Row Level
-- Security is enabled on every table with NO policies, and the Supabase API roles (anon, authenticated) have no
-- privileges, so the public Supabase API can read or write nothing. Customers reach their own records only
-- through the website's API, which checks their session.

create schema if not exists {{schema}};

-- ── Customers and sessions ─────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.customers (
  id            uuid primary key default gen_random_uuid(),
  email         text not null check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  name          text not null default '' check (length(name) <= 120),
  phone         text not null default '' check (length(phone) <= 30),
  company       text not null default '' check (length(company) <= 160),
  password_hash text not null,
  -- 'admin' is granted only server-side (scripts/admin-role.mjs), never by registering.
  role          text not null default 'customer' check (role in ('customer', 'admin')),
  created_at    timestamptz not null default now()
);
create unique index if not exists customers_email_key on {{schema}}.customers (email);

create table if not exists {{schema}}.sessions (
  token_hash  text primary key,            -- SHA-256 of the cookie token; the token itself is never stored
  customer_id uuid not null references {{schema}}.customers (id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);
create index if not exists sessions_customer_idx on {{schema}}.sessions (customer_id);

create table if not exists {{schema}}.rate_limits (
  key        text primary key,
  hits       integer not null,
  expires_at timestamptz not null
);

-- ── Studio settings (edited and approved in /admin) ────────────────────────────────────────────────────
create table if not exists {{schema}}.pricing_settings (
  id                boolean primary key default true check (id),
  currency          text check (currency ~ '^[A-Z]{3}$'),
  currency_approved boolean not null default false,
  vat_enabled       boolean not null default false,
  vat_label         text not null default 'VAT' check (length(vat_label) <= 20),
  vat_percent       numeric(5, 2) check (vat_percent between 0 and 50),
  vat_inclusive     boolean not null default false,
  vat_approved      boolean not null default false,
  -- What a fixed-price project pays online: the full total, or an approved deposit.
  payment_mode      text not null default 'full' check (payment_mode in ('full', 'deposit')),
  deposit_mode      text not null default 'percent' check (deposit_mode in ('percent', 'fixed')),
  deposit_value     numeric(12, 2) check (deposit_value > 0),
  deposit_approved  boolean not null default false,
  payments_enabled  boolean not null default false,
  max_months        integer not null default 12 check (max_months between 1 and 36),
  updated_at        timestamptz,
  updated_by        text
);
insert into {{schema}}.pricing_settings (id, currency, currency_approved) values (true, 'GBP', true) on conflict do nothing;

-- One row per price field of the catalogue (src/pricing/catalog.ts). No row = not priced = "Custom quote".
create table if not exists {{schema}}.service_prices (
  field_id     text primary key check (field_id ~ '^[a-z0-9-]{2,60}$'),
  amount_minor bigint check (amount_minor >= 0),
  approved     boolean not null default false,
  updated_at   timestamptz not null default now(),
  updated_by   text,
  check (not approved or amount_minor is not null)
);

create table if not exists {{schema}}.availability_settings (
  id              boolean primary key default true check (id),
  published       boolean not null default false,
  time_zone       text not null default 'Europe/London',
  working_days    smallint[] not null default '{1,2,3,4,5}',
  slot_times      text[] not null default '{09:30,10:30,11:30,13:00,14:00,15:00,16:00}',
  min_notice_days integer not null default 1 check (min_notice_days between 0 and 30),
  horizon_days    integer not null default 60 check (horizon_days between 1 and 365),
  -- How long a time is held while a fixed-price booking waits for payment (Stripe Checkout needs >= 30).
  hold_minutes    integer not null default 45 check (hold_minutes between 30 and 1440),
  updated_at      timestamptz
);
insert into {{schema}}.availability_settings (id) values (true) on conflict do nothing;

create table if not exists {{schema}}.blocked_dates (
  day    date primary key,
  reason text not null default ''
);
create table if not exists {{schema}}.blocked_slots (
  day       date not null,
  slot_time text not null check (slot_time ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  reason    text not null default '',
  primary key (day, slot_time)
);

-- ── Projects and their services ────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.projects (
  id             uuid primary key default gen_random_uuid(),
  ref            text not null unique check (ref ~ '^WDE-[A-Z0-9]{6}$'),
  customer_id    uuid not null references {{schema}}.customers (id),
  status         text not null check (status in ('draft', 'awaiting_consultation', 'consultation_confirmed', 'awaiting_quote', 'quote_sent',
                   'awaiting_payment', 'payment_successful', 'payment_failed', 'project_confirmed', 'cancelled')),
  -- fixed: every service had an approved price and payments were active; quote: priced by the studio.
  pricing_path   text not null check (pricing_path in ('fixed', 'quote')),
  brief          text not null default '',
  currency       text,
  subtotal_minor bigint check (subtotal_minor >= 0),
  tax_label      text,
  tax_percent    numeric(5, 2),
  tax_minor      bigint check (tax_minor >= 0),
  total_minor    bigint check (total_minor >= 0),
  quote_snapshot jsonb not null,           -- the server's calculation at booking time
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists projects_customer_idx on {{schema}}.projects (customer_id, created_at desc);
create index if not exists projects_status_idx on {{schema}}.projects (status);

create table if not exists {{schema}}.project_items (
  id                uuid primary key default gen_random_uuid(),
  project_id        uuid not null references {{schema}}.projects (id) on delete cascade,
  position          integer not null,
  service_slug      text not null,
  kind              text not null check (kind in ('offering', 'addon', 'package')),
  item_id           text not null,
  scope_id          text,
  quantity          integer not null check (quantity between 1 and 999),
  months            integer not null check (months between 1 and 36),
  billing           text not null,
  title             text not null,
  details           jsonb not null default '[]',
  unit_amount_minor bigint check (unit_amount_minor >= 0),   -- null = custom quote
  line_amount_minor bigint check (line_amount_minor >= 0),
  unique (project_id, position)
);

-- ── Consultation bookings ──────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.bookings (
  ref               text primary key check (ref ~ '^WDE-[A-Z0-9]{6}$'),
  project_id        uuid not null unique references {{schema}}.projects (id) on delete cascade,
  customer_id       uuid not null references {{schema}}.customers (id),
  -- held: waiting for payment until hold_until; requested: reserved, studio to confirm; confirmed; ...
  status            text not null check (status in ('held', 'requested', 'confirmed', 'declined', 'cancelled', 'expired', 'completed')),
  starts_at         timestamptz not null,
  ends_at           timestamptz not null check (ends_at > starts_at),
  local_date        date not null,
  local_time        text not null,
  time_zone         text not null,
  consultation_id   text not null,
  consultation_name text not null,
  duration_minutes  integer not null check (duration_minutes between 15 and 240),
  meeting_id        text not null,
  meeting_name      text not null,
  contact_name      text not null,
  contact_email     text not null,
  contact_phone     text not null,
  contact_company   text not null default '',
  description       text not null,
  hold_until        timestamptz,
  idempotency_key   text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (customer_id, idempotency_key)
);
-- No two active consultations may overlap: the database itself refuses a double booking.
do $$ begin
  alter table {{schema}}.bookings add constraint bookings_no_overlap
    exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&) where (status in ('held', 'requested', 'confirmed'));
exception when duplicate_object or duplicate_table then null; end $$;
create index if not exists bookings_customer_idx on {{schema}}.bookings (customer_id, created_at desc);
create index if not exists bookings_starts_idx on {{schema}}.bookings (starts_at);

create table if not exists {{schema}}.booking_events (
  id          bigserial primary key,
  booking_ref text not null references {{schema}}.bookings (ref) on delete cascade,
  status      text not null,
  note        text not null default '',
  at          timestamptz not null default now()
);
create index if not exists booking_events_ref_idx on {{schema}}.booking_events (booking_ref, at);

-- ── Quotes (custom-quote projects) ─────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.quotes (
  id               uuid primary key default gen_random_uuid(),
  ref              text not null unique check (ref ~ '^Q-[A-Z0-9]{6}$'),
  project_id       uuid not null references {{schema}}.projects (id) on delete cascade,
  status           text not null check (status in ('draft', 'sent', 'paid', 'void')),
  currency         text not null check (currency ~ '^[A-Z]{3}$'),
  lines            jsonb not null,            -- [{ label, amountMinor }]
  subtotal_minor   bigint not null check (subtotal_minor >= 0),
  tax_label        text,
  tax_percent      numeric(5, 2),
  tax_minor        bigint not null default 0 check (tax_minor >= 0),
  total_minor      bigint not null check (total_minor > 0),
  notes            text not null default '',
  token_hash       text unique,               -- SHA-256 of the secure payment-link token
  token_expires_at timestamptz,
  created_by       text not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  sent_at          timestamptz,
  paid_at          timestamptz
);
create unique index if not exists quotes_one_open_per_project on {{schema}}.quotes (project_id) where status in ('draft', 'sent');

-- ── Payments (Stripe Checkout) ─────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.payments (
  id                         uuid primary key default gen_random_uuid(),
  project_id                 uuid not null references {{schema}}.projects (id),
  quote_id                   uuid references {{schema}}.quotes (id),
  booking_ref                text references {{schema}}.bookings (ref),
  purpose                    text not null check (purpose in ('project_total', 'deposit', 'quote')),
  amount_minor               bigint not null check (amount_minor > 0),
  currency                   text not null check (currency ~ '^[A-Z]{3}$'),
  subtotal_minor             bigint,
  tax_minor                  bigint,
  status                     text not null check (status in ('created', 'pending', 'succeeded', 'failed', 'cancelled', 'expired', 'duplicate')),
  provider                   text not null default 'stripe',
  livemode                   boolean not null default false,
  stripe_checkout_session_id text unique,
  stripe_checkout_url        text,
  stripe_payment_intent_id   text unique,
  stripe_customer_id         text,
  receipt_url                text,
  failure_message            text,
  idempotency_key            text not null unique,
  expires_at                 timestamptz,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now(),
  paid_at                    timestamptz
);
-- At most one open checkout and one successful payment per project (or per quote).
create unique index if not exists payments_one_open on {{schema}}.payments (project_id, (coalesce(quote_id, '00000000-0000-0000-0000-000000000000'::uuid)))
  where status in ('created', 'pending');
create unique index if not exists payments_one_success on {{schema}}.payments (project_id, (coalesce(quote_id, '00000000-0000-0000-0000-000000000000'::uuid)))
  where status = 'succeeded';
create index if not exists payments_project_idx on {{schema}}.payments (project_id, created_at desc);

-- Every Stripe webhook event once (retries and duplicates are recognised by id).
create table if not exists {{schema}}.stripe_events (
  id           text primary key,
  type         text not null,
  livemode     boolean not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  error        text
);

-- ── Email log (what was sent, to whom, and the provider's answer) ──────────────────────────────────────
create table if not exists {{schema}}.email_log (
  id          bigserial primary key,
  to_address  text not null,
  template    text not null,
  subject     text not null,
  related_ref text,
  status      text not null check (status in ('sent', 'failed', 'skipped')),
  provider_id text,
  error       text,
  created_at  timestamptz not null default now()
);

-- ── Lock the Supabase API out of every table ───────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['customers', 'sessions', 'rate_limits', 'pricing_settings', 'service_prices', 'availability_settings', 'blocked_dates',
    'blocked_slots', 'projects', 'project_items', 'bookings', 'booking_events', 'quotes', 'payments', 'stripe_events', 'email_log'] loop
    execute format('alter table {{schema}}.%I enable row level security', t);
    execute format('revoke all on {{schema}}.%I from anon, authenticated', t);
  end loop;
end $$;
revoke all on all sequences in schema {{schema}} from anon, authenticated;
alter default privileges in schema {{schema}} revoke all on tables from anon, authenticated;
alter default privileges in schema {{schema}} revoke all on sequences from anon, authenticated;
