/**
 * The image accordion of one service's categories (content/c2/work.ts: each item's `category`), shown on the
 * homepage when a service is chosen in the orbit (the Service Explorer). It is navigation: choosing a category
 * opens its page, /services/<service>/<category>.
 *
 * Wide screens: a row of tall panels; the open one expands. Narrow screens: stacked panels. A panel opens on
 * hover, keyboard focus, click or tap (each panel has a button with aria-expanded); the open panel is a link to
 * its category page (the whole image, and the button in its glass caption).
 */
import { forwardRef, useState } from 'react'
import { Link } from 'react-router'
import { categoryPath, type WorkItem } from '../../content/c2/work'
import { getService } from '../../content/services'
import { Arrow } from './Arrow'

type Props = { items: readonly WorkItem[]; idBase: string; className?: string }

export const CategoryAccordion = forwardRef<HTMLUListElement, Props>(function CategoryAccordion({ items, idBase, className = '' }, ref) {
  const [open, setOpen] = useState(0)
  return (
    <ul ref={ref} className={`cacc ${className}`} role="list" style={{ '--count': items.length } as React.CSSProperties}>
      {items.map((w, i) => {
        const isOpen = i === open
        const to = categoryPath(w)
        return (
          <li key={w.id} className={`cacc__panel${isOpen ? ' is-open' : ''}`} onMouseEnter={() => setOpen(i)} style={{ '--i': i } as React.CSSProperties}>
            <span className="cacc__media" aria-hidden="true">
              <img src={w.image} width={1600} height={1600} alt="" loading={i < 2 ? 'eager' : 'lazy'} decoding="async" style={w.focus ? { objectPosition: w.focus } : undefined} />
            </span>
            <button type="button" className="cacc__toggle" aria-expanded={isOpen} aria-controls={`${idBase}-${w.id}`} onClick={() => setOpen(i)} onFocus={() => setOpen(i)}>
              <span className="cacc__num">{String(i + 1).padStart(2, '0')}</span>
              <span className="cacc__cat">{w.category}</span>
            </button>
            {isOpen && <Link to={to} className="cacc__hit" tabIndex={-1} aria-hidden="true" />}
            <div id={`${idBase}-${w.id}`} className="cacc__body" hidden={!isOpen}>
              <p className="cacc__eyebrow">
                {getService(w.service)!.shortName} · {String(i + 1).padStart(2, '0')}/{String(items.length).padStart(2, '0')}
              </p>
              <h3 className="cacc__title">{w.category}</h3>
              <p className="cacc__meta">
                <span className="c2-tag">{w.label}</span>
              </p>
              <Link to={to} className="c2-btn c2-btn--primary cacc__go">
                Explore &amp; price <Arrow />
              </Link>
            </div>
          </li>
        )
      })}
    </ul>
  )
})
