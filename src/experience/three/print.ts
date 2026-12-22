/**
 * Printed surfaces drawn at runtime: the brand gradient, small type and generated maps (normal map
 * of a blind deboss, soft contact shadows). Only the approved palette and the brand faces (with the
 * documented stand-ins, src/styles/fonts.css) are used; logo artwork is never drawn here except as
 * the mask of a deboss, from the original master, scaled uniformly.
 *
 * Text waits for the web fonts: each texture is drawn once, then redrawn when the fonts are ready,
 * and the canvas renders one more frame. Nothing here touches the journey state, so holds stay still.
 */
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { CanvasTexture, NoColorSpace, SRGBColorSpace, type Texture } from 'three'
import { palette } from '../../design-system/tokens'

/** Pixels per millimetre for printed panels. */
export const PX_MM = 6.4

/** Brand faces as loaded by src/styles/fonts.css (stand-ins for Aderet MF and SiriusW01 Caps). */
export const FACE = {
  display: '"Cormorant Garamond Variable", "Cormorant Garamond", Georgia, serif',
  caps: '"Cormorant SC", "Cormorant Garamond Variable", Georgia, serif',
  body: '"Manrope Variable", "Manrope", system-ui, sans-serif',
} as const

const FONTS_READY: Promise<unknown> =
  typeof document !== 'undefined' && document.fonts
    ? Promise.all([
        document.fonts.load(`500 48px ${FACE.display}`),
        document.fonts.load(`500 48px ${FACE.caps}`),
        document.fonts.load(`400 48px ${FACE.body}`),
      ]).catch(() => undefined)
    : Promise.resolve()

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

/**
 * A canvas texture of w × h millimetres, drawn by `draw` (in pixels), redrawn once the fonts are in.
 * `rotation` turns the print on its panel (radians, about the centre); `data` marks a non-colour map.
 */
export function usePrint(key: string, wMm: number, hMm: number, draw: Draw, opts: { rotation?: number; data?: boolean } = {}): Texture {
  const invalidate = useThree((s) => s.invalidate)
  const gl = useThree((s) => s.gl)
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = Math.round(wMm * PX_MM)
    c.height = Math.round(hMm * PX_MM)
    const t = new CanvasTexture(c)
    t.colorSpace = opts.data ? NoColorSpace : SRGBColorSpace
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    if (opts.rotation) {
      t.center.set(0.5, 0.5)
      t.rotation = opts.rotation
    }
    const ctx = c.getContext('2d')!
    draw(ctx, c.width, c.height)
    t.needsUpdate = true
    return t
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => {
    let live = true
    FONTS_READY.then(() => {
      if (!live) return
      const c = tex.image as HTMLCanvasElement
      const ctx = c.getContext('2d')!
      ctx.clearRect(0, 0, c.width, c.height)
      draw(ctx, c.width, c.height)
      tex.needsUpdate = true
      invalidate()
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex])
  return tex
}

/**
 * The approved gradient (Deep Navy → Sapphire → Electric → Cyan) as the brand book's curved
 * gradient: light rising from one corner. (fx, fy) is the light's corner in 0…1 of the area.
 */
export function brandGradient(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fx = 1, fy = 0) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.translate(x + fx * w, y + fy * h)
  ctx.scale(1.4 * w, 1.2 * h)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, palette.cyanAccent)
  g.addColorStop(0.24, palette.electricBlue)
  g.addColorStop(0.52, palette.sapphireBlue)
  g.addColorStop(0.84, palette.deepNavy)
  g.addColorStop(1, palette.deepNavy)
  ctx.fillStyle = g
  ctx.fillRect(-2, -2, 4, 4)
  ctx.restore()
}

/** Set a font in millimetres of cap-ish size (px = mm × PX_MM), with tracking in em. */
export function font(ctx: CanvasRenderingContext2D, face: string, sizeMm: number, weight = 500, trackEm = 0) {
  const px = sizeMm * PX_MM
  ctx.font = `${weight} ${px}px ${face}`
  ;(ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${trackEm * px}px`
  return px
}

/**
 * Normal map of a blind deboss: the mask's alpha becomes depth (recessed), softened by `blurPx`, then
 * turned into tangent-space normals. The mask (the original mark) is placed at (cx, cy) in pixels,
 * `hPx` tall, scaled uniformly.
 */
export function debossNormals(img: CanvasImageSource & { width: number; height: number }, wPx: number, hPx: number, cx: number, cy: number, markH: number, blurPx = 2, strength = 3) {
  const c = document.createElement('canvas')
  c.width = wPx
  c.height = hPx
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  const mw = (markH * img.width) / img.height
  ctx.filter = `blur(${blurPx}px)`
  ctx.drawImage(img, cx - mw / 2, cy - markH / 2, mw, markH)
  ctx.filter = 'none'
  const src = ctx.getImageData(0, 0, wPx, hPx).data
  const out = ctx.createImageData(wPx, hPx)
  const d = out.data
  const h = (x: number, y: number) => -src[(Math.min(hPx - 1, Math.max(0, y)) * wPx + Math.min(wPx - 1, Math.max(0, x))) * 4 + 3] / 255
  for (let y = 0; y < hPx; y++) {
    for (let x = 0; x < wPx; x++) {
      const i = (y * wPx + x) * 4
      // u grows to the right; v grows upward (rows grow downward).
      const du = (h(x + 1, y) - h(x - 1, y)) * strength
      const dv = (h(x, y - 1) - h(x, y + 1)) * strength
      const l = Math.hypot(du, dv, 1)
      d[i] = ((-du / l) * 0.5 + 0.5) * 255
      d[i + 1] = ((-dv / l) * 0.5 + 0.5) * 255
      d[i + 2] = ((1 / l) * 0.5 + 0.5) * 255
      d[i + 3] = 255
    }
  }
  ctx.putImageData(out, 0, 0)
  const t = new CanvasTexture(c)
  t.colorSpace = NoColorSpace
  t.needsUpdate = true
  return t
}

/** A soft rectangular contact shadow (alpha only): a rectangle inset by `insetPx`, blurred by `blurPx`. */
export function shadowRect(ctx: CanvasRenderingContext2D, w: number, h: number, insetPx: number, blurPx: number, alpha = 0.85) {
  ctx.clearRect(0, 0, w, h)
  ctx.filter = `blur(${blurPx}px)`
  ctx.fillStyle = `rgba(0,0,0,${alpha})`
  ctx.fillRect(insetPx, insetPx, w - 2 * insetPx, h - 2 * insetPx)
  ctx.filter = 'none'
}
