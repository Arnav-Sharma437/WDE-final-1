// Builds the journey's artwork textures from approved sources (src/experience/data/assets.ts).
// - verifies every source against its recorded SHA-256 before using it (never edits a source)
// - crops, resizes to the exact output size (only when the shapes already agree within 1%) and
//   writes WebP to public/
// - records what it built in public/journey/build.json, which check-assets.mjs verifies
// Run with: npm run assets:journey
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { ARTWORK } from '../src/experience/data/assets.ts'
import { applyTreatment } from './lib/treatments.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const errors = []
const built = {}

for (const a of ARTWORK) {
  if (!a.approved) {
    console.log(`skip ${a.id} (not approved)`)
    continue
  }
  let src
  try {
    src = readFileSync(join(root, a.source))
  } catch {
    errors.push(`${a.id}: source missing (${a.source})`)
    continue
  }
  if (sha(src) !== a.sha256) {
    errors.push(`${a.id}: ${a.source} does not match its recorded checksum; re-approve the new file before building`)
    continue
  }
  const meta = await sharp(src).metadata()
  const crop = a.crop ?? { left: 0, top: 0, width: meta.width, height: meta.height }
  if (crop.left + crop.width > meta.width || crop.top + crop.height > meta.height) {
    errors.push(`${a.id}: crop exceeds the source (${meta.width} × ${meta.height})`)
    continue
  }
  const srcAspect = crop.width / crop.height
  const outAspect = a.width / a.height
  const surfAspect = a.surfaceMM[0] / a.surfaceMM[1]
  if (Math.abs(srcAspect / outAspect - 1) > 0.01 || Math.abs(outAspect / surfAspect - 1) > 0.01) {
    errors.push(`${a.id}: shapes disagree (source ${srcAspect.toFixed(4)}, output ${outAspect.toFixed(4)}, surface ${surfAspect.toFixed(4)}); fix the crop instead of stretching`)
    continue
  }
  if (crop.width < a.width) console.warn(`warning: ${a.id} is upscaled (${crop.width} px → ${a.width} px)`)
  if (a.logo && (a.treatment || !a.lossless || Math.abs(srcAspect / outAspect - 1) > 0.005)) {
    errors.push(`${a.id}: logo artwork must be an untreated crop, scaled uniformly (≤ 0.5%), lossless`)
    continue
  }
  // Treatments run on a decoded copy in memory; the source file is never written.
  let input = src
  if (a.treatment) {
    const raw = await sharp(src).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
    const n = applyTreatment(a, raw.data, raw.info.width, raw.info.height)
    console.log(`  ${a.id}: ${a.treatment.kind}, ${n} pixels refilled (${a.treatment.reason})`)
    input = await sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: 3 } }).png().toBuffer()
  }
  const out = await sharp(input)
    .extract(crop)
    .resize(a.width, a.height, { fit: 'fill', kernel: 'lanczos3' })
    .toColourspace('srgb')
    .webp(a.lossless ? { lossless: true, effort: 6, exact: true } : { quality: 90, effort: 6, smartSubsample: true })
    .toBuffer()
  const file = join(root, 'public', a.out)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, out)
  built[a.id] = { source: a.source, sourceSha256: a.sha256, crop, treatment: a.treatment ?? null, out: a.out, width: a.width, height: a.height, outSha256: sha(out), bytes: out.length }
  console.log(`built ${a.out}  ${a.width} × ${a.height}  ${(out.length / 1024).toFixed(0)} KB`)
}

if (errors.length) {
  console.error('Journey assets failed:\n  ' + errors.join('\n  '))
  process.exit(1)
}
mkdirSync(join(root, 'public/journey'), { recursive: true })
writeFileSync(join(root, 'public/journey/build.json'), JSON.stringify(built, null, 2) + '\n')
const total = Object.values(built).reduce((s, b) => s + b.bytes, 0)
console.log(`${Object.keys(built).length} textures, ${(total / 1024 / 1024).toFixed(2)} MB`)
