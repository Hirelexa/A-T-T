import { useState, useEffect, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { contentApi, packagesApi, testimonialsApi, eventCategoriesApi, eventOffersApi, eventProcessStepsApi, statsApi, pageGalleriesApi, isAdmin, siteReviewsApi } from "../lib/api"

const TABS = [
  { id: "posts", label: "Blog Posts" },
  { id: "packages", label: "Tour Packages" },
  { id: "reviews", label: "Reviews" },
  { id: "testimonials", label: "Testimonials" },
  { id: "event-categories", label: "Event Categories" },
  { id: "event-offers", label: "Event Offers" },
  { id: "event-steps", label: "Event Steps" },
  { id: "stats", label: "Company Stats" },
  { id: "page-galleries", label: "Page Galleries" },
]

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

// ─── Design tokens (copied/adapted from AccountPage.jsx) ──
const C = {
  primary: "#0EA5B7", primaryHover: "#0C8FA0",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#22C55E", greenBg: "#DCFCE7", greenText: "#166534",
  red: "#EF4444", redBg: "#FEE2E2", redText: "#991B1B",
  yellow: "#F59E0B", yellowBg: "#FEF9C3", yellowText: "#78350F",
}

const s = {
  card:     { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "32px", marginBottom: 24 },
  cardFlat: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" },
  pageTitle:    { fontSize: "1.35rem", fontWeight: 700, color: C.dark,  margin: "0 0 4px",  fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem",  color: C.muted, margin: "0 0 32px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 8, fontFamily: "inherit" },
  input: { width: "100%", height: 42, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "14px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  btnPrimary: { height: 42, padding: "0 20px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost:   { height: 36, padding: "0 18px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnIcon: { background: "none", border: "none", cursor: "pointer", padding: "6px", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: C.subtle },
  checkboxRow: { display: "flex", alignItems: "center", gap: 8, marginBottom: 20 },
  toast: (ok) => ({ position: "fixed", bottom: 24, right: 24, zIndex: 9999, background: ok ? C.green : C.red, color: "#fff", padding: "12px 20px", borderRadius: 10, fontWeight: 600, fontSize: "0.875rem", fontFamily: "inherit", boxShadow: "0 4px 20px rgba(0,0,0,0.18)", display: "flex", alignItems: "center", gap: 8 }),
}

// ─── Icons ──────────────────────────────────────────────
const Ico = {
  check: (col = C.green) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
  x: (col = C.subtle) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  plus: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
}

// ─── Shared local components (pattern copied from AccountPage.jsx) ──
function Toast({ msg, ok, onClose }) {
  useEffect(() => { if (msg) { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) } }, [msg, onClose])
  if (!msg) return null
  return <div style={s.toast(ok)}>{ok ? Ico.check("#fff") : Ico.x("#fff")}{msg}</div>
}

function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, ok = true) => setToast({ msg, ok }), [])
  return [toast, show, () => setToast(null)]
}

function Badge({ label, color = "gray" }) {
  const map = { gray: [C.bg, C.mid], green: [C.greenBg, C.greenText], red: [C.redBg, C.redText], yellow: [C.yellowBg, C.yellowText], blue: ["#E0F2FE", "#075985"], purple: ["#EDE9FE", "#6D28D9"] }
  const [bg, col] = map[color] || map.gray
  return <span style={{ background: bg, color: col, padding: "3px 10px", borderRadius: 20, fontSize: "0.76rem", fontWeight: 600, fontFamily: "inherit", textTransform: "capitalize", whiteSpace: "nowrap" }}>{label}</span>
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
      <div><h1 style={s.pageTitle}>{title}</h1>{subtitle && <p style={s.pageSubtitle}>{subtitle}</p>}</div>
      {action && <div style={{ flexShrink: 0, marginTop: 2 }}>{action}</div>}
    </div>
  )
}

function Modal({ show, onClose, title, children, footer }) {
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 560, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.2)" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff" }}>
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button onClick={onClose} style={{ ...s.btnIcon, fontSize: "1.1rem", lineHeight: 1 }}>✕</button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
        {footer && <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, justifyContent: "flex-end" }}>{footer}</div>}
      </div>
    </div>
  )
}

