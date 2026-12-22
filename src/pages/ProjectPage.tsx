/**
 * /project: the cart and project review. Every selected offering, grouped by service, with its unit price and line
 * total; change quantities, months or scope in place, remove; the project estimate, any approved tax and the advance deposit;
 * then on to booking a meeting. The estimate shown is the SERVER's calculation (POST /api/quote) whenever the
 * server is reachable; nothing here confirms or charges anything.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { DraftNotice, EstimateLine, LineControls, PENDING } from '../components/pricing/Configurator'
import { PageMeta } from '../components/seo/PageMeta'
import { chapters } from '../content/c2/chapters'
import { workById } from '../content/c2/work'
import { pricingCopy } from '../content/pricing'
import { getService, servicePath } from '../content/services'
import { api } from '../lib/api'
import { describeSelection, formatMoney, quoteCart, unitOf } from '../pricing/engine'
import type { CartQuote } from '../pricing/types'
import { useProject } from '../project/ProjectContext'
import { useSite } from '../project/SiteContext'

/**
 * The project estimate: the server's figures when available (approved prices), else the same calculation locally.
 * `path` is the journey the server will apply: "fixed" (pay the total online after booking) or "quote" (the studio
 * sends a quote after the consultation). Locally it is only a guess until the server answers.
 */
