/**
 * /demo: start or leave DEMO MODE, for presenting the booking and payment journey before launch. Explains exactly
 * what is test data. Demo records are kept apart from real ones (server/demo.ts).
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { PageMeta } from '../components/seo/PageMeta'
import { inDemo, leaveDemo } from '../components/site/DemoMode'
import { api } from '../lib/api'

export default function DemoPage() {
  const [on, setOn] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => setOn(inDemo()), [])
  const start = async () => {
    setBusy(true)
    await api('/api/demo/start', { method: 'POST', body: {} }).catch(() => null)
    window.location.assign('/services')
  }
  return (
    <>
      <PageMeta title="Demo mode" description="Demonstration of the We Do Effects booking and payment journey with test data." path="/demo" noindex />
      <header className="page-hero">
        <div className="container page-hero__copy">
          <h1 className="type-main-headline">Booking journey demo</h1>
          <p className="type-lead">Walk through the full customer journey with test data: choose services, review the project, book a consultation, pay and see the confirmation.</p>
        </div>
      </header>
      <div className="container">
        <section className="page-section two-col">
          <div className="form">
            <div className="notice notice--draft">
              <p>
                Demo bookings are <strong>not real customer bookings</strong>. They create no commitment, no email is sent, nothing is charged, and they are kept apart from
                real records and deleted after 7 days.
              </p>
            </div>
            <h2 className="type-content-heading">What is demo data</h2>
            <ul className="steps-list">
              <li>
                <strong>Consultation times:</strong> sample dates and times (weekdays, UK time).
              </li>
              <li>
                <strong>Demo prices:</strong> €1 per item for all six services (€0.50 per optional extra, €3 per package; larger scopes step up €1 at a time), plus “Demo VAT” 20%. These are not WDE prices.
              </li>
              <li>
                <strong>Custom quotes:</strong> an e-commerce website with over 100 products stays “Custom quote”, to show the quote journey.
              </li>
              <li>
                <strong>Payment:</strong> simulated (success, declined card or cancel) while Stripe is not connected; Stripe test mode once it is. No real payment is ever taken.
              </li>
              <li>
                <strong>Customer:</strong> continue as a demo customer: no real personal details needed.
              </li>
            </ul>
            <div className="btn-row">
              {on ? (
                <>
                  <Link to="/services" className="btn">
                    Continue the demo
                  </Link>
                  <button type="button" className="btn btn--ghost" onClick={() => void leaveDemo()}>
                    Leave demo mode
                  </button>
                </>
              ) : (
                <button type="button" className="btn" disabled={busy || on === null} onClick={() => void start()}>
                  {busy ? 'Starting…' : 'Start the demo'}
                </button>
              )}
            </div>
          </div>
          <aside className="panel summary">
            <h2 className="type-content-heading">Two journeys to show</h2>
            <h3 className="eyebrow">Fixed price</h3>
            <ol className="steps-list">
              <li>Add any priced item to the project.</li>
              <li>Review the project: subtotal, Demo VAT and total.</li>
              <li>Book a consultation date and time.</li>
              <li>Pay (simulated) and see the confirmed booking.</li>
            </ol>
            <h3 className="eyebrow">Custom quote</h3>
            <ol className="steps-list">
              <li>Websites: choose Ecommerce websites, “Over 100 products” (Custom quote).</li>
              <li>Book a consultation: nothing is charged.</li>
              <li>On the confirmation, simulate the studio sending a quote.</li>
              <li>Open the secure quote link and pay (simulated).</li>
            </ol>
          </aside>
        </section>
      </div>
    </>
  )
}
