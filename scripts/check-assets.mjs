// Artwork gate for the homepage journey (decision 14). Fails the build if:
// - an entry isn't approved, or its source is missing or no longer matches its recorded SHA-256
// - an output is missing, or differs from what journey-assets.mjs recorded (stale or hand-edited)
// - an output's size isn't exactly as specified, or its shape is >1% off its surface's true size
// - colours drift: mean CIELAB ΔE between the source crop and the output (both at 64 px) > 1.5
// - a manifest entry is referenced (BOOK_SPREADS) but doesn't exist
// - total texture weight exceeds the plan's whole-experience budget (14 MB desktop)
// Run with: npm run check:assets   (also part of npm run build)
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { ARTWORK, BOOK_SPREADS } from '../src/experience/data/assets.ts'
import { applyTreatment, isTypePixel } from './lib/treatments.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const errors = []
const buildFile = join(root, 'public/journey/build.json')
const built = existsSync(buildFile) ? JSON.parse(readFileSync(buildFile, 'utf8')) : {}

// sRGB (0–255) → CIELAB (D65)
function lab([r, g, b]) {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B
  const Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]
}
async function small(input, crop) {
  let s = sharp(input)
  if (crop) s = s.extract(crop)
  // fastShrinkOnLoad off: libwebp/libjpeg's scaled decode would otherwise make the two sides differ.
  // Transparent artwork (logos) is compared over the same mid-grey ground on both sides.
  const { data } = await s.resize(64, 64, { fit: 'fill', fastShrinkOnLoad: false }).flatten({ background: '#808080' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  return data
}

let total = 0
let maxDE = 0
for (const a of ARTWORK) {
  if (!a.approved) { errors.push(`${a.id}: not approved (remove it or approve it)`); continue }
  const srcPath = join(root, a.source)
  if (!existsSync(srcPath)) { errors.push(`${a.id}: source missing (${a.source})`); continue }
  const src = readFileSync(srcPath)
  if (sha(src) !== a.sha256) { errors.push(`${a.id}: source changed since approval (${a.source})`); continue }
  const outPath = join(root, 'public', a.out)
  if (!existsSync(outPath)) { errors.push(`${a.id}: output missing; run npm run assets:journey`); continue }
  const out = readFileSync(outPath)
  const b = built[a.id]
  if (!b || b.outSha256 !== sha(out) || b.sourceSha256 !== a.sha256 || JSON.stringify(b.crop) !== JSON.stringify(a.crop ?? b.crop) || JSON.stringify(b.treatment) !== JSON.stringify(a.treatment ?? null) || b.width !== a.width || b.height !== a.height) {
    errors.push(`${a.id}: output is stale or was edited by hand; run npm run assets:journey`)
    continue
  }
  const m = await sharp(out).metadata()
  if (m.width !== a.width || m.height !== a.height) errors.push(`${a.id}: output is ${m.width} × ${m.height}, expected ${a.width} × ${a.height}`)
  if (a.logo) {
    // Logo integrity: an untreated crop of the original master, scaled uniformly, lossless, with
    // its transparency kept.
    const c = a.crop
    if (a.treatment) errors.push(`${a.id}: logo artwork may not be treated`)
    if (!a.lossless || !m.hasAlpha) errors.push(`${a.id}: logo artwork must be lossless with transparency`)
    if (!a.source.startsWith('brand/originals/')) errors.push(`${a.id}: logo artwork must come from brand/originals/`)
    if (c && Math.abs(c.width / c.height / (a.width / a.height) - 1) > 0.005) errors.push(`${a.id}: logo scaled non-uniformly`)
  }
  const shape = a.width / a.height / (a.surfaceMM[0] / a.surfaceMM[1])
  if (Math.abs(shape - 1) > 0.01) errors.push(`${a.id}: shape is ${((shape - 1) * 100).toFixed(1)}% off its surface (${a.surfaceMM.join(' × ')} mm)`)
  // The reference is the source with the same treatment applied (in memory), so the comparison
  // measures only what building the texture changed.
  let ref = src
  if (a.treatment) {
    const raw = await sharp(src).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
    applyTreatment(a, raw.data, raw.info.width, raw.info.height)
    ref = await sharp(raw.data, { raw: { width: raw.info.width, height: raw.info.height, channels: 3 } }).png().toBuffer()
    // No type may remain in a treated area of the served texture.
    const o = await sharp(out).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const cx = a.crop ?? { left: 0, top: 0, width: raw.info.width, height: raw.info.height }
    let left = 0
    for (const [fx0, fx1, fy0, fy1] of a.treatment.areas) {
      const map = (fx, fy) => [((fx * raw.info.width - cx.left) / cx.width) * o.info.width, ((fy * raw.info.height - cx.top) / cx.height) * o.info.height]
      const [ox0, oy0] = map(fx0, fy0), [ox1, oy1] = map(fx1, fy1)
      for (let y = Math.max(0, Math.floor(oy0)); y <= Math.min(o.info.height - 1, Math.ceil(oy1)); y++) {
        for (let x = Math.max(0, Math.floor(ox0)); x <= Math.min(o.info.width - 1, Math.ceil(ox1)); x++) {
          const i = (y * o.info.width + x) * 3
          if (isTypePixel(o.data[i], o.data[i + 1], o.data[i + 2])) left++
        }
      }
    }
    if (left) errors.push(`${a.id}: ${left} type pixels remain in treated areas`)
  }
  const [p, q] = [await small(ref, a.crop), await small(out)]
  let sum = 0
  for (let i = 0; i < p.length; i += 3) {
    const L1 = lab([p[i], p[i + 1], p[i + 2]])
    const L2 = lab([q[i], q[i + 1], q[i + 2]])
    sum += Math.hypot(L1[0] - L2[0], L1[1] - L2[1], L1[2] - L2[2])
  }
  const de = sum / (p.length / 3)
  maxDE = Math.max(maxDE, de)
  if (de > 1.5) errors.push(`${a.id}: colours drift from the source (mean ΔE ${de.toFixed(2)})`)
  total += out.length
}
for (const id of BOOK_SPREADS) if (id && !ARTWORK.some((a) => a.id === id)) errors.push(`BOOK_SPREADS refers to unknown artwork "${id}"`)
// Scene 01 is one continuous, real brand book: every spread must be supplied artwork.
BOOK_SPREADS.forEach((id, i) => { if (!id) errors.push(`brand book spread ${i + 1} has no artwork (placeholder pages are not allowed)`) })
const ids = ARTWORK.map((a) => a.id)
for (const dup of ids.filter((id, i) => ids.indexOf(id) !== i)) errors.push(`duplicate artwork id ${dup}`)
if (total > 14 * 1024 * 1024) errors.push(`textures total ${(total / 1024 / 1024).toFixed(1)} MB, over the 14 MB budget`)

if (errors.length) {
  console.error('Artwork check failed:\n  ' + errors.join('\n  '))
  process.exit(1)
}
console.log(`Artwork check passed: ${ARTWORK.length} approved textures, sources verified, ${(total / 1024 / 1024).toFixed(2)} MB of 14 MB, colour drift ≤ ΔE ${maxDE.toFixed(2)}.`)
