/**
 * Scroll driver (browser only). One ScrollTrigger drives one master tween over p = 0 … TOTAL screens.
 * Each update computes journeyState(p), the single state that both the DOM type and the canvas read.
 */
import { gsap, ScrollTrigger } from '../lib/gsap'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { SCENES, LOGO_RATIOS, LOGO_WIDTHS } from './data/scenes.ts'
import { FINALE, TOTAL, journeyState, lerp, reducedP, type JourneyState } from './data/journey.ts'
import { lensToVFov } from './data/world.ts'
import { journey } from './store'

type Box = { lx: number; ly: number; lw: number; dx: number; dy: number; ds: number }

export function startDriver(root: HTMLElement): () => void {
  const q = (sel: string) => root.querySelector<HTMLElement>(sel)
  const stage = q('[data-j="stage"]')!
  const logo = q('[data-j="logo"]')!
  const desc = q('[data-j="desc"]')!
  const tagline = q('[data-j="tagline"]')!
  const slotLogo = q('[data-j="slot-logo"]')!
  const scrim = q('[data-j="scrim"]')!
  const scrimTop = q('[data-j="scrim-top"]')!
  const cue = q('[data-j="cue"]')!
  const logoBeam = q('[data-j="logo-beam"]')
  const rail = q('[data-j="rail"]')!
  const disclosure = q('[data-j="disclosure"]')
  const fade = q('[data-j="fade"]')!
  const debug = q('[data-j="debug"]')
  const layers = SCENES.map((_, i) => q(`[data-j-scene="${i}"]`))
  const lines = layers.map((l) => (l ? Array.from(l.querySelectorAll<HTMLElement>('[data-j-line]')) : []))
  const ticks = Array.from(root.querySelectorAll<HTMLElement>('[data-j-tick]'))
  const active = layers.map(() => false)
  const BASE_LOGO = LOGO_WIDTHS.opening
  const BASE_DESC = 18

  // ── Statement sizes: reduced only as far as needed to fit the zone width ──
  const statements = Array.from(root.querySelectorAll<HTMLElement>('.journey__statement'))
  const planSizes = statements.map((el) => el.style.fontSize)
  function fitStatements() {
    statements.forEach((el, i) => {
      el.style.fontSize = planSizes[i]
      const widest = Math.max(...Array.from(el.querySelectorAll<HTMLElement>('.jl__in')).map((l) => l.offsetWidth))
      const avail = el.clientWidth
      if (widest > avail) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * avail) / widest}px`
      const pzh = Math.min(parseFloat(el.style.getPropertyValue('--pzh')), stage.clientHeight < 700 ? 12 : Infinity)
      if (pzh && stage.clientWidth < stage.clientHeight) {
        const lines = el.querySelectorAll('.jl__in').length || 1
        const cap = (stage.clientHeight * pzh) / 100 / (lines * 0.95)
        if (parseFloat(getComputedStyle(el).fontSize) > cap) el.style.fontSize = `${cap}px`
      }
    })
  }

  // ── Lockup geometry (stage coordinates), re-measured on every refresh ──────
  let tag = { x: 0, y: 0 }
  let G = measure()
  function measure(): { open: Box; head: Box; hub: Box } {
    fitStatements()
    const W = stage.clientWidth
    const H = stage.clientHeight
    const sr = stage.getBoundingClientRect()
    const rect = (el: HTMLElement) => {
      const b = el.getBoundingClientRect()
      return { x: b.left - sr.left, y: b.top - sr.top, w: b.width, h: b.height }
    }
    const dW = desc?.offsetWidth || 200
    const ow = Math.min(BASE_LOGO, W - 32)
    const lh = ow / LOGO_RATIOS.aspect
    const open = { lx: W / 2 - ow / 2, ly: H * 0.44 - lh / 2, lw: ow, dx: -9999, dy: -9999, ds: 0 }
    tag = { x: W / 2 - tagline.offsetWidth / 2, y: open.ly + lh + 24 }
    const sl = rect(slotLogo)
    const head = { lx: sl.x, ly: sl.y, lw: sl.w, dx: -9999, dy: -9999, ds: 0 }
    const pxPerM = H / 2 / (5.4 * Math.tan(lensToVFov(35) / 2))
    const hw = Math.min(LOGO_WIDTHS.finale, 0.8 * pxPerM * 1.65)
    const hh = hw / LOGO_RATIOS.aspect
    const ds = 14 / BASE_DESC
    const hub = { lx: W / 2 - hw / 2, ly: H / 2 - hh / 2 - 10, lw: hw, dx: W / 2 - (dW * ds) / 2, dy: H / 2 + hh / 2 + 4, ds }
    return { open, head, hub }
  }

  // ── DOM writes ──────────────────────────────────────────────────────────────
  function write(s: JourneyState) {
    const t = s.type
    const mix = (k: keyof Box) => lerp(lerp(G.open[k], G.head[k], t.toHeader), G.hub[k], t.toHub)
    logo.style.transform = `translate3d(${mix('lx')}px, ${mix('ly')}px, 0) scale(${mix('lw') / BASE_LOGO})`
    if (desc) {
      desc.style.display = 'none'
      desc.style.opacity = '0'
      desc.style.visibility = 'hidden'
    }
    tagline.style.transform = `translate3d(${tag.x}px, ${tag.y}px, 0)`
    tagline.style.opacity = String(1 - Math.min(1, t.toHeader / 0.35))
    scrim.style.opacity = String(t.toHeader * (1 - t.toHub))
    scrimTop.style.opacity = String(t.vis[FINALE])
    cue.style.opacity = String(t.scrollCue)
    cue.style.visibility = t.scrollCue > 0.001 ? 'visible' : 'hidden'
    if (logoBeam) {
      logoBeam.style.opacity = String(t.logoBeam)
      logoBeam.style.visibility = t.logoBeam > 0.001 ? 'visible' : 'hidden'
    }
    rail.style.opacity = String(t.ui)
    if (disclosure) disclosure.style.opacity = String(t.disclosure)

    layers.forEach((layer, i) => {
      if (!layer) return
      const v = t.vis[i]
      const visible = v > 0.001
      layer.style.opacity = String(v)
      layer.style.visibility = visible ? 'visible' : 'hidden'
      if (visible || active[i]) {
        lines[i].forEach((el, j) => (el.style.transform = `translate3d(0, ${(1 - (t.lines[i][j] ?? 0)) * 112}%, 0)`))
      }
      const on = v > 0.5
      if (on !== active[i]) {
        active[i] = on
        layer.inert = !on
        if (on) layer.removeAttribute('aria-hidden')
        else layer.setAttribute('aria-hidden', 'true')
      }
    })
    const current = s.scene >= 1 && s.scene < FINALE ? s.scene : -1
    ticks.forEach((b) => {
      if (Number(b.dataset.jTick) === current) b.setAttribute('aria-current', 'step')
      else b.removeAttribute('aria-current')
    })
  }

  // ── Lenis Smooth Scrolling ──────────────────────────────────────────────────
  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    syncTouch: false,
    wheelMultiplier: 1.0,
    touchMultiplier: 1.2,
  })
  lenis.on('scroll', ScrollTrigger.update)

  journey.stopScroll = () => lenis.stop()
  journey.startScroll = () => lenis.start()
  journey.locked = false

  const lenisTicker = (time: number) => {
    lenis.raf(time * 1000)
  }
  gsap.ticker.add(lenisTicker)
  gsap.ticker.lagSmoothing(0)

  // ── Scroll → state ──────────────────────────────────────────────────────────
  const proxy = { p: 0 }
  let lastRaw = -1
  function apply(force = false) {
    const raw = proxy.p
    if (!force && Math.abs(raw - lastRaw) < 0.0001) return
    lastRaw = raw
    const st = journeyState(journey.reduced ? reducedP(raw) : raw)
    if (debug) debug.textContent = `p ${raw.toFixed(3)} / ${TOTAL.toFixed(1)} · scene ${SCENES[st.scene].id} · frames ${journey.frames}`
    const cut = journey.reduced && !force && st.p !== journey.state.p
    journey.state = st
    write(st)
    if (cut) fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' })
    journey.invalidate?.()
  }

  const tween = gsap.to(proxy, { p: TOTAL, ease: 'none', paused: true, onUpdate: () => apply() })
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    animation: tween,
    onRefresh: () => {
      G = measure()
      apply(true)
    },
  })
  tween.progress(trigger.progress)
  root.dataset.driven = ''
  G = measure()
  apply(true)
  journey.refresh = () => apply(true)
  void document.fonts?.ready.then(() => ScrollTrigger.refresh())

  const api = {
    journey,
    lenis,
    go: (p: number) => lenis.scrollTo(trigger.start + (p / TOTAL) * (trigger.end - trigger.start), { immediate: true }),
    settled: () => Math.abs(tween.progress() - trigger.progress) < 1e-6,
  }
  ;(window as unknown as { __wde?: typeof api }).__wde = api
  let ticker: number | undefined
  if (debug) ticker = window.setInterval(() => apply(), 250)

  const onCueClick = () => {
    lenis.scrollTo(trigger.start + (1.25 / TOTAL) * (trigger.end - trigger.start), { duration: 1.4 })
  }
  cue?.addEventListener('click', onCueClick)

  return () => {
    cue?.removeEventListener('click', onCueClick)
    journey.stopScroll = null
    journey.startScroll = null
    gsap.ticker.remove(lenisTicker)
    lenis.destroy()
    trigger.kill()
    tween.kill()
    journey.refresh = null
    if (ticker) window.clearInterval(ticker)
    delete root.dataset.driven
  }
}
