/**
 * Live site settings and the signed-in customer, from GET /api/config. Loaded on first use only (the homepage
 * never asks for it). Prerendered pages render the "loading" state and fill in after hydration.
 *
 * Admins can preview the studio's DRAFT prices on the service pages and cart (`previewDrafts`); customers only
 * ever receive approved prices.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api } from '../lib/api'
import { emptyBook } from '../pricing/engine'
import type { PriceBook } from '../pricing/types'

export type SiteUser = { id: string; email: string; name: string; phone: string; company: string; createdAt: string; admin: boolean }

export type SiteConfig = {
  priceBook: PriceBook
  draftBook: PriceBook | null
  payments: { active: boolean; provider: string | null; testMode: boolean; mode: 'full' | 'deposit'; simulated?: boolean }
  availability: { published: boolean; timeZone: string; holdMinutes: number }
  consultations: { id: string; name: string; minutes: number; description: string }[]
  meetings: { id: string; name: string; detail: string }[]
  user: SiteUser | null
  /** 'database' when the API answers (Supabase); the site shows "not available yet" when it cannot. */
  storage: 'database' | 'none'
  /** Demo mode (/demo): test data, simulated payments, kept apart from real records. */
  demo?: boolean
}

type Site = {
  status: 'idle' | 'loading' | 'ready' | 'unavailable'
  config: SiteConfig | null
  user: SiteUser | null
  /** The prices to calculate with: approved, or the drafts when an admin previews them. */
  book: PriceBook
  previewDrafts: boolean
  setPreviewDrafts: (on: boolean) => void
  load: () => void
  refresh: () => Promise<void>
  setUser: (u: SiteUser | null) => void
}

const Ctx = createContext<Site | null>(null)
const PREVIEW_KEY = 'wde.admin.previewDrafts'

export function SiteProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Site['status']>('idle')
  const [config, setConfig] = useState<SiteConfig | null>(null)
  const [previewDrafts, setPreview] = useState(false)

  const refresh = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'))
    try {
      setConfig(await api<SiteConfig>('/api/config'))
      setStatus('ready')
    } catch {
      setStatus('unavailable')
    }
  }, [])
  const started = useRef(false)
  const load = useCallback(() => {
    if (started.current) return
    started.current = true
    void refresh()
  }, [refresh])

  useEffect(() => {
    try {
      setPreview(localStorage.getItem(PREVIEW_KEY) === '1')
    } catch {
      // storage blocked: preview stays off
    }
  }, [])

  const value = useMemo<Site>(() => {
    const user = config?.user ?? null
    const drafts = previewDrafts && !!user?.admin && !!config?.draftBook
    return {
      status,
      config,
      user,
      book: drafts ? config!.draftBook! : (config?.priceBook ?? emptyBook()),
      previewDrafts: drafts,
      setPreviewDrafts: (on) => {
        setPreview(on)
        try {
          localStorage.setItem(PREVIEW_KEY, on ? '1' : '0')
        } catch {
          // ignore
        }
      },
      load,
      refresh,
      setUser: (u) => setConfig((c) => (c ? { ...c, user: u } : c)),
    }
  }, [status, config, previewDrafts, load, refresh])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Site settings; starts loading them on first use. */
export function useSite(): Site {
  const s = useContext(Ctx)
  if (!s) throw new Error('useSite outside SiteProvider')
  const { load } = s
  useEffect(() => load(), [load])
  return s
}
