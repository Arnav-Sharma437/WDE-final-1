// Journey gate for the homepage experience (6 merged service chapters across 9 tabletop stations).
// Run with: npm run check:journey
import { SCENES, HEADER_ZONE, RAIL_ZONE, LOGO_RATIOS, LOGO_WIDTHS } from '../src/experience/data/scenes.ts'
import { validateSectors } from '../src/experience/data/validate.ts'
import { TOTAL, WINDOWS, FINALE, POSES, K1, journeyState, signature, cameraAt, reducedP } from '../src/experience/data/journey.ts'
import { BILLBOARD, LAP, MATCH, PLATE_R, HALL, WR, onAxis8 } from '../src/experience/data/world.ts'

const errors = []
const notes = []

// 1. Sector validation across all 9 physical tabletop stations
const v = validateSectors()
for (const f of v.findings) if (f.problems.length) errors.push(`${f.scene} #${f.index} ${f.label}: ${f.problems.join('; ')}`)
notes.push(`sectors: ${v.checked} objects, ${v.conflicts} conflicts, ${v.stacks} intentional stacks`)

// 2. Pacing & holds (each service hold >= 0.7 screens, finale >= 0.8 screens)
SCENES.forEach((s, i) => {
  const min = i === 0 ? 0 : i === FINALE ? 0.8 : 0.7
  if (s.pace[2] + 1e-9 < min) errors.push(`${s.id}: hold ${s.pace[2]} screens (needs >= ${min})`)
})

// 3. Holds dead still (state and type)
let holdSamples = 0
WINDOWS.forEach((w, i) => {
  if (w.end - w.dEnd < 1e-9) return
  const ref = signature(journeyState(w.dEnd))
  for (let j = 0; j <= 40; j++) {
    const p = w.dEnd + ((w.end - w.dEnd) * j) / 40
    holdSamples++
    if (signature(journeyState(p)) !== ref) {
      errors.push(`${SCENES[i].id}: state changes during its Hold (at ${p.toFixed(3)} screens)`)
      break
    }
  }
})

// 4. Reversibility
const N = 4000
const fwd = []
for (let j = 0; j <= N; j++) fwd.push(signature(journeyState((TOTAL * j) / N)))
let mismatches = 0
for (let j = N; j >= 0; j--) if (signature(journeyState((TOTAL * j) / N)) !== fwd[j]) mismatches++
if (mismatches) errors.push(`Reversibility: ${mismatches} samples differ between forward and backward sweeps`)

// 5. Continuous camera & clearances
let maxStep = 0
let maxAt = 0
let minOverPlate = Infinity
let minOverPlateAt = 0
for (let j = 0; j <= N; j++) {
  const p = (TOTAL * j) / N
  const c = cameraAt(p).pos
  if (j) {
    const q = cameraAt((TOTAL * (j - 1)) / N).pos
    const d = Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2])
    if (d > maxStep) { maxStep = d; maxAt = p }
    if (d > 0.02) {
      const h = TOTAL / N / 16
      const a = cameraAt(p - h).pos
      const dd = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])
      if (dd > d / 4) errors.push(`Camera cut at ${p.toFixed(3)} screens (${d.toFixed(3)} m step does not shrink)`)
    }
    const aim = (s) => { const k = cameraAt(s); const l = Math.hypot(k.target[0] - k.pos[0], k.target[1] - k.pos[1], k.target[2] - k.pos[2]); return [(k.target[0] - k.pos[0]) / l, (k.target[1] - k.pos[1]) / l, (k.target[2] - k.pos[2]) / l] }
    const a1 = aim(p)
    const a0 = aim((TOTAL * (j - 1)) / N)
    const turn = Math.acos(Math.min(1, a1[0] * a0[0] + a1[1] * a0[1] + a1[2] * a0[2]))
    if (turn > 0.02) {
      const ah = aim(p - TOTAL / N / 16)
      const tt = Math.acos(Math.min(1, a1[0] * ah[0] + a1[1] * ah[1] + a1[2] * ah[2]))
      if (tt > turn / 4) errors.push(`Camera aim snaps at ${p.toFixed(3)} screens (${((turn * 180) / Math.PI).toFixed(1)}°)`)
    }
  }
  const r = Math.hypot(c[0], c[2])
  if (r < PLATE_R + 0.02 && c[1] < minOverPlate) { minOverPlate = c[1]; minOverPlateAt = p }
  if (c[1] < HALL.floorY + 0.2) errors.push(`Camera within 0.2 m of the hall floor at ${p.toFixed(3)} screens`)
}
if (minOverPlate < 0.05) errors.push(`Camera only ${minOverPlate.toFixed(3)} m above the plate at ${minOverPlateAt.toFixed(3)} screens`)
notes.push(`camera: continuous (fastest ${(maxStep * 100).toFixed(1)} cm per ${((TOTAL / N) * 100).toFixed(1)}% of a screen, at ${maxAt.toFixed(2)}); lowest over the plate ${(minOverPlate * 100).toFixed(1)} cm`)

