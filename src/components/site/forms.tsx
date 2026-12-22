/** Form pieces shared by sign-in, booking and the account profile. */
import type { ReactNode } from 'react'

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const PHONE = /^[+()\d\s-]{7,20}$/

export type Errors = Record<string, string | undefined>

/** A labelled text input, select or textarea with its hint and error wired up for assistive technology. */
export function Field({ id, label, hint, error, optional, children, wide }: { id: string; label: string; hint?: string; error?: string; optional?: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`field${wide ? ' span-2' : ''}`}>
      <label htmlFor={id}>
        {label} {optional && <span className="optional">(optional)</span>}
      </label>
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p className="error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** aria props for an input inside a Field. */
export const describe = (id: string, errors: Errors, hint = false) => ({
  id,
  name: id,
  'aria-invalid': errors[id] ? true : undefined,
  'aria-describedby': [hint ? `${id}-hint` : '', errors[id] ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
})

/** A step indicator: which step of the flow the visitor is on. */
export function Stepper({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <ol className="stepper" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined}>
          {String(i + 1).padStart(2, '0')} {s}
        </li>
      ))}
    </ol>
  )
}
