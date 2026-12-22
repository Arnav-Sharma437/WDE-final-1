// Renders the Concept 02 concept boards (brand/source/c2/*.html) to public/c2/work/<name>.webp at 1600 x 1600.
// These are clearly labelled "Concept Project" visuals for categories with no real project images yet.
//   node scripts/c2-render.mjs [name ...]      (needs Google Chrome installed)
import { spawn } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'

const ROOT = resolve(import.meta.dirname, '..')
const SRC = join(ROOT, 'brand/source/c2')
const OUT = join(ROOT, 'public/c2/work')
const only = process.argv.slice(2)
const boards = readdirSync(SRC).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).filter((n) => !only.length || only.includes(n))
const PORT = 9399
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(tmpdir(), 'c2-render')}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let t
  for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json() } catch { await sleep(200) } }
  const ws = new WebSocket(t.find((x) => x.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let n = 0
  const waiting = new Map()
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++n; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1600, deviceScaleFactor: 1, mobile: false })
  for (const b of boards) {
    await send('Page.navigate', { url: pathToFileURL(join(SRC, `${b}.html`)).href })
    await sleep(1200)
    await send('Runtime.evaluate', { expression: 'document.fonts.ready', awaitPromise: true })
    const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 84 })
    writeFileSync(join(OUT, `${b}.webp`), Buffer.from(shot.result.data, 'base64'))
    console.log(`${b}.webp`)
  }
} finally {
  chrome.kill()
}
