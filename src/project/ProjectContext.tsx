/**
 * The visitor's cart (their project): one line per selected offering, add-on or package, kept in this browser
 * (localStorage) so it survives page changes, reloads and moving between services. Prices are never stored here:
 * they are calculated from the selections (and recalculated by the server, the only source of a chargeable amount).
 * Prerendered HTML starts empty; the stored cart is read after hydration.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { normaliseSelection } from '../pricing/engine'
import type { Selection } from '../pricing/types'
import { services, type ServiceSlug } from '../content/services'

const KEY = 'wde.cart.v2'
/** Earlier cart formats (whole-package configurations): not carried over, they no longer match the offerings. */
const OLD_KEYS = ['wde.cart.v1', 'wde.project.services']

export type CartItem = { id: string; selection: Selection; addedAt: string }

type Project = {
  items: CartItem[]
  /** Distinct services in the cart, in site order. */
  selected: ServiceSlug[]
  ready: boolean
  /** Last confirmation to show (non-blocking). */
  notice: { text: string; at: number } | null
  get: (id: string) => CartItem | undefined
  /** Adds lines; an identical line already in the cart (same item, scope and note) has its quantity increased. */
  addMany: (sels: Selection[]) => void
  /** Updates a line from its latest value (quick successive changes all count). */
  update: (id: string, update: (s: Selection) => Selection) => void
  /** Replaces every line of one service with a new selection (the service page's "Update project"). */
  replaceService: (slug: ServiceSlug, sels: Selection[]) => void
  remove: (id: string) => void
  clear: () => void
  dismiss: () => void
}

const Ctx = createContext<Project | null>(null)
const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now() + Math.random()))
const sameLine = (a: Selection, b: Selection) => a.slug === b.slug && a.kind === b.kind && a.itemId === b.itemId && a.scopeId === b.scopeId && a.note === b.note && a.months === b.months

function read(): CartItem[] {
  const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as CartItem[]
  return list.flatMap((i) => {
    const selection = normaliseSelection(i?.selection)
    return selection && typeof i.id === 'string' ? [{ id: i.id, selection, addedAt: String(i.addedAt ?? '') }] : []
  })
}

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState<Project['notice']>(null)

  useEffect(() => {
    try {
      setItems(read())
      OLD_KEYS.forEach((k) => localStorage.removeItem(k))
    } catch {
      // Storage unavailable (private mode, blocked): the cart lasts for this page view only.
    }
    setReady(true)
    const sync = (e: StorageEvent) => {
      if (e.key === KEY)
        try {
          setItems(read())
        } catch {
          // ignore
        }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  // The latest items, so successive changes before a re-render build on each other.
  const itemsRef = useRef<CartItem[]>([])
  itemsRef.current = items
  const save = useCallback((next: CartItem[]) => {
    itemsRef.current = next
    setItems(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // ignore: see above
    }
  }, [])

  const value = useMemo<Project>(() => {
    const order = services.map((s) => s.slug as ServiceSlug)
    return {
      items,
      ready,
      notice,
      selected: order.filter((s) => items.some((i) => i.selection.slug === s)),
      get: (id) => items.find((i) => i.id === id),
      addMany: (sels) => {
        // Build on the latest cart, so adds in quick succession are all kept.
        const next = [...itemsRef.current]
        for (const sel of sels) {
          const same = next.findIndex((i) => sameLine(i.selection, sel))
          if (same >= 0) {
            const merged = normaliseSelection({ ...next[same].selection, quantity: next[same].selection.quantity + sel.quantity })
            next[same] = { ...next[same], selection: merged ?? next[same].selection }
          } else next.push({ id: newId(), selection: sel, addedAt: new Date().toISOString() })
        }
        save(next)
        const n = sels.length
        setNotice({ text: n === 1 ? `Added to your project` : `${n} items added to your project`, at: Date.now() })
      },
      update: (id, update) => save(itemsRef.current.map((i) => (i.id === id ? { ...i, selection: update(i.selection) } : i))),
      replaceService: (slug, sels) => {
        const kept = itemsRef.current.filter((i) => i.selection.slug !== slug)
        const now = new Date().toISOString()
        save([...kept, ...sels.map((selection) => ({ id: newId(), selection, addedAt: now }))])
        setNotice({ text: sels.length ? 'Your project has been updated' : 'Removed from your project', at: Date.now() })
      },
      remove: (id) => save(itemsRef.current.filter((i) => i.id !== id)),
      clear: () => save([]),
      dismiss: () => setNotice(null),
    }
  }, [items, ready, notice, save])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useProject(): Project {
  const p = useContext(Ctx)
  if (!p) throw new Error('useProject outside ProjectProvider')
  return p
}
