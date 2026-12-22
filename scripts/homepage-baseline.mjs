// Homepage regression baseline (approved 23 Nov 2026, after the final logo). Proves the homepage is unchanged:
//
//   1. Files: every file only the homepage uses (the journey, its scenes, assets, logo, homepage content,
//      footer, global styles) must be byte-identical to the baseline.
//   2. Markup: the prerendered homepage (dist/index.html, asset hashes stripped) must be identical.
//   3. Rendering (--render, needs a server at BASE, default the production preview on :4174): the size,
//      position and key computed styles of every homepage element, at desktop and phone, must be identical.
//   The journey's cameras, timing and states are checked separately by scripts/baseline-journey.mjs.
//
//   node scripts/homepage-baseline.mjs            check 1 + 2 (run after `vite build` + prerender)
//   node scripts/homepage-baseline.mjs --render   also check 3
//   node scripts/homepage-baseline.mjs --write [--render]   record a new baseline (only with client approval)
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OUT = join(ROOT, 'docs/baseline/homepage')
const WRITE = process.argv.includes('--write')
const RENDER = process.argv.includes('--render')
const BASE = process.env.BASE ?? 'http://localhost:4174'

/** Files only the homepage depends on (directories are walked). Shared shells are covered by 2 and 3. */
const PROTECTED = [
  'index.html',
  'src/pages/HomePage.tsx',
  'src/experience',
  'src/content/homepage.ts',
  'src/content/story.ts',
  'src/content/services.ts',
  'src/content/site.ts',
  'src/content/logo.ts',
  'src/components/brand/Logo.tsx',
  'src/components/layout/SiteFooter.tsx',
  'src/styles/tokens.css',
  'src/styles/typography.css',
  'src/styles/base.css',
  'src/styles/fonts.css',
  'src/styles/index.css',
  'public/journey',
  'public/brand',
  'public/models',
  'public/textures',
  'public/favicon.ico',
  'public/favicon-32.png',
  'public/apple-touch-icon.png',
  'public/site.webmanifest',
]

const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const walk = (p) => (statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walk(join(p, f))) : [p])

function fileHashes() {
  const out = {}
  for (const entry of PROTECTED) {
    const abs = join(ROOT, entry)
    if (!existsSync(abs)) continue
    for (const f of walk(abs).sort()) out[relative(ROOT, f).replace(/\\/g, '/')] = sha(readFileSync(f))
  }
  return out
}

/** The prerendered homepage without build-specific asset names (they change whenever any page's code changes). */
function homepageMarkup() {
  const html = readFileSync(join(ROOT, 'dist/index.html'), 'utf8')
  return html
    .replace(/<link rel="modulepreload"[^>]*>/g, '')
    .replace(/\/assets\/[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8}\.(js|css)/g, '/assets/[asset].$1')
    .replace(/\s+/g, ' ')
}

/** Geometry and key computed styles of every homepage element, at desktop and phone. */
async function renderSnapshot() {
  const profile = join(process.env.TEMP ?? '/tmp', 'wde-homepage-baseline')
  const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--user-data-dir=${profile}`, '--remote-debugging-port=9342', 'about:blank'], { stdio: 'ignore' })
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  try {
    let targets
    for (let i = 0; i < 60 && !targets; i++) {
      try {
        targets = await (await fetch('http://127.0.0.1:9342/json')).json()
      } catch {
        await sleep(200)
      }
    }
    const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
    await new Promise((r) => ws.addEventListener('open', r))
    let n = 0
    const wait = new Map()
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data)
      if (m.id && wait.has(m.id)) {
        wait.get(m.id)(m)
        wait.delete(m.id)
      }
    })
    const send = (method, params = {}) => new Promise((r) => { const i = ++n; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
    const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value
    const snap = {}
    for (const [name, w, h, mobile] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile })
      await send('Page.navigate', { url: BASE + '/' })
      for (let k = 0; k < 200; k++) {
        await sleep(200)
        if (await ev('!!(window.__wde && document.querySelector("canvas"))')) break
      }
      await sleep(3000)
      snap[name] = await ev(`(() => {
        const keys = ['display','position','font-family','font-size','font-weight','letter-spacing','line-height','color','background-color','opacity','text-transform','padding','margin','border','border-radius','inline-size','block-size','gap']
        const out = {}
        const all = document.querySelectorAll('header, main *, footer, footer *')
        all.forEach((el, i) => {
          const r = el.getBoundingClientRect(), cs = getComputedStyle(el)
          const id = i + ':' + el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ').filter(Boolean).sort().join('.') : '')
          out[id] = [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height), ...keys.map((k) => cs.getPropertyValue(k))].join('|')
        })
        return { count: all.length, height: document.documentElement.scrollHeight, text: document.body.innerText.length, out }
      })()`)
    }
    ws.close()
    return snap
  } finally {
    chrome.kill()
    await sleep(400)
    try {
      rmSync(profile, { recursive: true, force: true })
    } catch {}
  }
}

mkdirSync(OUT, { recursive: true })
const files = fileHashes()
const markup = homepageMarkup()
const errors = []

if (WRITE) {
  writeFileSync(join(OUT, 'files.json'), JSON.stringify(files, null, 2) + '\n')
  writeFileSync(join(OUT, 'index.normalised.html'), markup)
  console.log(`Homepage baseline written: ${Object.keys(files).length} files, markup ${sha(markup).slice(0, 12)}`)
} else {
  const base = JSON.parse(readFileSync(join(OUT, 'files.json'), 'utf8'))
  for (const f of new Set([...Object.keys(base), ...Object.keys(files)])) {
    if (base[f] !== files[f]) errors.push(`file ${base[f] ? (files[f] ? 'changed' : 'removed') : 'added'}: ${f}`)
  }
  if (readFileSync(join(OUT, 'index.normalised.html'), 'utf8') !== markup) errors.push('markup: the prerendered homepage (dist/index.html) differs from the baseline')
}

if (RENDER) {
  const snap = await renderSnapshot()
  if (WRITE) {
    writeFileSync(join(OUT, 'render.json'), JSON.stringify(snap) + '\n')
    console.log(`Homepage render baseline written: ${snap.desktop.count} elements (desktop), ${snap.phone.count} (phone)`)
  } else {
    const base = JSON.parse(readFileSync(join(OUT, 'render.json'), 'utf8'))
    for (const v of ['desktop', 'phone']) {
      const a = base[v], b = snap[v]
      if (a.count !== b.count) errors.push(`render ${v}: ${a.count} elements in the baseline, ${b.count} now`)
      if (a.height !== b.height) errors.push(`render ${v}: page height ${a.height} → ${b.height}`)
      let diffs = 0
      for (const k of Object.keys(a.out)) if (a.out[k] !== b.out[k] && diffs++ < 5) errors.push(`render ${v}: ${k}\n      was ${a.out[k]}\n      now ${b.out[k]}`)
      if (diffs > 5) errors.push(`render ${v}: … ${diffs - 5} more element differences`)
    }
  }
}

if (!WRITE) {
  if (errors.length) {
    console.error('Homepage differs from the approved baseline:\n  ' + errors.join('\n  '))
    process.exit(1)
  }
  console.log(`Homepage matches the baseline: ${Object.keys(files).length} files identical, prerendered markup identical${RENDER ? ', rendered layout and styles identical at desktop and phone' : ''}.`)
}
