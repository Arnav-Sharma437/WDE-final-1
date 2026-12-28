-- WDE Enquiries, Order Alerts & Homepage Section Media (003_enquiries_media.sql)
-- Idempotent, portable PostgreSQL migration. Applied into {{schema}} by scripts/db-migrate.mjs.

create schema if not exists {{schema}};

-- ── 1. Customer Enquiries ──────────────────────────────────────────────────────────────────────────────
create table if not exists {{schema}}.enquiries (
  id               uuid primary key default gen_random_uuid(),
  ref              text not null unique check (ref ~ '^ENQ-[A-Z0-9]{6}$'),
  name             text not null check (length(trim(name)) > 0 and length(name) <= 160),
  email            text not null check (email = lower(email) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  phone            text not null default '' check (length(phone) <= 40),
  company          text not null default '' check (length(company) <= 160),
  service_interest text not null default '' check (length(service_interest) <= 200),
  message          text not null check (length(trim(message)) > 0 and length(message) <= 5000),
  status           text not null default 'new' check (status in ('new', 'in_review', 'replied', 'archived')),
  admin_notes      text not null default '',
  source           text not null default 'website',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists enquiries_status_idx on {{schema}}.enquiries (status, created_at desc);
create index if not exists enquiries_created_idx on {{schema}}.enquiries (created_at desc);

-- ── 2. Homepage Section Images (manageable from Admin CMS) ─────────────────────────────────────────────
create table if not exists {{schema}}.site_section_images (
  id            uuid primary key default gen_random_uuid(),
  section_key   text not null check (section_key ~ '^[a-z0-9][a-z0-9_-]{0,80}$'),
  section_label text not null check (length(trim(section_label)) > 0 and length(section_label) <= 160),
  title         text not null default '' check (length(title) <= 200),
  image_url     text not null check (length(trim(image_url)) > 0 and length(image_url) <= 4000000),
  alt_text      text not null default '' check (length(alt_text) <= 300),
  sort_order    integer not null default 0,
  is_active     boolean not null default true,
  updated_by    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists site_section_images_key_idx on {{schema}}.site_section_images (section_key, sort_order);

-- Seed real existing homepage/service cover image slots once (idempotent)
insert into {{schema}}.site_section_images (section_key, section_label, title, image_url, alt_text, sort_order)
select v.section_key, v.section_label, v.title, v.image_url, v.alt_text, v.sort_order
from (values
  ('hero-branding',    'Section 01 · Branding',                        'Branding Cover',                        '/c2/covers/branding.webp',                        'Branding visual cover',                        10),
  ('hero-packaging',   'Section 02 · Packaging',                       'Packaging Cover',                       '/c2/covers/packaging-design.webp',                'Packaging visual cover',                       20),
  ('hero-graphic',     'Section 03 · Graphic Designing',               'Graphic Designing Cover',               '/c2/covers/graphic-creative-design.webp',         'Graphic Designing visual cover',               30),
  ('hero-digital',     'Section 04 · Digital & Social Media Marketing','Digital & Social Cover',                '/c2/covers/digital-social-media-marketing.webp',  'Digital & Social Media Marketing cover',       40),
  ('hero-websites',    'Section 05 · Website Design & Development',    'Website Design & Development Cover',    '/c2/covers/website-design-development.webp',      'Website Design & Development cover',           50),
  ('hero-campaigns',   'Section 06 · Ads & Campaigns',                 'Ads & Campaigns Cover',                 '/c2/covers/advertising-campaigns.webp',           'Ads & Campaigns visual cover',                 60)
) as v(section_key, section_label, title, image_url, alt_text, sort_order)
where not exists (
  select 1 from {{schema}}.site_section_images s where s.section_key = v.section_key
);

-- Allow direct image uploads (data:image/... base64) in service_images as well as HTTPS / relative URLs
alter table {{schema}}.service_images drop constraint if exists service_images_url_check;
alter table {{schema}}.service_images add constraint service_images_url_check
  check (length(trim(url)) > 0 and length(url) <= 4000000);

-- ── Portable RLS lock ──────────────────────────────────────────────────────────────────────────────────
do $$
declare
  t text;
  has_anon boolean;
  has_auth boolean;
begin
  select exists (select 1 from pg_roles where rolname = 'anon') into has_anon;
  select exists (select 1 from pg_roles where rolname = 'authenticated') into has_auth;
  foreach t in array array['enquiries', 'site_section_images'] loop
    execute format('alter table {{schema}}.%I enable row level security', t);
    if has_anon then execute format('revoke all on {{schema}}.%I from anon', t); end if;
    if has_auth then execute format('revoke all on {{schema}}.%I from authenticated', t); end if;
  end loop;
end $$;
