// Renders the Scene 07 campaign creatives (brand/source/campaign/creatives.html) to PNG at their exact
// pixel sizes, into brand/source/campaign/rendered/, and rewrites that folder's SHA256SUMS.
// Uses the locally installed Chrome over the DevTools protocol: no npm dependencies.
//   node scripts/render-campaign.mjs            (set CHROME to override the browser path)
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const SRC = join(ROOT, 'brand/source/campaign/creatives.html')
const OUT = join(ROOT, 'brand/source/campaign/rendered')
const IDS = { feed: [1080, 1350], story: [1080, 1920], suite: [1600, 1600], search: [1408, 960] }
const CANDIDATES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean)
const chromePath = CANDIDATES.find((p) => existsSync(p))
if (!chromePath) throw new Error('No Chrome or Edge found; set CHROME to its path.')

mkdirSync(OUT, { recursive: true })
const profile = join(OUT, '.profile')
const chrome = spawn(chromePath, ['--headless', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', `--user-data-dir=${profile}`, '--remote-debugging-port=9334', 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let targets
  for (let i = 0; i < 60 && !targets; i++) { try { targets = await (await fetch('http://127.0.0.1:9334/json')).json() } catch { await sleep(200) } }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r))
  let n = 0
  const wait = new Map()
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++n; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const sums = []
  for (const [id, [w, h]] of Object.entries(IDS)) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: `${pathToFileURL(SRC).href}?id=${id}` })
    let ok = false
    for (let k = 0; k < 150 && !ok; k++) {
      await sleep(100)
      const r = await send('Runtime.evaluate', { expression: 'document.body && document.body.dataset.done', returnByValue: true })
      ok = r.result?.result?.value === '1'
    }
    if (!ok) throw new Error(`${id}: page did not finish loading`)
    await sleep(150)
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 } })
    const buf = Buffer.from(shot.result.data, 'base64')
    const file = `${id}.png`
    writeFileSync(join(OUT, file), buf)
    sums.push(`${createHash('sha256').update(buf).digest('hex')} *${file}`)
    console.log(`rendered ${file}  ${w} × ${h}`)
  }
  writeFileSync(join(OUT, 'SHA256SUMS'), sums.join('\n') + '\n')
  ws.close()
} finally {
  chrome.kill()
  await sleep(300)
  try { rmSync(profile, { recursive: true, force: true }) } catch {}
}
// Keep the checksum of the HTML source alongside, so a changed design is visible in review.
writeFileSync(join(ROOT, 'brand/source/campaign/SHA256SUMS'), `${createHash('sha256').update(readFileSync(SRC)).digest('hex')} *creatives.html\n`)
