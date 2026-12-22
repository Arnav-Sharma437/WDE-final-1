/**
 * The one mutable bridge between scroll and render. The driver (driver.ts) writes the current
 * journey state here and asks the canvas for a frame only when the state actually changed, so
 * nothing renders during a Hold, off-screen or in a hidden tab (the canvas is frameloop="demand").
 * Components read `journey.state` inside useFrame; they never keep their own animation clocks.
 */
import { journeyState, signature, type JourneyState } from './data/journey.ts'

const initial = journeyState(0)

export const journey = {
  state: initial as JourneyState,
  sig: signature(initial),
  /** Frames actually rendered (exposed for checks and the ?debug overlay). */
  frames: 0,
  /** Reduced motion: from the OS preference or the page's own toggle. */
  reduced: false,
  /** Set by the canvas: request one frame. */
  invalidate: null as null | (() => void),
  /** Set by the driver: recompute from the current scroll position (e.g. after a toggle). */
  refresh: null as null | (() => void),
  /** Scroll locked during intro video playback */
  locked: true,
  /** Methods set by driver to pause/resume Lenis smooth scrolling */
  stopScroll: null as null | (() => void),
  startScroll: null as null | (() => void),
}
