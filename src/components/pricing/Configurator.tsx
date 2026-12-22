/**
 * Service page shop (redesigned 23 Nov 2026). Each service's individual offerings, grouped into categories, each
 * with a short explanation, what it includes, its pricing unit, its GBP price (or a clear "Price pending approval"
 * state), the control it needs (quantity, months or scope, only where it makes sense) and its own
 * "Add to project" button. Optional add-ons and optional packages are separate, clearly labelled sections.
 * A compact project summary stays beside the list (a bar at the bottom on phones and tablets).
 * Amounts come only from approved prices (or an admin's draft preview), never from example values.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { describeSelection, formatMoney, newSelection, normaliseSelection, pricingFor, quoteCart, quoteItem } from '../../pricing/engine'
import type { ItemKind, OfferingDef, PackageDef, Selection } from '../../pricing/types'
import { getService, type ServiceSlug } from '../../content/services'
import { useProject } from '../../project/ProjectContext'
import { useSite } from '../../project/SiteContext'

export const PENDING = 'Price pending approval'

/** A − value + stepper. `onChange` receives a step function, applied to the latest value (fast taps all count). */
export function Counter({ id, label, value, min, max, onChange, unit }: { id: string; label: string; value: number; min: number; max: number; onChange: (step: (v: number) => number) => void; unit?: string }) {
  return (
    <div className="counter" role="group" aria-labelledby={`${id}-label`}>
      <span id={`${id}-label`} className="visually-hidden">
        {label}
      </span>
      <button type="button" className="counter__btn" onClick={() => onChange((v) => Math.max(min, v - 1))} disabled={value <= min} aria-label={`Fewer: ${label}`}>
        −
      </button>
      <output className="counter__value" aria-live="polite">
        {value}
        {unit ? <span className="counter__unit"> {unit}</span> : null}
      </output>
      <button type="button" className="counter__btn" onClick={() => onChange((v) => Math.min(max, v + 1))} disabled={value >= max} aria-label={`More: ${label}`}>
        +
      </button>
    </div>
  )
}

/** One line of an estimate: label, detail and amount (or pending). */
export function EstimateLine({ label, detail, amount, currency, strong }: { label: ReactNode; detail?: string; amount: number | null; currency: string | null; strong?: boolean }) {
  return (
    <div className={`est-line${strong ? ' est-line--total' : ''}`}>
      <dt>
        {label}
        {detail && <span>{detail}</span>}
      </dt>
      <dd>{amount === null ? <span className="pending">{strong ? 'To be quoted' : 'Pending'}</span> : formatMoney(amount, currency)}</dd>
    </div>
  )
}

export function DraftNotice() {
  const site = useSite()
  if (!site.user?.admin) return null
  return (
    <label className="draft-toggle">
      <input type="checkbox" checked={site.previewDrafts} onChange={(e) => site.setPreviewDrafts(e.target.checked)} />
      <span>
        Preview draft prices <em>(studio only: never shown to customers)</em>
      </span>
    </label>
  )
}

