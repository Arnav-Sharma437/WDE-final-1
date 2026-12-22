// Scene 08 (homepage chapter 05, Website Design & Development) · renders the CURRENT WDE homepage, the
// Pavilion (src/experience/pavilion/), from the RUNNING SITE with WebGL on, so the laptop, tablet and phone in
// the chapter show exactly what the live website renders. Positions and sizes come from
// src/experience/data/website.ts. Outputs, in brand/source/web/rendered/:
//   desktop-frames.png  the opening and the first scroll at 1280 × 800 (FRAMES), packed 3 × 2 at 960 × 600
//   tablet.png          the opening at 834 × 1194
//   phone.png           the opening at 390 × 844, rendered at 2×
//   wireframe.png       1280 × 800: the opening's real layout, measured from the DOM (header, logo, project
//                       link, chapter rail, scroll cue) over the edges of the real 3D frame
//   code.png            1280 × 800: src/experience/pavilion/Pavilion.tsx, unedited, beside the opening
//   hero-2x1.png        the opening's 2:1 hero area (HERO_CROP) at 2×, the 3D image only (header, chapter rail
//                       and scroll cue hidden): the billboard art of chapter 06, Ads & Campaigns (s09.billboard)
//   layout.json         what was measured;  SHA256SUMS: the renders;  SOURCES: the site files they came from
//
//   node scripts/render-web.mjs            render (BASE defaults to the production preview on http://localhost:4174)
//   node scripts/render-web.mjs --only=hero    render one part only (laptop, wireframe, devices, code, hero)
//   node scripts/render-web.mjs --check    fail if the site sources changed since the last render
//   node scripts/render-web.mjs --sources-only   re-record SOURCES only (changes that cannot affect the captures)
// Uses the locally installed Chrome over the DevTools protocol (SwiftShader WebGL) and sharp.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ATLAS, FRAMES, HERO_CROP, VIEWPORTS } from '../src/experience/data/website.ts'

const ROOT = resolve(import.meta.dirname, '..')
const OUT = join(ROOT, 'brand/source/web/rendered')
const CODE_FILE = 'src/experience/pavilion/Pavilion.tsx'
const SOURCES = [
  'src/experience/pavilion/Pavilion.tsx',
  'src/experience/pavilion/pavilion.css',
  'src/experience/pavilion/driver.ts',
  'src/experience/pavilion/timeline.ts',
  'src/experience/pavilion/path.ts',
  'src/experience/pavilion/shots.ts',
  'src/experience/pavilion/Table.tsx',
  'src/experience/pavilion/Room.tsx',
  'src/experience/pavilion/Exhibits.tsx',
  'src/experience/data/website.ts',
  'src/pages/HomePage.tsx',
  'src/app/RootLayout.tsx',
  'src/content/homepage.ts',
  'src/content/site.ts',
  'src/styles/tokens.css',
  'src/styles/typography.css',
  'src/styles/base.css',
  'src/styles/fonts.css',
  'src/content/logo.ts',
  'brand/source/web/code.html',
]
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const sourceSums = () => SOURCES.map((f) => `${sha(readFileSync(join(ROOT, f)))} *${f}`).join('\n') + '\n'

// --sources-only: re-records SOURCES without rendering. Only for source changes that cannot alter the captured
// homepage (e.g. markup shown only in demo mode); anything visible needs a real render.
if (process.argv.includes('--sources-only')) {
  writeFileSync(join(OUT, 'SOURCES'), sourceSums())
  console.log(`Re-recorded SOURCES (${SOURCES.length} files) without rendering.`)
  process.exit(0)
}

if (process.argv.includes('--check')) {
  const file = join(OUT, 'SOURCES')
  const now = sourceSums()
  if (!existsSync(file) || readFileSync(file, 'utf8') !== now) {
    const was = existsSync(file) ? readFileSync(file, 'utf8').split('\n') : []
    const changed = now.split('\n').filter((l) => l && !was.includes(l)).map((l) => l.split('*')[1])
    console.error(`Website renders are stale: ${changed.join(', ') || 'no SOURCES file'} changed since the last render.\n  Run npm run build, npm run preview, then npm run web:render and npm run assets:journey.`)
    process.exit(1)
  }
  console.log(`Website renders current: ${SOURCES.length} site sources match the Scene 08 renders.`)
  process.exit(0)
}

