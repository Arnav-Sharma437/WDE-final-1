// Idempotently seeds ALL real WDE services from src/content/services.ts and src/pricing/catalog.ts
// into PostgreSQL (service_categories, services, service_variants, service_catalog_prices).
// ZERO dummy services. ZERO dummy prices (amount_minor is NULL, approved is false).
//
// Usage:
//   node --env-file=.env.local scripts/seed-services.mjs [schema]
//   (also supports --dry-run to inspect what will be seeded without a database connection)
import { services } from '../src/content/services.ts'
import { catalog } from '../src/pricing/catalog.ts'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const schema = args.find((a) => !a.startsWith('--')) ?? process.env.DB_SCHEMA ?? 'wde_c6'

if (!/^[a-z_][a-z0-9_]{0,40}$/.test(schema)) throw new Error('Invalid schema name.')

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)

// Collect counts for dry-run / summary
let catCount = 0
let disciplineCount = 0
let offeringCount = 0
let addonCount = 0
let packageCount = 0
let variantCount = 0
let priceFieldCount = 0

for (const svc of services) {
  disciplineCount++
  const entry = catalog[svc.slug]
  if (!entry) continue
  catCount += (entry.categories ?? []).length
  for (const off of entry.offerings ?? []) {
    offeringCount++
    if (off.scopes?.length) {
      variantCount += off.scopes.length
      priceFieldCount += off.scopes.length
    } else {
      priceFieldCount++
    }
  }
  for (const a of entry.addons ?? []) {
    addonCount++
    priceFieldCount++
    void a
  }
  for (const p of entry.packages ?? []) {
    packageCount++
    priceFieldCount++
    void p
  }
}

console.log(
  `WDE real catalog summary: ${disciplineCount} disciplines, ${catCount} categories, ` +
    `${offeringCount} offerings, ${addonCount} addons, ${packageCount} packages, ` +
    `${variantCount} variants, ${priceFieldCount} unpriced (NULL) price fields`,
)

if (dryRun) {
  console.log('Dry run complete. No database changes made.')
  process.exit(0)
}

const { default: postgres } = await import('postgres')
const raw = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL
if (!raw) throw new Error('POSTGRES_URL_NON_POOLING (or POSTGRES_URL / DATABASE_URL) is not set.')
const url = raw.split('?')[0]
const ssl = /localhost|127\.0\.0\.1/.test(url) ? false : 'require'
const sql = postgres(url, { ssl, max: 1, onnotice: () => {} })
const T = (name) => sql(`${schema}.${name}`)

