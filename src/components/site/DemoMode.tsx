/**
 * Demo mode (server/demo.ts) in the browser: the banner shown on every page while demo mode is on, the one-click demo
 * customer, and the demo payment panel. Demo mode is a cookie (wde_demo=1) set at /demo; the server keeps demo
 * records apart from real ones.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, ApiFailure } from '../../lib/api'
import { useSite } from '../../project/SiteContext'

export const inDemo = () => typeof document !== 'undefined' && /(?:^|;\s*)wde_demo=1(?:;|$)/.test(document.cookie)

export async function leaveDemo() {
  await api('/api/demo/leave', { method: 'POST', body: {} }).catch(() => null)
  window.location.assign('/demo')
}

/** The banner on every page in demo mode. Nothing renders otherwise (and nothing on the server). */
export function DemoBanner() {
  const [on, setOn] = useState(false)
  useEffect(() => setOn(inDemo()), [])
  if (!on) return null
  return (
    <div className="demo-banner" role="region" aria-label="Demo mode">
      <p>
        <strong>Demo mode</strong>
        <span>Sample dates, demo amounts and simulated payments. Demo bookings are not real bookings and create no commitment.</span>
      </p>
      <div className="demo-banner__actions">
        <Link to="/demo">About the demo</Link>
        <button type="button" onClick={() => void leaveDemo()}>
          Leave demo
        </button>
      </div>
    </div>
  )
}

/** In demo mode: continue as a demo customer instead of creating an account. */
export function DemoCustomerButton({ onDone }: { onDone?: () => void }) {
  const site = useSite()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  if (!site.config?.demo) return null
  const go = async () => {
    setBusy(true)
    setMsg('')
    try {
      const { user } = await api<{ user: NonNullable<typeof site.user> }>('/api/demo/customer', { method: 'POST', body: {} })
      site.setUser(user)
      await site.refresh()
      onDone?.()
    } catch (e) {
      setMsg((e as ApiFailure).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="notice notice--draft demo-customer">
      <p>Demo mode: continue as a demo customer (test data, no account or personal details needed).</p>
      <button type="button" className="btn btn--small" disabled={busy} onClick={() => void go()}>
        {busy ? 'Starting…' : 'Continue as demo customer'}
      </button>
      {msg && <p role="alert">{msg}</p>}
    </div>
  )
}

/** The simulated payment step (demo mode while Stripe is not connected). */
export function DemoPaymentPanel({ amount, onOutcome, busy }: { amount: string; onOutcome: (o: 'succeeded' | 'failed' | 'cancelled') => void; busy: boolean }) {
  return (
    <div className="panel demo-pay" role="group" aria-labelledby="demo-pay-h">
      <h3 id="demo-pay-h" className="type-content-heading">
        Demo payment (simulated)
      </h3>
      <p>
        Stripe is not connected yet, so this demonstration simulates the payment step. No card details are asked for and no money is taken. In the live
        website this step is Stripe’s secure checkout for {amount}.
      </p>
      <p className="hint">Choose what the customer does, to see each outcome:</p>
      <div className="btn-row">
        <button type="button" className="btn" disabled={busy} onClick={() => onOutcome('succeeded')}>
          Simulate a successful payment
        </button>
        <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => onOutcome('failed')}>
          Simulate a declined card
        </button>
        <button type="button" className="remove" disabled={busy} onClick={() => onOutcome('cancelled')}>
          Simulate cancelling
        </button>
      </div>
    </div>
  )
}
