import { useEffect, useState, type RefObject } from 'react'

/**
 * Whether an element is in (or near) the viewport. `rootMargin` lets work start slightly
 * before the element scrolls into view, e.g. resuming a WebGL render loop.
 */
export function useInViewport(ref: RefObject<Element | null>, rootMargin = '200px 0px'): boolean {
  const [inView, setInView] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, rootMargin])

  return inView
}
