let cached: boolean | undefined

/**
 * Whether this browser can create a WebGL context. Checked once and cached.
 * The probe context is released immediately so it doesn't count against the browser's context limit.
 */
export function isWebGLAvailable(): boolean {
  if (cached !== undefined) return cached
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    cached = gl !== null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    cached = false
  }
  return cached
}
