/**
 * Motion set-up for the whole app.
 *
 * - LazyMotion keeps the initial bundle small: animation features load in a separate chunk.
 *   `strict` means components must use `m` (import * as m from 'motion/react-m'), not `motion`.
 * - reducedMotion="user" makes every Motion animation respect prefers-reduced-motion:
 *   transforms and layout animations are skipped, opacity still animates.
 * - The default transition uses the design system tokens.
 */
import type { ReactNode } from 'react'
import { LazyMotion, MotionConfig } from 'motion/react'
import { duration, ease, seconds } from '../design-system/tokens'

const loadFeatures = () => import('./motion-features').then((mod) => mod.default)

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: seconds(duration.base), ease: ease.out }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  )
}