export function useProjectQuote() {
  const { items, ready } = useProject()
  const site = useSite()
  const local = useMemo(() => quoteCart(items.map((i) => i.selection), site.book), [items, site.book])
  const [server, setServer] = useState<{ quote: CartQuote; path: 'fixed' | 'quote' } | null>(null)
  const key = JSON.stringify(items.map((i) => i.selection))
  useEffect(() => {
    setServer(null)
    if (!ready || !items.length || site.previewDrafts || site.status !== 'ready') return
    const t = setTimeout(() => {
      api<{ quote: CartQuote; path: 'fixed' | 'quote' }>('/api/quote', { method: 'POST', body: { items: items.map((i) => i.selection) } })
        .then((r) => setServer(r))
        .catch(() => setServer(null))
    }, 250)
    return () => clearTimeout(t)
    // `key` stands for the items' selections.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, site.previewDrafts, site.status])
  const localPath: 'fixed' | 'quote' = site.config?.payments.active && local.missing.length === 0 && (local.total ?? 0) > 0 ? 'fixed' : 'quote'
  return { quote: server?.quote ?? local, path: server?.path ?? localPath, verified: !!server }
}

export default function ProjectPage() {
  const project = useProject()
  const site = useSite()
  const { quote, path, verified } = useProjectQuote()
  const cur = quote.currency
  const empty = project.ready && project.items.length === 0

  return (
    <>
      <PageMeta title="Your cart" description="Review the offerings in your We Do Effects project cart, adjust quantities and book a consultation." path="/project" />
      <header className="page-hero">
        <div className="container page-hero__copy">
          <h1 className="type-main-headline">Your project</h1>
          <p className="type-lead">Everything you have selected, across all services. Adjust quantities, remove items or add more, then book a consultation to take it forward.</p>
        </div>
      </header>

      <div className="container">
        <section className="page-section" aria-labelledby="items-h">
          <h2 id="items-h" className="visually-hidden">
            Services in your project
          </h2>
          {!project.ready ? (
            <p>Loading your project…</p>
          ) : empty ? (
            <div className="start">
              <h3 className="start__h">Start by choosing a service</h3>
              <p className="start__p">Open a service, choose what you need and add it to your project. You can combine as many services as you like, then book a consultation.</p>
              <ul className="start__grid" role="list">
                {chapters.map((c) => {
                  const svc = getService(c.slug)!
                  const w = workById(c.cover)!
                  return (
                    <li key={c.slug}>
                      <Link to={`${servicePath(c.slug)}#configure`} className="mcard">
                        <img src={w.image} width={1600} height={1600} alt="" loading="lazy" decoding="async" />
                        <span className="mcard__num">{svc.number}</span>
                        <span className="mcard__name">{svc.name}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
              <p className="start__alt">
                Not sure yet? <Link to="/book">Book a consultation</Link> and we will help you decide.
              </p>
            </div>
          ) : (
            <div className="two-col">
              <div className="cart">
                {project.selected.map((slug) => {
                  const svc = getService(slug)!
                  const lines = project.items.map((item, i) => ({ item, q: quote.items[i] })).filter((x) => x.item.selection.slug === slug)
                  return (
                    <section key={slug} className="cart-group" aria-labelledby={`cart-${slug}`}>
                      <div className="cart-group__head">
                        <h3 id={`cart-${slug}`} className="cart-item__title">
                          <span className="eyebrow">{svc.number}</span> {svc.name}
                        </h3>
                        <Link to={`${servicePath(slug)}#configure`} className="text-link">
                          Add more<span className="visually-hidden"> {svc.name}</span>
                        </Link>
                      </div>
                      <ul className="cart-lines" role="list">
                        {lines.map(({ item, q }) => {
                          const d = describeSelection(item.selection)
                          const l = q?.lines[0]
                          return (
                            <li key={item.id} className="cart-line">
                              <div className="cart-line__name">
                                <strong>{d.title}</strong>
                                <span>
                                  {l?.unitAmount != null ? `${formatMoney(l.unitAmount, cur)} ${unitOf(item.selection)}` : unitOf(item.selection)}
                                  {item.selection.kind !== 'offering' ? ` · ${item.selection.kind === 'addon' ? 'Add-on' : 'Package'}` : ''}
                                </span>
                                {item.selection.note && <span className="cart-line__note">Note: {item.selection.note}</span>}
                              </div>
                              <div className="cart-line__controls">
                                <LineControls sel={item.selection} onChange={(u) => project.update(item.id, u)} maxMonths={site.book.maxMonths} idBase={`cart-${item.id}`} />
                              </div>
                              <div className="cart-line__total">{q?.amount == null ? <span className="pending">{PENDING}</span> : formatMoney(q.amount, cur)}</div>
                              <button type="button" className="remove" onClick={() => project.remove(item.id)}>
                                Remove<span className="visually-hidden"> {d.title}</span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                      {(() => {
                        const sub = lines.some((x) => x.q?.amount == null) ? null : lines.reduce((t, x) => t + (x.q?.amount ?? 0), 0)
                        return (
                          <p className="cart-group__sub">
                            <span>{svc.name} subtotal</span>
                            <span>{sub === null ? <span className="pending">To be quoted</span> : formatMoney(sub, cur)}</span>
                          </p>
                        )
                      })()}
                    </section>
                  )
                })}
              </div>

              <aside className="panel summary" aria-labelledby="summary-h">
                <h2 id="summary-h" className="type-content-heading">
                  Project estimate
                </h2>
                {site.previewDrafts && <p className="draft-badge">Draft prices · not published</p>}
                {site.config?.demo && <p className="notice notice--draft">Demo mode: “demo prices” of €1 per item and Demo VAT are test data, not WDE prices.</p>}
                <dl className="est-lines">
                  <EstimateLine label="Subtotal" detail={`${project.items.length} item${project.items.length === 1 ? '' : 's'} · ${project.selected.length} service${project.selected.length === 1 ? '' : 's'}`} amount={quote.subtotal} currency={cur} />
                  {quote.tax && <EstimateLine label={`${quote.tax.label} ${quote.tax.percent}%${quote.tax.inclusive ? ' (included)' : ''}`} amount={quote.tax.amount} currency={cur} />}
                  <EstimateLine label="Total estimate" amount={quote.total} currency={cur} strong />
                  {quote.deposit !== null && (
                    <>
                      <EstimateLine label="Advance booking deposit" detail="Payable when you book" amount={quote.deposit} currency={cur} />
                      <EstimateLine label="Remaining balance" detail="After the deposit" amount={quote.balance} currency={cur} />
                    </>
                  )}
                </dl>
                {quote.missing.length > 0 && <p className="estimate__note">{pricingCopy.pending}</p>}
                {verified && <p className="estimate__note">Calculated by the studio’s server from published prices.</p>}
                <div className="next-steps">
                  <h3 className="eyebrow">What happens next</h3>
                  {path === 'fixed' ? (
                    <ol>
                      <li>Book a consultation date and time.</li>
                      <li>Pay the total of {formatMoney(quote.total, cur)} securely with Stripe.</li>
                      <li>Your consultation and project are confirmed by email.</li>
                    </ol>
                  ) : (
                    <ol>
                      <li>Book a consultation date and time. Nothing is charged now.</li>
                      <li>{quote.missing.length > 0 ? 'Some services are priced to your brief, so the studio' : 'The studio'} reviews your project and sends you a written quote.</li>
                      <li>You pay the quote online through a secure link.</li>
                    </ol>
                  )}
                </div>
                <Link to="/book" className="btn">
                  Continue to consultation booking
                </Link>
                <Link to="/services" className="text-link">
                  Add another service
                </Link>
                <DraftNotice />
              </aside>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
