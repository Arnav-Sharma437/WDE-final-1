/**
 * Loads the journey's artwork textures (src/experience/data/assets.ts) for the 3D stage.
 *
 * - Each texture loads once and is shared; until it arrives, the scene keeps its placeholder, so a
 *   missing or slow file never breaks a scene.
 * - Loading changes nothing in the journey state, so holds stay still and scrolling up replays
 *   exactly. When a texture arrives, the canvas draws one frame (it renders on demand).
 * - sRGB, mipmapped, with anisotropic filtering for surfaces seen at a slant (flat paper, screens).
 */
import { useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { SRGBColorSpace, TextureLoader, type Texture } from 'three'
import { artwork } from '../data/assets.ts'

const cache = new Map<string, Promise<Texture>>()
const loader = new TextureLoader()

function load(id: string, anisotropy: number): Promise<Texture> | null {
  const a = artwork(id)
  if (!a || !a.approved) return null
  let p = cache.get(id)
  if (!p) {
    p = loader.loadAsync(`/${a.out}`).then((t) => {
      t.colorSpace = SRGBColorSpace
      t.anisotropy = anisotropy
      t.needsUpdate = true
      return t
    })
    cache.set(id, p)
  }
  return p
}

/** The texture for an artwork id, or null while it loads (or if the id is null / unapproved). */
export function useArtwork(id: string | null): Texture | null {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const [tex, setTex] = useState<Texture | null>(null)
  useEffect(() => {
    if (!id) return
    let alive = true
    load(id, Math.min(8, gl.capabilities.getMaxAnisotropy()))
      ?.then((t) => {
        if (alive) setTex(t)
      })
      .catch(() => {
        // Keep the placeholder; the build gate (check:assets) is where missing files are caught.
      })
    return () => {
      alive = false
    }
  }, [id, gl])
  // Draw one frame once the texture is in the scene (after React has committed it).
  useEffect(() => {
    if (tex) invalidate()
  }, [tex, invalidate])
  return tex
}

/** One half of a spread texture (left = 0, right = 1), sharing the same image on the GPU. */
export function half(t: Texture, side: 0 | 1): Texture {
  const h = t.clone()
  h.repeat.set(0.5, 1)
  h.offset.set(side * 0.5, 0)
  h.needsUpdate = true
  return h
}
