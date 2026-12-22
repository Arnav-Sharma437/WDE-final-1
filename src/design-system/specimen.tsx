// Development-only specimen of the design system foundations, for review.
// Served at /design-system.html by `npm run dev`. Not included in the production build.
import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import '../styles/index.css'
import './specimen.css'
import { palette, breakpoints, duration, ease, seconds, type PaletteName } from './tokens'

const swatches: { key: PaletteName; name: string; role: string; cssVar: string }[] = [
  { key: 'midnightBlack', name: 'Midnight Black', role: 'Primary · base', cssVar: '--wde-midnight-black' },
  { key: 'deepNavy', name: 'Deep Navy', role: 'Primary · base', cssVar: '--wde-deep-navy' },
  { key: 'sapphireBlue', name: 'Sapphire Blue', role: 'Primary accent', cssVar: '--wde-sapphire-blue' },
  { key: 'electricBlue', name: 'Electric Blue', role: 'Secondary accent', cssVar: '--wde-electric-blue' },
  { key: 'cyanAccent', name: 'Cyan Accent', role: 'Highlight', cssVar: '--wde-cyan-accent' },
  { key: 'pureWhite', name: 'Pure White', role: 'Neutral', cssVar: '--wde-pure-white' },
  { key: 'coolGrey', name: 'Cool Grey', role: 'Neutral', cssVar: '--wde-cool-grey' },
]

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

function grade(ratio: number) {
  if (ratio >= 7) return 'AAA'
  if (ratio >= 4.5) return 'AA'
  if (ratio >= 3) return 'Large / UI'
  return 'Decorative'
}

const typeRoles = [
  { cls: 'type-display', role: 'Display (hero statement)', font: 'Display · 6xl', sample: 'We do effects' },
  { cls: 'type-main-headline', role: 'Main headline', font: 'Display · 5xl', sample: 'Main headline' },
  { cls: 'type-section-headline', role: 'Section headline', font: 'Display · 4xl', sample: 'Section headline' },
  { cls: 'type-subsection-title', role: 'Subsection title', font: 'Caps · xl', sample: 'Subsection title' },
  { cls: 'type-content-heading', role: 'Content heading', font: 'Caps · base', sample: 'Content heading' },
  { cls: 'type-subheading', role: 'Supporting subheading', font: 'Manrope 600 · lg', sample: 'Supporting subheading' },
  { cls: 'type-lead', role: 'Lead paragraph', font: 'Manrope 400 · lg', sample: 'A creative partner for brands that want to build, grow and stand out.' },
  { cls: 'type-body', role: 'Body copy', font: 'Manrope 400 · base', sample: 'This is the body copy style, used for longer readable content and descriptions. It stays at 16px or larger on every screen and keeps lines to about 66 characters.' },
  { cls: 'type-label', role: 'Label text', font: 'Manrope 600 · xs', sample: 'Label text / caption' },
]

const scale = ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl']
const spaces = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48]
const fluidSpaces = ['gutter', 'grid-gap', 'block', 'section']

function useViewport() {
  const [width, setWidth] = useState(() => window.innerWidth)
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  const active = (Object.entries(breakpoints) as [string, number][]).filter(([, px]) => width >= px).pop()?.[0] ?? 'base'
  return { width, active }
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="ds-section" aria-labelledby={id}>
      <h2 id={id} className="type-subsection-title ds-section__title">
        {title}
      </h2>
      {children}
    </section>
  )
}

type StatusKind = 'success' | 'error' | 'warning'

