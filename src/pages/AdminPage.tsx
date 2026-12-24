import { AdminCMS } from '../components/admin/AdminCMS'
import { PageMeta } from '../components/seo/PageMeta'

export default function AdminPage() {
  return (
    <>
      <PageMeta title="Admin CMS | Studio We Do Effects" description="Studio We Do Effects Admin CMS" path="/admin" />
      <AdminCMS />
    </>
  )
}