const { default: sharp } = await import('sharp')
sharp.cache(false)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const BASE = process.env.BASE ?? 'http://localhost:4174'
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean)
const part = (name) => !ONLY.length || ONLY.includes(name)
const OUTPUTS = ['desktop-frames.png', 'wireframe.png', 'tablet.png', 'phone.png', 'code.png', 'hero-2x1.png']
try { await fetch(BASE) } catch { throw new Error(`No site at ${BASE}: run npm run build and npm run preview, or set BASE.`) }
const CANDIDATES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean)
const chromePath = CANDIDATES.find((p) => existsSync(p))
if (!chromePath) throw new Error('No Chrome or Edge found; set CHROME to its path.')

mkdirSync(OUT, { recursive: true })
const profile = join(OUT, '.profile')
const chrome = spawn(chromePath, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${profile}`, '--remote-debugging-port=9336', 'about:blank'], { stdio: 'ignore' })
try {
  let targets
  for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch('http://127.0.0.1:9336/json')).json() } catch { await sleep(200) } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let n = 0
  const wait = new Map()
  const errors = []
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id) }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text)
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++n; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'evaluation failed')
    return r.result?.result?.value
  }
  await send('Runtime.enable')
  const shot = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64')
  const save = (file, buf) => writeFileSync(join(OUT, file), buf)
  const layoutFile = join(OUT, 'layout.json')
  const layout = existsSync(layoutFile) && ONLY.length ? JSON.parse(readFileSync(layoutFile, 'utf8')) : {}
  Object.assign(layout, { site: 'Pavilion homepage (src/experience/pavilion/)', base: BASE, frames: FRAMES, atlas: ATLAS, viewports: VIEWPORTS, heroCrop: HERO_CROP })

  /** Loads the homepage at a viewport (empty project cart, as a first visit) and waits for the 3D stage. */
  const open = async ({ w, h, dpr }) => {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: w < 768 })
    await send('Page.navigate', { url: `${BASE}/` })
    await ev('localStorage.clear(), true')
    await send('Page.navigate', { url: `${BASE}/` })
    for (let i = 0; i < 300; i++) { await sleep(200); if (await ev('!!(window.__pv && window.__pvReady)')) break }
    await ev('document.fonts.ready.then(() => true)')
    await sleep(8000)
  }
  /** Goes to tour position p (screens) and waits until the scroll and the canvas have settled. */
  const at = async (p) => {
    await ev(`(async () => { window.__pv.go(${p}); for (let i = 0; i < 400; i++) { await new Promise((r) => setTimeout(r, 50)); if (window.__pv.settled()) break } })()`)
    await sleep(5000)
    const got = await ev('window.__pv.p()')
    if (Math.abs(got - p) > 0.01) throw new Error(`tour at ${got}, expected ${p}`)
  }

  let opening
  if (part('laptop') || part('wireframe') || part('code')) {
  // Laptop: the opening and the first scroll, packed into one atlas.
  await open(VIEWPORTS.laptop)
  const cells = []
  for (const p of FRAMES) {
    await at(p)
    const buf = await shot()
    if (p === 0) opening = buf
    cells.push(await sharp(buf).resize(ATLAS.cellW, ATLAS.cellH).png().toBuffer())
    console.log(`  frame p ${p}`)
  }
  writeFileSync(join(OUT, '.opening-1280.png'), opening)
  if (part('laptop')) {
  const atlas = await sharp({ create: { width: ATLAS.cols * ATLAS.cellW, height: ATLAS.rows * ATLAS.cellH, channels: 3, background: '#050609' } })
    .composite(cells.map((input, i) => ({ input, left: (i % ATLAS.cols) * ATLAS.cellW, top: Math.floor(i / ATLAS.cols) * ATLAS.cellH })))
    .png().toBuffer()
  save('desktop-frames.png', atlas)
  console.log(`rendered desktop-frames.png  ${ATLAS.cols * ATLAS.cellW} × ${ATLAS.rows * ATLAS.cellH}  (${FRAMES.length} frames at p ${FRAMES.join(', ')})`)
  }

  if (part('wireframe')) {
  // Wireframe of the opening: the edges of the real 3D frame (overlay hidden) as fine cyan lines, with the
  // real layout measured from the DOM drawn over it.
  await at(0)
  await ev(`(() => { const s = document.createElement('style'); s.id = 'wf-hide'; s.textContent = 'header, .pavilion__rail, .pavilion__cue, .pavilion__panel { visibility: hidden !important }'; document.head.appendChild(s); return true })()`)
  await sleep(1500)
  const bare = await shot()
  await ev(`(document.getElementById('wf-hide').remove(), true)`)
  await sleep(800)
  const W = VIEWPORTS.laptop.w, H = VIEWPORTS.laptop.h
  const edges = await sharp(bare).greyscale().blur(0.7).convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }).linear(5, 0).raw().toBuffer()
  const lines = await sharp({ create: { width: W, height: H, channels: 3, background: '#00C8F0' } }).joinChannel(edges, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer()
  const linesUrl = 'data:image/png;base64,' + lines.toString('base64')
  const wire = await ev(`(async () => {
    const vw = innerWidth, vh = innerHeight
    const R = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { x: b.left, y: b.top, w: b.width, h: b.height } : null }
    const box = (b, dash, a = .55) => b ? '<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" fill="none" stroke="rgba(255,255,255,' + a + ')" ' + (dash ? 'stroke-dasharray="4 4"' : '') + ' rx="3"/>' : ''
    const cross = (b) => b ? box(b, false, .6) + '<path d="M' + b.x + ' ' + b.y + 'L' + (b.x + b.w) + ' ' + (b.y + b.h) + 'M' + (b.x + b.w) + ' ' + b.y + 'L' + b.x + ' ' + (b.y + b.h) + '" stroke="rgba(255,255,255,.3)"/>' : ''
    const lab = (t, x, y, anchor = 'start') => '<text x="' + x + '" y="' + y + '" fill="#00C8F0" font-size="11" font-weight="600" letter-spacing="1.3" text-anchor="' + anchor + '">' + t.toUpperCase() + '</text>'
    const header = R('header'), logo = R('header a[href="/"]'), nav = R('header nav'), cart = R('header a[href="/project"]'), book = R('header a[href="/book"]'), rail = R('.pavilion__rail'), cue = R('.pavilion__cue')
    let svg = ''
    if (header) svg += '<line x1="0" y1="' + (header.y + header.h) + '" x2="' + vw + '" y2="' + (header.y + header.h) + '" stroke="rgba(255,255,255,.28)" stroke-dasharray="4 4"/>'
    svg += cross(logo) + box(nav, true, .5) + box(book, false, .5) + box(cart, false, .5) + box(rail, true, .5) + box(cue, false, .5)
    if (logo) svg += lab('Original logo', logo.x, logo.y + logo.h + 18)
    if (nav) svg += lab('Navigation', nav.x + nav.w / 2, nav.y + nav.h + 18, 'middle')
    if (cart) svg += lab('Project', cart.x + cart.w, cart.y + cart.h + 18, 'end')
    if (rail) svg += lab('Chapters 01–06', rail.x + rail.w, rail.y + rail.h + 18, 'end')
    if (cue) svg += lab('Scroll cue', cue.x + cue.w / 2, cue.y - 12, 'middle')
    svg += lab('Hexagon Pavilion · six service chapters', vw / 2, vh - 22, 'middle')
    const o = document.createElement('div')
    o.style.cssText = 'position:fixed;inset:0;background:#0A0F18;z-index:99999;font-family:Manrope,sans-serif'
    o.innerHTML = '<img src="${linesUrl}" style="position:absolute;inset:0;width:100%;height:100%;opacity:.55">' + '<svg style="position:absolute;inset:0" width="' + vw + '" height="' + vh + '" xmlns="http://www.w3.org/2000/svg">' + svg + '</svg>'
    document.body.appendChild(o)
    await new Promise((r) => o.querySelector('img').complete ? r() : o.querySelector('img').addEventListener('load', r))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    return { header, logo, nav, book, cart, rail, cue }
  })()`)
  save('wireframe.png', await shot())
  layout.wireframe = wire
  console.log('rendered wireframe.png  1280 × 800  (edges of the opening frame + measured header, rail and cue)')
  }
  }

  if (part('devices')) {
  // Tablet and phone: the opening at their viewports.
  await open(VIEWPORTS.tablet)
  await at(0)
  save('tablet.png', await shot())
  console.log(`rendered tablet.png  ${VIEWPORTS.tablet.w} × ${VIEWPORTS.tablet.h}`)
  await open(VIEWPORTS.phone)
  await at(0)
  save('phone.png', await shot())
  console.log(`rendered phone.png  ${VIEWPORTS.phone.w * 2} × ${VIEWPORTS.phone.h * 2}`)
  }

  if (part('hero')) {
  // The opening's 2:1 hero area at 2×, the 3D image only: the billboard art of chapter 06 (Ads & Campaigns).
  await open({ ...VIEWPORTS.laptop, dpr: 2 })
  await at(0)
  await ev(`(() => { const s = document.createElement('style'); s.textContent = 'header, .pavilion__rail, .pavilion__cue, .pavilion__panel, .pavilion__skip { visibility: hidden !important }'; document.head.appendChild(s); return true })()`)
  await sleep(2000)
  const hero = await sharp(await shot()).extract({ left: Math.round(HERO_CROP.x * 2), top: Math.round(HERO_CROP.y * 2), width: Math.round(HERO_CROP.w * 2), height: Math.round(HERO_CROP.h * 2) }).png().toBuffer()
  save('hero-2x1.png', hero)
  console.log(`rendered hero-2x1.png  ${Math.round(HERO_CROP.w * 2)} × ${Math.round(HERO_CROP.h * 2)}  (the opening's hero area, 3D only)`)
  }

  if (part('code')) {
  // Code: the homepage's tour component, as it is now, beside the opening it renders.
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: pathToFileURL(join(ROOT, 'brand/source/web/code.html')).href })
  for (let i = 0; i < 100; i++) { await sleep(100); if (await ev('typeof window.render === "function"')) break }
  const src = readFileSync(join(ROOT, CODE_FILE), 'utf8')
  const srcLines = src.replace(/\r/g, '').split('\n')
  const hl = srcLines.findIndex((l) => l.includes('<section ref={root}')) + 1
  if (!hl) throw new Error(`${CODE_FILE}: the section line was not found`)
  const first = Math.max(1, hl - 2)
  const preview = 'data:image/png;base64,' + (await sharp(opening).resize(1000, 625).png().toBuffer()).toString('base64')
  await ev(`window.render(${JSON.stringify(src)}, ${first}, ${hl}, ${JSON.stringify(preview)})`)
  await sleep(500)
  save('code.png', await shot())
  layout.code = { file: CODE_FILE, first, highlight: hl }
  console.log(`rendered code.png  1280 × 800  (${CODE_FILE} from line ${first}, line ${hl} highlighted)`)
  }

  if (errors.length) throw new Error('page errors while rendering:\n' + errors.join('\n'))
  writeFileSync(join(OUT, 'layout.json'), JSON.stringify(layout, null, 2) + '\n')
  writeFileSync(join(OUT, 'SHA256SUMS'), OUTPUTS.map((f) => `${sha(readFileSync(join(OUT, f)))} *${f}`).join('\n') + '\n')
  writeFileSync(join(OUT, 'SOURCES'), sourceSums())
  console.log('wrote layout.json, SHA256SUMS, SOURCES')
  ws.close()
} finally {
  chrome.kill()
}
