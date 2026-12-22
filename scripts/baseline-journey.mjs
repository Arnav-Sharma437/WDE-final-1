// Regression baseline for the approved journey: every camera pose and the full journey state signature,
// sampled every 0.05 screens. `node scripts/baseline-journey.mjs --write` records docs/baseline/journey.json;
// without --write it compares the current journey against it and fails on any difference.
import { readFileSync, writeFileSync } from 'node:fs'
import { TOTAL, journeyState } from '../src/experience/data/journey.ts'

/** The desktop journey: camera, scene progress and type (portrait-only framing fields excluded). */
const signature = (s) => [...s.cam.pos, ...s.cam.target, ...s.cam.up, s.cam.lens, ...s.ph.flat(), s.type.toHeader, s.type.toHub, s.type.scrollCue, s.type.ui, s.type.disclosure, ...s.type.lines.flat(), ...s.type.vis].map((v) => v.toFixed(5)).join(',')

const FILE = new URL('../docs/baseline/journey.json', import.meta.url)
const now = []
for (let i = 0; i * 0.05 <= TOTAL + 1e-9; i++) {
  const p = +(i * 0.05).toFixed(2)
  const s = journeyState(p)
  now.push({ p, cam: [...s.cam.pos, ...s.cam.target, s.cam.lens].map((v) => +v.toFixed(6)), sig: signature(s) })
}
if (process.argv.includes('--write')) {
  writeFileSync(FILE, JSON.stringify({ total: TOTAL, samples: now }) + '\n')
  console.log(`Journey baseline written: ${now.length} samples over ${TOTAL} screens.`)
} else {
  const base = JSON.parse(readFileSync(FILE, 'utf8'))
  const bad = []
  if (base.total !== TOTAL) bad.push(`length ${TOTAL} (baseline ${base.total})`)
  base.samples.forEach((b, i) => {
    const n = now[i]
    if (!n) return bad.push(`p ${b.p}: missing`)
    if (n.cam.some((v, k) => Math.abs(v - b.cam[k]) > 1e-6)) bad.push(`p ${b.p}: camera changed`)
    else if (n.sig !== b.sig) bad.push(`p ${b.p}: state changed`)
  })
  if (bad.length) { console.error(`Journey differs from the baseline:\n  ${bad.slice(0, 20).join('\n  ')}${bad.length > 20 ? `\n  … ${bad.length - 20} more` : ''}`); process.exit(1) }
  console.log(`Journey matches the baseline: ${now.length} samples, cameras and states identical.`)
}
