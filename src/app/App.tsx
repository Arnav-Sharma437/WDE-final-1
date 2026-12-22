import type { ReactNode } from 'react'
import { MotionProvider } from '../lib/motion'

/** Providers shared by the browser app and the build-time prerenderer. */
export function App({ children }: { children: ReactNode }) {
  return <MotionProvider>{children}</MotionProvider>
}
