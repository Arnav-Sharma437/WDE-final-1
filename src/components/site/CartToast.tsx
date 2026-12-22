/**
 * Non-blocking confirmation after items are added to the cart: a small notice in the corner with a link to the
 * cart. It never covers the page, closes by itself after a few seconds and can be dismissed.
 */
import { useEffect } from 'react'
import { Link } from 'react-router'
import { useProject } from '../../project/ProjectContext'

export function CartToast() {
  const { notice, dismiss, items } = useProject()
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(dismiss, 6000)
    return () => clearTimeout(t)
  }, [notice, dismiss])
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {notice && (
        <div className="toast" key={notice.at}>
          <p>
            <strong>{notice.text}.</strong> {items.length} item{items.length === 1 ? '' : 's'} in your project.
          </p>
          <div className="btn-row">
            <Link to="/project" className="btn btn--small" onClick={dismiss}>
              View project
            </Link>
            <button type="button" className="remove" onClick={dismiss}>
              Continue browsing
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