function StatusIcon({ kind }: { kind: StatusKind }) {
  const paths: Record<StatusKind, string> = {
    success: 'M5 10.5l3.2 3.2L15 7',
    error: 'M7 7l6 6M13 7l-6 6',
    warning: 'M10 6v5M10 13.6v.4',
  }
  return (
    <svg className="ds-status__icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
      {kind === 'warning' ? (
        <path d="M10 2.5l8 14.5H2z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      ) : (
        <circle cx="10" cy="10" r="8.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      )}
      <path d={paths[kind]} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StatusMessage({ kind, title, children }: { kind: StatusKind; title: string; children: ReactNode }) {
  return (
    <div className={`ds-status ds-status--${kind}`}>
      <StatusIcon kind={kind} />
      <div>
        <p className="ds-status__title">{title}</p>
        <p className="type-small">{children}</p>
      </div>
    </div>
  )
}

function MotionDemo() {
  const [run, setRun] = useState(0)
  const reduced = useReducedMotion()
  const demos = [
    { label: 'ease-out · arriving', ease: ease.out, ms: duration.slow },
    { label: 'ease-in · leaving', ease: ease.in, ms: Math.round(duration.slow * 0.65) },
    { label: 'ease-in-out · between states', ease: ease.inOut, ms: duration.moderate },
    { label: 'ease-standard · small UI', ease: ease.standard, ms: duration.base },
  ]
  return (
    <div className="ds-motion">
      <button type="button" className="ds-button" onClick={() => setRun((n) => n + 1)}>
        Replay curves
      </button>
      {reduced && (
        <p className="type-small ds-note">Reduced motion is on: travel is removed and only opacity changes.</p>
      )}
      <ul className="ds-motion__list" role="list">
        {demos.map((d) => (
          <li key={d.label} className="ds-motion__row">
            <span className="type-caption">
              {d.label} · {d.ms}ms
            </span>
            <div className="ds-motion__track">
              {/* The runner spans the track minus one dot, so x: 100% lands the dot at the end (transform only). */}
              <motion.span
                key={run}
                className="ds-motion__runner"
                initial={reduced ? { opacity: 0 } : { x: '0%' }}
                animate={reduced ? { opacity: 1 } : { x: '100%' }}
                transition={{ duration: seconds(d.ms), ease: d.ease }}
              >
                <span className="ds-motion__dot" />
              </motion.span>
            </div>
          </li>
        ))}
      </ul>
      <dl className="ds-kv">
        {Object.entries(duration).map(([k, v]) => (
          <div key={k}>
            <dt className="type-caption">duration-{k}</dt>
            <dd className="tabular-nums">{v}ms</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Specimen() {
  const { width, active } = useViewport()
  const pairs = ['pureWhite', 'coolGrey', 'cyanAccent', 'electricBlue', 'sapphireBlue', 'midnightBlack'] as PaletteName[]
  const grounds = ['midnightBlack', 'deepNavy', 'sapphireBlue', 'electricBlue', 'pureWhite'] as PaletteName[]

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="container ds-header">
        <p className="type-label">Development only · not published</p>
        <h1 className="type-main-headline text-luminous">Design system</h1>
        <p className="type-lead">
          Foundations for the We Do Effects website, taken from the approved brand book. Every value on this page
          is rendered from the live tokens.
        </p>
      </header>

      <main id="main" className="container">
        <Section id="colour" title="Colour">
          <ul className="ds-swatches" role="list">
            {swatches.map((s) => (
              <li key={s.key} className="ds-swatch">
                <span className="ds-swatch__chip" style={{ background: `var(${s.cssVar})` }} />
                <span className="type-content-heading">{s.name}</span>
                <span className="tabular-nums">{palette[s.key]}</span>
                <span className="type-caption">{s.role}</span>
                <code className="ds-code">{s.cssVar}</code>
              </li>
            ))}
          </ul>

          <h3 className="type-content-heading ds-sub">Usage proportion</h3>
          <div className="ds-proportion" role="img" aria-label="60% primary base, 25% accent, 15% neutral">
            <span style={{ flex: 60, background: 'var(--gradient-depth)' }}>60% base</span>
            <span style={{ flex: 25, background: 'var(--wde-sapphire-blue)' }}>25% accent</span>
            <span style={{ flex: 15, background: 'var(--wde-cool-grey)', color: 'var(--wde-midnight-black)' }}>15%</span>
          </div>

          <h3 className="type-content-heading ds-sub">Approved combinations</h3>
          <div className="ds-combos">
            {[
              ['deep-navy', 'electric-blue', 'pure-white'],
              ['sapphire-blue', 'cyan-accent', 'cool-grey'],
              ['deep-navy', 'sapphire-blue', 'cool-grey'],
            ].map((combo) => (
              <div key={combo.join()} className="ds-combo" role="img" aria-label={combo.join(', ')}>
                {combo.map((c) => (
                  <span key={c} style={{ background: `var(--wde-${c})` }} />
                ))}
              </div>
            ))}
          </div>
        </Section>

        <Section id="gradient" title="Gradient & light">
          <div className="ds-gradient" style={{ background: 'var(--gradient-brand)' }} />
          <p className="type-caption ds-gradient__legend">Deep Navy → Sapphire Blue → Electric Blue → Cyan · --gradient-brand</p>
          <div className="ds-line" />
          <p className="type-caption">Luminous edge · --gradient-luminous-line</p>
          <div className="ds-depth">
            <p className="type-caption">Solid depth · --gradient-depth</p>
          </div>
        </Section>

        <Section id="surfaces" title="Surfaces">
          <div className="ds-surfaces">
            {[
              { s: undefined, label: 'Default · Midnight' },
              { s: 'raised', label: 'Raised · Deep Navy' },
              { s: 'sapphire', label: 'Sapphire' },
              { s: 'inverse', label: 'Inverse · Pure White (sparingly)' },
            ].map(({ s, label }) => (
              <div key={label} className="ds-surface" data-surface={s ?? 'default'}>
                <p className="type-label">{label}</p>
                <p className="type-subheading">Supporting subheading</p>
                <p className="type-small" style={{ color: 'var(--color-text-muted)' }}>
                  Muted body text on this surface.
                </p>
                <a href="#surfaces">Text link</a>
                <button type="button" className="ds-button">
                  Focus me (Tab)
                </button>
              </div>
            ))}
          </div>
        </Section>

        <Section id="status" title="Functional status colours">
          <p className="type-small ds-note">
            Functional UI colours, not brand colours. Each state always has an icon and words.
          </p>
          <div className="ds-surfaces">
            {(['default', 'raised', 'inverse'] as const).map((s) => (
              <div key={s} className="ds-surface" data-surface={s}>
                <p className="type-label">{s === 'default' ? 'Midnight' : s === 'raised' ? 'Deep Navy' : 'Pure White'}</p>
                <StatusMessage kind="success" title="Message sent">
                  We'll reply within one working day.
                </StatusMessage>
                <StatusMessage kind="error" title="Error: email address missing">
                  Enter an email address so we can reply.
                </StatusMessage>
                <StatusMessage kind="warning" title="Provisional price">
                  This price is not yet confirmed.
                </StatusMessage>
                <p className="ds-field-error">
                  <StatusIcon kind="error" />
                  <span>Enter a valid UK phone number</span>
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section id="case" title="Headline case & light">
          <div className="ds-case">
            <p className="type-caption">Hero: capitals + headline light (prominent)</p>
            <p className="type-display text-luminous">We make brands move</p>
            <p className="type-caption">Important section headline: capitals + headline light (selective)</p>
            <p className="type-section-headline text-luminous">From the first idea to the final frame</p>
            <p className="type-caption">Regular section headline: capitals, no light</p>
            <p className="type-section-headline">
              A longer website headline still follows the brand book and stays in capitals
            </p>
            <p className="type-caption">Supporting copy: natural sentence case</p>
            <p className="type-subheading">Supporting subheadings stay in sentence case.</p>
            <p className="type-body">
              Paragraphs, descriptions and supporting content are written and shown in natural sentence case. Only
              headlines are capitalised, and that's done by CSS, so the source text stays in sentence case.
            </p>
          </div>
        </Section>

        <Section id="type" title="Typography roles">
          <ul className="ds-type" role="list">
            {typeRoles.map((t) => (
              <li key={t.cls} className="ds-type__row">
                <div className="ds-type__meta">
                  <span className="type-caption">{t.role}</span>
                  <code className="ds-code">.{t.cls}</code>
                  <span className="type-caption">{t.font}</span>
                </div>
                <p className={t.cls}>{t.sample}</p>
              </li>
            ))}
          </ul>

          <h3 className="type-content-heading ds-sub">Size scale (fluid 360 → 1440px)</h3>
          <ul className="ds-scale" role="list">
            {scale.map((s) => (
              <li key={s}>
                <code className="ds-code">--text-{s}</code>
                <span style={{ fontSize: `var(--text-${s})`, fontFamily: 'var(--font-display)' }}>Aa</span>
                <span style={{ fontSize: `var(--text-${s})` }}>Aa</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="spacing" title="Spacing">
          <ul className="ds-space" role="list">
            {spaces.map((n) => (
              <li key={n}>
                <code className="ds-code">--space-{n}</code>
                <span className="tabular-nums type-caption">{n * 4}px</span>
                <span className="ds-space__bar" style={{ inlineSize: `var(--space-${n})` }} />
              </li>
            ))}
            {fluidSpaces.map((n) => (
              <li key={n}>
                <code className="ds-code">--space-{n}</code>
                <span className="type-caption">fluid</span>
                <span className="ds-space__bar ds-space__bar--fluid" style={{ inlineSize: `var(--space-${n})` }} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="grid" title="Grid & breakpoints">
          <p className="type-small ds-note">
            Viewport <span className="tabular-nums">{width}px</span> · breakpoint <strong>{active}</strong> · resize to
            see 4 → 8 → 12 columns.
          </p>
          <div className="grid ds-grid" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
          <dl className="ds-kv">
            {Object.entries(breakpoints).map(([k, v]) => (
              <div key={k} data-active={k === active || undefined}>
                <dt className="type-caption">{k}</dt>
                <dd className="tabular-nums">≥ {v}px</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="motion" title="Motion">
          <MotionDemo />
        </Section>

        <Section id="contrast" title="Contrast (WCAG 2.2)">
          <div className="ds-table-wrap">
            <table className="ds-table">
              <caption className="type-caption">Text colour (rows) on background (columns)</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="visually-hidden">Text colour</span>
                  </th>
                  {grounds.map((g) => (
                    <th key={g} scope="col" className="type-caption">
                      {swatches.find((s) => s.key === g)?.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pairs.map((f) => (
                  <tr key={f}>
                    <th scope="row" className="type-caption">
                      {swatches.find((s) => s.key === f)?.name}
                    </th>
                    {grounds.map((g) => {
                      if (f === g) return <td key={g}>—</td>
                      const r = contrast(palette[f], palette[g])
                      return (
                        <td key={g} data-grade={grade(r)} style={{ background: palette[g], color: palette[f] }}>
                          <span className="tabular-nums">{r.toFixed(2)}</span>
                          <span className="ds-grade">{grade(r)}</span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </main>
    </MotionConfig>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Specimen />
  </StrictMode>,
)