try {
  await sql.begin(async (tx) => {
    const q = (name) => tx(`${schema}.${name}`)
    let order = 0

    for (const svc of services) {
      order += 10
      const [parentRow] = await tx`
        insert into ${q('services')} (
          slug, code, number, name, short_name, strapline, description,
          service_type, unit, control, max_qty, deliverables, sources,
          sort_order, status, is_visible, is_available, seo_slug
        ) values (
          ${svc.slug}, ${svc.slug}, ${svc.number}, ${svc.name}, ${svc.shortName},
          ${svc.strapline ?? null}, ${svc.strapline ?? ''},
          'discipline', 'per project', 'once', 1,
          ${tx.json(svc.deliverables ?? [])}, ${tx.json(svc.sources ?? [])},
          ${order}, 'published', true, true, ${svc.slug}
        )
        on conflict (slug) do update set
          number = excluded.number,
          name = excluded.name,
          short_name = excluded.short_name,
          strapline = excluded.strapline,
          deliverables = excluded.deliverables,
          sources = excluded.sources,
          updated_at = now()
        returning id`

      const entry = catalog[svc.slug]
      if (!entry) continue

      const catIdByCode = new Map()
      let catOrder = 0
      for (const c of entry.categories ?? []) {
        catOrder += 10
        const catSlug = slugify(`${svc.slug}-${c.id}`)
        const [catRow] = await tx`
          insert into ${q('service_categories')} (
            slug, name, description, parent_service_slug, sort_order, is_active
          ) values (
            ${catSlug}, ${c.title}, ${c.intro ?? ''}, ${svc.slug}, ${catOrder}, true
          )
          on conflict (slug) do update set
            name = excluded.name,
            description = excluded.description,
            parent_service_slug = excluded.parent_service_slug,
            updated_at = now()
          returning id`
        catIdByCode.set(c.id, catRow.id)
      }

      let itemOrder = 0
      for (const off of entry.offerings ?? []) {
        itemOrder += 10
        const itemSlug = slugify(off.id)
        const catId = off.category ? catIdByCode.get(off.category) ?? null : null
        const [offRow] = await tx`
          insert into ${q('services')} (
            slug, code, name, description, category_id, service_type, parent_id,
            unit, control, max_qty, features, sort_order, status, is_visible, is_available, seo_slug
          ) values (
            ${itemSlug}, ${off.id}, ${off.label}, ${off.description ?? ''}, ${catId},
            'offering', ${parentRow.id}, ${off.unit ?? 'per project'}, ${off.control ?? 'once'},
            ${off.max ?? 1}, ${tx.json(off.includes ?? [])},
            ${itemOrder}, 'published', true, true, ${itemSlug}
          )
          on conflict (slug) do update set
            code = excluded.code,
            name = excluded.name,
            description = excluded.description,
            category_id = excluded.category_id,
            parent_id = excluded.parent_id,
            unit = excluded.unit,
            control = excluded.control,
            max_qty = excluded.max_qty,
            features = excluded.features,
            updated_at = now()
          returning id`

        if (off.scopes?.length) {
          let vOrder = 0
          for (const sc of off.scopes) {
            vOrder += 10
            const [vRow] = await tx`
              insert into ${q('service_variants')} (service_id, scope_id, name, description, sort_order, is_active)
              values (${offRow.id}, ${sc.id}, ${sc.label}, ${sc.note ?? ''}, ${vOrder}, true)
              on conflict (service_id, scope_id) do update set
                name = excluded.name,
                description = excluded.description,
                updated_at = now()
              returning id`
            const fieldId = `${off.id}-${sc.id}`.toLowerCase().slice(0, 80)
            await tx`
              insert into ${q('service_catalog_prices')} (service_id, variant_id, field_id, currency, amount_minor, approved)
              values (${offRow.id}, ${vRow.id}, ${fieldId}, 'GBP', null, false)
              on conflict (field_id) do nothing`
          }
        } else {
          const fieldId = off.id.toLowerCase().slice(0, 80)
          await tx`
            insert into ${q('service_catalog_prices')} (service_id, variant_id, field_id, currency, amount_minor, approved)
            values (${offRow.id}, null, ${fieldId}, 'GBP', null, false)
            on conflict (field_id) do nothing`
        }
      }

      for (const a of entry.addons ?? []) {
        itemOrder += 10
        const itemSlug = slugify(a.id)
        const [aRow] = await tx`
          insert into ${q('services')} (
            slug, code, name, description, service_type, parent_id,
            unit, control, max_qty, sort_order, status, is_visible, is_available, seo_slug
          ) values (
            ${itemSlug}, ${a.id}, ${a.label}, ${a.note ?? ''},
            'addon', ${parentRow.id}, ${a.unit ?? 'per project'}, ${a.control ?? 'once'},
            ${a.max ?? 1}, ${itemOrder}, 'published', true, true, ${itemSlug}
          )
          on conflict (slug) do update set
            code = excluded.code,
            name = excluded.name,
            description = excluded.description,
            parent_id = excluded.parent_id,
            updated_at = now()
          returning id`
        const fieldId = a.id.toLowerCase().slice(0, 80)
        await tx`
          insert into ${q('service_catalog_prices')} (service_id, variant_id, field_id, currency, amount_minor, approved)
          values (${aRow.id}, null, ${fieldId}, 'GBP', null, false)
          on conflict (field_id) do nothing`
      }

      for (const p of entry.packages ?? []) {
        itemOrder += 10
        const itemSlug = slugify(p.id)
        const [pRow] = await tx`
          insert into ${q('services')} (
            slug, code, name, description, service_type, parent_id,
            unit, control, max_qty, features, sort_order, status, is_visible, is_available, seo_slug
          ) values (
            ${itemSlug}, ${p.id}, ${p.name ?? p.label ?? p.title ?? p.id}, ${p.summary ?? ''},
            'package', ${parentRow.id}, ${p.unit ?? 'per project'}, 'once', 1,
            ${tx.json(p.includes ?? [])}, ${itemOrder}, 'published', true, true, ${itemSlug}
          )
          on conflict (slug) do update set
            code = excluded.code,
            name = excluded.name,
            description = excluded.description,
            parent_id = excluded.parent_id,
            features = excluded.features,
            updated_at = now()
          returning id`
        const fieldId = p.id.toLowerCase().slice(0, 80)
        await tx`
          insert into ${q('service_catalog_prices')} (service_id, variant_id, field_id, currency, amount_minor, approved)
          values (${pRow.id}, null, ${fieldId}, 'GBP', null, false)
          on conflict (field_id) do nothing`
      }
    }
  })

  const [{ count: sTotal }] = await sql`select count(*)::int as count from ${T('services')} where deleted_at is null`
  const [{ count: cTotal }] = await sql`select count(*)::int as count from ${T('service_categories')}`
  const [{ count: pTotal }] = await sql`select count(*)::int as count from ${T('service_catalog_prices')}`
  console.log(`Seeded schema "${schema}": ${sTotal} services, ${cTotal} categories, ${pTotal} price fields (all NULL/unapproved by default).`)
} finally {
  await sql.end()
}
