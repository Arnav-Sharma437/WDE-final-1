/**
 * The one place GSAP is configured. Import gsap, ScrollTrigger and useGSAP from here, never from
 * 'gsap' directly, so plugins are always registered and defaults always apply.
 *
 * Only the pages that use it import this module, so GSAP stays out of pages that don't animate.
 */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { duration, gsapEase, media, seconds } from '../design-system/tokens'

gsap.registerPlugin(ScrollTrigger, useGSAP)

gsap.defaults({ ease: gsapEase.out, duration: seconds(duration.moderate) })

// Mobile browsers resize the viewport as the address bar shows/hides. Without this, every
// change would recalculate all scroll positions and make scroll-linked scenes jump.
ScrollTrigger.config({ ignoreMobileResize: true })

/**
 * Conditions for gsap.matchMedia(). Build motion inside `isFull` and a reduced alternative
 * inside `isReduced`; GSAP reverts and rebuilds automatically when the preference changes.
 *
 *   const mm = gsap.matchMedia()
 *   mm.add(motionConditions, ({ conditions }) => { if (conditions?.isReduced) { ... } })
 */
export const motionConditions = {
  isFull: media.fullMotion,
  isReduced: media.reducedMotion,
} as const

export { gsap, ScrollTrigger, useGSAP }
