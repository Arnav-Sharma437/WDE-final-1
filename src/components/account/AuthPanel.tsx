/** Sign in / create an account (POST /api/auth/login | register). Used by booking and the account page. */
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { api, ApiFailure } from '../../lib/api'
import { useSite, type SiteUser } from '../../project/SiteContext'
import { DemoCustomerButton } from '../site/DemoMode'
import { describe, Field, type Errors } from '../site/forms'

export function AuthPanel({ intro, onDone }: { intro?: string; onDone?: (u: SiteUser) => void }) {
  const site = useSite()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [f, setF] = useState({ email: '', password: '', name: '', phone: '', company: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    setErrors({})
    try {
      const body = mode === 'login' ? { email: f.email, password: f.password } : f
      const { user } = await api<{ user: SiteUser }>(`/api/auth/${mode}`, { method: 'POST', body })
      site.setUser(user)
      await site.refresh()
      onDone?.(user)
    } catch (err) {
      const a = err as ApiFailure
      setErrors(a.fields ?? {})
      setMessage(a.message)
      const first = a.fields && Object.keys(a.fields)[0]
      if (first) document.getElementById(`auth-${first}`)?.focus()
    } finally {
      setBusy(false)
    }
  }

  const id = (k: string) => ({ ...describe(`auth-${k}`, Object.fromEntries(Object.entries(errors).map(([x, v]) => [`auth-${x}`, v]))), name: k })
  return (
    <div className="panel auth">
      <DemoCustomerButton onDone={() => site.user && onDone?.(site.user)} />
      <div className="auth__tabs" role="tablist" aria-label="Account">
        <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')}>
          Sign in
        </button>
        <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => setMode('register')}>
          Create an account
        </button>
      </div>
      {intro && <p>{intro}</p>}
      <form className="form" noValidate onSubmit={submit}>
        <div className="form-grid">
          {mode === 'register' && (
            <Field id="auth-name" label="Name" error={errors.name}>
              <input {...id('name')} autoComplete="name" value={f.name} onChange={set('name')} required />
            </Field>
          )}
          <Field id="auth-email" label="Email" error={errors.email}>
            <input {...id('email')} type="email" autoComplete="email" value={f.email} onChange={set('email')} required />
          </Field>
          <Field id="auth-password" label="Password" hint={mode === 'register' ? 'At least 10 characters.' : undefined} error={errors.password}>
            <input {...id('password')} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} required />
          </Field>
          {mode === 'register' && (
            <>
              <Field id="auth-phone" label="Phone" error={errors.phone}>
                <input {...id('phone')} type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} required />
              </Field>
              <Field id="auth-company" label="Company or brand" optional>
                <input {...id('company')} autoComplete="organization" value={f.company} onChange={set('company')} />
              </Field>
            </>
          )}
        </div>
        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
        {mode === 'register' && (
          <p className="hint">
            Your account keeps your projects, bookings and payments together. See the <Link to="/privacy">privacy notice</Link>.
          </p>
        )}
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>
    </div>
  )
}
