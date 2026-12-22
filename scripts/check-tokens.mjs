// Verifies src/design-system/tokens.ts mirrors src/styles/tokens.css.
// Run with: npm run check:tokens
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')
const ts = readFileSync(new URL('../src/design-system/tokens.ts', import.meta.url), 'utf8')

// Only the first :root block holds the canonical values (later blocks are media/surface overrides).
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}\n', css.indexOf(':root {')))
const cssVar = (name) => root.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim()
const tsBlock = (name) => ts.match(new RegExp(`export const ${name} = \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? ''
const tsVal = (block, key) =>
  block.match(new RegExp(`(?:^|\\s)'?${key}'?:\\s*([^\\n]+?),?\\s*(?://.*)?$`, 'm'))?.[1].trim()

const errors = []
const expect = (label, a, b) => {
  if (a !== b) errors.push(`${label}: css=${a ?? 'missing'} ts=${b ?? 'missing'}`)
}

const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase())

// Palette
const palette = tsBlock('palette')
for (const name of ['midnight-black', 'deep-navy', 'sapphire-blue', 'electric-blue', 'cyan-accent', 'pure-white', 'cool-grey']) {
  expect(`palette ${name}`, cssVar(`wde-${name}`)?.toLowerCase(), tsVal(palette, camel(name))?.replace(/'/g, '').toLowerCase())
}

// Functional UI colours
const functional = tsBlock('functional')
for (const name of ['error-on-dark', 'error-on-light', 'warning-on-dark', 'warning-on-light']) {
  expect(`functional ${name}`, cssVar(`ui-${name}`)?.toLowerCase(), tsVal(functional, camel(name))?.replace(/'/g, '').toLowerCase())
}

// Breakpoints (css rem → px)
const bps = tsBlock('breakpoints')
for (const name of ['sm', 'md', 'lg', 'xl', '2xl']) {
  const rem = cssVar(`breakpoint-${name}`)
  expect(`breakpoint ${name}`, rem && String(parseFloat(rem) * 16), tsVal(bps, name))
}

// Durations
const dur = tsBlock('duration')
for (const name of ['instant', 'fast', 'base', 'moderate', 'slow', 'cinematic']) {
  expect(`duration ${name}`, cssVar(`duration-${name}`)?.replace('ms', ''), tsVal(dur, name))
}

// Easings
const eases = tsBlock('ease')
for (const [cssName, tsName] of [['out', 'out'], ['in', 'in'], ['in-out', 'inOut'], ['standard', 'standard']]) {
  const c = cssVar(`ease-${cssName}`)?.match(/cubic-bezier\(([^)]+)\)/)?.[1].replace(/\s/g, '')
  const t = tsVal(eases, tsName)?.replace(/[[\]\s]/g, '')
  expect(`ease ${cssName}`, c, t)
}

if (errors.length) {
  console.error('Design tokens out of sync:\n  ' + errors.join('\n  '))
  process.exit(1)
}
console.log('Design tokens in sync: palette, functional colours, breakpoints, durations, easings.')