function EmptyState({ emoji, title, subtitle }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 24px" }}>
      <div style={{ fontSize: "2.4rem", marginBottom: 12 }}>{emoji}</div>
      <div style={{ fontWeight: 600, color: C.mid, marginBottom: 6, fontSize: "0.95rem", fontFamily: "inherit" }}>{title}</div>
      {subtitle && <div style={{ fontSize: "0.83rem", color: C.subtle, fontFamily: "inherit" }}>{subtitle}</div>}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
      <label style={{ width: 160, flexShrink: 0, fontSize: "0.75rem", fontWeight: 600, color: C.mid, fontFamily: "inherit", margin: 0 }}>
        {label}
      </label>
      <div style={{ flex: 1, position: "relative" }}>
        {children}
      </div>
    </div>
  )
}

function fmtDate(d) {
  if (!d) return "—"
  try { return new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) } catch { return "—" }
}



// ════════════════════════════════════════
//  BLOG POSTS
// ════════════════════════════════════════
const EMPTY_POST_FORM = { title: "", slug: "", body: "", excerpt: "", cover_image: "", is_published: false, tags: "" }

function PostsContent() {
  const admin = isAdmin()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editPost, setEditPost] = useState(null)
  const [form, setForm] = useState(EMPTY_POST_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    contentApi.listPosts().then(setPosts).catch(() => setPosts([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_POST_FORM); setEditPost(null); setShowModal(true) }
  const openEdit = (p) => {
    if (!admin) return
    setForm({ title: p.title || "", slug: p.slug || "", body: p.body || "", excerpt: p.excerpt || "", cover_image: p.cover_image || "", is_published: !!p.is_published, tags: p.tags || "" })
    setEditPost(p)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.title.trim() || (!editPost && !form.slug.trim()) || !form.body.trim()) {
      showToast("Title, slug and body are required", false)
      return
    }
    setSaving(true)
    const payload = editPost
      ? { title: form.title, body: form.body, excerpt: form.excerpt, cover_image: form.cover_image, is_published: form.is_published, tags: form.tags }
      : { title: form.title, slug: form.slug, body: form.body, excerpt: form.excerpt, cover_image: form.cover_image, is_published: form.is_published, tags: form.tags }
    const p = editPost ? contentApi.updatePost(editPost.slug, payload) : contentApi.createPost(payload)
    p.then(() => { load(); setShowModal(false); showToast(editPost ? "Post updated" : "Post created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Blog Posts"
        subtitle="Manage blog articles published on the public site."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Post</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2.5 }}>TITLE</div>
          <div style={{ flex: 2 }}>SLUG</div>
          <div style={{ flex: 1 }}>STATUS</div>
          <div style={{ flex: 1.5 }}>PUBLISHED</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : posts.length === 0 ? (
          <EmptyState emoji="📝" title="No blog posts yet" subtitle={admin ? "Create your first post to get started." : "Check back later."} />
        ) : posts.map(p => (
          <div key={p.slug} onClick={() => openEdit(p)} style={{ display: "flex", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 2.5, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
            <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>/{p.slug}</div>
            <div style={{ flex: 1 }}><Badge label={p.is_published ? "Published" : "Draft"} color={p.is_published ? "green" : "gray"} /></div>
            <div style={{ flex: 1.5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{fmtDate(p.published_at)}</div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editPost ? "Edit Post" : "New Post"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editPost ? "Update Post" : "Create Post"}</button></>}
      >
        <Field label="Title">
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="10 Tips for Solo Travel" />
        </Field>
        <Field label="Slug">
          <input type="text" style={{ ...s.input, background: editPost ? C.bg : C.white }} disabled={!!editPost} value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder="10-tips-for-solo-travel" />
        </Field>
        <Field label="Body">
          <textarea style={{ ...s.textarea, minHeight: 140 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Post content…" />
        </Field>
        <Field label="Excerpt">
          <textarea style={{ ...s.textarea, minHeight: 70 }} value={form.excerpt} onChange={e => setForm(p => ({ ...p, excerpt: e.target.value }))} placeholder="Short summary shown in listings" />
        </Field>
        <Field label="Cover Image URL">
          <input type="text" style={s.input} value={form.cover_image} onChange={e => setForm(p => ({ ...p, cover_image: e.target.value }))} placeholder="https://…" />
        </Field>
        <Field label="Tags">
          <input type="text" style={s.input} value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} placeholder="travel, tips, solo (comma separated)" />
        </Field>
        <div style={s.checkboxRow}>
          <input type="checkbox" id="post-published" checked={form.is_published} onChange={e => setForm(p => ({ ...p, is_published: e.target.checked }))} />
          <label htmlFor="post-published" style={{ fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>Published</label>
        </div>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  TOUR PACKAGES
// ════════════════════════════════════════
const EMPTY_PACKAGE_FORM = { duration: "", title: "", body: "" }

function PackagesContent() {
  const admin = isAdmin()
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editPackage, setEditPackage] = useState(null)
  const [form, setForm] = useState(EMPTY_PACKAGE_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    packagesApi.list()
      .then(res => setPackages(res?.data || []))
      .catch(() => setPackages([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_PACKAGE_FORM); setEditPackage(null); setShowModal(true) }
  const openEdit = (p) => {
    if (!admin) return
    setForm({ duration: p.duration || "", title: p.title || "", body: p.body || "" })
    setEditPackage(p)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.duration.trim() || !form.title.trim() || !form.body.trim()) {
      showToast("Duration, title and description body are required", false)
      return
    }
    setSaving(true)
    const payload = { duration: form.duration.trim(), title: form.title.trim(), body: form.body.trim() }
    const p = editPackage ? packagesApi.update(editPackage.id, payload) : packagesApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editPackage ? "Package updated" : "Package created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (p, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete package "${p.title}"? This cannot be undone.`)) return
    packagesApi.delete(p.id)
      .then(() => { load(); showToast("Package deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Tour Packages"
        subtitle="Manage 4-hour, 8-hour, 2-day, or 3-day tour package structures."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Package</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1.5 }}>DURATION CODE</div>
          <div style={{ flex: 3.5 }}>TITLE</div>
          <div style={{ flex: 5 }}>BODY</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : packages.length === 0 ? (
          <EmptyState emoji="📦" title="No tour packages yet" subtitle={admin ? "Create your first package to get started." : "Check back later."} />
        ) : packages.map(p => (
          <div key={p.id} onClick={() => openEdit(p)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1.5, fontWeight: 700, color: C.primary, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.duration}</div>
            <div style={{ flex: 3.5, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{p.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(p, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editPackage ? "Edit Package" : "New Package"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editPackage ? "Update Package" : "Create Package"}</button></>}
      >
        <Field label="Duration Code">
          <input type="text" style={s.input} value={form.duration} onChange={e => setForm(p => ({ ...p, duration: e.target.value }))} placeholder="e.g. 4H, 8H, 2D, 3D" />
        </Field>
        <Field label="Title">
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Half-Day Essentials" />
        </Field>
        <Field label="Body Description">
          <textarea style={{ ...s.textarea, minHeight: 100 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Package details displayed on page..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  REVIEWS (Reviews section on the trips website)
// ════════════════════════════════════════
const CURRENT_YEAR = new Date().getFullYear()
const EMPTY_REVIEW_FORM = { tripTitle: "", month: MONTHS[new Date().getMonth()], year: CURRENT_YEAR, content: "" }

function ReviewsContent() {
  const admin = isAdmin()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editReview, setEditReview] = useState(null)
  const [form, setForm] = useState(EMPTY_REVIEW_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    siteReviewsApi.list()
      .then(res => setReviews(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_REVIEW_FORM); setEditReview(null); setShowModal(true) }
  const openEdit = (r) => {
    if (!admin) return
    setForm({ tripTitle: r.trip_title || "", month: r.month || MONTHS[0], year: r.year || CURRENT_YEAR, content: r.content || "" })
    setEditReview(r)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.tripTitle.trim() || !form.content.trim()) {
      showToast("Trip title and content are required", false)
      return
    }
    setSaving(true)
    const payload = { trip_title: form.tripTitle.trim(), month: form.month, year: Number(form.year), content: form.content.trim() }
    const p = editReview ? siteReviewsApi.update(editReview.id, payload) : siteReviewsApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editReview ? "Review updated" : "Review created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (r, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete review for "${r.trip_title}"? This cannot be undone.`)) return
    siteReviewsApi.delete(r.id)
      .then(() => { load(); showToast("Review deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Reviews"
        subtitle="Manage client reviews shown in the Reviews section of the trips website."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Review</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 3 }}>TRIP TITLE</div>
          <div style={{ flex: 2 }}>MONTH / YEAR</div>
          <div style={{ flex: 6 }}>CONTENT</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : reviews.length === 0 ? (
          <EmptyState emoji="⭐" title="No reviews yet" subtitle={admin ? "Create your first review to get started." : "Check back later."} />
        ) : reviews.map(r => (
          <div key={r.id} onClick={() => openEdit(r)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{r.trip_title}</div>
            <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{r.month} {r.year}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{r.content}"</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(r, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editReview ? "Edit Review" : "New Review"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editReview ? "Update Review" : "Create Review"}</button></>}
      >
        <Field label="Trip Title">
          <input type="text" style={s.input} value={form.tripTitle} onChange={e => setForm(p => ({ ...p, tripTitle: e.target.value }))} placeholder="e.g. Japan" />
        </Field>
        <Field label="Month">
          <select style={{ ...s.input, cursor: "pointer" }} value={form.month} onChange={e => setForm(p => ({ ...p, month: e.target.value }))}>
            {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Year">
          <input type="number" style={s.input} value={form.year} onChange={e => setForm(p => ({ ...p, year: e.target.value }))} placeholder={String(CURRENT_YEAR)} />
        </Field>
        <Field label="Content">
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder="Review text…" />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  TESTIMONIALS
// ════════════════════════════════════════
const EMPTY_TESTIMONIAL_FORM = { tag: "workshops", quote: "", authorName: "" }

function TestimonialsContent() {
  const admin = isAdmin()
  const [testimonials, setTestimonials] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editTestimonial, setEditTestimonial] = useState(null)
  const [form, setForm] = useState(EMPTY_TESTIMONIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    testimonialsApi.list()
      .then(res => setTestimonials(res?.data || []))
      .catch(() => setTestimonials([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_TESTIMONIAL_FORM); setEditTestimonial(null); setShowModal(true) }
  const openEdit = (t) => {
    if (!admin) return
    setForm({ tag: t.tag || "workshops", quote: t.quote || "", authorName: t.authorName || "" })
    setEditTestimonial(t)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.quote.trim() || !form.authorName.trim()) {
      showToast("Quote and Author Name are required", false)
      return
    }
    setSaving(true)
    const payload = { tag: form.tag, quote: form.quote.trim(), authorName: form.authorName.trim() }
    const p = editTestimonial ? testimonialsApi.update(editTestimonial.id, payload) : testimonialsApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editTestimonial ? "Testimonial updated" : "Testimonial created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (t, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete quote by "${t.authorName}"? This cannot be undone.`)) return
    testimonialsApi.delete(t.id)
      .then(() => { load(); showToast("Testimonial deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Testimonials & Reviews"
        subtitle="Manage client review quotes shown on Workshops, Talks, and Event pages."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Quote</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2 }}>TAG / SECTION</div>
          <div style={{ flex: 3 }}>AUTHOR</div>
          <div style={{ flex: 5 }}>QUOTE</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : testimonials.length === 0 ? (
          <EmptyState emoji="💬" title="No testimonials yet" subtitle={admin ? "Create your first quote to get started." : "Check back later."} />
        ) : testimonials.map(t => (
          <div key={t.id} onClick={() => openEdit(t)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 2 }}><Badge label={t.tag} color={t.tag === "workshops" ? "purple" : t.tag === "talks" ? "blue" : "events"} /></div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{t.authorName}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{t.quote}"</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(t, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editTestimonial ? "Edit Testimonial" : "New Testimonial"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editTestimonial ? "Update Testimonial" : "Create Testimonial"}</button></>}
      >
        <Field label="Section Tag">
          <select style={{ ...s.input, cursor: "pointer" }} value={form.tag} onChange={e => setForm(p => ({ ...p, tag: e.target.value }))}>
            <option value="workshops">Workshops</option>
            <option value="talks">Talks</option>
            <option value="events">Events</option>
          </select>
        </Field>
        <Field label="Author Name">
          <input type="text" style={s.input} value={form.authorName} onChange={e => setForm(p => ({ ...p, authorName: e.target.value }))} placeholder="e.g. Barcelona University Representative" />
        </Field>
        <Field label="Quote">
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.quote} onChange={e => setForm(p => ({ ...p, quote: e.target.value }))} placeholder="Quote text..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  EVENT CATEGORIES CONTENT
// ════════════════════════════════════════
const EMPTY_CATEGORY_FORM = { title: "", body: "", sort_order: 0, image_urls: "" }

function EventCategoriesContent() {
  const admin = isAdmin()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editCategory, setEditCategory] = useState(null)
  const [form, setForm] = useState(EMPTY_CATEGORY_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    eventCategoriesApi.list()
      .then(res => setCategories(res?.data || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_CATEGORY_FORM); setEditCategory(null); setShowModal(true) }
  const openEdit = (c) => {
    if (!admin) return
    setForm({ title: c.title || "", body: c.body || "", sort_order: c.sort_order || 0, image_urls: c.image_urls || "" })
    setEditCategory(c)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.title.trim() || !form.body.trim()) {
      showToast("Title and Body are required", false)
      return
    }
    setSaving(true)
    const payload = { title: form.title.trim(), body: form.body.trim(), sort_order: Number(form.sort_order || 0), image_urls: form.image_urls.trim() }
    const p = editCategory ? eventCategoriesApi.update(editCategory.id, payload) : eventCategoriesApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editCategory ? "Category updated" : "Category created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (c, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete category "${c.title}"? This cannot be undone.`)) return
    eventCategoriesApi.delete(c.id)
      .then(() => { load(); showToast("Category deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Event Categories"
        subtitle="Manage categories shown on the Events page (Congresses, Conventions, Fairs, Seminars)."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Category</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>SORT</div>
          <div style={{ flex: 3 }}>TITLE</div>
          <div style={{ flex: 6 }}>BODY</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : categories.length === 0 ? (
          <EmptyState emoji="📂" title="No categories yet" subtitle={admin ? "Create your first category to get started." : "Check back later."} />
        ) : categories.map(c => (
          <div key={c.id} onClick={() => openEdit(c)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{c.sort_order}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{c.title}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{c.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(c, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editCategory ? "Edit Category" : "New Category"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editCategory ? "Update Category" : "Create Category"}</button></>}
      >
        <Field label="Category Title">
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Congresses" />
        </Field>
        <Field label="Sort Order">
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label="Description">
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
        <Field label="Image URLs (comma-separated)">
          <textarea style={{ ...s.textarea, minHeight: 80 }} value={form.image_urls} onChange={e => setForm(p => ({ ...p, image_urls: e.target.value }))} placeholder="https://example.com/img1.jpg, https://example.com/img2.jpg" />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  EVENT OFFERS CONTENT
// ════════════════════════════════════════
const EMPTY_OFFER_FORM = { title: "", body: "", sort_order: 0 }

function EventOffersContent() {
  const admin = isAdmin()
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editOffer, setEditOffer] = useState(null)
  const [form, setForm] = useState(EMPTY_OFFER_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    eventOffersApi.list()
      .then(res => setOffers(res?.data || []))
      .catch(() => setOffers([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_OFFER_FORM); setEditOffer(null); setShowModal(true) }
  const openEdit = (o) => {
    if (!admin) return
    setForm({ title: o.title || "", body: o.body || "", sort_order: o.sort_order || 0 })
    setEditOffer(o)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.title.trim() || !form.body.trim()) {
      showToast("Title and Body are required", false)
      return
    }
    setSaving(true)
    const payload = { title: form.title.trim(), body: form.body.trim(), sort_order: Number(form.sort_order || 0) }
    const p = editOffer ? eventOffersApi.update(editOffer.id, payload) : eventOffersApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editOffer ? "Offer updated" : "Offer created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (o, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete offer "${o.title}"? This cannot be undone.`)) return
    eventOffersApi.delete(o.id)
      .then(() => { load(); showToast("Offer deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Event Offers"
        subtitle="Manage offer columns shown on the Events page (Congress Locations, Design-forward Hotels, Catering, etc.)."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Offer</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>SORT</div>
          <div style={{ flex: 3 }}>TITLE</div>
          <div style={{ flex: 6 }}>BODY</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : offers.length === 0 ? (
          <EmptyState emoji="🎁" title="No offers yet" subtitle={admin ? "Create your first offer to get started." : "Check back later."} />
        ) : offers.map(o => (
          <div key={o.id} onClick={() => openEdit(o)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{o.sort_order}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{o.title}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{o.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(o, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editOffer ? "Edit Offer" : "New Offer"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editOffer ? "Update Offer" : "Create Offer"}</button></>}
      >
        <Field label="Offer Title">
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Congress Locations" />
        </Field>
        <Field label="Sort Order">
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label="Description">
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  EVENT PROCESS STEPS CONTENT
// ════════════════════════════════════════
const EMPTY_STEP_FORM = { step_number: "", title: "", body: "", sort_order: 0 }

function EventStepsContent() {
  const admin = isAdmin()
  const [steps, setSteps] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editStep, setEditStep] = useState(null)
  const [form, setForm] = useState(EMPTY_STEP_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    eventProcessStepsApi.list()
      .then(res => setSteps(res?.data || []))
      .catch(() => setSteps([]))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_STEP_FORM); setEditStep(null); setShowModal(true) }
  const openEdit = (s) => {
    if (!admin) return
    setForm({ step_number: s.step_number || "", title: s.title || "", body: s.body || "", sort_order: s.sort_order || 0 })
    setEditStep(s)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.step_number.trim() || !form.title.trim() || !form.body.trim()) {
      showToast("Step Number, Title, and Body are required", false)
      return
    }
    setSaving(true)
    const payload = { step_number: form.step_number.trim(), title: form.title.trim(), body: form.body.trim(), sort_order: Number(form.sort_order || 0) }
    const p = editStep ? eventProcessStepsApi.update(editStep.id, payload) : eventProcessStepsApi.create(payload)
    p.then(() => { load(); setShowModal(false); showToast(editStep ? "Step updated" : "Step created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (s, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete step "${s.title}"? This cannot be undone.`)) return
    eventProcessStepsApi.delete(s.id)
      .then(() => { load(); showToast("Step deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Event Process Steps"
        subtitle="Manage the 'How We Work' process flow steps shown on the Events page."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Step</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>SORT</div>
          <div style={{ flex: 2 }}>STEP #</div>
          <div style={{ flex: 3 }}>TITLE</div>
          <div style={{ flex: 5 }}>BODY</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : steps.length === 0 ? (
          <EmptyState emoji="👣" title="No steps yet" subtitle={admin ? "Create your first step to get started." : "Check back later."} />
        ) : steps.map(step => (
          <div key={step.id} onClick={() => openEdit(step)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{step.sort_order}</div>
            <div style={{ flex: 2, fontWeight: 700, color: C.primary, fontSize: "0.875rem", fontFamily: "inherit" }}>{step.step_number}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{step.title}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{step.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(step, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>Delete</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editStep ? "Edit Step" : "New Step"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editStep ? "Update Step" : "Create Step"}</button></>}
      >
        <Field label="Step Number Label">
          <input type="text" style={s.input} value={form.step_number} onChange={e => setForm(p => ({ ...p, step_number: e.target.value }))} placeholder="e.g. 01" />
        </Field>
        <Field label="Step Title">
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Conceptualisation" />
        </Field>
        <Field label="Sort Order">
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label="Description">
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  COMPANY STATS CONTENT
// ════════════════════════════════════════
function StatsContent() {
  const admin = isAdmin()
  const [form, setForm] = useState({ collaborators: 0, cities: 0, countries: 0, personsPerYear: 0, clients: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  useEffect(() => {
    setLoading(true)
    statsApi.get()
      .then(res => {
        setForm({
          collaborators: res.collaborators || 0,
          cities: res.cities || 0,
          countries: res.countries || 0,
          personsPerYear: res.personsPerYear || 0,
          clients: res.clients || 0,
        })
      })
      .catch(() => showToast("Failed to load company stats", false))
      .finally(() => setLoading(false))
  }, [showToast])

  const handleSave = (e) => {
    e.preventDefault()
    if (!admin) return
    setSaving(true)
    statsApi.update({
      collaborators: Number(form.collaborators || 0),
      cities: Number(form.cities || 0),
      countries: Number(form.countries || 0),
      personsPerYear: Number(form.personsPerYear || 0),
      clients: Number(form.clients || 0),
    })
      .then(() => showToast("Company statistics updated successfully!"))
      .catch(e => showToast(e.message || "Failed to update stats", false))
      .finally(() => setSaving(false))
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>

  return (
    <div style={{ maxWidth: 600 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Company Statistics"
        subtitle="Configure the statistics numbers displayed on the About page."
      />

      <form onSubmit={handleSave} style={s.card}>
        <Field label="Collaborators">
          <input
            type="number"
            style={s.input}
            disabled={!admin || saving}
            value={form.collaborators}
            onChange={e => setForm(p => ({ ...p, collaborators: e.target.value }))}
            required
          />
        </Field>
        <Field label="Cities">
          <input
            type="number"
            style={s.input}
            disabled={!admin || saving}
            value={form.cities}
            onChange={e => setForm(p => ({ ...p, cities: e.target.value }))}
            required
          />
        </Field>
        <Field label="Countries">
          <input
            type="number"
            style={s.input}
            disabled={!admin || saving}
            value={form.countries}
            onChange={e => setForm(p => ({ ...p, countries: e.target.value }))}
            required
          />
        </Field>
        <Field label="Persons Per Year">
          <input
            type="number"
            style={s.input}
            disabled={!admin || saving}
            value={form.personsPerYear}
            onChange={e => setForm(p => ({ ...p, personsPerYear: e.target.value }))}
            required
          />
        </Field>
        <Field label="Clients">
          <input
            type="number"
            style={s.input}
            disabled={!admin || saving}
            value={form.clients}
            onChange={e => setForm(p => ({ ...p, clients: e.target.value }))}
            required
          />
        </Field>

        {admin && (
          <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" disabled={saving} style={s.btnPrimary}>
              {saving ? "Saving…" : "Save Stats"}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

function PageGalleriesContent() {
  const admin = isAdmin()
  const [galleries, setGalleries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editGallery, setEditGallery] = useState(null)
  const [form, setForm] = useState({ image_urls: "" })
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    pageGalleriesApi.list()
      .then(res => setGalleries(res?.data || []))
      .catch(() => setGalleries([]))
      .finally(() => setLoading(false))
  }, [])
  
  useEffect(() => { load() }, [load])

  const openEdit = (g) => {
    if (!admin) return
    setForm({ image_urls: g.image_urls || "" })
    setEditGallery(g)
    setShowModal(true)
  }

  const handleSave = () => {
    setSaving(true)
    const payload = { image_urls: form.image_urls.trim() }
    pageGalleriesApi.update(editGallery.page_slug, payload)
      .then(() => {
        showToast("Page gallery updated successfully!")
        setShowModal(false)
        load()
      })
      .catch(e => showToast(e.message || "Failed to save", false))
      .finally(() => setSaving(false))
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>

  return (
    <div>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Page Galleries"
        subtitle="Manage multiple image URLs for different pages in the Tours portal."
      />

      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}`, background: C.bg }}>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Page Slug</th>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Image Count</th>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>URLs Preview</th>
              {admin && <th style={{ width: 80, padding: "12px 16px" }}></th>}
            </tr>
          </thead>
          <tbody>
            {galleries.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: "32px 16px", textAlign: "center", color: C.muted, fontSize: "0.85rem" }}>
                  No page galleries found. Run seed.py to initialize.
                </td>
              </tr>
            ) : (
              galleries.map(g => (
                <tr key={g.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "16px", fontSize: "0.85rem", fontWeight: 600, color: C.dark }}>{g.page_slug}</td>
                  <td style={{ padding: "16px", fontSize: "0.85rem", color: C.mid }}>{g.images?.length || 0} images</td>
                  <td style={{ padding: "16px", fontSize: "0.75rem", color: C.muted, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {g.image_urls || "(No images)"}
                  </td>
                  {admin && (
                    <td style={{ padding: "16px", textAlign: "right" }}>
                      <button onClick={() => openEdit(g)} style={s.btnGhost}>Edit</button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && editGallery && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.4)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: C.white, width: "100%", maxWidth: 600, borderRadius: 12, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "20px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: C.dark, margin: 0 }}>
                Edit Gallery: {editGallery.page_slug}
              </h3>
              <button onClick={() => setShowModal(false)} style={s.btnIcon}>{Ico.x()}</button>
            </div>
            
            <div style={{ padding: 24 }}>
              <Field label="Image URLs (comma-separated)">
                <textarea
                  style={{ ...s.textarea, height: 160 }}
                  placeholder="https://example.com/img1.jpg, https://example.com/img2.jpg"
                  value={form.image_urls}
                  onChange={e => setForm({ image_urls: e.target.value })}
                  disabled={saving}
                />
              </Field>
            </div>

            <div style={{ padding: "16px 24px", background: C.bg, borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button onClick={() => setShowModal(false)} disabled={saving} style={s.btnGhost}>Cancel</button>
              <button onClick={handleSave} disabled={saving} style={s.btnPrimary}>
                {saving ? "Saving…" : "Save Gallery"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════
//  MAIN PAGE
// ════════════════════════════════════════
export default function ContentPage() {
  const navigate = useNavigate()
  const { tab } = useParams()
  const activeTab = tab || "posts"

  const renderContent = () => {
    switch (activeTab) {
      case "posts": return <PostsContent />
      case "packages": return <PackagesContent />
      case "reviews": return <ReviewsContent />
      case "testimonials": return <TestimonialsContent />
      case "event-categories": return <EventCategoriesContent />
      case "event-offers": return <EventOffersContent />
      case "event-steps": return <EventStepsContent />
      case "stats": return <StatsContent />
      case "page-galleries": return <PageGalleriesContent />
      default: return null
    }
  }

  return (
    <DashboardShell>
      <div style={{ width: "100%", height: "100%", overflowY: "auto", background: C.white }}>
        <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 20px 80px" }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 28, borderBottom: `1px solid ${C.border}` }}>
            {TABS.map(tab => {
              const active = activeTab === tab.id
              return (
                <button key={tab.id} onClick={() => navigate(`/content/${tab.id}`)} style={{
                  padding: "10px 18px",
                  background: "transparent",
                  border: "none",
                  borderBottom: active ? `2px solid ${C.primary}` : "2px solid transparent",
                  marginBottom: -1,
                  cursor: "pointer",
                  color: active ? C.primary : C.mid,
                  fontWeight: active ? 700 : 500,
                  fontSize: "0.88rem",
                  fontFamily: "inherit",
                  transition: "all 0.12s",
                }}>
                  {tab.label}
                </button>
              )
            })}
          </div>

          {renderContent()}
        </div>
      </div>
    </DashboardShell>
  )
}
