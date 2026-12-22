/**
 * The WDE logo as an image, at its exact proportions. `tone="light"` (default) is the white master for dark
 * backgrounds; `tone="dark"` is the original black logo for white and light backgrounds. Use this for every logo.
 * `width` is the intended display width in CSS pixels; `sizes` tells the browser which file to pick.
 */
import type { ImgHTMLAttributes } from 'react'
import { LOGO, LOGO_BLACK, logoHeight } from '../../content/logo'

type LogoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'width' | 'height'> & {
  width: number
  sizes: string
  /** Empty when the logo sits inside a link that already names the site. */
  alt: string
  /** "light" = white logo (dark backgrounds), "dark" = black logo (light backgrounds). */
  tone?: 'light' | 'dark'
}

export function Logo({ width, sizes, alt, tone = 'light', decoding = 'async', ...rest }: LogoProps) {
  if (tone === 'dark') {
    return <img {...rest} src={LOGO_BLACK.src} srcSet={LOGO_BLACK.srcSet} sizes={sizes} width={width} height={Math.round(width / LOGO_BLACK.aspect)} alt={alt} decoding={decoding} />
  }
  return <img {...rest} src={LOGO.src} srcSet={LOGO.srcSet} sizes={sizes} width={width} height={logoHeight(width)} alt={alt} decoding={decoding} />
}
