// Content gate for the service structure (Creative Marketing Agency).
// - exactly six services, unique URL-safe slugs, numbered 01–06 in order
// - every service appears in exactly one homepage story stage
// - no photography / video / film / audio / broadcast production in visible service or story copy
// - no prices in content
// Run with: npm run check:content   (also part of npm run build)
// Node imports the .ts content files directly (type stripping, Node ≥ 22.18).
import { services } from '../src/content/services.ts'
import { story } from '../src/content/story.ts'
import { site } from '../src/content/site.ts'
import { homepage, statements } from '../src/content/homepage.ts'
import { catalog } from '../src/pricing/catalog.ts'

const errors = []

// Structure
if (services.length !== 6) errors.push(`Expected 6 services, found ${services.length}`)
const slugs = services.map((s) => s.slug)
for (const [i, s] of services.entries()) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug)) errors.push(`Slug not URL-safe: ${s.slug}`)
  if (s.number !== String(i + 1).padStart(2, '0')) errors.push(`${s.slug}: number ${s.number}, expected ${String(i + 1).padStart(2, '0')}`)
  if (!s.deliverables.length) errors.push(`${s.slug}: no deliverables`)
  if (!s.sources.length) errors.push(`${s.slug}: no source recorded`)
}
for (const dup of slugs.filter((s, i) => slugs.indexOf(s) !== i)) errors.push(`Duplicate slug: ${dup}`)

// Story coverage
const inStory = story.flatMap((stage) => stage.services)
for (const slug of slugs) {
  const n = inStory.filter((s) => s === slug).length
  if (n !== 1) errors.push(`Service ${slug} appears in ${n} story stages (needs exactly 1)`)
}
for (const slug of inStory) if (!slugs.includes(slug)) errors.push(`Story references unknown service: ${slug}`)
if (story[0]?.id !== 'opening') errors.push('Story must start with the opening logo reveal')
if (story.at(-1)?.id !== 'ecosystem') errors.push('Story must end with the complete brand ecosystem')

// Positioning: no production services in visible copy
const banned =
  /\b(photo(graph\w*)?|videos?|videograph\w*|film\w*|audio|radio|broadcast\w*|jingles?|voice[\s-]?overs?|sonic|ivr|tv|music\w*|reels?|youtube|podcasts?|post[\s-]?production|production company)\b/i
const visible = [
  ['site.descriptor', site.descriptor],
  ['site.positioning', site.positioning],
  ...services.flatMap((s) => [
    [`${s.slug}.name`, s.name],
    [`${s.slug}.shortName`, s.shortName],
    [`${s.slug}.strapline`, s.strapline ?? ''],
    ...s.deliverables.map((d) => [`${s.slug}.deliverables`, d]),
  ]),
  ...story.map((st) => [`story.${st.id}`, st.label]),
  ...Object.entries(statements).map(([slug, lines]) => [`homepage.statements.${slug}`, lines.join(' ')]),
  ...Object.entries(homepage).map(([key, value]) => [`homepage.${key}`, [value].flat().join(' ')]),
  // The shop: every category, offering, add-on and package as customers read them.
  ...Object.values(catalog).flatMap((c) => [
    ...c.categories.map((x) => [`catalog.${c.slug}.category`, `${x.title} ${x.intro}`]),
    ...[...c.offerings, ...c.addons].map((o) => [`catalog.${c.slug}.${o.id}`, [o.label, o.description, ...o.includes, o.unit, ...(o.scopes ?? []).map((x) => x.label)].join(' ')]),
    ...c.packages.map((p) => [`catalog.${c.slug}.${p.id}`, [p.label, ...p.deliverables].join(' ')]),
  ]),
]
for (const slug of slugs) if (!statements[slug]?.length) errors.push(`homepage.statements: no statement for ${slug}`)
for (const [where, text] of visible) {
  const m = text.match(banned)
  if (m) errors.push(`${where}: "${text}" mentions production ("${m[0]}")`)
  if (/[£$€]\s?\d/.test(text)) errors.push(`${where}: "${text}" contains a price`)
}

if (errors.length) {
  console.error('Content check failed:\n  ' + errors.join('\n  '))
  process.exit(1)
}
const gaps = services.filter((s) => !s.strapline).map((s) => s.slug)
console.log(
  `Content check passed: ${services.length} services, ${story.length} story stages, no production services or prices.` +
    (gaps.length ? `\n  Content gap (no source strapline): ${gaps.join(', ')}` : ''),
)
