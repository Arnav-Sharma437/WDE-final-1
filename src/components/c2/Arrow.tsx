/** Concept 02 arrow icon (decorative). */
export function Arrow({ left = false }: { left?: boolean }) {
  return (
    <svg className="c2-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={left ? { transform: 'scaleX(-1)' } : undefined}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  )
}
