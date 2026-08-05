import { useState, useEffect, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { contentApi, packagesApi, testimonialsApi, eventCategoriesApi, eventOffersApi, eventProcessStepsApi, statsApi, pageGalleriesApi, isAdmin, siteReviewsApi, siteStatsApi, reviewsApi, blogPostsApi, uploadsApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import NewsPage from "./NewsPage"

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
  { id: "news", label: "News Articles" },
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

function ImageDropzone({ value, onChange, uploading, label = "Cover Image" }) {
  const [dragActive, setDragActive] = useState(false)
  const { t } = useLanguage()

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onChange(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      onChange(e.target.files[0])
    }
  }

  const dropzoneStyle = {
    width: "100%",
    minHeight: 140,
    border: dragActive ? `2.5px dashed ${C.primary}` : `2.5px dashed ${C.border}`,
    borderRadius: 12,
    background: dragActive ? "#EDFDFE" : C.bg,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "all 0.23s cubic-bezier(0.4, 0, 0.2, 1)",
    padding: 24,
    boxSizing: "border-box",
    position: "relative",
    overflow: "hidden",
  }

  return (
    <div 
      style={dropzoneStyle}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={() => document.getElementById(`file-input-${label.replace(/\s+/g, '-')}`).click()}
      onMouseEnter={e => {
        if (!dragActive && !value) {
          e.currentTarget.style.borderColor = C.primary
          e.currentTarget.style.background = "#F2FDFE"
        }
      }}
      onMouseLeave={e => {
        if (!dragActive && !value) {
          e.currentTarget.style.borderColor = C.border
          e.currentTarget.style.background = C.bg
        }
      }}
    >
      <input 
        type="file" 
        id={`file-input-${label.replace(/\s+/g, '-')}`}
        accept="image/*" 
        style={{ display: "none" }} 
        onChange={handleChange} 
        disabled={uploading} 
      />
      {uploading ? (
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <div className="spinner-loader" style={{ width: 28, height: 28, border: `3px solid rgba(14, 165, 183, 0.15)`, borderTop: `3px solid ${C.primary}`, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}} />
          <span style={{ fontSize: "0.8rem", color: C.muted, fontWeight: 600, fontFamily: "inherit" }}>Uploading cover image...</span>
        </div>
      ) : value ? (
        <div style={{ width: "100%", position: "relative", borderRadius: 8, overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center" }} onClick={e => e.stopPropagation()}>
          <img src={value} alt="Preview" style={{ maxWidth: "100%", maxHeight: 200, objectFit: "contain", borderRadius: 8, display: "block" }} />
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, opacity: 0, transition: "opacity 0.2s" }} onMouseEnter={e => e.currentTarget.style.opacity = 1} onMouseLeave={e => e.currentTarget.style.opacity = 0}>
            <button onClick={() => document.getElementById(`file-input-${label.replace(/\s+/g, '-')}`).click()} style={{ ...s.btnGhost, background: "#fff", color: C.dark, border: "none", fontSize: "0.76rem", padding: "8px 16px", height: "auto", fontWeight: 700, borderRadius: 6 }}>
              Change Image
            </button>
            <button onClick={() => onChange(null)} style={{ ...s.btnGhost, background: C.red, color: "#fff", border: "none", fontSize: "0.76rem", padding: "8px 16px", height: "auto", fontWeight: 700, borderRadius: 6 }}>
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: "center", pointerEvents: "none", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke={dragActive ? C.primary : C.subtle} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12, transition: "stroke 0.2s" }}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: dragActive ? C.primary : C.dark, marginBottom: 4, transition: "color 0.2s" }}>
            Drag & drop your cover image here
          </div>
          <div style={{ fontSize: "0.75rem", color: C.muted, fontWeight: 500 }}>
            or <span style={{ color: C.primary, fontWeight: 700 }}>browse your device</span>
          </div>
          <div style={{ fontSize: "0.68rem", color: C.subtle, marginTop: 8, letterSpacing: "0.02em" }}>
            Supports JPG, PNG, WEBP (Max 20MB)
          </div>
        </div>
      )}
    </div>
  )
}



