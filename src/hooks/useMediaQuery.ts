import { useCallback, useSyncExternalStore } from 'react'
import { media } from '../design-system/tokens'

/** Live result of a CSS media query. Pass queries from `media` in design-system/tokens.ts. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/**
 * True when the visitor asks for reduced motion. Use for code that Motion and CSS can't cover
 * (React Three Fiber scenes, GSAP set-up). Motion components already respect it via MotionProvider.
 */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(media.reducedMotion)
}
