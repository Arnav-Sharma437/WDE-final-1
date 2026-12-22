/**
 * Concept 02 site header: the original black WDE logo (the variant for light backgrounds, unmodified), the main
 * navigation, the visitor's project and "Start a Project".
 * Services opens a panel listing all six. On phones and tablets the navigation folds into a full menu.
 */
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { chapters } from '../../content/c2/chapters'
import { workById } from '../../content/c2/work'
import { getService, servicePath } from '../../content/services'
import { site } from '../../content/site'
import { useProject } from '../../project/ProjectContext'
import { Logo } from '../brand/Logo'

export const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/work', label: 'Our Work' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const

function Bag() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d="M6 7h12l-1 13H7L6 7Zm3 0a3 3 0 0 1 6 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

/** True when an element (or the first painted ancestor) is a picture or has a dark background. */
function isDark(el: Element | undefined): boolean {
  for (let e = el; e; e = e.parentElement ?? undefined) {
    if (/^(IMG|VIDEO|CANVAS)$/.test(e.tagName)) return true
    const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)
    if (m && (m[3] === undefined || +m[3] > 0.5)) return 0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2] < 110
  }
  return false
}

export function SiteHeader() {
  const { items } = useProject()
  const [open, setOpen] = useState(false)
  const [svcOpen, setSvcOpen] = useState(false)
  const { pathname } = useLocation()
  const svcRef = useRef<HTMLLIElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    setOpen(false)
    setSvcOpen(false)
  }, [pathname])

  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.c2-bar')!
    let raf = 0
    // The header takes the colour of what is just beneath it: black over dark sections and pictures, white over light.
    const update = () => {
      raf = 0
      setScrolled(window.scrollY > 8)
      const under = document.elementsFromPoint(innerWidth / 2, bar.offsetHeight + 2).find((el) => !bar.contains(el))
      setDark(isDark(under))
    }
    const onScroll = () => {
      raf ||= requestAnimationFrame(update)
    }
    update()
    // Check again once the new page has laid out and any restored scroll position has applied.
    const settle = setTimeout(onScroll, 400)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('load', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('load', onScroll)
      clearTimeout(settle)
      cancelAnimationFrame(raf)
    }
  }, [pathname])

  useEffect(() => {
    if (!svcOpen && !open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSvcOpen(false)
        setOpen(false)
      }
    }
    const onDown = (e: PointerEvent) => {
      if (svcOpen && svcRef.current && !svcRef.current.contains(e.target as Node)) setSvcOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [svcOpen, open])

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open)
  }, [open])

  const count = `${items.length} item${items.length === 1 ? '' : 's'}`
  const inServices = pathname.startsWith('/services')

  return (
    <header className={`c2-bar${dark ? ' c2-bar--dark' : ''}${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="c2-bar__inner container">
        <Link to="/" className="c2-bar__home" aria-label={`${site.name} home`}>
          <Logo tone={dark ? 'light' : 'dark'} width={480} sizes="9rem" alt="" />
        </Link>

        <nav id="site-nav" className="c2-nav" aria-label="Main">
          <ul role="list" className="c2-nav__list">
            <li>
              <NavLink to="/" end>
                Home
              </NavLink>
            </li>
            <li ref={svcRef} className={`c2-nav__svc${svcOpen ? ' is-open' : ''}`}>
              <button type="button" className={inServices ? 'active' : undefined} aria-expanded={svcOpen} aria-controls="svc-panel" onClick={() => setSvcOpen((v) => !v)}>
                Services
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              <div id="svc-panel" className="svc-panel" hidden={!svcOpen}>
                <ul role="list" className="svc-panel__list">
                  {chapters.map((c) => {
                    const s = getService(c.slug)!
                    return (
                      <li key={c.slug}>
                        <NavLink to={servicePath(c.slug)} className="svc-panel__item">
                          <img src={workById(c.cover)!.image} width={1600} height={1600} alt="" loading="lazy" decoding="async" />
                          <span>
                            <span className="svc-panel__num">{s.number}</span>
                            <span className="svc-panel__name">{s.name}</span>
                          </span>
                        </NavLink>
                      </li>
                    )
                  })}
                </ul>
                <Link to="/services" className="c2-link svc-panel__all">
                  All services
                </Link>
              </div>
            </li>
            {NAV.slice(1).map((n) => (
              <li key={n.to}>
                <NavLink to={n.to}>{n.label}</NavLink>
              </li>
            ))}
            <li className="c2-nav__account">
              <NavLink to="/account">Account</NavLink>
            </li>
          </ul>
        </nav>

        <div className="c2-bar__actions">
          <Link to="/work" className="c5-bar__work">
            Our Work
          </Link>
          <Link to="/project" className="c2-bar__cart" aria-label={`Your project, ${count}`}>
            <Bag />
            <span className="c2-bar__count" aria-hidden="true">
              {items.length}
            </span>
          </Link>
          <Link to="/project" className="c2-btn c2-btn--primary c2-bar__start">
            Start a Project
          </Link>
          <button type="button" className="c2-bar__menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)}>
            <span className="c2-bar__burger" aria-hidden="true" />
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      <div id="mobile-nav" className="c2-mnav" hidden={!open}>
        <nav aria-label="Menu" className="container">
          <ul role="list" className="c2-mnav__main">
            <li>
              <NavLink to="/" end>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/services" end>
                Services
              </NavLink>
              <ul role="list" className="c2-mnav__svc">
                {chapters.map((c) => {
                  const s = getService(c.slug)!
                  return (
                    <li key={c.slug}>
                      <NavLink to={servicePath(c.slug)}>
                        <span className="svc-panel__num">{s.number}</span> {s.name}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </li>
            {NAV.slice(1).map((n) => (
              <li key={n.to}>
                <NavLink to={n.to}>{n.label}</NavLink>
              </li>
            ))}
            <li>
              <NavLink to="/account">Account</NavLink>
            </li>
          </ul>
          <div className="c2-mnav__ctas">
            <Link to="/project" className="c2-btn c2-btn--primary c2-btn--lg">
              Start a Project
            </Link>
            <Link to="/book" className="c2-btn c2-btn--ghost c2-btn--lg">
              Book a consultation
            </Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
