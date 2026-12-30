/**
 * Isolated WDE Admin CMS UI connected directly to /api/admin/* endpoints.
 * Uses existing HttpOnly session cookies and the required X-WDE: 1 header via src/lib/api.ts.
 * Zero mock data, zero automatic price approval, zero modifications to public pages.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { api, ApiFailure } from '../../lib/api'
import { useSite } from '../../project/SiteContext'
import './admin-cms.css'

type Section =
  | 'dashboard'
  | 'services'
  | 'categories'
  | 'pricing'
  | 'orders'
  | 'bookings'
  | 'enquiries'
  | 'media'
  | 'customers'
  | 'payments'
  | 'content'
  | 'settings'

type DashboardData = {
  services: { total: number; published: number; draft: number; archived: number }
  customers: number
  orders: { total: number; paid: number; pending: number; revenueMinor: number }
  payments: { status: string; count: number; totalMinor: number }[]
  recentOrders: { id: string; ref: string; status: string; payment_status: string; currency: string; total_minor: number; created_at: string; customer_email: string; customer_name: string }[]
}

type CategoryRow = { id: string; slug: string; name: string; description: string; parent_service_slug: string | null; sort_order: number; is_active: boolean }
type PriceRow = { id: string; field_id: string; currency: string; amount_minor: number | null; sale_amount_minor: number | null; discount_label: string | null; approved: boolean }
type ImageRow = { id: string; url: string; alt_text: string; is_primary: boolean }
type ServiceRow = {
  id: string; slug: string; code: string | null; name: string; description: string; strapline: string | null
  category_id: string | null; category_name: string | null; service_type: string; parent_id: string | null; status: string
  is_visible: boolean; is_available: boolean; sort_order: number
  seo_title: string | null; seo_description: string | null; seo_slug: string | null
  images: ImageRow[]; prices: PriceRow[]
}
type EnquiryRow = { id: string; ref: string; name: string; email: string; phone: string; company: string; service_interest: string; message: string; status: string; admin_notes: string; source?: string; created_at: string }
type SectionImageRow = { id: string; section_key: string; section_label: string; title: string; image_url: string; alt_text: string; sort_order: number; is_active: boolean }
type AvailabilityConfig = { published: boolean; timeZone: string; workingDays: number[]; slots: string[]; minNoticeDays: number; horizonDays: number; blackoutDates: string[]; blockedSlots: { date: string; time: string }[]; holdMinutes: number }
type BookingProjectRow = { ref: string; status: string; customer: string; bookingStatus: string | null; date: string | null; time: string | null; paymentStatus: string | null }
type OrderRow = { id: string; ref: string; status: string; payment_status: string; currency: string; total_minor: number; created_at: string; customer_email: string; customer_name: string; items: { id: string; service_name: string; quantity: number; months: number; line_amount_minor: number }[] }
type CustomerRow = { id: string; email: string; name: string; phone: string; company: string; role: string; order_count: number; total_spent_minor: string; created_at: string }
type PaymentRow = { id: string; project_id: string | null; purpose: string; amount_minor: number; currency: string; status: string; provider: string; stripe_checkout_session_id: string | null; stripe_payment_intent_id: string | null; created_at: string }
type ContentRow = { id: string; key: string; section: string; title: string; body: string; status: 'draft' | 'published'; updated_at: string }
type StoreSettings = { store_name: string; currency: string; tax_enabled: boolean; tax_label: string; tax_percent: string | number | null; tax_inclusive: boolean; support_email: string; support_phone: string; checkout_enabled: boolean }

const NAV: { id: Section; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'services', label: 'Services (Main & Sub)' },
  { id: 'categories', label: 'Categories' },
  { id: 'pricing', label: 'Pricing Management' },
  { id: 'orders', label: 'Orders' },
  { id: 'bookings', label: 'Bookings & Slots' },
  { id: 'enquiries', label: 'Enquiries' },
  { id: 'media', label: 'Homepage Media' },
  { id: 'customers', label: 'Customers' },
  { id: 'payments', label: 'Payments' },
  { id: 'content', label: 'Website Content / SEO' },
  { id: 'settings', label: 'Store Settings' },
]

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read file.'))
    reader.readAsDataURL(file)
  })

const gbp = (minor: number | null | undefined, currency = 'GBP') =>
  minor === null || minor === undefined ? 'Unset' : `${currency} ${(Number(minor) / 100).toFixed(2)}`

const toMajor = (minor: number | null | undefined) => (minor === null || minor === undefined ? '' : String(Number(minor) / 100))
const toMinor = (major: string) => (major.trim() === '' || Number.isNaN(Number(major)) ? null : Math.round(Number(major) * 100))

export function AdminCMS() {
  const site = useSite()
  const [section, setSection] = useState<Section>('dashboard')
  const [navOpen, setNavOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [services, setServices] = useState<ServiceRow[]>([])
  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [availability, setAvailability] = useState<AvailabilityConfig | null>(null)
  const [bookingsList, setBookingsList] = useState<BookingProjectRow[]>([])
  const [slotsText, setSlotsText] = useState('')
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>([])
  const [sectionImages, setSectionImages] = useState<SectionImageRow[]>([])
  const [expandedMain, setExpandedMain] = useState<Record<string, boolean>>({})
  const [editingMedia, setEditingMedia] = useState<Partial<SectionImageRow> | null>(null)
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [content, setContent] = useState<ContentRow[]>([])
  const [settings, setSettings] = useState<StoreSettings | null>(null)

  // Filters & editors
  const [svcSearch, setSvcSearch] = useState('')
  const [svcCatFilter, setSvcCatFilter] = useState('')
  const [svcStatusFilter, setSvcStatusFilter] = useState('')
  const [custSearch, setCustSearch] = useState('')
  const [editingSvc, setEditingSvc] = useState<Partial<ServiceRow> | null>(null)
  const [editingCat, setEditingCat] = useState<Partial<CategoryRow> | null>(null)
  const [editingContent, setEditingContent] = useState<Partial<ContentRow> | null>(null)
  const [priceDraft, setPriceDraft] = useState<Record<string, { amount: string; sale: string; approved: boolean }>>({})
  const [newImgUrl, setNewImgUrl] = useState('')
  const [newImgAlt, setNewImgAlt] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [loginError, setLoginError] = useState('')

  const flash = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text })
    if (kind === 'ok') setTimeout(() => setNotice(null), 4000)
  }

  const loadSection = useCallback(async (target: Section) => {
    if (!site.user?.admin) return
    setLoading(true)
    setNotice(null)
    try {
      if (target === 'dashboard') {
        const d = await api<DashboardData>('/api/admin/dashboard')
        setDashboard(d)
      } else if (target === 'services' || target === 'pricing') {
        const [s, c] = await Promise.all([
          api<{ services: ServiceRow[] }>('/api/admin/services'),
          api<{ categories: CategoryRow[] }>('/api/admin/categories'),
        ])
        setServices(s.services)
        setCategories(c.categories)
      } else if (target === 'categories') {
        const c = await api<{ categories: CategoryRow[] }>('/api/admin/categories')
        setCategories(c.categories)
      } else if (target === 'orders') {
        const o = await api<{ orders: OrderRow[] }>('/api/admin/orders')
        setOrders(o.orders)
      } else if (target === 'bookings') {
        const [st, pr, eq] = await Promise.all([
          api<{ availability: AvailabilityConfig }>('/api/admin/settings'),
          api<{ projects: BookingProjectRow[] }>('/api/admin/projects'),
          api<{ enquiries: EnquiryRow[] }>('/api/admin/enquiries'),
        ])
        setAvailability(st.availability)
        setSlotsText((st.availability.slots ?? []).join(', '))
        setBookingsList(pr.projects)
        setEnquiries(eq.enquiries)
      } else if (target === 'enquiries') {
        const eq = await api<{ enquiries: EnquiryRow[] }>('/api/admin/enquiries')
        setEnquiries(eq.enquiries)
      } else if (target === 'media') {
        const m = await api<{ images: SectionImageRow[] }>('/api/admin/section-images')
        setSectionImages(m.images)
      } else if (target === 'customers') {
        const c = await api<{ customers: CustomerRow[] }>('/api/admin/customers')
        setCustomers(c.customers)
      } else if (target === 'payments') {
        const p = await api<{ payments: PaymentRow[] }>('/api/admin/payments')
        setPayments(p.payments)
      } else if (target === 'content') {
        const c = await api<{ content: ContentRow[] }>('/api/admin/content')
        setContent(c.content)
      } else if (target === 'settings') {
        const s = await api<{ settings: StoreSettings }>('/api/admin/store-settings')
        setSettings(s.settings)
      }
    } catch (e) {
      flash('err', (e as ApiFailure).message || 'Failed to load data.')
    } finally {
      setLoading(false)
    }
  }, [site.user?.admin])

  useEffect(() => {
    if (site.user?.admin) void loadSection(section)
  }, [section, site.user?.admin, loadSection])

  const filteredServices = useMemo(() => {
    const q = svcSearch.trim().toLowerCase()
    return services.filter((s) => {
      if (svcCatFilter && s.category_id !== svcCatFilter) return false
      if (svcStatusFilter && s.status !== svcStatusFilter) return false
      if (q && !s.name.toLowerCase().includes(q) && !s.slug.toLowerCase().includes(q)) return false
      return true
    })
  }, [services, svcSearch, svcCatFilter, svcStatusFilter])

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase()
    return q ? customers.filter((c) => c.email.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : customers
  }, [customers, custSearch])

  const handleLogout = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
      await site.refresh()
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setLoginBusy(true)
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: { email: loginEmail.trim(), password: loginPassword },
      })
      setLoginPassword('')
      await site.refresh()
    } catch (err) {
      setLoginError((err as ApiFailure).message || 'Invalid email or password.')
    } finally {
      setLoginBusy(false)
    }
  }

  // ── Auth gates ──────────────────────────────────────────────────────────────────────────────────────
  if (!site.user) {
    return (
      <div className="wde-cms-auth-wrap">
        <div className="wde-cms-auth-card">
          <h1 style={{ margin: '0 0 6px', fontSize: 22, color: '#07152e' }}>WDE Admin CMS</h1>
          <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#475569' }}>
            Sign in with your authorized studio administrator account. Admin access is provisioned server-side only.
          </p>
          {loginError && (
            <div className="wde-cms-banner is-err" role="alert">{loginError}</div>
          )}
          <form onSubmit={handleAdminLogin}>
            <div className="wde-cms-field" style={{ marginBottom: 12 }}>
              <label htmlFor="wde-admin-email">Email</label>
              <input
                id="wde-admin-email"
                type="email"
                autoComplete="username"
                required
                className="wde-cms-input"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@wedoeffects.co.uk"
              />
            </div>
            <div className="wde-cms-field" style={{ marginBottom: 18 }}>
              <label htmlFor="wde-admin-password">Password</label>
              <input
                id="wde-admin-password"
                type="password"
                autoComplete="current-password"
                required
                className="wde-cms-input"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="wde-cms-btn" style={{ width: '100%', padding: '10px 14px' }} disabled={loginBusy}>
              {loginBusy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  if (!site.user.admin) {
    return (
      <div className="wde-cms-auth-wrap">
        <div className="wde-cms-auth-card">
          <h1 style={{ margin: '0 0 8px', fontSize: 22, color: '#991b1b' }}>Access Denied (403)</h1>
          <p style={{ margin: '0 0 18px', fontSize: 14, color: '#475569' }}>
            Signed in as <strong>{site.user.email}</strong>. This area requires an authorized administrator role.
          </p>
          <div className="wde-cms-actions">
            <Link className="wde-cms-btn is-ghost" to="/">Return to site</Link>
            <button className="wde-cms-btn is-danger" onClick={handleLogout}>Sign out</button>
          </div>
        </div>
      </div>
    )
  }

  // ── Mutations ───────────────────────────────────────────────────────────────────────────────────────
  const saveService = async () => {
    if (!editingSvc) return
    try {
      const payload = {
        slug: editingSvc.slug,
        name: editingSvc.name,
        description: editingSvc.description ?? '',
        categoryId: editingSvc.category_id || null,
        serviceType: editingSvc.service_type || 'offering',
        status: editingSvc.status || 'draft',
        isVisible: editingSvc.is_visible ?? true,
        isAvailable: editingSvc.is_available ?? true,
        seoTitle: editingSvc.seo_title || null,
        seoDescription: editingSvc.seo_description || null,
        seoSlug: editingSvc.seo_slug || null,
      }
      if (editingSvc.id) {
        await api(`/api/admin/services/${editingSvc.id}`, { method: 'PUT', body: payload })
        flash('ok', 'Service updated.')
      } else {
        await api('/api/admin/services', { method: 'POST', body: payload })
        flash('ok', 'Service created.')
      }
      setEditingSvc(null)
      await loadSection('services')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const archiveService = async (svc: ServiceRow) => {
    if (!window.confirm(`Archive "${svc.name}"? It will be hidden from customers.`)) return
    try {
      await api(`/api/admin/services/${svc.id}`, { method: 'DELETE' })
      flash('ok', 'Service archived.')
      await loadSection('services')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const addImage = async (serviceId: string) => {
    if (!newImgUrl.trim()) return
    try {
      await api(`/api/admin/services/${serviceId}/images`, { method: 'POST', body: { url: newImgUrl.trim(), altText: newImgAlt.trim() } })
      setNewImgUrl('')
      setNewImgAlt('')
      flash('ok', 'Image added.')
      await loadSection('services')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const saveCategory = async () => {
    if (!editingCat) return
    try {
      const payload = {
        slug: editingCat.slug,
        name: editingCat.name,
        description: editingCat.description ?? '',
        sortOrder: Number(editingCat.sort_order ?? 0),
        isActive: editingCat.is_active ?? true,
      }
      if (editingCat.id) {
        await api(`/api/admin/categories/${editingCat.id}`, { method: 'PUT', body: payload })
        flash('ok', 'Category updated.')
      } else {
        await api('/api/admin/categories', { method: 'POST', body: payload })
        flash('ok', 'Category created.')
      }
      setEditingCat(null)
      await loadSection('categories')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const deleteCategory = async (cat: CategoryRow) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return
    try {
      await api(`/api/admin/categories/${cat.id}`, { method: 'DELETE' })
      flash('ok', 'Category deleted.')
      await loadSection('categories')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const savePrice = async (svc: ServiceRow, price: PriceRow) => {
    const key = price.id
    const draft = priceDraft[key] ?? { amount: toMajor(price.amount_minor), sale: toMajor(price.sale_amount_minor), approved: price.approved }
    const amountMinor = toMinor(draft.amount)
    const saleAmountMinor = toMinor(draft.sale)
    if (draft.approved && amountMinor === null) {
      flash('err', 'Cannot approve a price without entering an amount.')
      return
    }
    try {
      await api(`/api/admin/services/${svc.id}/price`, {
        method: 'PUT',
        body: {
          fieldId: price.field_id,
          currency: price.currency || 'GBP',
          amountMinor,
          saleAmountMinor,
          approved: Boolean(draft.approved && amountMinor !== null),
        },
      })
      flash('ok', `Saved price for ${svc.name} (${draft.approved && amountMinor !== null ? 'approved' : 'unapproved'}).`)
      await loadSection('pricing')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const updateOrderStatus = async (ref: string, status: string) => {
    try {
      await api(`/api/admin/orders/${ref}/status`, { method: 'POST', body: { status } })
      flash('ok', `Order ${ref} updated to ${status}.`)
      await loadSection('orders')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const updateEnquiryStatus = async (id: string, status: string) => {
    try {
      await api(`/api/admin/enquiries/${id}/status`, { method: 'POST', body: { status } })
      flash('ok', `Updated to ${status}.`)
      await loadSection(section === 'bookings' ? 'bookings' : 'enquiries')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const saveAvailabilityConfig = async () => {
    if (!availability) return
    try {
      const parsedSlots = slotsText.split(',').map((t) => t.trim()).filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
      const r = await api<{ availability: AvailabilityConfig }>('/api/admin/availability', {
        method: 'PUT',
        body: { availability: { ...availability, slots: parsedSlots } },
      })
      setAvailability(r.availability)
      setSlotsText((r.availability.slots ?? []).join(', '))
      flash('ok', 'Availability & time slots saved.')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const updateBookingStatus = async (ref: string, status: 'confirmed' | 'declined' | 'cancelled' | 'completed') => {
    try {
      await api(`/api/admin/bookings/${ref}`, { method: 'POST', body: { status } })
      flash('ok', `Booking ${ref} marked as ${status}.${status === 'cancelled' || status === 'declined' ? ' Slot is now free again.' : ''}`)
      await loadSection('bookings')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const uploadServiceImageFile = async (serviceId: string, file: File) => {
    if (file.size > 2.5 * 1024 * 1024) {
      flash('err', 'Please choose an image smaller than 2.5 MB.')
      return
    }
    try {
      const dataUrl = await readFileAsDataUrl(file)
      await api(`/api/admin/services/${serviceId}/images`, {
        method: 'POST',
        body: { url: dataUrl, altText: file.name, mimeType: file.type, sizeBytes: file.size },
      })
      flash('ok', 'Service image uploaded.')
      await loadSection('services')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const deleteServiceImage = async (imageId: string) => {
    if (!window.confirm('Remove this image?')) return
    try {
      await api(`/api/admin/images/${imageId}`, { method: 'DELETE' })
      flash('ok', 'Image removed.')
      await loadSection('services')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const saveSectionMedia = async () => {
    if (!editingMedia) return
    try {
      const payload = {
        sectionKey: editingMedia.section_key,
        sectionLabel: editingMedia.section_label,
        title: editingMedia.title ?? '',
        imageUrl: editingMedia.image_url,
        altText: editingMedia.alt_text ?? '',
        isActive: editingMedia.is_active ?? true,
      }
      if (editingMedia.id) {
        await api(`/api/admin/section-images/${editingMedia.id}`, { method: 'PUT', body: payload })
        flash('ok', 'Section image updated.')
      } else {
        await api('/api/admin/section-images', { method: 'POST', body: payload })
        flash('ok', 'Section image added.')
      }
      setEditingMedia(null)
      await loadSection('media')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const deleteSectionMedia = async (img: SectionImageRow) => {
    if (!window.confirm(`Delete image for "${img.section_label}"?`)) return
    try {
      await api(`/api/admin/section-images/${img.id}`, { method: 'DELETE' })
      flash('ok', 'Section image deleted.')
      await loadSection('media')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const saveContent = async () => {
    if (!editingContent?.key) return
    try {
      await api(`/api/admin/content/${encodeURIComponent(editingContent.key)}`, {
        method: 'PUT',
        body: {
          section: editingContent.section || 'general',
          title: editingContent.title || '',
          body: editingContent.body || '',
          status: editingContent.status || 'draft',
        },
      })
      flash('ok', 'Content saved.')
      setEditingContent(null)
      await loadSection('content')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  const saveSettings = async () => {
    if (!settings) return
    try {
      const r = await api<{ settings: StoreSettings }>('/api/admin/store-settings', {
        method: 'PUT',
        body: {
          storeName: settings.store_name,
          currency: settings.currency,
          taxEnabled: settings.tax_enabled,
          taxLabel: settings.tax_label,
          taxPercent: settings.tax_percent === '' ? null : Number(settings.tax_percent),
          taxInclusive: settings.tax_inclusive,
          supportEmail: settings.support_email,
          supportPhone: settings.support_phone,
          checkoutEnabled: settings.checkout_enabled,
        },
      })
      setSettings(r.settings)
      flash('ok', 'Store settings saved.')
    } catch (e) {
      flash('err', (e as ApiFailure).message)
    }
  }

  // ── Layout ──────────────────────────────────────────────────────────────────────────────────────────
  const activeLabel = NAV.find((n) => n.id === section)?.label ?? 'Admin CMS'

  return (
    <div className="wde-cms">
      <aside className={`wde-cms-sidebar${navOpen ? ' is-open' : ''}`}>
        <div className="wde-cms-brand">
          <div className="wde-cms-brand-title">Studio We Do Effects</div>
          <div className="wde-cms-brand-sub">Admin CMS</div>
        </div>
        <nav className="wde-cms-nav" aria-label="Admin navigation">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={section === item.id ? 'is-active' : ''}
              onClick={() => { setSection(item.id); setNavOpen(false) }}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="wde-cms-logout">
          <button type="button" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <div className="wde-cms-main">
        <header className="wde-cms-topbar">
          <div className="wde-cms-topbar-left">
            <button type="button" className="wde-cms-menu-btn" onClick={() => setNavOpen((v) => !v)}>Menu</button>
            <h1>{activeLabel}</h1>
          </div>
          <div className="wde-cms-user">
            <span>{site.user.email}</span>
            <Link to="/">View site</Link>
          </div>
        </header>

        <main className="wde-cms-content">
          {notice && (
            <div className={`wde-cms-banner ${notice.kind === 'ok' ? 'is-ok' : 'is-err'}`} role="status">
              {notice.text}
            </div>
          )}

          {loading && <div className="wde-cms-card"><div className="wde-cms-empty">Loading…</div></div>}

          {/* 1. Dashboard */}
          {!loading && section === 'dashboard' && dashboard && (
            <>
              <div className="wde-cms-stats">
                <div className="wde-cms-stat">
                  <div className="wde-cms-stat-label">Total Services</div>
                  <div className="wde-cms-stat-val">{dashboard.services.total}</div>
                  <div className="wde-cms-stat-sub">{dashboard.services.published} published · {dashboard.services.draft} draft</div>
                </div>
                <div className="wde-cms-stat">
                  <div className="wde-cms-stat-label">Customers</div>
                  <div className="wde-cms-stat-val">{dashboard.customers}</div>
                </div>
                <div className="wde-cms-stat">
                  <div className="wde-cms-stat-label">Orders</div>
                  <div className="wde-cms-stat-val">{dashboard.orders.total}</div>
                  <div className="wde-cms-stat-sub">{dashboard.orders.paid} paid · {dashboard.orders.pending} pending</div>
                </div>
                <div className="wde-cms-stat">
                  <div className="wde-cms-stat-label">Paid Revenue</div>
                  <div className="wde-cms-stat-val">{gbp(dashboard.orders.revenueMinor)}</div>
                </div>
              </div>
              <div className="wde-cms-card">
                <h2>Recent Orders</h2>
                {dashboard.recentOrders.length === 0 ? (
                  <div className="wde-cms-empty">No orders yet.</div>
                ) : (
                  <div className="wde-cms-table-wrap">
                    <table className="wde-cms-table">
                      <thead><tr><th>Ref</th><th>Customer</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead>
                      <tbody>
                        {dashboard.recentOrders.map((o) => (
                          <tr key={o.id}>
                            <td><strong>{o.ref}</strong></td>
                            <td>{o.customer_name || o.customer_email}</td>
                            <td><span className="wde-cms-badge is-muted">{o.status}</span></td>
                            <td><span className="wde-cms-badge is-warn">{o.payment_status}</span></td>
                            <td>{gbp(o.total_minor, o.currency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* 2. Services */}
          {!loading && section === 'services' && (
            <>
              <div className="wde-cms-toolbar">
                <div className="wde-cms-filters">
                  <input className="wde-cms-input" placeholder="Search services…" value={svcSearch} onChange={(e) => setSvcSearch(e.target.value)} />
                  <select className="wde-cms-select" value={svcCatFilter} onChange={(e) => setSvcCatFilter(e.target.value)}>
                    <option value="">All categories</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select className="wde-cms-select" value={svcStatusFilter} onChange={(e) => setSvcStatusFilter(e.target.value)}>
                    <option value="">All statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <button className="wde-cms-btn" onClick={() => setEditingSvc({ name: '', slug: '', service_type: 'offering', status: 'draft', is_visible: true, is_available: true })}>
                  + New Service
                </button>
              </div>

              {editingSvc && (
                <div className="wde-cms-card">
                  <h2>{editingSvc.id ? `Edit: ${editingSvc.name}` : 'Create Service'}</h2>
                  <div className="wde-cms-form-grid">
                    <div className="wde-cms-field"><label>Name</label><input className="wde-cms-input" value={editingSvc.name ?? ''} onChange={(e) => setEditingSvc({ ...editingSvc, name: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>Slug</label><input className="wde-cms-input" value={editingSvc.slug ?? ''} onChange={(e) => setEditingSvc({ ...editingSvc, slug: e.target.value })} /></div>
                    <div className="wde-cms-field">
                      <label>Category</label>
                      <select className="wde-cms-select" value={editingSvc.category_id ?? ''} onChange={(e) => setEditingSvc({ ...editingSvc, category_id: e.target.value || null })}>
                        <option value="">None</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="wde-cms-field">
                      <label>Status</label>
                      <select className="wde-cms-select" value={editingSvc.status ?? 'draft'} onChange={(e) => setEditingSvc({ ...editingSvc, status: e.target.value })}>
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                    </div>
                    <div className="wde-cms-field"><label>SEO Title</label><input className="wde-cms-input" value={editingSvc.seo_title ?? ''} onChange={(e) => setEditingSvc({ ...editingSvc, seo_title: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>SEO Description</label><input className="wde-cms-input" value={editingSvc.seo_description ?? ''} onChange={(e) => setEditingSvc({ ...editingSvc, seo_description: e.target.value })} /></div>
                  </div>
                  <div className="wde-cms-field" style={{ marginBottom: 12 }}>
                    <label>Description</label>
                    <textarea className="wde-cms-textarea" value={editingSvc.description ?? ''} onChange={(e) => setEditingSvc({ ...editingSvc, description: e.target.value })} />
                  </div>
                  {editingSvc.id && (
                    <div style={{ marginBottom: 14, paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
                      <strong style={{ fontSize: 12.5 }}>Service Images (Upload File or Add URL)</strong>
                      <div className="wde-cms-actions" style={{ marginTop: 8, marginBottom: 8 }}>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) void uploadServiceImageFile(editingSvc.id!, f)
                            e.currentTarget.value = ''
                          }}
                        />
                      </div>
                      <div className="wde-cms-actions" style={{ marginTop: 6 }}>
                        <input className="wde-cms-input" placeholder="https://..." value={newImgUrl} onChange={(e) => setNewImgUrl(e.target.value)} />
                        <input className="wde-cms-input" placeholder="Alt text" value={newImgAlt} onChange={(e) => setNewImgAlt(e.target.value)} />
                        <button className="wde-cms-btn is-ghost is-sm" onClick={() => addImage(editingSvc.id!)}>Add URL</button>
                      </div>
                      {(editingSvc.images ?? []).length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                          {(editingSvc.images ?? []).map((img) => (
                            <div key={img.id} style={{ border: '1px solid #e2e8f0', borderRadius: 6, padding: 6, width: 120, textAlign: 'center' }}>
                              <img src={img.url} alt={img.alt_text} style={{ width: '100%', height: 70, objectFit: 'cover', borderRadius: 4 }} />
                              <button className="wde-cms-btn is-danger is-sm" style={{ marginTop: 4, width: '100%' }} onClick={() => deleteServiceImage(img.id)}>Remove</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="wde-cms-actions">
                    <button className="wde-cms-btn" onClick={saveService}>Save Service</button>
                    <button className="wde-cms-btn is-ghost" onClick={() => setEditingSvc(null)}>Cancel</button>
                  </div>
                </div>
              )}

              <div className="wde-cms-card">
                <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#475569' }}>
                  <strong>6 Main Services</strong> shown below. Click <strong>Sub-services</strong> to expand offerings, packages, and add-ons under each main service.
                </p>
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Service</th><th>Type</th><th>Category</th><th>Status</th><th>Price</th><th>Actions</th></tr></thead>
                    <tbody>
                      {filteredServices
                        .filter((s) => s.service_type === 'discipline' || !s.parent_id || Boolean(svcSearch || svcCatFilter || svcStatusFilter))
                        .flatMap((s) => {
                          const children = s.service_type === 'discipline' ? services.filter((c) => c.parent_id === s.id) : []
                          const isOpen = !!expandedMain[s.id]
                          const pr = s.prices?.[0]
                          const rows = [
                            <tr key={s.id} style={s.service_type === 'discipline' ? { background: '#f8fafc' } : undefined}>
                              <td>
                                <strong>{s.name}</strong>
                                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                                  {s.slug}{children.length > 0 ? ` · ${children.length} sub-services` : ''}
                                </div>
                              </td>
                              <td><span className="wde-cms-badge is-muted">{s.service_type}</span></td>
                              <td>{s.category_name ?? '—'}</td>
                              <td><span className={`wde-cms-badge ${s.status === 'published' ? 'is-ok' : s.status === 'archived' ? 'is-err' : 'is-warn'}`}>{s.status}</span></td>
                              <td>{pr?.approved ? gbp(pr.amount_minor, pr.currency) : <span className="wde-cms-badge is-muted">Unpriced</span>}</td>
                              <td className="wde-cms-actions">
                                {children.length > 0 && (
                                  <button className="wde-cms-btn is-ghost is-sm" onClick={() => setExpandedMain({ ...expandedMain, [s.id]: !isOpen })}>
                                    {isOpen ? 'Hide sub' : `Sub-services (${children.length})`}
                                  </button>
                                )}
                                <button className="wde-cms-btn is-ghost is-sm" onClick={() => setEditingSvc(s)}>Edit</button>
                                <button className="wde-cms-btn is-danger is-sm" onClick={() => archiveService(s)}>Archive</button>
                              </td>
                            </tr>,
                          ]
                          if (isOpen && !(svcSearch || svcCatFilter || svcStatusFilter)) {
                            for (const ch of children) {
                              const cpr = ch.prices?.[0]
                              rows.push(
                                <tr key={ch.id}>
                                  <td style={{ paddingLeft: 28 }}>
                                    ↳ {ch.name}
                                    <div style={{ fontSize: 11, color: '#64748b' }}>{ch.slug}</div>
                                  </td>
                                  <td>{ch.service_type}</td>
                                  <td>{ch.category_name ?? '—'}</td>
                                  <td><span className={`wde-cms-badge ${ch.status === 'published' ? 'is-ok' : ch.status === 'archived' ? 'is-err' : 'is-warn'}`}>{ch.status}</span></td>
                                  <td>{cpr?.approved ? gbp(cpr.amount_minor, cpr.currency) : <span className="wde-cms-badge is-muted">Unpriced</span>}</td>
                                  <td className="wde-cms-actions">
                                    <button className="wde-cms-btn is-ghost is-sm" onClick={() => setEditingSvc(ch)}>Edit</button>
                                    <button className="wde-cms-btn is-danger is-sm" onClick={() => archiveService(ch)}>Archive</button>
                                  </td>
                                </tr>,
                              )
                            }
                          }
                          return rows
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* 3. Categories */}
          {!loading && section === 'categories' && (
            <>
              <div className="wde-cms-toolbar">
                <div />
                <button className="wde-cms-btn" onClick={() => setEditingCat({ name: '', slug: '', description: '', sort_order: 0, is_active: true })}>+ New Category</button>
              </div>
              {editingCat && (
                <div className="wde-cms-card">
                  <h2>{editingCat.id ? `Edit: ${editingCat.name}` : 'Create Category'}</h2>
                  <div className="wde-cms-form-grid">
                    <div className="wde-cms-field"><label>Name</label><input className="wde-cms-input" value={editingCat.name ?? ''} onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>Slug</label><input className="wde-cms-input" value={editingCat.slug ?? ''} onChange={(e) => setEditingCat({ ...editingCat, slug: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>Sort Order</label><input type="number" className="wde-cms-input" value={editingCat.sort_order ?? 0} onChange={(e) => setEditingCat({ ...editingCat, sort_order: Number(e.target.value) })} /></div>
                  </div>
                  <div className="wde-cms-field" style={{ marginBottom: 12 }}><label>Description</label><textarea className="wde-cms-textarea" value={editingCat.description ?? ''} onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })} /></div>
                  <div className="wde-cms-actions">
                    <button className="wde-cms-btn" onClick={saveCategory}>Save Category</button>
                    <button className="wde-cms-btn is-ghost" onClick={() => setEditingCat(null)}>Cancel</button>
                  </div>
                </div>
              )}
              <div className="wde-cms-card">
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Name</th><th>Slug</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {categories.map((c) => (
                        <tr key={c.id}>
                          <td><strong>{c.name}</strong></td>
                          <td>{c.slug}</td>
                          <td><span className={`wde-cms-badge ${c.is_active ? 'is-ok' : 'is-muted'}`}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                          <td className="wde-cms-actions">
                            <button className="wde-cms-btn is-ghost is-sm" onClick={() => setEditingCat(c)}>Edit</button>
                            <button className="wde-cms-btn is-danger is-sm" onClick={() => deleteCategory(c)}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* 4. Pricing Management */}
          {!loading && section === 'pricing' && (
            <div className="wde-cms-card">
              <h2>Pricing Management (GBP)</h2>
              <p style={{ margin: '0 0 14px', fontSize: 13, color: '#475569' }}>
                Prices remain unapproved and checkout is blocked until an administrator enters an amount and explicitly checks <strong>Approved</strong>.
              </p>
              <div className="wde-cms-table-wrap">
                <table className="wde-cms-table">
                  <thead><tr><th>Service</th><th>Field ID</th><th>Regular (£)</th><th>Sale (£)</th><th>Approved</th><th>Status</th><th>Save</th></tr></thead>
                  <tbody>
                    {services.flatMap((s) =>
                      (s.prices ?? []).map((p) => {
                        const d = priceDraft[p.id] ?? { amount: toMajor(p.amount_minor), sale: toMajor(p.sale_amount_minor), approved: p.approved }
                        return (
                          <tr key={p.id}>
                            <td><strong>{s.name}</strong></td>
                            <td style={{ fontSize: 12, color: '#64748b' }}>{p.field_id}</td>
                            <td>
                              <input className="wde-cms-input" style={{ width: 96 }} placeholder="Unset" value={d.amount}
                                onChange={(e) => setPriceDraft({ ...priceDraft, [p.id]: { ...d, amount: e.target.value } })} />
                            </td>
                            <td>
                              <input className="wde-cms-input" style={{ width: 96 }} placeholder="—" value={d.sale}
                                onChange={(e) => setPriceDraft({ ...priceDraft, [p.id]: { ...d, sale: e.target.value } })} />
                            </td>
                            <td>
                              <input type="checkbox" checked={d.approved}
                                onChange={(e) => setPriceDraft({ ...priceDraft, [p.id]: { ...d, approved: e.target.checked } })} />
                            </td>
                            <td>
                              <span className={`wde-cms-badge ${p.approved ? 'is-ok' : 'is-warn'}`}>
                                {p.approved ? 'Approved' : p.amount_minor === null ? 'Unpriced' : 'Pending'}
                              </span>
                            </td>
                            <td><button className="wde-cms-btn is-sm" onClick={() => savePrice(s, p)}>Save</button></td>
                          </tr>
                        )
                      }),
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. Orders */}
          {!loading && section === 'orders' && (
            <div className="wde-cms-card">
              <h2>Orders</h2>
              {orders.length === 0 ? (
                <div className="wde-cms-empty">No orders placed yet.</div>
              ) : (
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Ref</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td><strong>{o.ref}</strong></td>
                          <td>{o.customer_name || o.customer_email}</td>
                          <td>{(o.items ?? []).length}</td>
                          <td>{gbp(o.total_minor, o.currency)}</td>
                          <td><span className="wde-cms-badge is-warn">{o.payment_status}</span></td>
                          <td>
                            <select className="wde-cms-select" value={o.status} onChange={(e) => updateOrderStatus(o.ref, e.target.value)}>
                              {['pending', 'awaiting_payment', 'paid', 'in_progress', 'completed', 'cancelled', 'refunded'].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 5a. Bookings & Availability */}
          {!loading && section === 'bookings' && availability && (
            <>
              <div className="wde-cms-card">
                <h2>Calendar &amp; Time Slots</h2>
                <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
                  Booked slots are automatically blocked by PostgreSQL until an admin cancels or declines the booking.
                </p>
                <div className="wde-cms-form-grid">
                  <div className="wde-cms-field">
                    <label>Time Zone</label>
                    <input className="wde-cms-input" value={availability.timeZone} onChange={(e) => setAvailability({ ...availability, timeZone: e.target.value })} />
                  </div>
                  <div className="wde-cms-field">
                    <label>Min Notice (days)</label>
                    <input type="number" className="wde-cms-input" value={availability.minNoticeDays} onChange={(e) => setAvailability({ ...availability, minNoticeDays: Number(e.target.value) })} />
                  </div>
                  <div className="wde-cms-field">
                    <label>Horizon (days ahead)</label>
                    <input type="number" className="wde-cms-input" value={availability.horizonDays} onChange={(e) => setAvailability({ ...availability, horizonDays: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="wde-cms-field" style={{ marginBottom: 12 }}>
                  <label>Working Days</label>
                  <div className="wde-cms-actions">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => {
                      const active = availability.workingDays.includes(i)
                      return (
                        <button
                          key={d}
                          type="button"
                          className={`wde-cms-btn is-sm ${active ? '' : 'is-ghost'}`}
                          onClick={() => setAvailability({
                            ...availability,
                            workingDays: active ? availability.workingDays.filter((x) => x !== i) : [...availability.workingDays, i].sort(),
                          })}
                        >
                          {d}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="wde-cms-field" style={{ marginBottom: 12 }}>
                  <label>Time Slots (comma separated, HH:MM)</label>
                  <input className="wde-cms-input" value={slotsText} onChange={(e) => setSlotsText(e.target.value)} placeholder="09:30, 10:30, 11:30, 13:00, 14:00, 15:00, 16:00" />
                </div>
                <div className="wde-cms-actions" style={{ marginBottom: 14 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                    <input type="checkbox" checked={availability.published} onChange={(e) => setAvailability({ ...availability, published: e.target.checked })} />
                    Published (show calendar &amp; slots on /book)
                  </label>
                </div>
                <button className="wde-cms-btn" onClick={saveAvailabilityConfig}>Save Calendar &amp; Slots</button>
              </div>

              <div className="wde-cms-card">
                <h2>Booked Consultation Slots</h2>
                {(() => {
                  const directBookings = enquiries.filter((e) => e.source === 'direct_booking')
                  const projectBookings = bookingsList.filter((b) => b.date)
                  if (directBookings.length === 0 && projectBookings.length === 0) {
                    return <div className="wde-cms-empty">No consultation slots booked yet.</div>
                  }
                  return (
                    <div className="wde-cms-table-wrap">
                      <table className="wde-cms-table">
                        <thead><tr><th>Ref</th><th>Customer</th><th>Service / Slot</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                          {directBookings.map((d) => (
                            <tr key={d.id}>
                              <td><strong>{d.ref}</strong></td>
                              <td>
                                <strong>{d.name}</strong>
                                <div style={{ fontSize: 11.5, color: '#64748b' }}>{d.email}{d.phone ? ` · ${d.phone}` : ''}</div>
                              </td>
                              <td>{d.service_interest || 'Free Consultation'}</td>
                              <td>
                                <span className={`wde-cms-badge ${d.status === 'replied' ? 'is-ok' : d.status === 'archived' ? 'is-muted' : 'is-warn'}`}>
                                  {d.status === 'replied' ? 'Confirmed' : d.status === 'archived' ? 'Cancelled' : d.status === 'new' ? 'Pending' : d.status}
                                </span>
                              </td>
                              <td className="wde-cms-actions">
                                <button className="wde-cms-btn is-sm" onClick={() => updateEnquiryStatus(d.id, 'replied')}>Confirm</button>
                                <button className="wde-cms-btn is-danger is-sm" onClick={() => updateEnquiryStatus(d.id, 'archived')}>Cancel &amp; Free</button>
                              </td>
                            </tr>
                          ))}
                          {projectBookings.map((b) => (
                            <tr key={b.ref}>
                              <td><strong>{b.ref}</strong></td>
                              <td>{b.customer}</td>
                              <td>{b.date} at {b.time}</td>
                              <td><span className={`wde-cms-badge ${b.bookingStatus === 'confirmed' ? 'is-ok' : b.bookingStatus === 'cancelled' || b.bookingStatus === 'declined' ? 'is-muted' : 'is-warn'}`}>{b.bookingStatus}</span></td>
                              <td className="wde-cms-actions">
                                <button className="wde-cms-btn is-sm" onClick={() => updateBookingStatus(b.ref, 'confirmed')}>Confirm</button>
                                <button className="wde-cms-btn is-ghost is-sm" onClick={() => updateBookingStatus(b.ref, 'completed')}>Complete</button>
                                <button className="wde-cms-btn is-danger is-sm" onClick={() => updateBookingStatus(b.ref, 'cancelled')}>Cancel &amp; Free Slot</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )
                })()}
              </div>
            </>
          )}

          {/* 5b. Enquiries */}
          {!loading && section === 'enquiries' && (
            <div className="wde-cms-card">
              <h2>Website Enquiries</h2>
              {enquiries.length === 0 ? (
                <div className="wde-cms-empty">No enquiries received yet.</div>
              ) : (
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Ref</th><th>From</th><th>Service</th><th>Message</th><th>Status</th></tr></thead>
                    <tbody>
                      {enquiries.map((eq) => (
                        <tr key={eq.id}>
                          <td><strong>{eq.ref}</strong></td>
                          <td>
                            <strong>{eq.name}</strong>
                            <div style={{ fontSize: 11.5, color: '#64748b' }}>{eq.email}{eq.phone ? ` · ${eq.phone}` : ''}</div>
                          </td>
                          <td>{eq.service_interest || 'General'}</td>
                          <td style={{ maxWidth: 320 }}>{eq.message}</td>
                          <td>
                            <select className="wde-cms-select" value={eq.status} onChange={(e) => updateEnquiryStatus(eq.id, e.target.value)}>
                              {['new', 'in_review', 'replied', 'archived'].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 5c. Homepage Media */}
          {!loading && section === 'media' && (
            <>
              <div className="wde-cms-toolbar">
                <p style={{ margin: 0, fontSize: 13, color: '#475569' }}>
                  Manage images section-by-section for the homepage. Upload a file or paste a URL to update or delete.
                </p>
                <button className="wde-cms-btn" onClick={() => setEditingMedia({ section_key: '', section_label: '', title: '', image_url: '', alt_text: '', is_active: true })}>
                  + Add Section Image
                </button>
              </div>
              {editingMedia && (
                <div className="wde-cms-card">
                  <h2>{editingMedia.id ? `Update: ${editingMedia.section_label}` : 'Add Section Image'}</h2>
                  <div className="wde-cms-form-grid">
                    <div className="wde-cms-field"><label>Section Key</label><input className="wde-cms-input" placeholder="hero-branding" value={editingMedia.section_key ?? ''} onChange={(e) => setEditingMedia({ ...editingMedia, section_key: e.target.value })} disabled={Boolean(editingMedia.id)} /></div>
                    <div className="wde-cms-field"><label>Section Name</label><input className="wde-cms-input" placeholder="Section 01 · Branding" value={editingMedia.section_label ?? ''} onChange={(e) => setEditingMedia({ ...editingMedia, section_label: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>Alt Text</label><input className="wde-cms-input" value={editingMedia.alt_text ?? ''} onChange={(e) => setEditingMedia({ ...editingMedia, alt_text: e.target.value })} /></div>
                  </div>
                  <div className="wde-cms-field" style={{ marginBottom: 10 }}>
                    <label>Upload New Image File (max 2.5 MB)</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                      onChange={async (e) => {
                        const f = e.target.files?.[0]
                        if (!f) return
                        if (f.size > 2.5 * 1024 * 1024) { flash('err', 'Image must be under 2.5 MB.'); return }
                        const dataUrl = await readFileAsDataUrl(f)
                        setEditingMedia({ ...editingMedia, image_url: dataUrl, alt_text: editingMedia.alt_text || f.name })
                      }}
                    />
                  </div>
                  <div className="wde-cms-field" style={{ marginBottom: 12 }}>
                    <label>Or Image URL</label>
                    <input className="wde-cms-input" placeholder="/c2/covers/branding.webp or https://..." value={editingMedia.image_url ?? ''} onChange={(e) => setEditingMedia({ ...editingMedia, image_url: e.target.value })} />
                  </div>
                  {editingMedia.image_url && (
                    <img src={editingMedia.image_url} alt={editingMedia.alt_text || ''} style={{ maxWidth: 260, borderRadius: 8, marginBottom: 12, border: '1px solid #e2e8f0' }} />
                  )}
                  <div className="wde-cms-actions">
                    <button className="wde-cms-btn" onClick={saveSectionMedia}>Save Image</button>
                    <button className="wde-cms-btn is-ghost" onClick={() => setEditingMedia(null)}>Cancel</button>
                  </div>
                </div>
              )}
              <div className="wde-cms-card">
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Preview</th><th>Section</th><th>Key</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {sectionImages.map((img) => (
                        <tr key={img.id}>
                          <td><img src={img.image_url} alt={img.alt_text} style={{ width: 96, height: 58, objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0' }} /></td>
                          <td><strong>{img.section_label}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{img.alt_text}</div></td>
                          <td style={{ fontSize: 12 }}>{img.section_key}</td>
                          <td><span className={`wde-cms-badge ${img.is_active ? 'is-ok' : 'is-muted'}`}>{img.is_active ? 'Active' : 'Hidden'}</span></td>
                          <td className="wde-cms-actions">
                            <button className="wde-cms-btn is-ghost is-sm" onClick={() => setEditingMedia(img)}>Update</button>
                            <button className="wde-cms-btn is-danger is-sm" onClick={() => deleteSectionMedia(img)}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* 6. Customers */}
          {!loading && section === 'customers' && (
            <div className="wde-cms-card">
              <div className="wde-cms-toolbar">
                <h2 style={{ margin: 0 }}>Customers</h2>
                <input className="wde-cms-input" placeholder="Search customers…" value={custSearch} onChange={(e) => setCustSearch(e.target.value)} />
              </div>
              {filteredCustomers.length === 0 ? (
                <div className="wde-cms-empty">No customers found.</div>
              ) : (
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Orders</th><th>Spent</th></tr></thead>
                    <tbody>
                      {filteredCustomers.map((c) => (
                        <tr key={c.id}>
                          <td><strong>{c.name || '—'}</strong></td>
                          <td>{c.email}</td>
                          <td><span className={`wde-cms-badge ${c.role === 'admin' ? 'is-ok' : 'is-muted'}`}>{c.role}</span></td>
                          <td>{c.order_count}</td>
                          <td>{gbp(Number(c.total_spent_minor))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 7. Payments */}
          {!loading && section === 'payments' && (
            <div className="wde-cms-card">
              <h2>Payments (Stripe)</h2>
              {payments.length === 0 ? (
                <div className="wde-cms-empty">No payment records yet.</div>
              ) : (
                <div className="wde-cms-table-wrap">
                  <table className="wde-cms-table">
                    <thead><tr><th>Purpose</th><th>Amount</th><th>Status</th><th>Stripe Session</th><th>Payment Intent</th></tr></thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td>{p.purpose}</td>
                          <td>{gbp(p.amount_minor, p.currency)}</td>
                          <td><span className={`wde-cms-badge ${p.status === 'succeeded' ? 'is-ok' : 'is-warn'}`}>{p.status}</span></td>
                          <td style={{ fontSize: 12 }}>{p.stripe_checkout_session_id ?? '—'}</td>
                          <td style={{ fontSize: 12 }}>{p.stripe_payment_intent_id ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 8. Website Content / SEO */}
          {!loading && section === 'content' && (
            <>
              <div className="wde-cms-toolbar">
                <div />
                <button className="wde-cms-btn" onClick={() => setEditingContent({ key: '', section: 'seo', title: '', body: '', status: 'draft' })}>+ New Content Block</button>
              </div>
              {editingContent && (
                <div className="wde-cms-card">
                  <h2>Edit Content / SEO</h2>
                  <div className="wde-cms-form-grid">
                    <div className="wde-cms-field"><label>Key</label><input className="wde-cms-input" placeholder="page.home.meta" value={editingContent.key ?? ''} onChange={(e) => setEditingContent({ ...editingContent, key: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>Section</label><input className="wde-cms-input" value={editingContent.section ?? 'general'} onChange={(e) => setEditingContent({ ...editingContent, section: e.target.value })} /></div>
                    <div className="wde-cms-field"><label>Title</label><input className="wde-cms-input" value={editingContent.title ?? ''} onChange={(e) => setEditingContent({ ...editingContent, title: e.target.value })} /></div>
                    <div className="wde-cms-field">
                      <label>Status</label>
                      <select className="wde-cms-select" value={editingContent.status ?? 'draft'} onChange={(e) => setEditingContent({ ...editingContent, status: e.target.value as 'draft' | 'published' })}>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                    </div>
                  </div>
                  <div className="wde-cms-field" style={{ marginBottom: 12 }}><label>Body / Meta Description</label><textarea className="wde-cms-textarea" value={editingContent.body ?? ''} onChange={(e) => setEditingContent({ ...editingContent, body: e.target.value })} /></div>
                  <div className="wde-cms-actions">
                    <button className="wde-cms-btn" onClick={saveContent}>Save</button>
                    <button className="wde-cms-btn is-ghost" onClick={() => setEditingContent(null)}>Cancel</button>
                  </div>
                </div>
              )}
              <div className="wde-cms-card">
                {content.length === 0 ? (
                  <div className="wde-cms-empty">No CMS content blocks created yet.</div>
                ) : (
                  <div className="wde-cms-table-wrap">
                    <table className="wde-cms-table">
                      <thead><tr><th>Key</th><th>Section</th><th>Title</th><th>Status</th><th>Edit</th></tr></thead>
                      <tbody>
                        {content.map((c) => (
                          <tr key={c.id}>
                            <td><strong>{c.key}</strong></td>
                            <td>{c.section}</td>
                            <td>{c.title}</td>
                            <td><span className={`wde-cms-badge ${c.status === 'published' ? 'is-ok' : 'is-warn'}`}>{c.status}</span></td>
                            <td><button className="wde-cms-btn is-ghost is-sm" onClick={() => setEditingContent(c)}>Edit</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* 9. Store Settings */}
          {!loading && section === 'settings' && settings && (
            <div className="wde-cms-card">
              <h2>Store Settings</h2>
              <div className="wde-cms-form-grid">
                <div className="wde-cms-field"><label>Store Name</label><input className="wde-cms-input" value={settings.store_name} onChange={(e) => setSettings({ ...settings, store_name: e.target.value })} /></div>
                <div className="wde-cms-field"><label>Currency</label><input className="wde-cms-input" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })} /></div>
                <div className="wde-cms-field"><label>Tax Label</label><input className="wde-cms-input" value={settings.tax_label} onChange={(e) => setSettings({ ...settings, tax_label: e.target.value })} /></div>
                <div className="wde-cms-field"><label>Tax Percent (%)</label><input type="number" className="wde-cms-input" value={settings.tax_percent ?? ''} onChange={(e) => setSettings({ ...settings, tax_percent: e.target.value })} /></div>
                <div className="wde-cms-field"><label>Support Email</label><input className="wde-cms-input" value={settings.support_email} onChange={(e) => setSettings({ ...settings, support_email: e.target.value })} /></div>
                <div className="wde-cms-field"><label>Support Phone</label><input className="wde-cms-input" value={settings.support_phone} onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })} /></div>
              </div>
              <div className="wde-cms-actions" style={{ marginBottom: 14 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input type="checkbox" checked={settings.tax_enabled} onChange={(e) => setSettings({ ...settings, tax_enabled: e.target.checked })} /> Tax enabled
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input type="checkbox" checked={settings.checkout_enabled} onChange={(e) => setSettings({ ...settings, checkout_enabled: e.target.checked })} /> Checkout enabled
                </label>
              </div>
              <button className="wde-cms-btn" onClick={saveSettings}>Save Store Settings</button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
