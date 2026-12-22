/**
 * Concept 02 project cards and the project viewer (a modal dialog with the larger image and its details).
 * Used on /work and in "Selected work" on each service page. Cards are buttons that open the viewer;
 * Escape, the Close button or a click outside closes it, and focus returns to the card.
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { WorkItem } from '../../content/c2/work'
import { getService, servicePath } from '../../content/services'
import { Arrow } from './Arrow'

export function WorkCard({ item, onOpen }: { item: WorkItem; onOpen: (item: WorkItem) => void }) {
  const s = getService(item.service)!
  return (
    <button type="button" className="wcard" onClick={() => onOpen(item)} aria-haspopup="dialog">
      <span className="wcard__img">
        <img src={item.image} width={1600} height={1600} alt="" loading="lazy" decoding="async" style={item.focus ? { objectPosition: item.focus } : undefined} />
      </span>
      <span className="wcard__meta">
        <span className="c2-tag">{item.label}</span>
        <span className="wcard__service">{s.name}</span>
      </span>
      <span className="wcard__title">{item.title}</span>
      <span className="wcard__client">{item.client}</span>
    </button>
  )
}

export function ProjectViewer({ item, onClose }: { item: WorkItem | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (item && !d.open) d.showModal()
    if (!item && d.open) d.close()
  }, [item])
  const s = item ? getService(item.service)! : null
  return (
    <dialog ref={ref} className="viewer" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="viewer-h">
      {item && s && (
        <div className="viewer__inner">
          <img className="viewer__img" src={item.image} width={1600} height={1600} alt={item.alt} />
          <div className="viewer__copy">
            <p className="acc__meta">
              <span className="c2-tag">{item.label}</span> {s.name}
            </p>
            <h2 id="viewer-h" className="viewer__title">
              {item.title}
            </h2>
            <p className="viewer__client">{item.client}</p>
            <p className="viewer__summary">{item.summary}</p>
            {item.label !== 'Studio Exploration' && <p className="viewer__note">A {item.label.toLowerCase()}, shown to illustrate our approach. Not presented as a completed, published commission.</p>}
            <div className="viewer__actions">
              <Link to={servicePath(item.service)} className="c2-btn c2-btn--primary" onClick={onClose}>
                Explore {s.shortName} <Arrow />
              </Link>
              <button type="button" className="c2-btn c2-btn--ghost" onClick={onClose} autoFocus>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}

/** A grid of project cards with its viewer. */
export function WorkGrid({ items, className = '' }: { items: readonly WorkItem[]; className?: string }) {
  const [open, setOpen] = useState<WorkItem | null>(null)
  const last = useRef<HTMLElement | null>(null)
  return (
    <>
      <ul className={`wgrid ${className}`} role="list">
        {items.map((w) => (
          <li key={w.id}>
            <WorkCard
              item={w}
              onOpen={(it) => {
                last.current = document.activeElement as HTMLElement
                setOpen(it)
              }}
            />
          </li>
        ))}
      </ul>
      <ProjectViewer
        item={open}
        onClose={() => {
          setOpen(null)
          last.current?.focus()
        }}
      />
    </>
  )
}