// ════════════════════════════════════════
//  BLOG POSTS
// ════════════════════════════════════════
function PostsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [subTab, setSubTab] = useState("tours") // "tours" | "trips"

  // Tours posts states
  const [toursPosts, setToursPosts] = useState([])
  const [toursLoading, setToursLoading] = useState(true)
  const [showToursModal, setShowToursModal] = useState(false)
  const [editToursPost, setEditToursPost] = useState(null)
  const [toursForm, setToursForm] = useState({ title: "", image_url: "", tag: "Guide", url: "#" })
  const [savingTours, setSavingTours] = useState(false)
  const [uploadingToursImage, setUploadingToursImage] = useState(false)

  // Trips posts states
  const [tripsPosts, setTripsPosts] = useState([])
  const [tripsLoading, setTripsLoading] = useState(true)
  const [showTripsModal, setShowTripsModal] = useState(false)
  const [editTripsPost, setEditTripsPost] = useState(null)
  const [tripsForm, setTripsForm] = useState({ title: "", slug: "", body: "", excerpt: "", cover_image: "", is_published: false, tags: "" })
  const [savingTrips, setSavingTrips] = useState(false)
  const [uploadingTripsImage, setUploadingTripsImage] = useState(false)

  const [toast, showToast, closeToast] = useToast()

  // Load Tours posts
  const loadTours = useCallback(() => {
    setToursLoading(true)
    blogPostsApi.list()
      .then(res => setToursPosts(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setToursPosts([]))
      .finally(() => setToursLoading(false))
  }, [])

  // Load Trips posts
  const loadTrips = useCallback(() => {
    setTripsLoading(true)
    contentApi.listPosts()
      .then(res => setTripsPosts(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setTripsPosts([]))
      .finally(() => setTripsLoading(false))
  }, [])

  useEffect(() => {
    if (subTab === "tours") {
      loadTours()
    } else {
      loadTrips()
    }
  }, [subTab, loadTours, loadTrips])

  // Live updates: a blog post created/edited/deleted by another admin
  // refreshes the Tours Website blog list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "blog_post.created" || event_type === "blog_post.updated" || event_type === "blog_post.deleted") {
        loadTours()
      }
    })
    return unsubscribe
  }, [loadTours])

  // Handlers for Tours
  const openCreateTours = () => {
    setToursForm({ title: "", image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop", tag: "Guide", url: "#" })
    setEditToursPost(null)
    setShowToursModal(true)
  }
  const openEditTours = (p) => {
    if (!admin) return
    setToursForm({ title: p.title || "", image_url: p.image_url || "", tag: p.tag || "Guide", url: p.url || "#" })
    setEditToursPost(p)
    setShowToursModal(true)
  }
  const handleSaveTours = () => {
    if (!toursForm.title.trim() || !toursForm.image_url.trim()) {
      showToast("Title and image URL are required", false)
      return
    }
    setSavingTours(true)
    const payload = { title: toursForm.title.trim(), image_url: toursForm.image_url.trim(), tag: toursForm.tag, url: toursForm.url }
    const p = editToursPost ? blogPostsApi.update(editToursPost.id, payload) : blogPostsApi.create(payload)
    p.then(() => { loadTours(); setShowToursModal(false); showToast(editToursPost ? "Tour post updated" : "Tour post created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingTours(false))
  }
  const handleDeleteTours = (p, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete blog post "${p.title}"? This cannot be undone.`)) return
    blogPostsApi.delete(p.id)
      .then(() => { loadTours(); showToast("Tour blog post deleted") })
      .catch(e => showToast(e.message, false))
  }

  // Handlers for Trips
  const openCreateTrips = () => {
    setTripsForm({ title: "", slug: "", body: "", excerpt: "", cover_image: "", is_published: false, tags: "" })
    setEditTripsPost(null)
    setShowTripsModal(true)
  }
  const openEditTrips = (p) => {
    if (!admin) return
    setTripsForm({ title: p.title || "", slug: p.slug || "", body: p.body || "", excerpt: p.excerpt || "", cover_image: p.cover_image || "", is_published: !!p.is_published, tags: p.tags || "" })
    setEditTripsPost(p)
    setShowTripsModal(true)
  }
  const handleSaveTrips = () => {
    if (!tripsForm.title.trim() || (!editTripsPost && !tripsForm.slug.trim()) || !tripsForm.body.trim()) {
      showToast("Title, slug and body are required", false)
      return
    }
    setSavingTrips(true)
    const payload = editTripsPost
      ? { title: tripsForm.title, body: tripsForm.body, excerpt: tripsForm.excerpt, cover_image: tripsForm.cover_image, is_published: tripsForm.is_published, tags: tripsForm.tags }
      : { title: tripsForm.title, slug: tripsForm.slug, body: tripsForm.body, excerpt: tripsForm.excerpt, cover_image: tripsForm.cover_image, is_published: tripsForm.is_published, tags: tripsForm.tags }
    const p = editTripsPost ? contentApi.updatePost(editTripsPost.slug, payload) : contentApi.createPost(payload)
    p.then(() => { loadTrips(); setShowTripsModal(false); showToast(editTripsPost ? "Trip post updated" : "Trip post created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingTrips(false))
  }
  const handleDeleteTrips = (p, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete blog post "${p.title}"? This cannot be undone.`)) return
    contentApi.deletePost(p.slug)
      .then(() => { loadTrips(); showToast("Trip blog post deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.posts", "Blog Posts")}
        subtitle={t("content.posts_subtitle", "Manage blog articles published on the public Tours and Trips websites.")}
        action={admin ? (
          <button 
            onClick={subTab === "tours" ? openCreateTours : openCreateTrips} 
            style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}
          >
            {Ico.plus()} {subTab === "tours" ? t("content.new_tour_post", "New Tour Post") : t("content.new_trip_post", "New Trip Post")}
          </button>
        ) : null}
      />

      {/* Sub-tab Selection */}
      <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 24, gap: 24 }}>
        <button 
          onClick={() => setSubTab("tours")} 
          style={{
            background: "none", border: "none", 
            borderBottom: subTab === "tours" ? `2px solid ${C.primary}` : "2px solid transparent", 
            color: subTab === "tours" ? C.primary : C.muted, 
            fontWeight: 600, fontSize: "0.85rem", padding: "8px 4px 12px 4px", 
            cursor: "pointer", fontFamily: "inherit"
          }}
        >
          {t("content.tours_blog_posts", "Tours Website Blog Posts")}
        </button>
        <button 
          onClick={() => setSubTab("trips")} 
          style={{
            background: "none", border: "none", 
            borderBottom: subTab === "trips" ? `2px solid ${C.primary}` : "2px solid transparent", 
            color: subTab === "trips" ? C.primary : C.muted, 
            fontWeight: 600, fontSize: "0.85rem", padding: "8px 4px 12px 4px", 
            cursor: "pointer", fontFamily: "inherit"
          }}
        >
          {t("content.trips_blog_posts", "Trips Website Blog Posts")}
        </button>
      </div>

      {subTab === "tours" ? (
        // Tours Blog Posts List
        <div style={s.cardFlat}>
          <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
            <div style={{ flex: 1 }}>{t("content.cover", "COVER")}</div>
            <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
            <div style={{ flex: 2 }}>{t("content.tag", "TAG")}</div>
            <div style={{ flex: 1.5 }}></div>
          </div>

          {toursLoading ? (
            <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
          ) : toursPosts.length === 0 ? (
            <EmptyState emoji="📝" title={t("content.no_tours_posts", "No tour blog posts yet")} subtitle={admin ? t("content.create_first_tour_post", "Create your first tour blog post to get started.") : t("content.check_back_later", "Check back later.")} />
          ) : toursPosts.map(p => (
            <div key={p.id} onClick={() => openEditTours(p)} style={{ display: "flex", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
              <div style={{ flex: 1 }}>
                <img src={p.image_url} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }} />
              </div>
              <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
              <div style={{ flex: 2 }}><Badge label={p.tag || "Guide"} color="blue" /></div>
              <div style={{ flex: 1.5, textAlign: "right" }}>
                {admin && (
                  <button onClick={(e) => handleDeleteTours(p, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Trips Blog Posts List
        <div style={s.cardFlat}>
          <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
            <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
            <div style={{ flex: 2 }}>{t("content.slug", "SLUG")}</div>
            <div style={{ flex: 1.5 }}>{t("form.status", "STATUS")}</div>
            <div style={{ flex: 2 }}>{t("content.published", "PUBLISHED")}</div>
            <div style={{ flex: 1 }}></div>
          </div>

          {tripsLoading ? (
            <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
          ) : tripsPosts.length === 0 ? (
            <EmptyState emoji="📝" title={t("content.no_trips_posts", "No trip blog posts yet")} subtitle={admin ? t("content.create_first_trip_post", "Create your first trip blog post to get started.") : t("content.check_back_later", "Check back later.")} />
          ) : tripsPosts.map(p => (
            <div key={p.slug} onClick={() => openEditTrips(p)} style={{ display: "flex", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
              <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
              <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>/{p.slug}</div>
              <div style={{ flex: 1.5 }}><Badge label={p.is_published ? "Published" : "Draft"} color={p.is_published ? "green" : "gray"} /></div>
              <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{fmtDate(p.published_at)}</div>
              <div style={{ flex: 1, textAlign: "right" }}>
                {admin && (
                  <button onClick={(e) => handleDeleteTrips(p, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tours Blog Post Modal */}
      <Modal show={showToursModal} onClose={() => setShowToursModal(false)} title={editToursPost ? t("content.edit_tour_post", "Edit Tour Post") : t("content.new_tour_post", "New Tour Post")}
        footer={<><button onClick={() => setShowToursModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSaveTours} disabled={savingTours} style={s.btnPrimary}>{savingTours ? t("actions.saving", "Saving…") : editToursPost ? t("content.update_post", "Update Post") : t("content.create_post", "Create Post")}</button></>}
      >
        <Field label={t("form.title", "Title")}>
          <input type="text" style={s.input} value={toursForm.title} onChange={e => setToursForm(p => ({ ...p, title: e.target.value }))} placeholder="Post Title" />
        </Field>
        <Field label={t("form.cover_image", "Cover Image")}>
          <ImageDropzone 
            value={toursForm.image_url} 
            onChange={(val) => {
              if (val instanceof File) {
                setUploadingToursImage(true)
                uploadsApi.upload(val)
                  .then(res => {
                    setToursForm(p => ({ ...p, image_url: res.url }))
                    showToast("Image uploaded successfully")
                  })
                  .catch(err => showToast(err.message || "Upload failed", false))
                  .finally(() => setUploadingToursImage(false))
              } else {
                setToursForm(p => ({ ...p, image_url: "" }))
              }
            }} 
            uploading={uploadingToursImage} 
            label="Tours Cover Image"
          />
        </Field>
        <Field label={t("content.tag", "Tag")}>
          <input type="text" style={s.input} value={toursForm.tag} onChange={e => setToursForm(p => ({ ...p, tag: e.target.value }))} placeholder="Guide, News, Travel" />
        </Field>
        <Field label={t("content.post_url", "Post URL")}>
          <input type="text" style={s.input} value={toursForm.url} onChange={e => setToursForm(p => ({ ...p, url: e.target.value }))} placeholder="#" />
        </Field>
      </Modal>

      {/* Trips Blog Post Modal */}
      <Modal show={showTripsModal} onClose={() => setShowTripsModal(false)} title={editTripsPost ? t("content.edit_trip_post", "Edit Trip Post") : t("content.new_trip_post", "New Trip Post")}
        footer={<><button onClick={() => setShowTripsModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSaveTrips} disabled={savingTrips} style={s.btnPrimary}>{savingTrips ? t("actions.saving", "Saving…") : editTripsPost ? t("content.update_post", "Update Post") : t("content.create_post", "Create Post")}</button></>}
      >
        <Field label={t("form.title", "Title")}>
          <input type="text" style={s.input} value={tripsForm.title} onChange={e => setTripsForm(p => ({ ...p, title: e.target.value }))} placeholder="10 Tips for Solo Travel" />
        </Field>
        <Field label={t("content.slug", "Slug")}>
          <input type="text" style={{ ...s.input, background: editTripsPost ? C.bg : C.white }} disabled={!!editTripsPost} value={tripsForm.slug} onChange={e => setTripsForm(p => ({ ...p, slug: e.target.value }))} placeholder="10-tips-for-solo-travel" />
        </Field>
        <Field label={t("content.body", "Body")}>
          <textarea style={{ ...s.textarea, minHeight: 140 }} value={tripsForm.body} onChange={e => setTripsForm(p => ({ ...p, body: e.target.value }))} placeholder="Post content…" />
        </Field>
        <Field label={t("content.excerpt", "Excerpt")}>
          <textarea style={{ ...s.textarea, minHeight: 70 }} value={tripsForm.excerpt} onChange={e => setTripsForm(p => ({ ...p, excerpt: e.target.value }))} placeholder="Short summary shown in listings" />
        </Field>
        <Field label={t("form.cover_image", "Cover Image")}>
          <ImageDropzone 
            value={tripsForm.cover_image} 
            onChange={(val) => {
              if (val instanceof File) {
                setUploadingTripsImage(true)
                uploadsApi.upload(val)
                  .then(res => {
                    setTripsForm(p => ({ ...p, cover_image: res.url }))
                    showToast("Image uploaded successfully")
                  })
                  .catch(err => showToast(err.message || "Upload failed", false))
                  .finally(() => setUploadingTripsImage(false))
              } else {
                setTripsForm(p => ({ ...p, cover_image: "" }))
              }
            }} 
            uploading={uploadingTripsImage} 
            label="Trips Cover Image"
          />
        </Field>
        <Field label={t("content.tags", "Tags")}>
          <input type="text" style={s.input} value={tripsForm.tags} onChange={e => setTripsForm(p => ({ ...p, tags: e.target.value }))} placeholder="travel, tips, solo (comma separated)" />
        </Field>
        <div style={s.checkboxRow}>
          <input type="checkbox" id="post-published" checked={tripsForm.is_published} onChange={e => setTripsForm(p => ({ ...p, is_published: e.target.checked }))} />
          <label htmlFor="post-published" style={{ fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>{t("content.published_checkbox", "Published")}</label>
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
  const { t } = useLanguage()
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

  // Live updates: a tour package created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "tour_package.created" || event_type === "tour_package.updated" || event_type === "tour_package.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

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
        title={t("nav.packages", "Tour Packages")}
        subtitle={t("content.packages_subtitle", "Manage 4-hour, 8-hour, 2-day, or 3-day tour package structures.")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_package", "New Package")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1.5 }}>{t("content.duration_code", "DURATION CODE")}</div>
          <div style={{ flex: 3.5 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 5 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : packages.length === 0 ? (
          <EmptyState emoji="📦" title={t("content.no_packages", "No tour packages yet")} subtitle={admin ? t("content.create_first_package", "Create your first package to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : packages.map(p => (
          <div key={p.id} onClick={() => openEdit(p)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1.5, fontWeight: 700, color: C.primary, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.duration}</div>
            <div style={{ flex: 3.5, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{p.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(p, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editPackage ? t("content.edit_package", "Edit Package") : t("content.new_package", "New Package")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editPackage ? t("content.update_package", "Update Package") : t("content.create_package", "Create Package")}</button></>}
      >
        <Field label={t("content.duration_code_label", "Duration Code")}>
          <input type="text" style={s.input} value={form.duration} onChange={e => setForm(p => ({ ...p, duration: e.target.value }))} placeholder="e.g. 4H, 8H, 2D, 3D" />
        </Field>
        <Field label={t("form.title", "Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Half-Day Essentials" />
        </Field>
        <Field label={t("content.body_description_label", "Body Description")}>
          <textarea style={{ ...s.textarea, minHeight: 100 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Package details displayed on page..." />
        </Field>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  REVIEWS (Reviews section on the trips website)
// ════════════════════════════════════════
function ReviewsContent() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const [subTab, setSubTab] = useState("tours") // "tours" | "trips"

  // Tours reviews states
  const [toursReviews, setToursReviews] = useState([])
  const [toursLoading, setToursLoading] = useState(true)
  const [showToursModal, setShowToursModal] = useState(false)
  const [editToursReview, setEditToursReview] = useState(null)
  const [toursForm, setToursForm] = useState({ authorName: "", context: "Architectural Tour Barcelona", body: "" })
  const [savingTours, setSavingTours] = useState(false)

  // Trips reviews states
  const [tripsReviews, setTripsReviews] = useState([])
  const [tripsLoading, setTripsLoading] = useState(true)
  const [showTripsModal, setShowTripsModal] = useState(false)
  const [editTripsReview, setEditTripsReview] = useState(null)
  const [tripsForm, setTripsForm] = useState({ tripTitle: "", month: MONTHS[new Date().getMonth()], year: new Date().getFullYear(), content: "" })
  const [savingTrips, setSavingTrips] = useState(false)

  const [toast, showToast, closeToast] = useToast()

  // Load Tours reviews
  const loadTours = useCallback(() => {
    setToursLoading(true)
    reviewsApi.list()
      .then(res => setToursReviews(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setToursReviews([]))
      .finally(() => setToursLoading(false))
  }, [])

  // Load Trips reviews
  const loadTrips = useCallback(() => {
    setTripsLoading(true)
    siteReviewsApi.list()
      .then(res => setTripsReviews(Array.isArray(res) ? res : res?.data || []))
      .catch(() => setTripsReviews([]))
      .finally(() => setTripsLoading(false))
  }, [])

  useEffect(() => {
    loadTours()
    loadTrips()
  }, [loadTours, loadTrips])

  // Live updates: a review created/edited/deleted by another admin refreshes
  // both lists instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "review.created" || event_type === "review.updated" || event_type === "review.deleted") {
        loadTours()
        loadTrips()
      }
    })
    return unsubscribe
  }, [loadTours, loadTrips])

  // Handlers for Tours
  const openCreateTours = () => {
    setToursForm({ authorName: "", context: "Architectural Tour Barcelona", body: "" })
    setEditToursReview(null)
    setShowToursModal(true)
  }
  const openEditTours = (r) => {
    if (!admin) return
    setToursForm({ authorName: r.authorName || "", context: r.context || "", body: r.body || "" })
    setEditToursReview(r)
    setShowToursModal(true)
  }
  const handleSaveTours = () => {
    if (!toursForm.authorName.trim() || !toursForm.body.trim()) {
      showToast("Author name and review content are required", false)
      return
    }
    setSavingTours(true)
    const payload = { authorName: toursForm.authorName.trim(), context: toursForm.context.trim(), body: toursForm.body.trim() }
    const p = editToursReview ? reviewsApi.update(editToursReview.id, payload) : reviewsApi.create(payload)
    p.then(() => { loadTours(); setShowToursModal(false); showToast(editToursReview ? "Tour review updated" : "Tour review created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingTours(false))
  }
  const handleDeleteTours = (r, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete review by "${r.authorName}"? This cannot be undone.`)) return
    reviewsApi.delete(r.id)
      .then(() => { loadTours(); showToast("Tour review deleted") })
      .catch(e => showToast(e.message, false))
  }

  // Handlers for Trips
  const openCreateTrips = () => {
    setTripsForm({ tripTitle: "", month: MONTHS[new Date().getMonth()], year: new Date().getFullYear(), content: "" })
    setEditTripsReview(null)
    setShowTripsModal(true)
  }
  const openEditTrips = (r) => {
    if (!admin) return
    setTripsForm({ tripTitle: r.trip_title || "", month: r.month || MONTHS[0], year: r.year || new Date().getFullYear(), content: r.content || "" })
    setEditTripsReview(r)
    setShowTripsModal(true)
  }
  const handleSaveTrips = () => {
    if (!tripsForm.tripTitle.trim() || !tripsForm.content.trim()) {
      showToast("Trip title and content are required", false)
      return
    }
    setSavingTrips(true)
    const payload = { trip_title: tripsForm.tripTitle.trim(), month: tripsForm.month, year: Number(tripsForm.year), content: tripsForm.content.trim() }
    const p = editTripsReview ? siteReviewsApi.update(editTripsReview.id, payload) : siteReviewsApi.create(payload)
    p.then(() => { loadTrips(); setShowTripsModal(false); showToast(editTripsReview ? "Trip review updated" : "Trip review created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingTrips(false))
  }
  const handleDeleteTrips = (r, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete review for "${r.trip_title}"? This cannot be undone.`)) return
    siteReviewsApi.delete(r.id)
      .then(() => { loadTrips(); showToast("Trip review deleted") })
      .catch(e => showToast(e.message, false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.reviews", "Reviews")}
        subtitle={t("content.reviews_subtitle", "Manage client reviews shown on the public Tours and Trips websites.")}
        action={admin ? (
          <button 
            onClick={subTab === "tours" ? openCreateTours : openCreateTrips} 
            style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}
          >
            {Ico.plus()} {subTab === "tours" ? t("content.new_tour_review", "New Tour Review") : t("content.new_trip_review", "New Trip Review")}
          </button>
        ) : null}
      />

      {/* Sub-tab Selection */}
      <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 24, gap: 24 }}>
        <button 
          onClick={() => setSubTab("tours")} 
          style={{
            background: "none", border: "none", 
            borderBottom: subTab === "tours" ? `2px solid ${C.primary}` : "2px solid transparent", 
            color: subTab === "tours" ? C.primary : C.muted, 
            fontWeight: 600, fontSize: "0.85rem", padding: "8px 4px 12px 4px", 
            cursor: "pointer", fontFamily: "inherit"
          }}
        >
          {t("content.tours_reviews", "Tours Website Reviews")}
        </button>
        <button 
          onClick={() => setSubTab("trips")} 
          style={{
            background: "none", border: "none", 
            borderBottom: subTab === "trips" ? `2px solid ${C.primary}` : "2px solid transparent", 
            color: subTab === "trips" ? C.primary : C.muted, 
            fontWeight: 600, fontSize: "0.85rem", padding: "8px 4px 12px 4px", 
            cursor: "pointer", fontFamily: "inherit"
          }}
        >
          {t("content.trips_reviews", "Trips Website Reviews")}
        </button>
      </div>

      {subTab === "tours" ? (
        // Tours Reviews list
        <div style={s.cardFlat}>
          <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
            <div style={{ flex: 3 }}>{t("content.author", "AUTHOR")}</div>
            <div style={{ flex: 3 }}>{t("content.context_tour", "CONTEXT / TOUR")}</div>
            <div style={{ flex: 5 }}>{t("content.content", "CONTENT")}</div>
            <div style={{ flex: 1 }}></div>
          </div>

          {toursLoading ? (
            <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
          ) : toursReviews.length === 0 ? (
            <EmptyState emoji="⭐" title={t("content.no_tours_reviews", "No tour reviews yet")} subtitle={admin ? t("content.create_first_tour_review", "Create your first tour review to get started.") : t("content.check_back_later", "Check back later.")} />
          ) : toursReviews.map(r => (
            <div key={r.id} onClick={() => openEditTours(r)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
              <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{r.authorName}</div>
              <div style={{ flex: 3, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{r.context}</div>
              <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{r.body}"</div>
              <div style={{ flex: 1, textAlign: "right" }}>
                {admin && (
                  <button onClick={(e) => handleDeleteTours(r, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Trips Reviews list
        <div style={s.cardFlat}>
          <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
            <div style={{ flex: 3 }}>{t("content.trip_title", "TRIP TITLE")}</div>
            <div style={{ flex: 2 }}>{t("content.month_year", "MONTH / YEAR")}</div>
            <div style={{ flex: 6 }}>{t("content.content", "CONTENT")}</div>
            <div style={{ flex: 1 }}></div>
          </div>

          {tripsLoading ? (
            <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
          ) : tripsReviews.length === 0 ? (
            <EmptyState emoji="⭐" title={t("content.no_trips_reviews", "No trip reviews yet")} subtitle={admin ? t("content.create_first_trip_review", "Create your first trip review to get started.") : t("content.check_back_later", "Check back later.")} />
          ) : tripsReviews.map(r => (
            <div key={r.id} onClick={() => openEditTrips(r)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
              <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{r.trip_title}</div>
              <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{r.month} {r.year}</div>
              <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{r.content}"</div>
              <div style={{ flex: 1, textAlign: "right" }}>
                {admin && (
                  <button onClick={(e) => handleDeleteTrips(r, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tours Review Modal */}
      <Modal show={showToursModal} onClose={() => setShowToursModal(false)} title={editToursReview ? t("content.edit_tour_review", "Edit Tour Review") : t("content.new_tour_review", "New Tour Review")}
        footer={<><button onClick={() => setShowToursModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSaveTours} disabled={savingTours} style={s.btnPrimary}>{savingTours ? t("actions.saving", "Saving…") : editToursReview ? t("content.update_review", "Update Review") : t("content.create_review", "Create Review")}</button></>}
      >
        <Field label={t("content.author_name_label", "Author Name")}>
          <input type="text" style={s.input} value={toursForm.authorName} onChange={e => setToursForm(p => ({ ...p, authorName: e.target.value }))} placeholder="e.g. John Doe" />
        </Field>
        <Field label={t("content.context_tour_label", "Context / Tour")}>
          <input type="text" style={s.input} value={toursForm.context} onChange={e => setToursForm(p => ({ ...p, context: e.target.value }))} placeholder="e.g. Architectural Tour Barcelona" />
        </Field>
        <Field label={t("content.review_content_label", "Review Content")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={toursForm.body} onChange={e => setToursForm(p => ({ ...p, body: e.target.value }))} placeholder="Review text…" />
        </Field>
      </Modal>

      {/* Trips Review Modal */}
      <Modal show={showTripsModal} onClose={() => setShowTripsModal(false)} title={editTripsReview ? t("content.edit_trip_review", "Edit Trip Review") : t("content.new_trip_review", "New Trip Review")}
        footer={<><button onClick={() => setShowTripsModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSaveTrips} disabled={savingTrips} style={s.btnPrimary}>{savingTrips ? t("actions.saving", "Saving…") : editTripsReview ? t("content.update_review", "Update Review") : t("content.create_review", "Create Review")}</button></>}
      >
        <Field label={t("content.trip_title_label", "Trip Title")}>
          <input type="text" style={s.input} value={tripsForm.tripTitle} onChange={e => setTripsForm(p => ({ ...p, tripTitle: e.target.value }))} placeholder="e.g. Japan" />
        </Field>
        <Field label={t("form.month", "Month")}>
          <select style={{ ...s.input, cursor: "pointer" }} value={tripsForm.month} onChange={e => setTripsForm(p => ({ ...p, month: e.target.value }))}>
            {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label={t("form.year", "Year")}>
          <input type="number" style={s.input} value={tripsForm.year} onChange={e => setTripsForm(p => ({ ...p, year: e.target.value }))} placeholder={String(new Date().getFullYear())} />
        </Field>
        <Field label={t("content.content", "Content")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={tripsForm.content} onChange={e => setTripsForm(p => ({ ...p, content: e.target.value }))} placeholder="Review text…" />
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
  const { t } = useLanguage()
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

  // Live updates: a testimonial created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "testimonial.created" || event_type === "testimonial.updated" || event_type === "testimonial.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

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
        title={t("content.testimonials_title", "Testimonials & Reviews")}
        subtitle={t("content.testimonials_subtitle", "Manage client review quotes shown on Workshops, Talks, and Event pages.")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_quote", "New Quote")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2 }}>{t("content.tag_section", "TAG / SECTION")}</div>
          <div style={{ flex: 3 }}>{t("content.author", "AUTHOR")}</div>
          <div style={{ flex: 5 }}>{t("content.quote_header", "QUOTE")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : testimonials.length === 0 ? (
          <EmptyState emoji="💬" title={t("content.no_testimonials", "No testimonials yet")} subtitle={admin ? t("content.create_first_quote", "Create your first quote to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : testimonials.map(item => (
          <div key={item.id} onClick={() => openEdit(item)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 2 }}><Badge label={item.tag} color={item.tag === "workshops" ? "purple" : item.tag === "talks" ? "blue" : "events"} /></div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{item.authorName}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit", fontStyle: "italic" }}>"{item.quote}"</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(item, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editTestimonial ? t("content.edit_testimonial", "Edit Testimonial") : t("content.new_testimonial", "New Testimonial")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editTestimonial ? t("content.update_testimonial", "Update Testimonial") : t("content.create_testimonial", "Create Testimonial")}</button></>}
      >
        <Field label={t("content.section_tag", "Section Tag")}>
          <select style={{ ...s.input, cursor: "pointer" }} value={form.tag} onChange={e => setForm(p => ({ ...p, tag: e.target.value }))}>
            <option value="workshops">{t("content.workshops", "Workshops")}</option>
            <option value="talks">{t("content.talks", "Talks")}</option>
            <option value="events">{t("content.events", "Events")}</option>
          </select>
        </Field>
        <Field label={t("content.author_name_label", "Author Name")}>
          <input type="text" style={s.input} value={form.authorName} onChange={e => setForm(p => ({ ...p, authorName: e.target.value }))} placeholder="e.g. Barcelona University Representative" />
        </Field>
        <Field label={t("content.quote_label", "Quote")}>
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
  const { t } = useLanguage()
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
        title={t("nav.event_categories", "Event Categories")}
        subtitle={t("content.event_categories_subtitle", "Manage categories shown on the Events page (Congresses, Conventions, Fairs, Seminars).")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_category", "New Category")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>{t("content.sort", "SORT")}</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 6 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : categories.length === 0 ? (
          <EmptyState emoji="📂" title={t("content.no_categories", "No categories yet")} subtitle={admin ? t("content.create_first_category", "Create your first category to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : categories.map(c => (
          <div key={c.id} onClick={() => openEdit(c)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{c.sort_order}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{c.title}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{c.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(c, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editCategory ? t("content.edit_category", "Edit Category") : t("content.new_category", "New Category")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editCategory ? t("content.update_category", "Update Category") : t("content.create_category", "Create Category")}</button></>}
      >
        <Field label={t("content.category_title_label", "Category Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Congresses" />
        </Field>
        <Field label={t("content.sort_order_label", "Sort Order")}>
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label={t("form.description", "Description")}>
          <textarea style={{ ...s.textarea, minHeight: 120 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Description body..." />
        </Field>
        <Field label={t("content.image_urls_label", "Image URLs (comma-separated)")}>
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
  const { t } = useLanguage()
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

  // Live updates: an event offer created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "event_offer.created" || event_type === "event_offer.updated" || event_type === "event_offer.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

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
        title={t("nav.event_offers", "Event Offers")}
        subtitle={t("content.event_offers_subtitle", "Manage offer columns shown on the Events page (Congress Locations, Design-forward Hotels, Catering, etc.).")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_offer", "New Offer")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>{t("content.sort", "SORT")}</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 6 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : offers.length === 0 ? (
          <EmptyState emoji="🎁" title={t("content.no_offers", "No offers yet")} subtitle={admin ? t("content.create_first_offer", "Create your first offer to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : offers.map(o => (
          <div key={o.id} onClick={() => openEdit(o)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{o.sort_order}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{o.title}</div>
            <div style={{ flex: 6, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{o.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(o, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editOffer ? t("content.edit_offer", "Edit Offer") : t("content.new_offer", "New Offer")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editOffer ? t("content.update_offer", "Update Offer") : t("content.create_offer", "Create Offer")}</button></>}
      >
        <Field label={t("content.offer_title_label", "Offer Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Congress Locations" />
        </Field>
        <Field label={t("content.sort_order_label", "Sort Order")}>
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label={t("form.description", "Description")}>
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
  const { t } = useLanguage()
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
        title={t("nav.event_steps", "Event Process Steps")}
        subtitle={t("content.event_steps_subtitle", "Manage the 'How We Work' process flow steps shown on the Events page.")}
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} {t("content.new_step", "New Step")}</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 1 }}>{t("content.sort", "SORT")}</div>
          <div style={{ flex: 2 }}>{t("content.step_number_header", "STEP #")}</div>
          <div style={{ flex: 3 }}>{t("form.title", "TITLE")}</div>
          <div style={{ flex: 5 }}>{t("content.body_header", "BODY")}</div>
          <div style={{ flex: 1 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>
        ) : steps.length === 0 ? (
          <EmptyState emoji="👣" title={t("content.no_steps", "No steps yet")} subtitle={admin ? t("content.create_first_step", "Create your first step to get started.") : t("content.check_back_later", "Check back later.")} />
        ) : steps.map(step => (
          <div key={step.id} onClick={() => openEdit(step)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 1, color: C.muted, fontSize: "0.83rem", fontFamily: "inherit" }}>{step.sort_order}</div>
            <div style={{ flex: 2, fontWeight: 700, color: C.primary, fontSize: "0.875rem", fontFamily: "inherit" }}>{step.step_number}</div>
            <div style={{ flex: 3, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{step.title}</div>
            <div style={{ flex: 5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{step.body}</div>
            <div style={{ flex: 1, textAlign: "right" }}>
              {admin && (
                <button onClick={(e) => handleDelete(step, e)} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer" }}>{t("actions.delete", "Delete")}</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editStep ? t("content.edit_step", "Edit Step") : t("content.new_step", "New Step")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.saving", "Saving…") : editStep ? t("content.update_step", "Update Step") : t("content.create_step", "Create Step")}</button></>}
      >
        <Field label={t("content.step_number_label", "Step Number Label")}>
          <input type="text" style={s.input} value={form.step_number} onChange={e => setForm(p => ({ ...p, step_number: e.target.value }))} placeholder="e.g. 01" />
        </Field>
        <Field label={t("content.step_title_label", "Step Title")}>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Conceptualisation" />
        </Field>
        <Field label={t("content.sort_order_label", "Sort Order")}>
          <input type="number" style={s.input} value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
        </Field>
        <Field label={t("form.description", "Description")}>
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
  const { t } = useLanguage()
  const admin = isAdmin()
  const [toursForm, setToursForm] = useState({ collaborators: 0, cities: 0, countries: 0, personsPerYear: 0, clients: 0 })
  const [tripsForm, setTripsForm] = useState({ countriesVisited: "", clientsPerYear: "" })
  const [loading, setLoading] = useState(true)
  const [savingTours, setSavingTours] = useState(false)
  const [savingTrips, setSavingTrips] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const loadStats = useCallback(() => {
    setLoading(true)
    Promise.all([
      statsApi.get().catch(() => ({})),
      siteStatsApi.get().catch(() => ({}))
    ]).then(([toursRes, tripsRes]) => {
      setToursForm({
        collaborators: toursRes.collaborators || 0,
        cities: toursRes.cities || 0,
        countries: toursRes.countries || 0,
        personsPerYear: toursRes.personsPerYear || 0,
        clients: toursRes.clients || 0,
      })
      setTripsForm({
        countriesVisited: tripsRes.countries_visited || "",
        clientsPerYear: tripsRes.clients_per_year || "",
      })
    }).catch(() => {
      showToast("Failed to load statistics", false)
    }).finally(() => {
      setLoading(false)
    })
  }, [showToast])

  useEffect(() => { loadStats() }, [loadStats])

  // Live updates: Tours Website Stats or Trips Website Stats edited by another
  // admin refreshes both instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "stats.updated") {
        loadStats()
      }
    })
    return unsubscribe
  }, [loadStats])

  const handleSaveTours = (e) => {
    e.preventDefault()
    if (!admin) return
    setSavingTours(true)
    statsApi.update({
      collaborators: Number(toursForm.collaborators || 0),
      cities: Number(toursForm.cities || 0),
      countries: Number(toursForm.countries || 0),
      personsPerYear: Number(toursForm.personsPerYear || 0),
      clients: Number(toursForm.clients || 0),
    })
      .then(() => showToast("Tours statistics updated successfully!"))
      .catch(e => showToast(e.message || "Failed to update Tours stats", false))
      .finally(() => setSavingTours(false))
  }

  const handleSaveTrips = (e) => {
    e.preventDefault()
    if (!admin) return
    setSavingTrips(true)
    siteStatsApi.update({
      countries_visited: tripsForm.countriesVisited,
      clients_per_year: tripsForm.clientsPerYear,
    })
      .then(() => showToast("Trips statistics updated successfully!"))
      .catch(e => showToast(e.message || "Failed to update Trips stats", false))
      .finally(() => setSavingTrips(false))
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>

  return (
    <div style={{ maxWidth: 800 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.stats", "Company Statistics")}
        subtitle={t("content.stats_subtitle", "Configure the statistics numbers displayed on the public Tours and Trips websites.")}
      />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: 24, alignItems: "start" }}>
        
        {/* Tours Stats Form */}
        <form onSubmit={handleSaveTours} style={s.card}>
          <h3 style={{ margin: "0 0 16px 0", fontSize: "1rem", fontWeight: 600, color: C.dark }}>{t("content.tours_stats_title", "Tours Website Stats")}</h3>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.76rem", color: C.muted }}>{t("content.tours_stats_subtitle", "Shown on the public tours website's About page.")}</p>
          
          <Field label={t("content.collaborators", "Collaborators")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.collaborators}
              onChange={e => setToursForm(p => ({ ...p, collaborators: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.cities", "Cities")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.cities}
              onChange={e => setToursForm(p => ({ ...p, cities: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.countries", "Countries")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.countries}
              onChange={e => setToursForm(p => ({ ...p, countries: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.persons_per_year", "Persons Per Year")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.personsPerYear}
              onChange={e => setToursForm(p => ({ ...p, personsPerYear: e.target.value }))}
              required
            />
          </Field>
          <Field label={t("content.clients", "Clients")}>
            <input
              type="number"
              style={s.input}
              disabled={!admin || savingTours}
              value={toursForm.clients}
              onChange={e => setToursForm(p => ({ ...p, clients: e.target.value }))}
              required
            />
          </Field>

          {admin && (
            <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" disabled={savingTours} style={s.btnPrimary}>
                {savingTours ? t("actions.saving", "Saving…") : t("content.save_tours_stats", "Save Tours Stats")}
              </button>
            </div>
          )}
        </form>

        {/* Trips Stats Form */}
        <form onSubmit={handleSaveTrips} style={s.card}>
          <h3 style={{ margin: "0 0 16px 0", fontSize: "1rem", fontWeight: 600, color: C.dark }}>{t("content.trips_stats_title", "Trips Website Stats")}</h3>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.76rem", color: C.muted }}>{t("content.trips_stats_subtitle", "Shown on the trips website's About page. Entered manually.")}</p>
          
          <Field label={t("content.countries_visited", "Countries Visited")}>
            <input
              type="text"
              style={s.input}
              disabled={!admin || savingTrips}
              value={tripsForm.countriesVisited}
              onChange={e => setTripsForm(p => ({ ...p, countriesVisited: e.target.value }))}
              placeholder="e.g. 50"
              required
            />
          </Field>
          <Field label={t("content.clients_per_year", "Clients Per Year")}>
            <input
              type="text"
              style={s.input}
              disabled={!admin || savingTrips}
              value={tripsForm.clientsPerYear}
              onChange={e => setTripsForm(p => ({ ...p, clientsPerYear: e.target.value }))}
              placeholder="e.g. 20,000"
              required
            />
          </Field>

          {admin && (
            <div style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" disabled={savingTrips} style={s.btnPrimary}>
                {savingTrips ? t("actions.saving", "Saving…") : t("content.save_trips_stats", "Save Trips Stats")}
              </button>
            </div>
          )}
        </form>

      </div>
    </div>
  )
}

function PageGalleriesContent() {
  const { t } = useLanguage()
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

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading…")}</div>

  return (
    <div>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.page_galleries", "Page Galleries")}
        subtitle={t("content.page_galleries_subtitle", "Manage multiple image URLs for different pages in the Tours portal.")}
      />

      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}`, background: C.bg }}>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>{t("content.page_slug", "Page Slug")}</th>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>{t("content.image_count", "Image Count")}</th>
              <th style={{ padding: "12px 16px", fontSize: "0.75rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>{t("content.urls_preview", "URLs Preview")}</th>
              {admin && <th style={{ width: 80, padding: "12px 16px" }}></th>}
            </tr>
          </thead>
          <tbody>
            {galleries.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: "32px 16px", textAlign: "center", color: C.muted, fontSize: "0.85rem" }}>
                  {t("content.no_page_galleries", "No page galleries found. Run seed.py to initialize.")}
                </td>
              </tr>
            ) : (
              galleries.map(g => (
                <tr key={g.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "16px", fontSize: "0.85rem", fontWeight: 600, color: C.dark }}>{g.page_slug}</td>
                  <td style={{ padding: "16px", fontSize: "0.85rem", color: C.mid }}>{g.images?.length || 0} {t("content.images_plural", "images")}</td>
                  <td style={{ padding: "16px", fontSize: "0.75rem", color: C.muted, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {g.image_urls || t("content.no_images_preview", "(No images)")}
                  </td>
                  {admin && (
                    <td style={{ padding: "16px", textAlign: "right" }}>
                      <button onClick={() => openEdit(g)} style={s.btnGhost}>{t("actions.edit", "Edit")}</button>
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
                {t("content.edit_gallery_title", "Edit Gallery:")} {editGallery.page_slug}
              </h3>
              <button onClick={() => setShowModal(false)} style={s.btnIcon}>{Ico.x()}</button>
            </div>
            
            <div style={{ padding: 24 }}>
              <Field label={t("content.image_urls_label", "Image URLs (comma-separated)")}>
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
              <button onClick={() => setShowModal(false)} disabled={saving} style={s.btnGhost}>{t("actions.cancel", "Cancel")}</button>
              <button onClick={handleSave} disabled={saving} style={s.btnPrimary}>
                {saving ? t("actions.saving", "Saving…") : t("content.save_gallery", "Save Gallery")}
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
  const { t } = useLanguage()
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
      case "news": return <NewsPage embed={true} />
      default: return null
    }
  }

  return (
    <DashboardShell>
      <div style={{ display: "flex", width: "100%", minHeight: "calc(100vh - 64px)", background: "#F9FAFB" }}>
        <aside style={{ width: 240, flexShrink: 0, background: C.white, borderRight: `1px solid ${C.border}`, padding: 24, boxSizing: "border-box" }}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {TABS.map(tab => {
              const active = activeTab === tab.id
              return (
                <li key={tab.id}>
                  <button onClick={() => navigate(`/content/${tab.id}`)} style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: 8,
                    fontFamily: "inherit",
                    fontSize: "0.82rem",
                    fontWeight: active ? 600 : 500,
                    color: active ? C.primary : C.mid,
                    background: active ? "#F3F4F6" : "transparent",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                  }}>
                    {t("nav." + tab.id.replace(/-/g, "_"), tab.label)}
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>

        <main style={{ flex: 1, minWidth: 0, padding: "32px 40px", overflow: "auto" }}>
          {renderContent()}
        </main>
      </div>
    </DashboardShell>
  )
}
