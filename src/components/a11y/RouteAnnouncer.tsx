/**
 * Client-side navigation doesn't reload the page, so screen readers aren't told it changed and
 * keyboard focus stays on the link that was clicked. After each navigation this:
 *  1. announces the new page title through a polite live region, and
 *  2. moves focus to <main>, so the next Tab starts in the new page's content.
 * The first render is skipped: a full page load is already announced by the browser.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLocation } from 'react-router'

export function RouteAnnouncer({ mainRef }: { mainRef: RefObject<HTMLElement | null> }) {
  const { pathname } = useLocation()
  const [message, setMessage] = useState('')
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    // Wait a frame so the new page's <title> has been committed.
    const frame = requestAnimationFrame(() => {
      setMessage(document.title)
      mainRef.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname, mainRef])

  return (
    <p className="visually-hidden" aria-live="polite" aria-atomic="true">
      {message}
    </p>
  )
}