// 6. 08 -> 09 billboard match
{
  const m = POSES.match.pos
  const hero = onAxis8(WR + LAP.hZ, LAP.hY)
  const dHero = Math.hypot(hero[0] - m[0], hero[1] - m[1], hero[2] - m[2])
  const bb = POSES.bbCentre
  const dBb = Math.hypot(bb[0] - m[0], bb[1] - m[1], bb[2] - m[2])
  const ratio = (2 * Math.atan(LAP.heroW / 2 / dHero)) / (2 * Math.atan(BILLBOARD.w / 2 / dBb))
  if (Math.abs(ratio - 1) > 0.005) errors.push(`Match: hero/billboard angular width ratio ${ratio.toFixed(4)}`)
  if (MATCH.rimY < 0.03) errors.push(`Match line clears the plate rim by only ${(MATCH.rimY * 100).toFixed(1)} cm`)
  notes.push(`match: ${MATCH.d1.toFixed(4)} m from screen, width ratio ${ratio.toFixed(4)}`)
}

// 7. 01 -> 02 logo match inside Chapter 01 Branding
{
  const { LOGO_MATCH, logoOnScreen } = await import('../src/experience/data/journey.ts')
  const a = logoOnScreen(POSES.book01, LOGO_MATCH.book)
  const b = logoOnScreen(POSES.arrive02, LOGO_MATCH.plinth)
  const dPos = Math.hypot(a.x - b.x, (a.y - b.y) * (9 / 16)) / 2
  const dW = a.w / b.w - 1
  if (dPos > 0.01) errors.push(`01->02 match: lockups are ${(dPos * 100).toFixed(1)}% apart`)
  if (Math.abs(dW) > 0.02) errors.push(`01->02 match: widths differ by ${(dW * 100).toFixed(1)}%`)
  const cam = cameraAt(K1.match0102)
  if (Math.hypot(cam.pos[0] - POSES.book01.pos[0], cam.pos[1] - POSES.book01.pos[1], cam.pos[2] - POSES.book01.pos[2]) > 1e-6) errors.push('01->02 match: camera does not pass through POSES.book01')
  notes.push(`01->02 match: ${(dPos * 100).toFixed(2)}% apart`)
}

// 8. 05 -> 06 post match into Chapter 04 Digital & Social
{
  const { logoOnScreen } = await import('../src/experience/data/journey.ts')
  const { POST_MATCH } = await import('../src/experience/data/social.ts')
  const a = logoOnScreen(POSES.post05, POST_MATCH.print)
  const b = logoOnScreen(POSES.phone06, POST_MATCH.screen)
  const dPos = Math.hypot(a.x - b.x, (a.y - b.y) * (9 / 16)) / 2
  const dW = a.w / b.w - 1
  if (dPos > 0.01) errors.push(`05->06 match: posts are ${(dPos * 100).toFixed(1)}% apart`)
  if (Math.abs(dW) > 0.02) errors.push(`05->06 match: widths differ by ${(dW * 100).toFixed(1)}%`)
  const cam = cameraAt(WINDOWS[4].tEnd)
  if (Math.hypot(cam.pos[0] - POSES.phone06.pos[0], cam.pos[1] - POSES.phone06.pos[1], cam.pos[2] - POSES.phone06.pos[2]) > 1e-6) errors.push('05->06 match: camera does not pass through POSES.phone06')
  notes.push(`05->06 match: ${(dPos * 100).toFixed(2)}% apart`)
}

// 9. Type zones stay clear of header and rail
const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]
for (const s of SCENES) {
  if (s.id === 'opening' || s.id === 'finale') continue
  for (const [name, z] of [['statement', s.type?.zone], ['plate', s.plate], ['hero', s.hero]]) {
    if (!z) continue
    if (hit(z, HEADER_ZONE)) errors.push(`${s.id}: ${name} zone enters the protected header zone`)
    if (hit(z, RAIL_ZONE)) errors.push(`${s.id}: ${name} zone enters the progress rail zone`)
  }
}
const studio = LOGO_WIDTHS.header * LOGO_RATIOS.studio
if (studio < 7) errors.push(`Header logo "STUDIO" line is ${studio.toFixed(1)} px (needs >= 7)`)

// 10. Copy & scene alignment
{
  const { story } = await import('../src/content/story.ts')
  const { statements } = await import('../src/content/homepage.ts')
  const { LINE_COUNTS } = await import('../src/experience/data/journey.ts')
  SCENES.slice(1, -1).forEach((s, i) => {
    if (story[i + 1]?.id !== s.id) errors.push(`story.ts stage ${i + 1} is "${story[i + 1]?.id}", scene data has "${s.id}"`)
    const n = statements[s.slug]?.length ?? 0
    if (n !== LINE_COUNTS[i + 1]) errors.push(`${s.id}: ${n} statement lines in homepage.ts, ${LINE_COUNTS[i + 1]} in journey.ts`)
  })
}

// 11. Reduced motion lands on Holds only
for (let j = 0; j <= 200; j++) {
  const p = (TOTAL * j) / 200
  const q = reducedP(p)
  const i = journeyState(q).scene
  const okHold = q === 0 || q === TOTAL || WINDOWS.some((w, k) => k > 0 && Math.abs(q - w.dEnd) < 1e-9 && i === k)
  if (!okHold) { errors.push(`Reduced motion maps ${p.toFixed(2)} to ${q.toFixed(2)}, not a Hold (scene ${i})`); break }
}

if (errors.length) {
  console.error('Journey check failed:\n  ' + errors.join('\n  '))
  process.exit(1)
}
console.log(`Journey check passed: ${TOTAL.toFixed(1)} screens, ${holdSamples} hold samples still, ${N + 1} samples reversible.\n  ` + notes.join('\n  '))
