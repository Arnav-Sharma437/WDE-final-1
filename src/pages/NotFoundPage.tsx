import { Link, useLocation } from 'react-router'
import { PageMeta } from '../components/seo/PageMeta'

export default function NotFoundPage() {
  const { pathname } = useLocation()
  return (
    <div className="page-stub container">
      <PageMeta title="Page not found" description="This page doesn't exist." path={pathname} noindex />
      <h1 className="type-section-headline">Page not found</h1>
      <p className="type-body">The page you were looking for doesn't exist or has moved.</p>
      <p className="type-body">
        <Link to="/">Go to the homepage</Link>
      </p>
    </div>
  )
}
