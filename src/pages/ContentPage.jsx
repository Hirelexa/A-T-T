import { useState, useEffect, useCallback } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { contentApi, isAdmin } from "../lib/api"

const TABS = [
  { id: "pages", label: "Pages" },
  { id: "posts", label: "Blog Posts" },
]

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
//  PAGES
// ════════════════════════════════════════
const EMPTY_PAGE_FORM = { title: "", slug: "", body: "", seo_title: "", seo_description: "", is_published: false }

function PagesContent() {
  const admin = isAdmin()
  const [pages, setPages] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editPage, setEditPage] = useState(null)
  const [form, setForm] = useState(EMPTY_PAGE_FORM)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    contentApi.listPages().then(setPages).catch(() => setPages([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm(EMPTY_PAGE_FORM); setEditPage(null); setShowModal(true) }
  const openEdit = (p) => {
    if (!admin) return
    setForm({ title: p.title || "", slug: p.slug || "", body: p.body || "", seo_title: p.seo_title || "", seo_description: p.seo_description || "", is_published: !!p.is_published })
    setEditPage(p)
    setShowModal(true)
  }

  const handleSave = () => {
    if (!form.title.trim() || (!editPage && !form.slug.trim()) || !form.body.trim()) {
      showToast("Title, slug and body are required", false)
      return
    }
    setSaving(true)
    const payload = editPage
      ? { title: form.title, body: form.body, seo_title: form.seo_title, seo_description: form.seo_description, is_published: form.is_published }
      : { title: form.title, slug: form.slug, body: form.body, seo_title: form.seo_title, seo_description: form.seo_description, is_published: form.is_published }
    const p = editPage ? contentApi.updatePage(editPage.slug, payload) : contentApi.createPage(payload)
    p.then(() => { load(); setShowModal(false); showToast(editPage ? "Page updated" : "Page created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Pages"
        subtitle="Manage static site pages such as About, Terms, and Privacy Policy."
        action={admin ? <button onClick={openCreate} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} New Page</button> : null}
      />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2.5 }}>TITLE</div>
          <div style={{ flex: 2 }}>SLUG</div>
          <div style={{ flex: 1 }}>STATUS</div>
          <div style={{ flex: 1.5 }}>CREATED</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : pages.length === 0 ? (
          <EmptyState emoji="📄" title="No pages yet" subtitle={admin ? "Create your first page to get started." : "Check back later."} />
        ) : pages.map(p => (
          <div key={p.slug} onClick={() => openEdit(p)} style={{ display: "flex", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.bg}`, cursor: admin ? "pointer" : "default" }}>
            <div style={{ flex: 2.5, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{p.title}</div>
            <div style={{ flex: 2, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>/{p.slug}</div>
            <div style={{ flex: 1 }}><Badge label={p.is_published ? "Published" : "Draft"} color={p.is_published ? "green" : "gray"} /></div>
            <div style={{ flex: 1.5, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{fmtDate(p.created_at)}</div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editPage ? "Edit Page" : "New Page"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editPage ? "Update Page" : "Create Page"}</button></>}
      >
        <Field label="Title">
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="About Us" />
        </Field>
        <Field label="Slug">
          <input type="text" style={{ ...s.input, background: editPage ? C.bg : C.white }} disabled={!!editPage} value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} placeholder="about-us" />
        </Field>
        <Field label="Body">
          <textarea style={{ ...s.textarea, minHeight: 140 }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Page content…" />
        </Field>
        <Field label="SEO Title">
          <input type="text" style={s.input} value={form.seo_title} onChange={e => setForm(p => ({ ...p, seo_title: e.target.value }))} placeholder="Optional SEO title" />
        </Field>
        <Field label="SEO Description">
          <textarea style={{ ...s.textarea, minHeight: 70 }} value={form.seo_description} onChange={e => setForm(p => ({ ...p, seo_description: e.target.value }))} placeholder="Optional SEO description" />
        </Field>
        <div style={s.checkboxRow}>
          <input type="checkbox" id="page-published" checked={form.is_published} onChange={e => setForm(p => ({ ...p, is_published: e.target.checked }))} />
          <label htmlFor="page-published" style={{ fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>Published</label>
        </div>
      </Modal>
    </div>
  )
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
//  MAIN PAGE
// ════════════════════════════════════════
export default function ContentPage() {
  const [activeTab, setActiveTab] = useState("pages")

  const renderContent = () => {
    switch (activeTab) {
      case "pages": return <PagesContent />
      case "posts": return <PostsContent />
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
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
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
