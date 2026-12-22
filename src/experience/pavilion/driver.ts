/**
 * Scroll driver for the Pavilion (browser only). Lenis smooths the native scroll; one ScrollTrigger maps the
 * section's scroll range onto p = 0 … TOTAL. Every update computes the frame (camera, light, exhibits) and the
 * overlay (panel, rail, cue) from p alone, so scrolling up reverses everything and stopping holds the scene.
 */
import { gsap, ScrollTrigger } from '../../lib/gsap'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { SEGMENTS, SEG_START, TOTAL, holdP, overlayAt, reducedP, type Build } from './timeline'
import { frameAt } from './path'
import { pav } from './store'

export function startPavilion(root: HTMLElement, opts: { reduced: () => boolean }): () => void {
  const stage = root.querySelector<HTMLElement>('[data-pv="stage"]')!
  const cue = root.querySelector<HTMLElement>('[data-pv="cue"]')
  const fade = root.querySelector<HTMLElement>('[data-pv="fade"]')
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-pv-panel]'))
  const ticks = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pv-tick]'))
  const shown = panels.map(() => false)

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, wheelMultiplier: 1.0, touchMultiplier: 1.2 })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)

  const proxy = { p: 0 }
  let last = -1
  let lastPortrait = !pav.portrait
  function apply(force = false) {
    const portrait = stage.clientWidth < stage.clientHeight
    const raw = proxy.p
    if (!force && Math.abs(raw - last) < 1e-5 && portrait === lastPortrait) return
    const reduced = opts.reduced()
    const p = reduced ? reducedP(raw) : raw
    const jumped = reduced && !force && p !== pav.p
    last = raw
    lastPortrait = portrait
    pav.p = p
    pav.portrait = portrait
    const o = overlayAt(p)
    panels.forEach((el, i) => {
      const v = o.panel === i ? o.panelVis : 0
      el.style.opacity = String(v)
      el.style.visibility = v > 0.001 ? 'visible' : 'hidden'
      const on = v > 0.5
      if (on !== shown[i]) {
        shown[i] = on
        el.inert = !on
        if (on) el.removeAttribute('aria-hidden')
        else el.setAttribute('aria-hidden', 'true')
      }
    })
    ticks.forEach((b, i) => (i === o.active ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')))
    if (cue) {
      cue.style.opacity = String(o.cue)
      cue.style.visibility = o.cue > 0.001 ? 'visible' : 'hidden'
    }
    if (jumped && fade) fade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' })
    pav.set(frameAt(p, portrait))
  }

  const tween = gsap.to(proxy, { p: TOTAL, ease: 'none', paused: true, onUpdate: () => apply() })
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    animation: tween,
    onRefresh: () => apply(true),
  })
  tween.progress(trigger.progress)
  apply(true)
  root.dataset.driven = ''

  const scrollToP = (p: number, immediate = false) =>
    lenis.scrollTo(trigger.start + (p / TOTAL) * (trigger.end - trigger.start), immediate || opts.reduced() ? { immediate: true } : { duration: 1.6 })
  const onTick = (e: Event) => scrollToP(holdP(Number((e.currentTarget as HTMLElement).dataset.pvTick)))
  ticks.forEach((b) => b.addEventListener('click', onTick))
  const onCue = () => scrollToP(holdP(0))
  cue?.addEventListener('click', onCue)
  const onResize = () => apply(true)
  window.addEventListener('resize', onResize)
  void document.fonts?.ready.then(() => ScrollTrigger.refresh())

  // test hook (used by the automated checks): jump to p, and know when the smoothing has caught up
  ;(window as unknown as { __pv?: unknown }).__pv = {
    TOTAL,
    holdP,
    build: (kind: Build) => {
      const i = SEGMENTS.findIndex((s) => s.build === kind)
      return [SEG_START[i], SEG_START[i] + SEGMENTS[i].len]
    },
    go: (p: number) => scrollToP(p, true),
    settled: () => Math.abs(tween.progress() - trigger.progress) < 1e-6,
    p: () => pav.p,
  }

  return () => {
    ticks.forEach((b) => b.removeEventListener('click', onTick))
    cue?.removeEventListener('click', onCue)
    window.removeEventListener('resize', onResize)
    gsap.ticker.remove(tick)
    lenis.destroy()
    trigger.kill()
    tween.kill()
    delete root.dataset.driven
  }
}
