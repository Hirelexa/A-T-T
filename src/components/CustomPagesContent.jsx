import React, { useState, useEffect, useCallback } from "react"
import { cmsPagesApi, uploadsApi } from "../lib/api"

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
}

const s = {
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "24px", marginBottom: 20 },
  pageTitle: { fontSize: "1.35rem", fontWeight: 700, color: C.dark, margin: "0 0 4px", fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem", color: C.muted, margin: "0 0 24px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 38, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  btnPrimary: { height: 38, padding: "0 18px", border: "none", borderRadius: 6, background: C.coral, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6 },
  btnGhost: { height: 36, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 },
  btnDanger: { height: 34, padding: "0 12px", border: `1px solid #FCA5A5`, borderRadius: 6, background: "#FEF2F2", color: C.redText, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 },
  btnIcon: { width: 32, height: 32, border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.mid },
}

const SYSTEM_PAGES = new Set([
  "home", "trips", "club", "services", "about", "contact",
  "global-header", "global-footer", "calendar", "discounts",
  "tailor-made", "workshops", "talks", "csr", "events", "tour-packages"
])

const DEFAULT_SECTIONS_CONFIG = [
  {
    key: "hero",
    label: "Hero Banner",
    fields: [
      { name: "title", label: "Page Heading", type: "text" },
      { name: "subtitle", label: "Subtitle / Tagline", type: "textarea" },
      { name: "image_url", label: "Hero Banner Image URL", type: "image" },
    ],
  },
  {
    key: "main_content",
    label: "Main Content",
    fields: [
      { name: "title", label: "Section Heading", type: "text" },
      { name: "subtitle", label: "Eyebrow / Category Tag", type: "text" },
      { name: "body", label: "Body Text / Description", type: "textarea" },
      { name: "image_url", label: "Supporting Image URL", type: "image" },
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
    itemFields: ["title", "subtitle", "body", "link_url", "image_url"],
    itemFieldLabels: {
      title: "Card Title",
      subtitle: "Badge / Label",
      body: "Description",
      link_url: "Link URL",
      image_url: "Image URL",
    },
  },
  {
    key: "cta",
    label: "Call to Action",
    fields: [
      { name: "title", label: "Action Title", type: "text" },
      { name: "subtitle", label: "Action Subtitle / Note", type: "text" },
      { name: "body", label: "Button Label (e.g. Contact Us or Book Now)", type: "text" },
      { name: "image_url", label: "Button Destination URL (e.g. /contact)", type: "text" },
    ],
  },
]

export default function CustomPagesContent({ module = "trips" }) {
  const [pages, setPages] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingPage, setEditingPage] = useState(null)
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [newSlug, setNewSlug] = useState("")
  const [toast, setToast] = useState(null)

  // Sub-editor state when editing a custom page
  const [editLang, setEditLang] = useState("ENG")
  const [pageData, setPageData] = useState(null)
  const [pageLoading, setPageLoading] = useState(false)
  const [sectionForms, setSectionForms] = useState({})
  const [itemForms, setItemForms] = useState({})
  const [savingKey, setSavingKey] = useState(null)
  const [savingItemId, setSavingItemId] = useState(null)

  const showToast = (message, ok = true) => {
    setToast({ message, ok })
    setTimeout(() => setToast(null), 3500)
  }

  const loadPages = useCallback(() => {
    setLoading(true)
    cmsPagesApi.listPages()
      .then(res => setPages(res || []))
      .catch(() => setPages([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadPages()
  }, [loadPages])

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

  const handleSlugify = (val) => {
    const slugified = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
    setNewSlug(slugified)
  }

  const handleCreatePage = (e) => {
    e.preventDefault()
    if (!newSlug.trim()) {
      showToast("Page URL slug is required", false)
      return
    }
    const cleanSlug = newSlug.toLowerCase().trim().replace(/^\/+|\/+$/g, "")
    if (SYSTEM_PAGES.has(cleanSlug)) {
      showToast(`'${cleanSlug}' is a reserved system route name`, false)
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
        loadPages()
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
          setEditingPage(newPage)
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
        loadPages()
      })
      .catch(err => showToast(err.message || "Failed to delete page", false))
  }

  const handleSaveSection = (secKey) => {
    if (!editingPage) return
    setSavingKey(secKey)
    const form = sectionForms[secKey] || {}
    cmsPagesApi.updateSection(editingPage.slug, secKey, form, editLang)
      .then(() => {
        showToast(`Section "${secKey}" saved`)
        loadPageContent()
      })
      .catch(err => showToast(err.message || "Save failed", false))
      .finally(() => setSavingKey(null))
  }

  const handleCreateItem = (secKey) => {
    if (!editingPage) return
    cmsPagesApi.createItem(editingPage.slug, secKey, {
      title: "New Highlight",
      subtitle: "Feature",
      body: "Description of this item",
      sort_order: 99,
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
    const form = itemForms[itemId] || {}
    cmsPagesApi.updateItem(editingPage.slug, secKey, itemId, form, editLang)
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

  // --- Sub-View: Section Editor for selected page ---
  if (editingPage) {
    const isCustom = !SYSTEM_PAGES.has(editingPage.slug)
    return (
      <div style={{ maxWidth: 940 }}>
        {toast && (
          <div style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 9999,
            background: toast.ok ? C.green : C.red,
            color: "#fff",
            padding: "12px 20px",
            borderRadius: 8,
            fontWeight: 600,
            fontSize: "0.85rem",
            boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
          }}>
            {toast.message}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              type="button"
              onClick={() => setEditingPage(null)}
              style={s.btnGhost}
            >
              ← Back to Pages Directory
            </button>
            <div>
              <h1 style={{ ...s.pageTitle, margin: 0 }}>
                {editingPage.title || editingPage.slug}
              </h1>
              <span style={{ fontSize: "0.8rem", color: C.muted, fontFamily: "monospace" }}>
                URL: /pages/{editingPage.slug}
              </span>
            </div>
          </div>
          {isCustom && (
            <button
              type="button"
              onClick={() => handleDeletePage(editingPage.slug, editingPage.title)}
              style={s.btnDanger}
            >
              Delete Page
            </button>
          )}
        </div>

        {/* Language selector bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, background: "#f5f5f7", padding: "12px 18px", borderRadius: 8, border: "1px solid #e5e5ea" }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
          <div style={{ display: "flex", gap: 6 }}>
            {[
              { code: "ENG", label: "English" },
              { code: "ESP", label: "Spanish" },
              { code: "FRA", label: "French" },
            ].map(lang => (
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
        </div>

        {pageLoading ? (
          <div style={{ padding: 48, textAlign: "center", color: C.muted, background: C.white, borderRadius: 8, border: `1px solid ${C.border}` }}>
            Loading page sections…
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {DEFAULT_SECTIONS_CONFIG.map(cfgSec => {
              const secForm = sectionForms[cfgSec.key] || { title: "", subtitle: "", body: "", image_url: "" }
              const sec = (pageData?.sections || []).find(s => s.section_key === cfgSec.key)
              const items = sec?.items || []
              const isSaving = savingKey === cfgSec.key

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
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveSection(cfgSec.key)}
                      style={{ ...s.btnPrimary, background: C.primary, height: 32 }}
                    >
                      {isSaving ? "Saving…" : `Save ${cfgSec.label}`}
                    </button>
                  </div>

                  {/* Section standard fields */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {cfgSec.fields.map(f => (
                      <div key={f.name}>
                        <label style={s.label}>{f.label} ({editLang})</label>
                        {f.type === "textarea" ? (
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
                            value={secForm[f.name] || ""}
                            placeholder={`Enter ${f.label.toLowerCase()}`}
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
                          onClick={() => handleCreateItem(cfgSec.key)}
                          style={{ ...s.btnGhost, height: 28, fontSize: "0.72rem" }}
                        >
                          + Add Item
                        </button>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {items.map((it, idx) => {
                          const iForm = itemForms[it.id] || it
                          const isItemSaving = savingItemId === it.id
                          return (
                            <div key={it.id} style={{ background: "#FAFAFA", border: `1px solid ${C.border}`, borderRadius: 6, padding: 12 }}>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 8 }}>
                                <div>
                                  <label style={s.label}>Title</label>
                                  <input
                                    type="text"
                                    style={{ ...s.input, height: 32 }}
                                    value={iForm.title || ""}
                                    onChange={e => setItemForms(prev => ({
                                      ...prev,
                                      [it.id]: { ...(prev[it.id] || {}), title: e.target.value }
                                    }))}
                                  />
                                </div>
                                <div>
                                  <label style={s.label}>Subtitle / Eyebrow</label>
                                  <input
                                    type="text"
                                    style={{ ...s.input, height: 32 }}
                                    value={iForm.subtitle || ""}
                                    onChange={e => setItemForms(prev => ({
                                      ...prev,
                                      [it.id]: { ...(prev[it.id] || {}), subtitle: e.target.value }
                                    }))}
                                  />
                                </div>
                              </div>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                                <div>
                                  <label style={s.label}>Link Destination URL</label>
                                  <input
                                    type="text"
                                    style={{ ...s.input, height: 32 }}
                                    value={iForm.link_url || ""}
                                    placeholder="e.g. /trips or https://..."
                                    onChange={e => setItemForms(prev => ({
                                      ...prev,
                                      [it.id]: { ...(prev[it.id] || {}), link_url: e.target.value }
                                    }))}
                                  />
                                </div>
                                <div>
                                  <label style={s.label}>Image URL</label>
                                  <input
                                    type="text"
                                    style={{ ...s.input, height: 32 }}
                                    value={iForm.image_url || ""}
                                    onChange={e => setItemForms(prev => ({
                                      ...prev,
                                      [it.id]: { ...(prev[it.id] || {}), image_url: e.target.value }
                                    }))}
                                  />
                                </div>
                              </div>
                              <div>
                                <label style={s.label}>Description Text</label>
                                <textarea
                                  style={{ ...s.textarea, minHeight: 50, padding: 8 }}
                                  value={iForm.body || ""}
                                  onChange={e => setItemForms(prev => ({
                                    ...prev,
                                    [it.id]: { ...(prev[it.id] || {}), body: e.target.value }
                                  }))}
                                />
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
          </div>
        )}
      </div>
    )
  }

  // --- Main Directory View: List all pages ---
  return (
    <div style={{ maxWidth: 940 }}>
      {toast && (
        <div style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          zIndex: 9999,
          background: toast.ok ? C.green : C.red,
          color: "#fff",
          padding: "12px 20px",
          borderRadius: 8,
          fontWeight: 600,
          fontSize: "0.85rem",
          boxShadow: "0 4px 16px rgba(0,0,0,0.18)",
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <h1 style={s.pageTitle}>Website Pages & Dynamic URLs</h1>
          <p style={s.pageSubtitle}>
            Create and manage pages for the Trips website, configure custom URLs/slugs, and edit section content.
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
                  onChange={e => {
                    setNewTitle(e.target.value)
                    if (!newSlug || newSlug === handleSlugify(newTitle)) {
                      handleSlugify(e.target.value)
                    }
                  }}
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
                    onChange={e => handleSlugify(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setCreating(false)}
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

      {loading ? (
        <div style={{ padding: 48, textAlign: "center", color: C.muted, background: C.white, borderRadius: 8, border: `1px solid ${C.border}` }}>
          Loading website pages…
        </div>
      ) : (
        <div style={{ ...s.card, padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#F9FAFB", borderBottom: `1px solid ${C.border}` }}>
                <th style={{ padding: "12px 16px", fontWeight: 700, color: C.mid }}>Page Title</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, color: C.mid }}>URL / Route</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, color: C.mid }}>Type</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, color: C.mid }}>Status</th>
                <th style={{ padding: "12px 16px", fontWeight: 700, color: C.mid, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((pg) => {
                const isSystem = SYSTEM_PAGES.has(pg.slug)
                const routeUrl = isSystem
                  ? (pg.slug === "home" ? "/" : `/${pg.slug}`)
                  : `/pages/${pg.slug}`

                return (
                  <tr key={pg.slug} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td style={{ padding: "12px 16px", fontWeight: 600, color: C.dark }}>
                      {pg.title || pg.slug}
                    </td>
                    <td style={{ padding: "12px 16px", fontFamily: "monospace", color: C.mid, fontSize: "0.8rem" }}>
                      {routeUrl}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      {isSystem ? (
                        <span style={{ fontSize: "0.7rem", fontWeight: 700, background: C.blueBg, color: C.blueText, padding: "3px 8px", borderRadius: 4 }}>
                          Core System
                        </span>
                      ) : (
                        <span style={{ fontSize: "0.7rem", fontWeight: 700, background: C.greenBg, color: C.greenText, padding: "3px 8px", borderRadius: 4 }}>
                          Custom Dynamic
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{ fontSize: "0.75rem", color: C.mid }}>
                        {pg.is_published ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => setEditingPage(pg)}
                          style={{ ...s.btnGhost, height: 30, fontSize: "0.72rem" }}
                        >
                          Edit Content
                        </button>
                        {!isSystem && (
                          <button
                            type="button"
                            onClick={() => handleDeletePage(pg.slug, pg.title)}
                            style={{ ...s.btnDanger, height: 30, fontSize: "0.72rem" }}
                          >
                            Delete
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
    </div>
  )
}
