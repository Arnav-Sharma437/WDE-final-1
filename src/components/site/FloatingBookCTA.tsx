import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { services } from '../../content/services'
import './floating-book-cta.css'

/** Sticky bottom-right CTA opening the 6 main services so visitors can jump straight into booking a slot. */
export function FloatingBookCTA() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  if (pathname.startsWith('/admin') || pathname.startsWith('/book')) return null

  return (
    <div className="wde-fab-wrap">
      {open && (
        <div className="wde-fab-panel" role="dialog" aria-label="Book a consultation">
          <div className="wde-fab-head">
            <div>
              <h3>Book a Consultation</h3>
              <p>Choose a main service to pick your date &amp; time slot.</p>
            </div>
            <button type="button" className="wde-fab-close" onClick={() => setOpen(false)} aria-label="Close">✕</button>
          </div>
          <div className="wde-fab-list">
            {services.map((s) => (
              <Link
                key={s.slug}
                to={`/book?service=${s.slug}`}
                className="wde-fab-item"
                onClick={() => setOpen(false)}
              >
                <div>{s.name}</div>
                <span>Book →</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      <button type="button" className="wde-fab-btn" onClick={() => setOpen((v) => !v)}>
        {open ? 'Close' : 'Book Consultation'}
      </button>
    </div>
  )
}
