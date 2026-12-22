// Generates web derivatives of the final WDE logo master. Run with: npm run brand:assets
//
// Master (supplied by the client, 23 Nov 2026): brand/originals/WDE_Logo_Master.webp, the logo for dark
// backgrounds on a transparent 2000 × 2000 canvas (artwork 1730 × 711). Every logo on the site comes from it.
// No light-background version has been supplied, so none is generated.
//
// Rules (client instruction, 21 Nov 2026): the logo is never redrawn, recoloured, modified or distorted.
// Every derivative is the original artwork, uniformly scaled (Lanczos), with only empty transparent
// canvas trimmed away. Backgrounds behind the logo use the brand's Midnight Black.
// Originals live untouched in brand/originals (checksums in brand/originals/SHA256SUMS).
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ORIGINALS = new URL('../brand/originals/', import.meta.url)
const OUT = new URL('../public/', import.meta.url)
const MIDNIGHT = { r: 5, g: 6, b: 9, alpha: 1 }
/** Lockup widths: 480 and 960 for headers and footers, and the master's native artwork width (never upscaled). */
const LOGO_WIDTHS = [480, 960, 'full']
const MASTER = 'WDE_Logo_Master.webp'

const original = (name) => fileURLToPath(new URL(name, ORIGINALS))
const out = (path) => fileURLToPath(new URL(path, OUT))

/** Bounding box of every pixel with any opacity, optionally limited to a column range. */
async function artworkBox(file, fromX = 0, toX = Infinity) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let [left, top, right, bottom] = [info.width, info.height, -1, -1]
  for (let y = 0; y < info.height; y++) {
    for (let x = Math.max(0, fromX); x < Math.min(info.width, toX); x++) {
      if (data[(y * info.width + x) * 4 + 3] > 0) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1, info, data }
}

/** The mark is the artwork left of the first wide empty column gap (the gap before the wordmark). */
async function markBox(file) {
  const box = await artworkBox(file)
  const { data, info } = box
  const occupied = (x) => {
    for (let y = box.top; y < box.top + box.height; y++) if (data[(y * info.width + x) * 4 + 3] > 0) return true
    return false
  }
  const minGap = Math.round(box.width * 0.02)
  let gapStart = -1
  for (let x = box.left; x < box.left + box.width; x++) {
    if (!occupied(x)) {
      if (gapStart < 0) gapStart = x
      if (x - gapStart + 1 >= minGap) return artworkBox(file, box.left, gapStart)
    } else gapStart = -1
  }
  throw new Error('No gap found between mark and wordmark')
}

const extract = (file, b) => sharp(file).extract({ left: b.left, top: b.top, width: b.width, height: b.height })

/** Mark centred on a Midnight square, occupying `fill` of the side. */
async function markOnMidnight(file, mark, size, fill) {
  const scale = (size * fill) / Math.max(mark.width, mark.height)
  const w = Math.round(mark.width * scale)
  const h = Math.round(mark.height * scale)
  const glyph = await extract(file, mark).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: MIDNIGHT } })
    .composite([{ input: glyph, left: Math.round((size - w) / 2), top: Math.round((size - h) / 2) }])
    .png({ compressionLevel: 9 })
    .toBuffer()
}

/** ICO container holding PNG images (supported by all current browsers). */
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  let offset = header.length
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + i * 16
    header.writeUInt8(size >= 256 ? 0 : size, e)
    header.writeUInt8(size >= 256 ? 0 : size, e + 1)
    header.writeUInt16LE(1, e + 4)
    header.writeUInt16LE(32, e + 6)
    header.writeUInt32LE(data.length, e + 8)
    header.writeUInt32LE(offset, e + 12)
    offset += data.length
  })
  return Buffer.concat([header, ...pngs.map((p) => p.data)])
}

const written = []
async function save(path, buffer) {
  await writeFile(out(path), buffer)
  written.push(`${path} (${(buffer.length / 1024).toFixed(1)} KB)`)
}

await mkdir(out('brand/logo/'), { recursive: true })
await mkdir(out('brand/social/'), { recursive: true })

// 1. Full lockup, trimmed, PNG + lossless WebP
{
  const file = original(MASTER)
  const box = await artworkBox(file)
  for (const width of LOGO_WIDTHS) {
    const base = extract(file, box).resize({ width: width === 'full' ? box.width : width, kernel: 'lanczos3' })
    await save(`brand/logo/wde-logo-white-${width}.png`, await base.clone().png({ compressionLevel: 9 }).toBuffer())
    await save(`brand/logo/wde-logo-white-${width}.webp`, await base.clone().webp({ lossless: true }).toBuffer())
  }
  console.log(`Lockup artwork: ${box.width}×${box.height}px of ${box.info.width}×${box.info.height} canvas`)
}

// 2. Favicon and app icons: the camera symbol from the master, on Midnight
const white = original(MASTER)
const mark = await markBox(white)
console.log(`Mark artwork: ${mark.width}×${mark.height}px at (${mark.left}, ${mark.top})`)
const icoSizes = [16, 32, 48]
await save('favicon.ico', ico(await Promise.all(icoSizes.map(async (size) => ({ size, data: await markOnMidnight(white, mark, size, 0.86) })))))
await save('favicon-32.png', await markOnMidnight(white, mark, 32, 0.86))
await save('apple-touch-icon.png', await markOnMidnight(white, mark, 180, 0.7))
await save('icon-192.png', await markOnMidnight(white, mark, 192, 0.6)) // maskable safe zone
await save('icon-512.png', await markOnMidnight(white, mark, 512, 0.6))

// 3. Social sharing image 1200×630: full white lockup centred on Midnight
const lockup = await artworkBox(white)
const shareLogo = await extract(white, lockup).resize({ width: 720, kernel: 'lanczos3' }).png().toBuffer()
const { height: shareLogoH } = await sharp(shareLogo).metadata()
await save(
  'brand/social/wde-share-1200x630.png',
  await sharp({ create: { width: 1200, height: 630, channels: 4, background: MIDNIGHT } })
    .composite([{ input: shareLogo, left: 240, top: Math.round((630 - shareLogoH) / 2) }])
    .png({ compressionLevel: 9 })
    .toBuffer(),
)

console.log('Written:\n  ' + written.join('\n  '))
