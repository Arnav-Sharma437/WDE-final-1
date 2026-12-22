/**
 * The bridge between scroll and render for the Pavilion. The driver writes the current frame here and asks the
 * canvas for one frame only when it changed (the canvas renders on demand), so nothing renders while the scroll
 * is still. Components read `pav.frame` inside useFrame; the two animated exhibits subscribe to their own value.
 */
import { useSyncExternalStore } from 'react'
import { frameAt, type Frame } from './path'
import { journey } from '../store'

/**
 * The approved exhibits (stations S03, S05, S08, S09) read their progress from journey.state.st[k] = [Transform,
 * Develop]; the Pavilion drives them from the scroll: Packaging folds, Graphic's layers rise, Website opens and
 * builds, Ads' phone wakes.
 */
function stations(f: Frame) {
  const st = journey.state.st
  st[4] = [1, f.pkgD]
  st[5] = [1, f.gfxD]
  st[8] = [f.webT, f.webD]
  st[9] = [f.adsT, f.adsT]
}

const listeners = new Set<() => void>()

export const pav = {
  p: 0,
  portrait: false,
  frame: frameAt(0, false) as Frame,
  invalidate: null as null | (() => void),
  set(frame: Frame) {
    pav.frame = frame
    stations(frame)
    listeners.forEach((l) => l())
    pav.invalidate?.()
  },
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** An exhibit's own animation progress, quantised so React re-renders it only when it visibly changes. */
export function useExhibitT(key: 'caseT' | 'ecoT' | 'adsT'): number {
  return useSyncExternalStore(
    subscribe,
    () => Math.round(pav.frame[key] * 400) / 400,
    () => 0,
  )
}
