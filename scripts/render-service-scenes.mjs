// Renders each service's scene from the homepage journey (its hold frame, 3D only: the DOM text, header and
// progress rail are hidden) to public/services/{slug}.webp, 1440 × 810, for the service pages and cards.
// Nothing is drawn or added: these are frames of the approved journey. Requires the dev server
// (npm run dev, default http://localhost:5174) and Google Chrome.
//   node scripts/render-service-scenes.mjs
import { spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const OUT = join(ROOT, 'public/services')
const BASE = process.env.BASE ?? 'http://localhost:5174'
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const [W, H] = [1440, 810]

/** Hold positions (screens) of the nine service scenes, in service order 01–09 (docs/baseline). */
const HOLDS = [
  ['branding', 2.8],
  ['logo-design', 4.7],
  ['packaging-design', 7.6],
  ['marketing-collaterals-print', 9.8],
  ['graphic-creative-design', 11.9],
  ['social-media-marketing', 14.3],
  ['digital-marketing-seo', 16.6],
  ['website-design-development', 18.95],
  ['advertising-campaigns', 21.45],
]

mkdirSync(OUT, { recursive: true })
const profile = join(process.env.TEMP ?? '/tmp', 'wde-service-scenes')
const chrome = spawn(CHROME, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--user-data-dir=${profile}`, '--remote-debugging-port=9338', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let targets
  for (let i = 0; i < 60 && !targets; i++) {
    try {
      targets = await (await fetch('http://127.0.0.1:9338/json')).json()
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
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++n
      wait.set(i, r)
      ws.send(JSON.stringify({ id: i, method, params }))
    })
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value

  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false })
  await send('Page.navigate', { url: BASE + '/' })
  for (let k = 0; k < 200; k++) {
    await sleep(200)
    if (await ev('!!(window.__wde && document.querySelector("canvas"))')) break
  }
  await sleep(6000)
  // 3D only: hide every element except the canvas.
  await ev(`(() => { const s = document.createElement('style'); s.textContent = 'body * { visibility: hidden !important } canvas { visibility: visible !important }'; document.head.append(s) })()`)
  for (const [slug, p] of HOLDS) {
    await ev(`(async () => { window.__wde.go(${p}); for (let i = 0; i < 400; i++) { await new Promise(r => setTimeout(r, 50)); if (window.__wde.settled()) break } })()`)
    await sleep(3500)
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 86 })
    writeFileSync(join(OUT, `${slug}.webp`), Buffer.from(shot.result.data, 'base64'))
    console.log('rendered', `public/services/${slug}.webp`, `(p ${p})`)
  }
  ws.close()
} finally {
  chrome.kill()
  await sleep(400)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {}
}
