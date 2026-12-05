import React, { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { ExternalLink, Search, Pencil, X, RefreshCw, Link2, TriangleAlert } from "lucide-react"
import { cmsPagesApi, tripsApi, uploadsApi } from "../lib/api"
import { loadTripsSiteUrls, urlSuggestions, getTripsSiteOrigin, URL_TYPES, NON_CUSTOM_CMS_PAGES } from "../lib/siteUrls"
import SeoEditor, { copySeoEntry } from "./SeoEditor"
import ImageDropzone from "./ImageDropzone"

// Content → "Website Pages & URLs" (client feedback 05/12, contracts C4/C5,
// items #11–#16): every URL of the Trips website in one list (core pages,
// custom pages, trips, Make Your Own trips, redirects) with search, type
// filter, Open, SEO and — for custom pages and trips — Edit URL. Changing a
// URL makes the backend store a redirect old → new. Custom pages are created
// and edited here too (images upload and save straight away).

const C = {
  primary: "#2563EB",
  primaryHover: "#1D4ED8",
  coral: "#FF6B5A",
  coralHover: "#E05342",
  dark: "#111827",
  mid: "#374151",
  muted: "#6B7280",
  subtle: "#9CA3AF",
  border: "#E5E7EB",
  bg: "#F9FAFB",
  white: "#FFFFFF",
  green: "#22C55E",
  greenBg: "#DCFCE7",
  greenText: "#166534",
  red: "#EF4444",
  redBg: "#FEE2E2",
  redText: "#991B1B",
  blueBg: "#EFF6FF",
  blueText: "#1D4ED8",
  amber: "#B45309",
  amberBg: "#FEF3C7",
}

const s = {
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "24px", marginBottom: 20 },
  pageTitle: { fontSize: "1.35rem", fontWeight: 700, color: C.dark, margin: "0 0 4px", fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem", color: C.muted, margin: "0 0 24px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 38, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  btnPrimary: { height: 38, padding: "0 18px", border: "none", borderRadius: 6, background: C.coral, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6 },
  btnGhost: { height: 36, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4, textDecoration: "none", boxSizing: "border-box" },
  btnDanger: { height: 34, padding: "0 12px", border: `1px solid #FCA5A5`, borderRadius: 6, background: "#FEF2F2", color: C.redText, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 },
  btnIcon: { width: 32, height: 32, border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.mid },
  rowBtn: { height: 28, padding: "0 10px", fontSize: "0.7rem" },
  hint: { fontSize: "0.72rem", color: C.subtle, marginTop: 4, lineHeight: 1.45 },
}

const TYPE_BADGE = {
  core: { bg: C.blueBg, fg: C.blueText },
  page: { bg: C.greenBg, fg: C.greenText },
  trip: { bg: "#EDE9FE", fg: "#6D28D9" },
  mot: { bg: "#FFEDD5", fg: "#9A3412" },
  redirect: { bg: "#F3F4F6", fg: C.mid },
}
const typeLabel = (code) => URL_TYPES.find(t => t.code === code)?.label || code

const DATALIST_ID = "custom-pages-url-suggestions"

const DEFAULT_SECTIONS_CONFIG = [
  {
    key: "hero",
    label: "Hero Banner",
    fields: [
      { name: "title", label: "Page Heading", type: "text" },
      { name: "subtitle", label: "Subtitle / Tagline", type: "textarea" },
      { name: "image_url", label: "Hero Banner Image", type: "image" },
    ],
  },
  {
    key: "main_content",
    label: "Main Content",
    fields: [
      { name: "title", label: "Section Heading", type: "text" },
      { name: "subtitle", label: "Eyebrow / Category Tag", type: "text" },
      { name: "body", label: "Body Text / Description", type: "textarea" },
      { name: "image_url", label: "Supporting Image", type: "image" },
    ],
  },
  {
    key: "gallery",
    label: "Highlights & Features (Cards)",
    hasItems: true,
    itemsLabel: "Feature Cards / List Items",
    fields: [
      { name: "title", label: "Highlights Section Heading", type: "text" },
      { name: "subtitle", label: "Subheading", type: "text" },
    ],
  },
  {
    key: "cta",
    label: "Call to Action",
    fields: [
      { name: "title", label: "Action Title", type: "text" },
      { name: "subtitle", label: "Action Subtitle / Note", type: "text" },
      { name: "body", label: "Button Label (e.g. Contact Us or Book Now)", type: "text" },
      { name: "image_url", label: "Button Destination URL (e.g. /contact)", type: "url" },
    ],
  },
]

const LANGS = [
  { code: "ENG", label: "English" },
  { code: "ESP", label: "Spanish" },
  { code: "FRA", label: "French" },
]

const slugifyValue = (val) => String(val || "")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "")

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div style={{
      position: "fixed",
      bottom: 24,
      right: 24,
      zIndex: 10001,
      background: toast.ok ? C.green : C.red,
      color: "#fff",
      padding: "12px 20px",
      borderRadius: 8,
      fontWeight: 600,
      fontSize: "0.85rem",
      boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
      maxWidth: 480,
    }}>
      {toast.message}
    </div>
  )
}

