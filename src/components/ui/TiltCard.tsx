import { useState, useRef, type ReactNode, type MouseEvent } from 'react'

export function TiltCard({
  children,
  className = '',
  maxTilt = 8,
  glare = true,
  onClick,
}: {
  children: ReactNode
  className?: string
  maxTilt?: number
  glare?: boolean
  onClick?: () => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<React.CSSProperties>({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
    transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.45s ease',
  })
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 })

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    const rotY = (x - 0.5) * (maxTilt * 2)
    const rotX = (0.5 - y) * (maxTilt * 2)

    setStyle({
      transform: `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.025, 1.025, 1.025)`,
      transition: 'transform 0.08s ease-out, box-shadow 0.2s ease',
      boxShadow: `${-rotY * 1.5}px ${rotX * 1.5 + 20}px 50px rgba(0, 0, 0, 0.75), 0 0 35px rgba(0, 200, 240, 0.2)`,
    })
    setGlarePos({
      x: x * 100,
      y: y * 100,
      opacity: 0.3,
    })
  }

  const handleMouseLeave = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.5s ease',
      boxShadow: '',
    })
    setGlarePos((p) => ({ ...p, opacity: 0 }))
  }

  return (
    <div
      ref={cardRef}
      className={`tilt-card ${className}`}
      style={style}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      {children}
      {glare && (
        <div
          className="tilt-card__glare"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            borderRadius: 'inherit',
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(0, 200, 240, ${glarePos.opacity}) 0%, rgba(255, 255, 255, ${glarePos.opacity * 0.45}) 35%, transparent 70%)`,
            transition: 'opacity 0.25s ease',
            zIndex: 10,
          }}
        />
      )}
    </div>
  )
}