/** The control an item needs: a quantity, a number of months or a scope option. Shared with the cart. */
export function LineControls({ sel, onChange, maxMonths, idBase }: { sel: Selection; onChange: (update: (s: Selection) => Selection) => void; maxMonths: number; idBase: string }) {
  const service = pricingFor(sel.slug)
  const def = sel.kind === 'package' ? service.packages.find((p) => p.id === sel.itemId) : (sel.kind === 'addon' ? service.addons : service.offerings).find((o) => o.id === sel.itemId)
  if (!def) return null
  // Changes apply to the latest selection, so quick successive taps all count.
  const set = (patch: (s: Selection) => Partial<Selection>) => onChange((s) => normaliseSelection({ ...s, ...patch(s) }, maxMonths) ?? s)
  const monthly = 'billing' in def ? def.billing === 'monthly' : def.control === 'monthly'
  if (monthly) return <Counter id={`${idBase}-m`} label={`Months, ${def.label}`} value={sel.months} min={1} max={maxMonths} onChange={(step) => set((s) => ({ months: step(s.months) }))} unit={sel.months === 1 ? 'month' : 'months'} />
  if ('control' in def && def.control === 'quantity') {
    // "per page" → "1 page", "3 pages"
    const noun = def.unit.replace(/^per /, '').replace(/ \(.*\)$/, '')
    const unit = sel.quantity === 1 ? noun : noun.replace(/(?<![s])$/, 's')
    return <Counter id={`${idBase}-q`} label={`Quantity, ${def.label}`} value={sel.quantity} min={1} max={def.max} onChange={(step) => set((s) => ({ quantity: step(s.quantity) }))} unit={unit} />
  }
  if ('control' in def && def.control === 'scope')
    return (
      <select
        className="scope-select"
        aria-label={`Scope, ${def.label}`}
        value={sel.scopeId ?? ''}
        onChange={(e) => {
          const scopeId = e.target.value
          set(() => ({ scopeId }))
        }}
      >
        {def.scopes?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    )
  return null
}

const keyOf = (kind: ItemKind, id: string) => `${kind}:${id}`
const short = (unit: string) => unit.replace(/^per /, '/ ').replace(/ \(.*\)$/, '')

/** "Price" block of an item: approved price per unit, or the pending state. */
function Price({ amount, unit, currency }: { amount: number | null; unit: string; currency: string | null }) {
  if (amount === null)
    return (
      <div className="oc__price oc__price--pending">
        <span className="oc__pending-badge">✦ Bespoke Scope</span>
        <span className="oc__unit">Priced {unit}</span>
      </div>
    )
  return (
    <div className="oc__price">
      <span className="oc__amount">{formatMoney(amount, currency)}</span>
      <span className="oc__unit">{short(unit)}</span>
    </div>
  )
}

/** Compact summary of the visitor's project, kept in view while browsing. */
function ProjectMini({ slug, name }: { slug: ServiceSlug; name: string }) {
  const project = useProject()
  const site = useSite()
  const all = useMemo(() => quoteCart(project.items.map((i) => i.selection), site.book), [project.items, site.book])
  const here = project.items.map((item, i) => ({ item, q: all.items[i] })).filter((x) => x.item.selection.slug === slug)
  const hereTotal = here.some((x) => x.q.amount === null) ? null : here.reduce((t, x) => t + (x.q.amount ?? 0), 0)
  const cur = site.book.currency
  return (
    <aside className="mini" aria-label="Your project">
      <p className="eyebrow">Your project</p>
      {site.previewDrafts && <p className="draft-badge">Draft prices · not published</p>}
      {project.items.length === 0 ? (
        <p className="mini__empty">Nothing added yet. Choose the offerings you need; you can add from any service.</p>
      ) : (
        <>
          {here.length > 0 && (
            <div className="mini__group">
              <p className="mini__h">{name}</p>
              <ul role="list">
                {here.map(({ item, q }) => (
                  <li key={item.id}>
                    <span>{describeSelection(item.selection).title}</span>
                    <span className="mini__amt">{q.amount === null ? <span className="pending">Pending</span> : formatMoney(q.amount, cur)}</span>
                  </li>
                ))}
              </ul>
              {here.length > 1 && (
                <p className="mini__sub">
                  <span>Subtotal</span>
                  <span>{hereTotal === null ? <span className="pending">To be quoted</span> : formatMoney(hereTotal, cur)}</span>
                </p>
              )}
            </div>
          )}
          <p className="mini__total">
            <span>
              Whole project
              <small>
                {project.items.length} item{project.items.length === 1 ? '' : 's'} · {project.selected.length} service{project.selected.length === 1 ? '' : 's'}
              </small>
            </span>
            <span>{all.subtotal === null ? <span className="pending">To be quoted</span> : formatMoney(all.subtotal, cur)}</span>
          </p>
          {all.missing.length > 0 && <p className="mini__note">Items awaiting price approval are added as enquiries: the studio confirms their price in your quotation.</p>}
        </>
      )}
      <div className="mini__actions">
        <Link to="/project" className="btn">
          View project
        </Link>
        <a href="#explore" className="text-link">
          Continue browsing services
        </a>
      </div>
      <DraftNotice />
    </aside>
  )
}

export function Configurator({ slug, name }: { slug: ServiceSlug; name: string }) {
  const service = pricingFor(slug)
  const site = useSite()
  const project = useProject()
  const { hash } = useLocation()
  // Each item's quantity, months or scope as currently chosen on the page.
  const [draft, setDraft] = useState<Record<string, Selection>>({})
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const book = site.book
  const cur = book.currency
  const loading = site.status === 'loading' || site.status === 'idle'

  useEffect(() => {
    if (hash === '#configure') document.getElementById('configure')?.scrollIntoView()
  }, [hash])
  useEffect(() => {
    if (!justAdded) return
    const t = setTimeout(() => setJustAdded(null), 2500)
    return () => clearTimeout(t)
  }, [justAdded])

  const selOf = (kind: ItemKind, id: string) => draft[keyOf(kind, id)] ?? newSelection(slug, kind, id)
  const update = (kind: ItemKind, id: string) => (u: (s: Selection) => Selection) => setDraft((d) => ({ ...d, [keyOf(kind, id)]: u(d[keyOf(kind, id)] ?? newSelection(slug, kind, id)) }))
  const inCart = (kind: ItemKind, id: string) => project.items.filter((i) => i.selection.slug === slug && i.selection.kind === kind && i.selection.itemId === id)
  const add = (kind: ItemKind, id: string) => {
    project.addMany([selOf(kind, id)])
    setJustAdded(keyOf(kind, id))
  }

  const buy = (kind: ItemKind, id: string, unit: string, label: string, hasControl: boolean) => {
    const sel = selOf(kind, id)
    const q = quoteItem(sel, book)
    const priced = q.lines[0].unitAmount
    const many = sel.quantity > 1 || sel.months > 1
    const already = inCart(kind, id)
    const k = keyOf(kind, id)
    // A single piece of work (no quantity, months or scope) is added once.
    const single = !hasControl
    return (
      <div className="oc__buy">
        {loading ? <div className="oc__price"><span className="oc__unit">Loading price…</span></div> : <Price amount={priced} unit={unit} currency={cur} />}
        {hasControl && (
          <div className="oc__control">
            <LineControls sel={sel} onChange={update(kind, id)} maxMonths={book.maxMonths} idBase={`${slug}-${id}`} />
            {many && q.amount !== null && <span className="oc__line">{formatMoney(q.amount, cur)}</span>}
          </div>
        )}
        <button type="button" className={`btn btn--small oc__add${justAdded === k || (single && already.length) ? ' is-added' : ''}`} onClick={() => add(kind, id)} disabled={single && already.length > 0}>
          {justAdded === k ? 'Added ✓' : already.length ? (single ? 'In your project ✓' : 'Add another') : 'Add to project'}
          <span className="visually-hidden">: {label}</span>
        </button>
        {already.length > 0 && justAdded !== k && (
          <p className="oc__in">
            {single ? '' : 'In your project · '}
            <Link to="/project">View project</Link>
          </p>
        )}
      </div>
    )
  }

  const card = (kind: 'offering' | 'addon', o: OfferingDef) => (
    <li key={o.id} className="oc">
      <div className="oc__info">
        <h4 className="oc__name">{o.label}</h4>
        {o.description && <p className="oc__desc">{o.description}</p>}
        {o.includes.length > 0 && (
          <p className="oc__includes">
            <span>Includes</span> {o.includes.join(' · ')}
          </p>
        )}
      </div>
      {buy(kind, o.id, o.unit, o.label, o.control !== 'once')}
    </li>
  )

  const packageCard = (p: PackageDef) => (
    <li key={p.id} className="oc oc--package">
      <div className="oc__info">
        <h4 className="oc__name">{p.label}</h4>
        <p className="oc__desc">
          {p.billing === 'monthly' ? 'Monthly package' : 'Fixed package'}
          {p.turnaround ? ` · typically ${p.turnaround}` : ''}
        </p>
        {p.deliverables.length > 0 && (
          <ul className="oc__list">
            {p.deliverables.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
      </div>
      {buy('package', p.id, p.billing === 'monthly' ? 'per month' : 'per package', p.label, p.billing === 'monthly')}
    </li>
  )

  const [activeTab, setActiveTab] = useState<string>('all')

  return (
    <div className="shop2" id="configure">
      <div className="shop2__main">
        {service.categories.length > 1 && (
          <nav className="shop2__cats" aria-label={`${name} categories`}>
            <button
              type="button"
              className={`shop2__cat-btn${activeTab === 'all' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Offerings ({service.offerings.length})
            </button>
            {service.categories.map((c) => {
              const count = service.offerings.filter((o) => o.category === c.id).length
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`shop2__cat-btn${activeTab === c.id ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(c.id)}
                >
                  {c.title} ({count})
                </button>
              )
            })}
            {service.addons.length > 0 && (
              <button
                type="button"
                className={`shop2__cat-btn${activeTab === 'addons' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('addons')}
              >
                Add-ons ({service.addons.length})
              </button>
            )}
            {service.packages.length > 0 && (
              <button
                type="button"
                className={`shop2__cat-btn${activeTab === 'packages' ? ' is-active' : ''}`}
                onClick={() => setActiveTab('packages')}
              >
                Packages ({service.packages.length})
              </button>
            )}
          </nav>
        )}

        {service.categories
          .filter((c) => activeTab === 'all' || activeTab === c.id)
          .map((c) => (
            <section key={c.id} id={`${slug}-${c.id}`} className="cat" aria-labelledby={`${slug}-${c.id}-h`}>
              <header className="cat__head">
                <h3 id={`${slug}-${c.id}-h`} className="cat__title">
                  {c.title}
                </h3>
                <p className="cat__intro">{c.intro}</p>
              </header>
              <ul className="oc-list" role="list">
                {service.offerings.filter((o) => o.category === c.id).map((o) => card('offering', o))}
              </ul>
            </section>
          ))}

        {service.addons.length > 0 && (activeTab === 'all' || activeTab === 'addons') && (
          <section id={`${slug}-addons`} className="cat cat--extra" aria-labelledby={`${slug}-addons-h`}>
            <header className="cat__head">
              <p className="cat__kicker">Optional</p>
              <h3 id={`${slug}-addons-h`} className="cat__title">
                Add-ons
              </h3>
              <p className="cat__intro">Extras that work with any {name.toLowerCase()} offering.</p>
            </header>
            <ul className="oc-list" role="list">
              {service.addons.map((o) => card('addon', o))}
            </ul>
          </section>
        )}

        {service.packages.length > 0 && (activeTab === 'all' || activeTab === 'packages') && (
          <section id={`${slug}-packages`} className="cat cat--extra" aria-labelledby={`${slug}-packages-h`}>
            <header className="cat__head">
              <p className="cat__kicker">Optional</p>
              <h3 id={`${slug}-packages-h`} className="cat__title">
                Packages
              </h3>
              <p className="cat__intro">Ready-made combinations from our catalogue. Never required: every offering above can be chosen on its own.</p>
            </header>
            <ul className="oc-list" role="list">
              {service.packages.map((p) => packageCard(p))}
            </ul>
          </section>
        )}
      </div>

      <div className="shop2__aside">
        <ProjectMini slug={slug} name={name} />
      </div>

      {/* Phones and tablets: the project stays in reach at the bottom of the screen. */}
      <ProjectBar />
    </div>
  )
}

function ProjectBar() {
  const project = useProject()
  const site = useSite()
  const total = useMemo(() => quoteCart(project.items.map((i) => i.selection), site.book), [project.items, site.book])
  if (!project.items.length) return null
  return (
    <div className="pbar">
      <span>
        <small>
          Your project · {project.items.length} item{project.items.length === 1 ? '' : 's'}
        </small>
        {total.subtotal === null ? <span className="pending">To be quoted</span> : formatMoney(total.subtotal, site.book.currency)}
      </span>
      <Link to="/project" className="btn btn--small">
        View project
      </Link>
    </div>
  )
}

/** Name of a service for small labels. */
export const serviceName = (slug: ServiceSlug) => getService(slug)?.name ?? slug
