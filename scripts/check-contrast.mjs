// Contrast gate for the design system. Reads the real values from src/styles/tokens.css,
// resolves every semantic colour on every surface (compositing translucent tints over the
// surface background) and fails if any pairing is below its WCAG 2.2 AA threshold.
// Run with: npm run check:contrast   (also part of npm run build)
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')
const report = process.argv.includes('--report')

// ── Parse blocks ───────────────────────────────────────────────────────────
function block(selector) {
  const start = css.indexOf(selector + ' {')
  if (start < 0) throw new Error(`Missing block ${selector}`)
  const end = css.indexOf('\n}', start)
  const body = css.slice(start, end).replace(/\/\*[\s\S]*?\*\//g, '')
  const vars = {}
  for (const m of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim()
  return vars
}

const root = block(':root')
const surfaces = {
  default: root,
  raised: { ...root, ...block("[data-surface='raised']") },
  sapphire: { ...root, ...block("[data-surface='sapphire']") },
  inverse: { ...root, ...block("[data-surface='inverse']") },
}

// ── Resolve a value to { rgb: [r,g,b], a } ─────────────────────────────────
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
function resolve(vars, value, depth = 0) {
  if (depth > 5) throw new Error(`Unresolvable: ${value}`)
  value = value.trim()
  if (/^#[0-9a-f]{6}$/i.test(value)) return { rgb: hexToRgb(value), a: 1 }
  const v = value.match(/^var\(--([\w-]+)\)$/)
  if (v) return resolve(vars, vars[v[1]] ?? root[v[1]], depth + 1)
  const t = value.match(/^rgb\(var\(--([\w-]+)\)\s*\/\s*([\d.]+)\)$/)
  if (t) return { rgb: root[t[1]].split(/\s+/).map(Number), a: parseFloat(t[2]) }
  throw new Error(`Unsupported colour value: ${value}`)
}

const over = (fg, bg) => fg.rgb.map((c, i) => Math.round(c * fg.a + bg[i] * (1 - fg.a)))
const lum = (rgb) => {
  const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// ── Pairings: [foreground token, background token or 'bg', minimum, note] ──────
// 'bg' = the surface background. A background token that is translucent is composited over it.
const TEXT = 4.5
const UI = 3
const pairs = [
  ['color-text', 'bg', TEXT, 'body text'],
  ['color-text-muted', 'bg', TEXT, 'muted text'],
  ['color-text-accent', 'bg', TEXT, 'accent text'],
  ['color-link', 'bg', TEXT, 'links'],
  ['color-link-hover', 'bg', TEXT, 'link hover'],
  ['color-focus', 'bg', UI, 'focus ring'],
  ['color-border-strong', 'bg', UI, 'control borders'],
  ['color-accent', 'bg', UI, 'accent UI / icons'],
  ['color-highlight', 'bg', UI, 'highlight UI'],
  ['color-on-accent', 'color-accent', TEXT, 'text on accent fill'],
  ['color-selection-text', 'color-selection-bg', TEXT, 'selected text'],
]
for (const s of ['success', 'error', 'warning']) {
  pairs.push(
    [`color-${s}`, 'bg', TEXT, `${s} text`],
    [`color-${s}`, `color-${s}-bg`, TEXT, `${s} text in ${s} panel`],
    ['color-text', `color-${s}-bg`, TEXT, `body text in ${s} panel`],
    [`color-on-${s}`, `color-${s}`, TEXT, `text on solid ${s} fill`],
  )
}

// ── Run ────────────────────────────────────────────────────────────────────
const failures = []
let checked = 0
for (const [name, vars] of Object.entries(surfaces)) {
  const bg = resolve(vars, vars['color-bg']).rgb
  if (report) console.log(`\n${name} surface (bg rgb ${bg.join(' ')})`)
  for (const [fgTok, bgTok, min, note] of pairs) {
    const back = bgTok === 'bg' ? bg : over(resolve(vars, vars[bgTok]), bg)
    const fore = over(resolve(vars, vars[fgTok]), back)
    const r = ratio(fore, back)
    checked++
    const ok = r >= min
    if (!ok) failures.push(`${name}: ${note} (--${fgTok} on ${bgTok === 'bg' ? '--color-bg' : '--' + bgTok}) = ${r.toFixed(2)}, needs ${min}`)
    if (report) console.log(`  ${ok ? 'pass' : 'FAIL'}  ${r.toFixed(2).padStart(5)}  (min ${min})  ${note}`)
  }
}

if (failures.length) {
  console.error('Contrast check failed:\n  ' + failures.join('\n  '))
  process.exit(1)
}
console.log(`Contrast check passed: ${checked} pairings across ${Object.keys(surfaces).length} surfaces (WCAG 2.2 AA).`)