function Modal({ title, onClose, children, width = 640 }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{ background: "#fff", borderRadius: 12, width, maxWidth: "100%", maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.2)" }}>
        <div style={{ padding: "16px 22px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: C.dark, fontFamily: "inherit", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" style={{ ...s.btnIcon, border: "none" }}><X size={18} /></button>
        </div>
        <div style={{ padding: 22, overflowY: "auto" }}>{children}</div>
      </div>
    </div>
  )
}

/** Edit the URL (slug) of a custom page or a trip. */
function EditUrlModal({ row, onClose, onDone }) {
  const prefix = row.type === "page" ? "/pages/" : "/trips/"
  const [value, setValue] = useState(row.slug || "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState(null) // { oldPath, newPath, adjusted, seoCopied }
  const nextSlug = slugifyValue(value)
  const newPath = `${prefix}${nextSlug}`
  const unchanged = nextSlug === row.slug

  const save = async () => {
    if (!nextSlug) { setError("Enter a URL slug (letters, numbers and -)"); return }
    if (row.type === "page" && NON_CUSTOM_CMS_PAGES.has(nextSlug)) { setError(`"${nextSlug}" is reserved`); return }
    if (unchanged) { onClose(); return }
    setSaving(true)
    setError("")
    try {
      let savedSlug = nextSlug
      if (row.type === "page") {
        const res = await cmsPagesApi.updatePage(row.slug, { slug: nextSlug })
        savedSlug = res?.slug || nextSlug
      } else {
        const res = await tripsApi.update(row.id, { slug: nextSlug })
        savedSlug = res?.slug || nextSlug
      }
      const finalPath = `${prefix}${savedSlug}`
      // Keep the SEO settings of the page on its new URL.
      const seoCopied = await copySeoEntry(row.path, finalPath)
      setResult({ oldPath: row.path, newPath: finalPath, adjusted: savedSlug !== nextSlug, seoCopied })
      onDone?.({ ...row, slug: savedSlug, path: finalPath })
    } catch (e) {
      setError(e?.message || "The URL could not be changed")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Edit URL — ${row.label}`} onClose={onClose} width={600}>
      {result ? (
        <div>
          <div style={{ padding: "12px 14px", borderRadius: 8, background: C.greenBg, color: C.greenText, fontSize: "0.85rem", fontWeight: 600, marginBottom: 12 }}>
            URL changed. New URL: <span style={{ fontFamily: "monospace" }}>{result.newPath}</span>
          </div>
          {result.adjusted && (
            <div style={{ fontSize: "0.8rem", color: C.amber, marginBottom: 10 }}>
              The URL you typed was already used, so the server made it unique: <strong style={{ fontFamily: "monospace" }}>{result.newPath}</strong>.
            </div>
          )}
          <div style={{ fontSize: "0.8rem", color: C.mid, lineHeight: 1.5 }}>
            Visitors and search engines opening <span style={{ fontFamily: "monospace" }}>{result.oldPath}</span> are redirected to the new URL (it appears in the list as a redirect).
            {result.seoCopied ? " Its SEO settings were copied to the new URL." : ""}
            {" "}Menu links and texts that point to the old URL keep working through the redirect — update them when you can.
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
            <a href={`${getTripsSiteOrigin()}${result.newPath}`} target="_blank" rel="noreferrer" style={s.btnGhost}>Open <ExternalLink size={12} /></a>
            <button type="button" onClick={onClose} style={{ ...s.btnPrimary, background: C.primary }}>Done</button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ fontSize: "0.8rem", color: C.muted, marginBottom: 14 }}>
            Current URL: <span style={{ fontFamily: "monospace", color: C.dark }}>{row.path}</span>
          </div>
          <label style={s.label} htmlFor="edit-url-slug">New URL</label>
          <div style={{ display: "flex", alignItems: "center" }}>
            <span style={{ background: "#eee", border: `1px solid ${C.border}`, borderRight: "none", padding: "0 10px", height: 38, display: "flex", alignItems: "center", fontSize: "0.78rem", color: C.mid, borderRadius: "6px 0 0 6px", fontFamily: "monospace", whiteSpace: "nowrap" }}>
              {prefix}
            </span>
            <input
              id="edit-url-slug"
              type="text"
              autoFocus
              style={{ ...s.input, borderRadius: "0 6px 6px 0" }}
              value={value}
              onChange={e => { setValue(e.target.value); setError("") }}
              onKeyDown={e => { if (e.key === "Enter") save() }}
            />
          </div>
          <div style={s.hint}>
            Will be saved as <span style={{ fontFamily: "monospace" }}>{newPath}</span> (lowercase letters, numbers and -).
            {row.type === "trip" ? " If another trip already uses it, the server adds a number (-2, -3…)." : ""}
          </div>
          {!unchanged && nextSlug && (
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 14, padding: "10px 12px", borderRadius: 8, background: C.amberBg, border: "1px solid #FCD34D", color: C.amber, fontSize: "0.8rem", lineHeight: 1.5 }}>
              <TriangleAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                The old URL <strong style={{ fontFamily: "monospace" }}>{row.path}</strong> will <strong>redirect</strong> to <strong style={{ fontFamily: "monospace" }}>{newPath}</strong>.
                Shared links and Google keep working, but update menu links and texts that use the old URL.
              </span>
            </div>
          )}
          {error && <div style={{ marginTop: 12, color: C.redText, fontSize: "0.8rem", fontWeight: 600 }}>{error}</div>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
            <button type="button" onClick={onClose} style={s.btnGhost}>Cancel</button>
            <button type="button" onClick={save} disabled={saving || unchanged || !nextSlug} style={{ ...s.btnPrimary, background: C.primary, opacity: saving || unchanged || !nextSlug ? 0.6 : 1 }}>
              {saving ? "Saving…" : "Change URL"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function CustomPagesContent() {
  const navigate = useNavigate()
  const [rows, setRows] = useState([])
  const [sourceErrors, setSourceErrors] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [editingPage, setEditingPage] = useState(null)
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [newSlug, setNewSlug] = useState("")
  const [slugTouched, setSlugTouched] = useState(false)
  const [toast, setToast] = useState(null)
  const [seoRow, setSeoRow] = useState(null)
  const [urlRow, setUrlRow] = useState(null)

  // Sub-editor state when editing a custom page
  const [editLang, setEditLang] = useState("ENG")
  const [pageData, setPageData] = useState(null)
  const [pageLoading, setPageLoading] = useState(false)
  const [sectionForms, setSectionForms] = useState({})
  const [itemForms, setItemForms] = useState({})
  const [savingKey, setSavingKey] = useState(null)
  const [savingItemId, setSavingItemId] = useState(null)
  const [uploadingKey, setUploadingKey] = useState(null)

  const origin = getTripsSiteOrigin()

  const showToast = (message, ok = true) => {
    setToast({ message, ok })
    setTimeout(() => setToast(null), 4000)
  }

  const loadRows = useCallback(() => {
    setLoading(true)
    loadTripsSiteUrls()
      .then(({ rows: list, errors }) => { setRows(list); setSourceErrors(errors) })
      .catch(e => { setRows([]); setSourceErrors([e?.message || "The URL list could not be loaded"]) })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { loadRows() }, [loadRows])

  const suggestions = useMemo(() => urlSuggestions(rows), [rows])
  const counts = useMemo(() => rows.reduce((acc, r) => ({ ...acc, [r.type]: (acc[r.type] || 0) + 1 }), {}), [rows])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(r => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false
      if (!q) return true
      return [r.path, r.label, r.status, r.target].some(v => String(v || "").toLowerCase().includes(q))
    })
  }, [rows, query, typeFilter])

  // Load single page when editing
  const loadPageContent = useCallback(() => {
    if (!editingPage) return
    setPageLoading(true)
    cmsPagesApi.getPage(editingPage.slug, editLang)
      .then(full => {
        setPageData(full)
        const sForms = {}
        const iForms = {}
        for (const sec of full.sections || []) {
          sForms[sec.section_key] = {
            title: sec.title || "",
            subtitle: sec.subtitle || "",
            body: sec.body || "",
            image_url: sec.image_url || "",
          }
          for (const it of sec.items || []) {
            iForms[it.id] = {
              title: it.title || "",
              subtitle: it.subtitle || "",
              body: it.body || "",
              image_url: it.image_url || "",
              link_url: it.link_url || "",
              sort_order: it.sort_order ?? 0,
            }
          }
        }
        setSectionForms(sForms)
        setItemForms(iForms)
      })
      .catch(() => setPageData(null))
      .finally(() => setPageLoading(false))
  }, [editingPage, editLang])

  useEffect(() => {
    loadPageContent()
  }, [loadPageContent])

  const handleTitleChange = (val) => {
    setNewTitle(val)
    if (!slugTouched) setNewSlug(slugifyValue(val))
  }

  const handleCreatePage = (e) => {
    e.preventDefault()
    const cleanSlug = slugifyValue(newSlug)
    if (!cleanSlug) {
      showToast("Page URL slug is required", false)
      return
    }
    if (NON_CUSTOM_CMS_PAGES.has(cleanSlug)) {
      showToast(`'${cleanSlug}' is a reserved system route name`, false)
      return
    }
    if (rows.some(r => r.type === "page" && r.slug === cleanSlug)) {
      showToast(`/pages/${cleanSlug} already exists`, false)
      return
    }

    cmsPagesApi.createPage({
      slug: cleanSlug,
      title: newTitle.trim() || cleanSlug,
      is_published: true,
    })
      .then(newPage => {
        showToast(`Page "/pages/${cleanSlug}" created successfully`)
        setCreating(false)
        setNewTitle("")
        setNewSlug("")
        setSlugTouched(false)
        loadRows()
        // Initialize default sections
        const p1 = cmsPagesApi.updateSection(cleanSlug, "hero", {
          title: newTitle || cleanSlug,
          subtitle: "Discover unique architecture and curations.",
        }, "ENG").catch(() => {})
        const p2 = cmsPagesApi.updateSection(cleanSlug, "main_content", {
          title: "About This Experience",
          subtitle: "Overview",
          body: "Write your custom page description, details, or itinerary here.",
        }, "ENG").catch(() => {})
        Promise.all([p1, p2]).then(() => {
          setEditingPage(newPage || { slug: cleanSlug, title: newTitle || cleanSlug })
        })
      })
      .catch(err => showToast(err.message || "Failed to create page", false))
  }

  const handleDeletePage = (slug, title) => {
    if (!window.confirm(`Delete page "${title || slug}" (/pages/${slug})? This action cannot be undone.`)) return
    cmsPagesApi.deletePage(slug)
      .then(() => {
        showToast("Page deleted successfully")
        if (editingPage?.slug === slug) setEditingPage(null)
        loadRows()
      })
      .catch(err => showToast(err.message || "Failed to delete page", false))
  }

  // Redirects are written by the backend when a page / trip / MOT URL changes;
  // the admin only lists them and can remove one (CMS page "url-redirects",
  // section "redirects").
  const handleDeleteRedirect = (row) => {
    if (!window.confirm(`Delete the redirect ${row.path} → ${row.target}? Visitors opening ${row.path} will get a "page not found" instead.`)) return
    cmsPagesApi.deleteItem("url-redirects", "redirects", row.id)
      .then(() => { showToast("Redirect deleted"); loadRows() })
      .catch(err => showToast(err.message || "Failed to delete the redirect", false))
  }

  const handleSaveSection = (cfgSec) => {
    if (!editingPage) return
    setSavingKey(cfgSec.key)
    const form = sectionForms[cfgSec.key] || {}
    // Only the fields this section shows (images are saved on upload).
    const payload = {}
    for (const f of cfgSec.fields) {
      if (f.type === "image") continue
      payload[f.name] = form[f.name] || ""
    }
    cmsPagesApi.updateSection(editingPage.slug, cfgSec.key, payload, editLang)
      .then(() => {
        showToast(`"${cfgSec.label}" saved${editLang === "ENG" ? " — Spanish and French updated" : ""}`)
        loadPageContent()
      })
      .catch(err => showToast(err.message || "Save failed", false))
      .finally(() => setSavingKey(null))
  }

  // Images upload and save straight away (#14/#15): no Save click needed.
  const handleSectionImage = (secKey, fieldName, file) => {
    if (!editingPage) return
    const key = `s:${secKey}:${fieldName}`
    setUploadingKey(key)
    const run = file instanceof File
      ? uploadsApi.upload(file).then(res => {
          if (!res?.url) throw new Error("Upload failed")
          return cmsPagesApi.updateSection(editingPage.slug, secKey, { [fieldName]: res.url }, editLang).then(() => res.url)
        })
      : cmsPagesApi.updateSection(editingPage.slug, secKey, { [fieldName]: "" }, editLang).then(() => "")
    run
      .then(url => {
        setSectionForms(prev => ({ ...prev, [secKey]: { ...(prev[secKey] || {}), [fieldName]: url } }))
        showToast(url ? (editLang === "ENG" ? "Image uploaded and saved (all languages)" : "Image uploaded and saved for this language") : "Image removed")
      })
      .catch(err => showToast(err.message || "Upload failed", false))
      .finally(() => setUploadingKey(null))
  }

  const handleItemImage = (secKey, itemId, file) => {
    if (!editingPage) return
    const key = `i:${itemId}`
    setUploadingKey(key)
    const run = file instanceof File
      ? uploadsApi.upload(file).then(res => {
          if (!res?.url) throw new Error("Upload failed")
          return cmsPagesApi.updateItem(editingPage.slug, secKey, itemId, { image_url: res.url }, editLang).then(() => res.url)
        })
      : cmsPagesApi.updateItem(editingPage.slug, secKey, itemId, { image_url: "" }, editLang).then(() => "")
    run
      .then(url => {
        setItemForms(prev => ({ ...prev, [itemId]: { ...(prev[itemId] || {}), image_url: url } }))
        showToast(url ? "Card image uploaded and saved" : "Card image removed")
      })
      .catch(err => showToast(err.message || "Upload failed", false))
      .finally(() => setUploadingKey(null))
  }

  const handleCreateItem = (secKey, items) => {
    if (!editingPage) return
    const nextOrder = (items || []).reduce((max, it) => Math.max(max, Number(it.sort_order) || 0), -1) + 1
    cmsPagesApi.createItem(editingPage.slug, secKey, {
      title: "New Highlight",
      subtitle: "Feature",
      body: "Description of this item",
      sort_order: nextOrder,
    }, editLang)
      .then(() => {
        showToast("Item added")
        loadPageContent()
      })
      .catch(err => showToast(err.message || "Failed to add item", false))
  }

  const handleSaveItem = (secKey, itemId) => {
    if (!editingPage) return
    setSavingItemId(itemId)
    const { title, subtitle, body, link_url } = itemForms[itemId] || {}
    cmsPagesApi.updateItem(editingPage.slug, secKey, itemId, { title, subtitle, body, link_url }, editLang)
      .then(() => showToast("Item saved"))
      .catch(err => showToast(err.message || "Failed to save item", false))
      .finally(() => setSavingItemId(null))
  }

  const handleDeleteItem = (secKey, itemId) => {
    if (!window.confirm("Delete this highlight item?")) return
    cmsPagesApi.deleteItem(editingPage.slug, secKey, itemId)
      .then(() => {
        showToast("Item deleted")
        loadPageContent()
      })
      .catch(err => showToast(err.message || "Delete failed", false))
  }

  const openEditor = (row) => {
    setEditLang("ENG")
    setEditingPage(row.page || { slug: row.slug, title: row.label })
  }

  const afterUrlChange = (updated) => {
    if (editingPage && updated.type === "page") {
      setEditingPage(p => ({ ...(p || {}), slug: updated.slug }))
    }
    loadRows()
  }

  const modals = (
    <>
      {seoRow && (
        <Modal title={`SEO — ${seoRow.label}`} onClose={() => setSeoRow(null)} width={720}>
          <SeoEditor key={seoRow.path} path={seoRow.path} label={seoRow.label} embedded />
        </Modal>
      )}
      {urlRow && (
        <EditUrlModal row={urlRow} onClose={() => setUrlRow(null)} onDone={afterUrlChange} />
      )}
    </>
  )

  // --- Sub-View: Section Editor for selected page ---
  if (editingPage) {
    const pagePath = `/pages/${editingPage.slug}`
    const pageRow = { key: `page:${editingPage.slug}`, type: "page", path: pagePath, label: editingPage.title || editingPage.slug, slug: editingPage.slug }
    return (
      <div style={{ maxWidth: 940 }}>
        <Toast toast={toast} />
        {modals}
        <datalist id={DATALIST_ID}>
          {suggestions.map(o => <option key={o.path} value={o.path}>{o.label}</option>)}
        </datalist>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => { setEditingPage(null); loadRows() }}
              style={s.btnGhost}
            >
              ← Back to Pages & URLs
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ ...s.pageTitle, margin: 0 }}>
                {editingPage.title || editingPage.slug}
              </h1>
              <span style={{ fontSize: "0.8rem", color: C.muted, fontFamily: "monospace" }}>
                URL: {pagePath}
              </span>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a href={`${origin}${pagePath}`} target="_blank" rel="noreferrer" style={s.btnGhost}>Open <ExternalLink size={12} /></a>
            <button type="button" onClick={() => setUrlRow(pageRow)} style={s.btnGhost}><Link2 size={13} /> Edit URL</button>
            <button
              type="button"
              onClick={() => handleDeletePage(editingPage.slug, editingPage.title)}
              style={s.btnDanger}
            >
              Delete Page
            </button>
          </div>
        </div>

        {/* Language selector bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, background: "#f5f5f7", padding: "12px 18px", borderRadius: 8, border: "1px solid #e5e5ea", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
          <div style={{ display: "flex", gap: 6 }}>
            {LANGS.map(lang => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setEditLang(lang.code)}
                style={{
                  padding: "6px 14px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  transition: "background 0.2s, color 0.2s",
                  background: editLang === lang.code ? C.coral : "#e5e5ea",
                  color: editLang === lang.code ? "#ffffff" : "#48484a",
                }}
              >
                {lang.label}
              </button>
            ))}
          </div>
          <span style={{ marginLeft: "auto", fontSize: "0.74rem", color: C.muted }}>
            {editLang === "ENG" ? "English is the source: saving translates the texts into Spanish and French." : "Changes apply to this language only."} Images save as soon as they are uploaded.
          </span>
        </div>

        {pageLoading ? (
          <div style={{ padding: 48, textAlign: "center", color: C.muted, background: C.white, borderRadius: 8, border: `1px solid ${C.border}` }}>
            Loading page sections…
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {DEFAULT_SECTIONS_CONFIG.map(cfgSec => {
              const secForm = sectionForms[cfgSec.key] || { title: "", subtitle: "", body: "", image_url: "" }
              const sec = (pageData?.sections || []).find(x => x.section_key === cfgSec.key)
              const items = (sec?.items || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
              const isSaving = savingKey === cfgSec.key
              const textFields = cfgSec.fields.filter(f => f.type !== "image")

              return (
                <div key={cfgSec.key} style={s.card}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: `1px solid ${C.border}`, paddingBottom: 12 }}>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: "0.95rem", color: C.dark }}>
                        {cfgSec.label}
                      </span>
                      <span style={{ fontSize: "0.75rem", color: C.muted, marginLeft: 8, fontFamily: "monospace" }}>
                        ({cfgSec.key})
                      </span>
                    </div>
                    {textFields.length > 0 && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveSection(cfgSec)}
                        style={{ ...s.btnPrimary, background: C.primary, height: 32 }}
                      >
                        {isSaving ? "Saving…" : `Save ${cfgSec.label}`}
                      </button>
                    )}
                  </div>

                  {/* Section standard fields */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {cfgSec.fields.map(f => (
                      <div key={f.name}>
                        <label style={s.label}>{f.label} ({f.type === "image" && editLang === "ENG" ? "all languages" : editLang})</label>
                        {f.type === "image" ? (
                          <div style={{ maxWidth: 520 }}>
                            <ImageDropzone
                              value={secForm[f.name] || ""}
                              module="trips"
                              compact
                              prompt="Drag & drop an image here"
                              label={f.label}
                              uploading={uploadingKey === `s:${cfgSec.key}:${f.name}`}
                              onChange={file => handleSectionImage(cfgSec.key, f.name, file)}
                            />
                            <div style={s.hint}>Saved as soon as it is uploaded{editLang === "ENG" ? " — used in every language" : " — only for this language"}.</div>
                          </div>
                        ) : f.type === "textarea" ? (
                          <textarea
                            style={{ ...s.textarea, minHeight: 70 }}
                            value={secForm[f.name] || ""}
                            onChange={e => setSectionForms(prev => ({
                              ...prev,
                              [cfgSec.key]: { ...(prev[cfgSec.key] || {}), [f.name]: e.target.value }
                            }))}
                          />
                        ) : (
                          <input
                            type="text"
                            style={s.input}
                            list={f.type === "url" ? DATALIST_ID : undefined}
                            value={secForm[f.name] || ""}
                            placeholder={f.type === "url" ? "/contact, /trips/… or https://…" : `Enter ${f.label.toLowerCase()}`}
                            onChange={e => setSectionForms(prev => ({
                              ...prev,
                              [cfgSec.key]: { ...(prev[cfgSec.key] || {}), [f.name]: e.target.value }
                            }))}
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Repeatable items if configured */}
                  {cfgSec.hasItems && (
                    <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid #EEEEEE` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <span style={{ fontSize: "0.8rem", fontWeight: 700, color: C.mid }}>
                          {cfgSec.itemsLabel} ({items.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCreateItem(cfgSec.key, items)}
                          style={{ ...s.btnGhost, height: 28, fontSize: "0.72rem" }}
                        >
                          + Add Item
                        </button>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {items.map((it) => {
                          const iForm = itemForms[it.id] || it
                          const isItemSaving = savingItemId === it.id
                          const setItem = (field, value) => setItemForms(prev => ({ ...prev, [it.id]: { ...(prev[it.id] || {}), [field]: value } }))
                          return (
                            <div key={it.id} style={{ background: "#FAFAFA", border: `1px solid ${C.border}`, borderRadius: 6, padding: 12 }}>
                              <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 240px", gap: 14 }}>
                                <div>
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 8 }}>
                                    <div>
                                      <label style={s.label}>Title</label>
                                      <input type="text" style={{ ...s.input, height: 32 }} value={iForm.title || ""} onChange={e => setItem("title", e.target.value)} />
                                    </div>
                                    <div>
                                      <label style={s.label}>Subtitle / Eyebrow</label>
                                      <input type="text" style={{ ...s.input, height: 32 }} value={iForm.subtitle || ""} onChange={e => setItem("subtitle", e.target.value)} />
                                    </div>
                                  </div>
                                  <div style={{ marginBottom: 8 }}>
                                    <label style={s.label}>Link destination URL (optional)</label>
                                    <input
                                      type="text"
                                      list={DATALIST_ID}
                                      style={{ ...s.input, height: 32 }}
                                      value={iForm.link_url || ""}
                                      placeholder="e.g. /trips or https://..."
                                      onChange={e => setItem("link_url", e.target.value)}
                                    />
                                  </div>
                                  <div>
                                    <label style={s.label}>Description Text</label>
                                    <textarea
                                      style={{ ...s.textarea, minHeight: 50, padding: 8 }}
                                      value={iForm.body || ""}
                                      onChange={e => setItem("body", e.target.value)}
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label style={s.label}>Card image</label>
                                  <ImageDropzone
                                    value={iForm.image_url || ""}
                                    module="trips"
                                    compact
                                    prompt="Drop the card image"
                                    label="Card image"
                                    uploading={uploadingKey === `i:${it.id}`}
                                    onChange={file => handleItemImage(cfgSec.key, it.id, file)}
                                  />
                                  <div style={s.hint}>Saved on upload.</div>
                                </div>
                              </div>

                              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(cfgSec.key, it.id)}
                                  style={{ ...s.btnDanger, height: 28 }}
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  disabled={isItemSaving}
                                  onClick={() => handleSaveItem(cfgSec.key, it.id)}
                                  style={{ ...s.btnPrimary, height: 28, fontSize: "0.72rem" }}
                                >
                                  {isItemSaving ? "Saving…" : "Save Item"}
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            <SeoEditor key={pagePath} path={pagePath} label={editingPage.title || editingPage.slug} collapsible />
          </div>
        )}
      </div>
    )
  }

  // --- Main view: every URL of the trips website ---
  const thStyle = { padding: "10px 14px", fontWeight: 700, color: C.mid, fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.03em" }
  return (
    <div style={{ maxWidth: 1100 }}>
      <Toast toast={toast} />
      {modals}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 460px" }}>
          <h1 style={s.pageTitle}>Website Pages & URLs</h1>
          <p style={{ ...s.pageSubtitle, marginBottom: 0 }}>
            Every URL of the Trips website: core pages, custom pages, trips, Make Your Own trips and redirects.
            Open a page, set its <strong>SEO</strong> (Google title, description, share image), or change the URL of a custom page or a trip —
            the old URL then redirects to the new one automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          style={s.btnPrimary}
        >
          + Create New Page
        </button>
      </div>

      {creating && (
        <div style={{ ...s.card, border: `2px solid ${C.coral}`, background: "#FFFBFB" }}>
          <div style={{ fontWeight: 700, fontSize: "1rem", color: C.dark, marginBottom: 12 }}>
            Create New Website Page
          </div>
          <form onSubmit={handleCreatePage}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div>
                <label style={s.label}>Page Title</label>
                <input
                  type="text"
                  required
                  style={s.input}
                  placeholder="e.g. Architecture Awards 2026"
                  value={newTitle}
                  onChange={e => handleTitleChange(e.target.value)}
                />
              </div>
              <div>
                <label style={s.label}>URL Slug (Path)</label>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <span style={{ background: "#eee", border: `1px solid ${C.border}`, borderRight: "none", padding: "0 10px", height: 38, display: "flex", alignItems: "center", fontSize: "0.75rem", color: C.mid, borderRadius: "6px 0 0 6px" }}>
                    /pages/
                  </span>
                  <input
                    type="text"
                    required
                    style={{ ...s.input, borderRadius: "0 6px 6px 0" }}
                    placeholder="architecture-awards-2026"
                    value={newSlug}
                    onChange={e => { setSlugTouched(true); setNewSlug(slugifyValue(e.target.value)) }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => { setCreating(false); setSlugTouched(false) }}
                style={s.btnGhost}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={s.btnPrimary}
              >
                Create & Edit Page
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 280px" }}>
          <Search size={14} color={C.subtle} style={{ position: "absolute", left: 11, top: 12 }} />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by URL, title or status…"
            aria-label="Search URLs"
            style={{ ...s.input, paddingLeft: 32 }}
          />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} aria-label="Filter by type" style={{ ...s.input, width: 230, cursor: "pointer" }}>
          <option value="all">All types ({rows.length})</option>
          {URL_TYPES.map(t => <option key={t.code} value={t.code}>{t.label} ({counts[t.code] || 0})</option>)}
        </select>
        <button type="button" onClick={loadRows} disabled={loading} style={{ ...s.btnGhost, height: 38 }} title="Reload the list">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {sourceErrors.length > 0 && (
        <div style={{ marginBottom: 12, padding: "8px 12px", borderRadius: 6, background: C.amberBg, color: C.amber, fontSize: "0.78rem" }}>
          Some URLs could not be listed: {sourceErrors.join(" · ")}
        </div>
      )}

      {loading ? (
        <div style={{ padding: 48, textAlign: "center", color: C.muted, background: C.white, borderRadius: 8, border: `1px solid ${C.border}` }}>
          Loading website URLs…
        </div>
      ) : (
        <div style={{ ...s.card, padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.83rem", minWidth: 820 }} data-testid="url-list">
            <thead>
              <tr style={{ background: "#F9FAFB", borderBottom: `1px solid ${C.border}` }}>
                <th style={thStyle}>URL</th>
                <th style={thStyle}>Page</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 28, textAlign: "center", color: C.subtle }}>No URL matches.</td></tr>
              )}
              {filtered.map((row) => {
                const badge = TYPE_BADGE[row.type] || TYPE_BADGE.redirect
                return (
                  <tr key={row.key} style={{ borderBottom: `1px solid ${C.border}`, opacity: row.published ? 1 : 0.75 }}>
                    <td style={{ padding: "10px 14px", fontFamily: "monospace", color: C.dark, fontSize: "0.78rem", wordBreak: "break-all", maxWidth: 340 }}>
                      {row.path}
                    </td>
                    <td style={{ padding: "10px 14px", color: C.mid, fontWeight: row.type === "redirect" ? 400 : 600 }}>
                      {row.type === "redirect" ? <span style={{ fontFamily: "monospace", fontSize: "0.78rem" }}>{row.label}</span> : row.label}
                    </td>
                    <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                      <span style={{ fontSize: "0.7rem", fontWeight: 700, background: badge.bg, color: badge.fg, padding: "3px 8px", borderRadius: 4 }}>
                        {typeLabel(row.type)}
                      </span>
                    </td>
                    <td style={{ padding: "10px 14px", fontSize: "0.75rem", color: row.published ? C.mid : C.amber, whiteSpace: "nowrap" }}>
                      {row.type === "core" ? "Live" : row.type === "redirect" ? "301 redirect" : (row.status || "—")}
                    </td>
                    <td style={{ padding: "8px 14px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <a
                          href={`${origin}${row.path}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ ...s.btnGhost, ...s.rowBtn }}
                          title={`${origin}${row.path}`}
                        >
                          Open <ExternalLink size={11} />
                        </a>
                        {row.type !== "redirect" && (
                          <button type="button" onClick={() => setSeoRow(row)} style={{ ...s.btnGhost, ...s.rowBtn }} title="Google title, description, share image">
                            <Search size={11} /> SEO
                          </button>
                        )}
                        {row.editable && (
                          <button type="button" onClick={() => setUrlRow(row)} style={{ ...s.btnGhost, ...s.rowBtn }} title="Change the URL (the old one redirects)">
                            <Link2 size={11} /> Edit URL
                          </button>
                        )}
                        {row.type === "page" && (
                          <button type="button" onClick={() => openEditor(row)} style={{ ...s.btnGhost, ...s.rowBtn }}>
                            <Pencil size={11} /> Edit content
                          </button>
                        )}
                        {row.type === "core" && row.contentTab && (
                          <button type="button" onClick={() => navigate(`/content/${row.contentTab}`)} style={{ ...s.btnGhost, ...s.rowBtn }}>
                            <Pencil size={11} /> Edit content
                          </button>
                        )}
                        {row.type === "page" && (
                          <button
                            type="button"
                            onClick={() => handleDeletePage(row.slug, row.label)}
                            style={{ ...s.btnDanger, ...s.rowBtn }}
                          >
                            Delete
                          </button>
                        )}
                        {row.type === "redirect" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRedirect(row)}
                            style={{ ...s.btnDanger, ...s.rowBtn }}
                            title="Stop redirecting this old URL"
                          >
                            Delete redirect
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <div style={s.hint}>
        Links open on <span style={{ fontFamily: "monospace" }}>{origin}</span>. Trip URLs can also be changed in the trip editor (“Trip URL”). Redirects are created automatically when a URL changes.
      </div>
    </div>
  )
}
