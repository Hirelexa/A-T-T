import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { tripsApi, toursApi, uploadsApi, translationsApi } from "../lib/api"
import { translateTourAllLanguages, translateTour, SUPPORTED_LANGUAGES, canMachineTranslate, mergeMachineTranslations, translationSource, translationSourceNote } from "../lib/translator"
import { Star, Tag, Sparkles, Globe, DollarSign, Search, Eye, X, Settings, RefreshCw, ExternalLink } from "lucide-react"

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff",
  green: "#22C55E", red: "#EF4444",
}

const th = { padding: "14px 20px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.78rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "16px 20px", fontFamily: "inherit" }
const emptyTd = { padding: "48px 20px", textAlign: "center", color: C.subtle, fontFamily: "inherit" }
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const textarea = { ...input, height: "auto", padding: "10px 12px", resize: "vertical" }
const fieldWrap = { marginBottom: 16 }
const submitBtn = (disabled) => ({ height: 42, padding: "0 24px", borderRadius: 6, background: disabled ? "#9CA3AF" : C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })
const cancelBtn = { height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: `1px solid ${C.border}`, cursor: "pointer" }
const linkBtn = { background: "none", border: "none", color: C.primary, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", padding: "6px 10px" }
const dangerLinkBtn = { ...linkBtn, color: C.red }
const SOURCE_NOTE_TONES = {
  original: { background: "#F0FDF4", border: "1px solid #86EFAC", color: "#166534" },
  draft: { background: "#FFFBEB", border: "1px solid #FCD34D", color: "#92400E" },
  manual: { background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF" },
}

function Modal({ show, onClose, title, children, width = 640 }) {
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.15)" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>
          <h2 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 0 }}><X size={18} /></button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  )
}

function TripTranslationsModal({ trip, onClose, showToast }) {
  const [targetLang, setTargetLang] = useState("es")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  
  const [titleTrans, setTitleTrans] = useState("")
  const [destTrans, setDestTrans] = useState("")
  const [descTrans, setDescTrans] = useState("")
  const [highlightsTrans, setHighlightsTrans] = useState("")
  // Source of the text in the editor: the stored entry's source ("wp:<domain>", "manual", "mt",
  // "" = legacy) or "mt-new" for a machine translation generated here and not saved yet.
  const [entrySource, setEntrySource] = useState("")
  const sourceNote = translationSourceNote(entrySource)

  const loadTranslations = useCallback(async (langToLoad) => {
    if (!trip) return
    const lang = langToLoad || targetLang
    setLoading(true)

    try {
      let meta = {}
      if (trip.trip_metadata) {
        try {
          meta = typeof trip.trip_metadata === "string" ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
        } catch {}
      }

      const saved = meta.translations?.[lang]
      if (saved && (saved.title || saved.description)) {
        setTitleTrans(saved.title || "")
        setDestTrans(saved.city || saved.destination || "")
        setDescTrans(Array.isArray(saved.description) ? saved.description.join("\n\n") : (saved.description || ""))
        setHighlightsTrans(Array.isArray(saved.highlights) ? saved.highlights.join("\n") : (saved.highlights || ""))
        setEntrySource(translationSource(saved))
        setLoading(false)
        return
      }

      // If not yet saved, generate translation
      const translated = await translateTour({
        title: trip.title || "",
        destination: trip.destination || trip.city || "",
        city: trip.destination || trip.city || "",
        description: trip.description || "",
        highlights: meta.highlights || [],
      }, lang)

      setTitleTrans(translated.title || "")
      setDestTrans(translated.city || "")
      setDescTrans(translated.description || "")
      setHighlightsTrans(Array.isArray(translated.highlights) ? translated.highlights.join("\n") : "")
      setEntrySource("mt-new")
    } catch (e) {
      showToast(e.message || "Failed to load translations", "error")
    } finally {
      setLoading(false)
    }
  }, [trip, targetLang, showToast])

  useEffect(() => {
    loadTranslations(targetLang)
  }, [targetLang, loadTranslations])

  const handleRegenerate = async () => {
    if (!trip) return
    if (entrySource.startsWith("wp:") && !window.confirm(`This replaces the original text from ${entrySource.slice(3)} in the editor with a machine translation of the English text. Continue?`)) return
    setLoading(true)
    try {
      let meta = {}
      if (trip.trip_metadata) {
        try {
          meta = typeof trip.trip_metadata === "string" ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
        } catch {}
      }
      const translated = await translateTour({
        title: trip.title || "",
        destination: trip.destination || trip.city || "",
        city: trip.destination || trip.city || "",
        description: trip.description || "",
        highlights: meta.highlights || [],
      }, targetLang)

      setTitleTrans(translated.title || "")
      setDestTrans(translated.city || "")
      setDescTrans(translated.description || "")
      setHighlightsTrans(Array.isArray(translated.highlights) ? translated.highlights.join("\n") : "")
      setEntrySource("mt-new")
      showToast(`Regenerated ${SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label} translation preview`)
    } catch (e) {
      showToast(e.message || "Failed to regenerate translation", "error")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!trip) return
    setSaving(true)
    try {
      let meta = {}
      if (trip.trip_metadata) {
        try {
          meta = typeof trip.trip_metadata === "string" ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
        } catch {}
      }

      const highlightsArr = highlightsTrans
        .split("\n")
        .map(h => h.trim())
        .filter(Boolean)

      meta.translations = meta.translations || {}
      // Staff-reviewed text: shown on the website and never replaced by save-time
      // machine translation. Other keys (source_url, imported_at…) are kept.
      meta.translations[targetLang] = {
        ...(meta.translations[targetLang] || {}),
        title: titleTrans.trim(),
        city: destTrans.trim(),
        destination: destTrans.trim(),
        description: descTrans.trim(),
        highlights: highlightsArr,
        source: "manual",
      }

      const updatedMetaStr = JSON.stringify(meta)
      await tripsApi.update(trip.id, {
        trip_metadata: updatedMetaStr,
      })
      trip.trip_metadata = updatedMetaStr

      const langObj = SUPPORTED_LANGUAGES.find(l => l.code === targetLang)
      showToast(`Translations saved for ${langObj?.label || targetLang} in database.`)
      onClose()
    } catch (e) {
      showToast(e.message || "Failed to save translations", "error")
    } finally {
      setSaving(false)
    }
  }

  if (!trip) return null

  return (
    <Modal
      show={!!trip}
      onClose={onClose}
      title={`Review & Edit Tour Translations: ${trip.title}`}
      width={720}
    >
      <div style={{ marginBottom: 16, padding: "12px 16px", background: "#F0FDFA", border: "1px solid #2563EB", borderRadius: 8, fontSize: "0.82rem", color: "#03543F" }}>
        <strong><Globe size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />Multilingual Tour Content:</strong> Each language shows the original text from its own website when one was imported. Machine translations are drafts and are <strong>not shown on the website</strong>; the text you save here is what the website shows in that language.
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {SUPPORTED_LANGUAGES.map(lang => (
          <button
            key={lang.code}
            type="button"
            onClick={() => setTargetLang(lang.code)}
            style={{
              ...linkBtn,
              padding: "8px 14px",
              borderRadius: 6,
              background: targetLang === lang.code ? "#2563EB" : "#fff",
              color: targetLang === lang.code ? "#fff" : C.dark,
              border: `1px solid ${targetLang === lang.code ? "#2563EB" : C.border}`,
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            {lang.label} ({lang.code})
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>
          Translating and loading content for {SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label}...
        </div>
      ) : (
        <>
          {sourceNote && (
            <div style={{ ...fieldWrap, padding: "10px 14px", borderRadius: 8, fontSize: "0.8rem", lineHeight: 1.45, ...SOURCE_NOTE_TONES[sourceNote.tone] }}>
              {sourceNote.text}
            </div>
          )}
          <div style={fieldWrap}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <label style={{ ...label, marginBottom: 0 }}>
                Tour Title ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
              </label>
              <button
                type="button"
                onClick={handleRegenerate}
                style={{ ...linkBtn, padding: "2px 8px", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: 4 }}
                title="Re-run AI translation from English source"
              >
                <RefreshCw size={12} /> Re-translate
              </button>
            </div>
            <input
              type="text"
              style={input}
              value={titleTrans}
              onChange={e => setTitleTrans(e.target.value)}
              placeholder="Translated Title"
            />
          </div>

          <div style={fieldWrap}>
            <label style={label}>
              City / Destination ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
            </label>
            <input
              type="text"
              style={input}
              value={destTrans}
              onChange={e => setDestTrans(e.target.value)}
              placeholder="Translated City"
            />
          </div>

          <div style={fieldWrap}>
            <label style={label}>
              Tour Description ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
            </label>
            <textarea
              style={{ ...textarea, minHeight: 120 }}
              value={descTrans}
              onChange={e => setDescTrans(e.target.value)}
              placeholder="Translated Description"
            />
          </div>

          <div style={fieldWrap}>
            <label style={label}>
              Tour Highlights ({SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label})
              <span style={{ fontWeight: 400, color: C.muted, marginLeft: 6, fontSize: "0.75rem" }}>One landmark per line</span>
            </label>
            <textarea
              style={{ ...textarea, minHeight: 80 }}
              value={highlightsTrans}
              onChange={e => setHighlightsTrans(e.target.value)}
              placeholder="Landmark 1&#10;Landmark 2&#10;Landmark 3"
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
            <button onClick={onClose} style={cancelBtn}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={submitBtn(saving)}>
              {saving ? "Saving..." : `Save ${SUPPORTED_LANGUAGES.find(l => l.code === targetLang)?.label} Translation`}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

const DEFAULT_PAGE_SEO = {
  tours: {
    title: "Architecture Tours Worldwide — Guided by Architects | Artchitectours",
    description: "Browse our global catalog of private architectural walking tours and city guides led by local architects. Highlighting iconic buildings and hidden design landmarks.",
    keywords: "architecture tours, guided city tours, architectural walks, design routes",
  },
  catalogue: {
    title: "Tour Catalogue & Itineraries — Artchitectours",
    description: "Explore curated architectural tour packages and half-day or full-day expert-led itineraries across Europe, America, and Asia.",
    keywords: "tour catalogue, architectural itineraries, tailor-made architecture travel",
  },
  destinations: {
    title: "Architectural Destinations & City Guides — Artchitectours",
    description: "Discover top architectural destinations worldwide. Private urban explorations and contemporary design tours in over 40 cities.",
    keywords: "architecture cities, architectural destinations, urbanism tours",
  },
  about: {
    title: "About Artchitectours — Architectural Travel Experts Since 2005",
    description: "Specialist travel agency devoted to architecture, landscape, and urbanism tours led exclusively by licensed architect guides.",
    keywords: "artchitectours, architecture agency, architect guides, travel company",
  },
  contact: {
    title: "Contact Our Architect Coordinators — Artchitectours",
    description: "Get in touch with our local destination coordinators for custom private tour proposals, quotes, and custom group travel.",
    keywords: "contact artchitectours, custom tour request, private tour quote",
  },
}

function WebsiteContentSeoModal({ show, onClose, showToast }) {
  const [activePage, setActivePage] = useState("tours")
  const [seoData, setSeoData] = useState(() => {
    try {
      const saved = localStorage.getItem("artch_website_pages_seo")
      return saved ? { ...DEFAULT_PAGE_SEO, ...JSON.parse(saved) } : DEFAULT_PAGE_SEO
    } catch {
      return DEFAULT_PAGE_SEO
    }
  })
  const [saving, setSaving] = useState(false)

  const currentPageData = seoData[activePage] || DEFAULT_PAGE_SEO[activePage] || {}

  const handleChange = (field, val) => {
    setSeoData(prev => ({
      ...prev,
      [activePage]: {
        ...(prev[activePage] || {}),
        [field]: val,
      }
    }))
  }

  const handleSave = () => {
    setSaving(true)
    try {
      localStorage.setItem("artch_website_pages_seo", JSON.stringify(seoData))
      window.dispatchEvent(new Event("storage"))
      showToast("Website content SEO configurations saved successfully!")
      onClose()
    } catch (e) {
      showToast(e.message || "Failed to save SEO", "error")
    } finally {
      setSaving(false)
    }
  }

  if (!show) return null

  const PAGES = [
    { key: "tours", label: "Tours Page (/tours)" },
    { key: "catalogue", label: "Tour Catalogue (/tour-packages)" },
    { key: "destinations", label: "Destinations (/destinations)" },
    { key: "about", label: "About Us (/about)" },
    { key: "contact", label: "Contact Us (/contact)" },
  ]

  return (
    <Modal show={show} onClose={onClose} title="Website Content SEO Management" width={720}>
      <div style={{ marginBottom: 16, padding: "12px 16px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, fontSize: "0.82rem", color: "#1E40AF" }}>
        <strong><Search size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />Public Website SEO Control:</strong> Configure default meta titles, descriptions, and keywords for primary public website sections. These tags are indexed by search engines and displayed in social shares.
      </div>

      <div style={{ display: "flex", gap: 8, borderBottom: `1px solid ${C.border}`, paddingBottom: 8, marginBottom: 20, overflowX: "auto" }}>
        {PAGES.map(p => (
          <button
            key={p.key}
            type="button"
            onClick={() => setActivePage(p.key)}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              border: "1px solid",
              borderColor: activePage === p.key ? C.primary : C.border,
              background: activePage === p.key ? C.primary : "#fff",
              color: activePage === p.key ? "#fff" : C.mid,
              fontWeight: 600,
              fontSize: "0.8rem",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div style={fieldWrap}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <label style={label}>Page Meta Title (Google Search Link)</label>
          <span style={{ fontSize: "0.72rem", color: (currentPageData.title || "").length > 60 ? C.red : C.muted }}>
            {(currentPageData.title || "").length}/60 chars
          </span>
        </div>
        <input
          type="text"
          style={input}
          value={currentPageData.title || ""}
          onChange={e => handleChange("title", e.target.value)}
        />
      </div>

      <div style={fieldWrap}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <label style={label}>Meta Description (SERP Snippet)</label>
          <span style={{ fontSize: "0.72rem", color: (currentPageData.description || "").length > 160 ? C.red : C.muted }}>
            {(currentPageData.description || "").length}/160 chars
          </span>
        </div>
        <textarea
          rows={3}
          style={{ ...textarea, minHeight: 70 }}
          value={currentPageData.description || ""}
          onChange={e => handleChange("description", e.target.value)}
        />
      </div>

      <div style={fieldWrap}>
        <label style={label}>Focus Keywords</label>
        <input
          type="text"
          style={input}
          value={currentPageData.keywords || ""}
          onChange={e => handleChange("keywords", e.target.value)}
          placeholder="architecture tours, city guides, guided walks"
        />
      </div>

      {/* Preview */}
      <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: 14, marginTop: 12, marginBottom: 20 }}>
        <div style={{ fontSize: "0.7rem", color: "#64748B", fontWeight: 700, textTransform: "uppercase", marginBottom: 4, display: "flex", alignItems: "center", gap: 4 }}>
          <Eye size={12} /> Google Search Preview
        </div>
        <div style={{ fontSize: "0.72rem", color: "#202124" }}>artchitectours.com › {activePage}</div>
        <div style={{ color: "#1a0dab", fontSize: "0.95rem", fontWeight: 500, marginTop: 2 }}>{currentPageData.title}</div>
        <div style={{ color: "#4d5156", fontSize: "0.78rem", marginTop: 2, lineHeight: 1.4 }}>{currentPageData.description}</div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button type="button" onClick={onClose} style={cancelBtn}>Cancel</button>
        <button type="button" onClick={handleSave} disabled={saving} style={submitBtn(saving)}>
          {saving ? "Saving..." : "Save SEO Settings"}
        </button>
      </div>
    </Modal>
  )
}

function emptyForm() {
  return {
    title: "",
    city: "",
    destination_id: "",
    country: "",
    duration: "4h",
    min_pax: 1,
    max_pax: 25,
    description: "",
    cover_image: "",
    gallery: [],
    customizable: true,
    languages: "English, Spanish, French, German",
    is_recommended: false,
    is_featured: false,
    new_tag_override: "auto",
    base_price_4h: 400,
    base_price_8h: 700,
    vat_rate: 21,
    seo_title: "",
    seo_description: "",
    seo_keywords: "",
    existingMeta: {},
  }
}

export default function CreateTourPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [destinations, setDestinations] = useState([])
  const [categories, setCategories] = useState(["Private Tour", "Shared Group", "Architectural Talk", "Educational Workshop"])
  const [tours, setTours] = useState([])
  const [loading, setLoading] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [galleryUrlInput, setGalleryUrlInput] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [uploadingHero, setUploadingHero] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [destSearch, setDestSearch] = useState("")
  const [isOpenDest, setIsOpenDest] = useState(false)
  const [translationTour, setTranslationTour] = useState(null)
  const [isWebsiteSeoOpen, setIsWebsiteSeoOpen] = useState(false)
  const destDropdownRef = useRef(null)

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchTours = useCallback(() => {
    setLoading(true)
    tripsApi.list()
      .then(data => setTours((data || []).filter(t => t.status !== "draft")))
      .catch(() => setTours([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchTours()
    toursApi.listDestinations()
      .then(data => {
        // Tours and Trips destinations are separate records (§8.2) — only Tours
        // cities can be linked to a tour ("both" = legacy shared record).
        const tourDestinations = (data || [])
          .filter(dest => dest.destination_type === "tours" || dest.destination_type === "both")
          .sort((a, b) => (a.country || "").localeCompare(b.country || "") || a.name.localeCompare(b.name))
        setDestinations(tourDestinations)
      })
      .catch(() => setDestinations([]))
    tripsApi.listCategories().then(data => {
      const defaults = ["Private Tour", "Shared Group", "Architectural Talk", "Educational Workshop"]
      const combined = Array.from(new Set([...defaults, ...(data || [])]))
      setCategories(combined)
    }).catch(() => {})
  }, [fetchTours])

  // Resolve the linked Tours city (and its country) for the tour being edited:
  // by id when the tour is linked, otherwise by matching the stored city name
  // to a Tours destination (legacy tours saved without a link).
  useEffect(() => {
    if (!destinations.length || !form.city) return
    const byId = form.destination_id ? destinations.find(d => String(d.id) === String(form.destination_id)) : null
    const match = byId || destinations.find(d => d.name.toLowerCase() === form.city.toLowerCase())
    if (match && (String(match.id) !== String(form.destination_id) || match.country !== form.country || match.name !== form.city)) {
      setForm(p => ({ ...p, city: match.name, destination_id: match.id, country: match.country || "" }))
    }
  }, [destinations, form.city, form.destination_id, form.country])

  useEffect(() => {
    function handleClickOutside(event) {
      if (destDropdownRef.current && !destDropdownRef.current.contains(event.target)) {
        setIsOpenDest(false)
        setDestSearch(form.city || "")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [form.city])

  async function handleHeroChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingHero(true)
    try {
      const { url } = await uploadsApi.upload(file)
      setForm(f => ({ ...f, cover_image: url }))
    } catch (err) {
      showToast(`Hero image upload failed: ${err?.message || "unknown error"}`, "error")
    } finally {
      setUploadingHero(false)
      e.target.value = ""
    }
  }

  async function handleGalleryChange(e) {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    setUploadingGallery(true)
    try {
      const results = await Promise.all(files.map(file => uploadsApi.upload(file)))
      setForm(f => ({ ...f, gallery: [...f.gallery, ...results.map(r => r.url)] }))
    } catch (err) {
      showToast(`Gallery upload failed: ${err?.message || "unknown error"}`, "error")
    } finally {
      setUploadingGallery(false)
      e.target.value = ""
    }
  }

  function handleAddGalleryUrl() {
    if (!galleryUrlInput.trim()) return
    const url = galleryUrlInput.trim()
    setForm(f => ({ ...f, gallery: [...f.gallery, url] }))
    setGalleryUrlInput("")
  }

  function removeGalleryImage(idx) {
    setForm(f => ({ ...f, gallery: f.gallery.filter((_, i) => i !== idx) }))
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setGalleryUrlInput("")
    setDestSearch("")
    setIsOpenDest(false)
    setError("")
  }

  const checkIsRecommended = useCallback((t) => {
    if (!t) return false
    let isRec = false
    if (t.trip_metadata) {
      try {
        const meta = typeof t.trip_metadata === "string" ? JSON.parse(t.trip_metadata) : t.trip_metadata
        if (meta && meta.is_recommended !== undefined) isRec = !!meta.is_recommended
        else if (meta && meta.recommended !== undefined) isRec = !!meta.recommended
      } catch { /* ignore */ }
    }
    if (isRec) return true
    return !!t.is_recommended
  }, [])

  const checkIsFeatured = useCallback((t) => {
    if (!t) return false
    let isFeat = false
    if (t.trip_metadata) {
      try {
        const meta = typeof t.trip_metadata === "string" ? JSON.parse(t.trip_metadata) : t.trip_metadata
        if (meta && meta.is_featured !== undefined) isFeat = !!meta.is_featured
        else if (meta && meta.featured !== undefined) isFeat = !!meta.featured
      } catch { /* ignore */ }
    }
    if (isFeat) return true
    return !!t.is_featured
  }, [])

  const getNewTagInfo = useCallback((t) => {
    if (!t) return { isNew: false, mode: "auto" }
    let meta = {}
    if (t.trip_metadata) {
      try {
        meta = typeof t.trip_metadata === "string" ? JSON.parse(t.trip_metadata) : t.trip_metadata
      } catch { /* ignore */ }
    }
    const mode = meta.new_tag_override || (meta.is_new !== undefined ? (meta.is_new ? "always" : "never") : "auto")
    if (mode === "always") return { isNew: true, mode: "always" }
    if (mode === "never") return { isNew: false, mode: "never" }

    const createdStr = t.created_at || meta.created_at || meta.uploaded_at
    if (createdStr) {
      const createdTime = new Date(createdStr).getTime()
      if (!isNaN(createdTime)) {
        const diff = Date.now() - createdTime
        const SIXTY_DAYS = 60 * 24 * 60 * 60 * 1000
        if (diff >= 0 && diff <= SIXTY_DAYS) {
          const daysLeft = Math.max(1, Math.ceil((SIXTY_DAYS - diff) / (24 * 60 * 60 * 1000)))
          return { isNew: true, mode: "auto", daysLeft }
        }
      }
    }
    return { isNew: false, mode: "auto" }
  }, [])

  const handleToggleRecommended = (tour) => {
    const currentIsRec = checkIsRecommended(tour)
    let currentMeta = {}
    if (tour.trip_metadata) {
      try {
        currentMeta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : (tour.trip_metadata || {})
      } catch { /* ignore */ }
    }
    const newIsRec = !currentIsRec
    const updatedMeta = JSON.stringify({
      ...currentMeta,
      tripType: currentMeta.tripType || "tour",
      is_recommended: newIsRec,
      recommended: newIsRec
    })

    tripsApi.update(tour.id, {
      trip_metadata: updatedMeta
    }).then(() => {
      fetchTours()
      showToast(newIsRec ? "Tour added to Recommended" : "Tour removed from Recommended")
    }).catch(err => showToast(err.message, "error"))
  }

  const handleToggleFeatured = (tour) => {
    const currentIsFeat = checkIsFeatured(tour)
    let currentMeta = {}
    if (tour.trip_metadata) {
      try {
        currentMeta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : (tour.trip_metadata || {})
      } catch { /* ignore */ }
    }
    const newIsFeat = !currentIsFeat
    const updatedMeta = JSON.stringify({
      ...currentMeta,
      tripType: currentMeta.tripType || "tour",
      is_featured: newIsFeat,
      featured: newIsFeat
    })

    tripsApi.update(tour.id, {
      trip_metadata: updatedMeta
    }).then(() => {
      fetchTours()
      showToast(newIsFeat ? "Tour set as Featured (Itinerary)" : "Tour unmarked from Featured")
    }).catch(err => showToast(err.message, "error"))
  }

  const handleCycleNewTag = (tour) => {
    const info = getNewTagInfo(tour)
    let currentMeta = {}
    if (tour.trip_metadata) {
      try {
        currentMeta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : (tour.trip_metadata || {})
      } catch { /* ignore */ }
    }
    let nextMode = "auto"
    if (info.mode === "auto") nextMode = "always"
    else if (info.mode === "always") nextMode = "never"
    else nextMode = "auto"

    const isNewVal = nextMode === "always" ? true : nextMode === "never" ? false : undefined
    const metaPayload = {
      ...currentMeta,
      tripType: currentMeta.tripType || "tour",
      new_tag_override: nextMode,
    }
    if (isNewVal !== undefined) metaPayload.is_new = isNewVal
    else delete metaPayload.is_new

    tripsApi.update(tour.id, {
      trip_metadata: JSON.stringify(metaPayload)
    }).then(() => {
      fetchTours()
      const labelMap = {
        always: "NEW Tag: Always Visible (Manual)",
        never: "NEW Tag: Hidden (Manual)",
        auto: "NEW Tag: Automatic (Active for 60 days)"
      }
      showToast(labelMap[nextMode] || "NEW Tag status updated")
    }).catch(err => showToast(err.message, "error"))
  }

  function startEdit(tour) {
    setEditingId(tour.id)
    let gallery = []
    let isRecommended = false
    let isFeatured = false
    let languages = ""
    let newTagOverride = "auto"
    let basePrice4h = 400
    let basePrice8h = 700
    let vatRate = 21
    let seoTitle = ""
    let seoDescription = ""
    let seoKeywords = ""
    let currentMeta = {}
    if (tour.trip_metadata) {
      try {
        const meta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : tour.trip_metadata
        currentMeta = meta || {}
        gallery = currentMeta.gallery || []
        if (currentMeta.is_recommended !== undefined) isRecommended = !!currentMeta.is_recommended
        else if (currentMeta.recommended !== undefined) isRecommended = !!currentMeta.recommended
        if (currentMeta.is_featured !== undefined) isFeatured = !!currentMeta.is_featured
        else if (currentMeta.featured !== undefined) isFeatured = !!currentMeta.featured
        languages = currentMeta.languages || currentMeta.languages_available || ""
        if (currentMeta.new_tag_override) newTagOverride = currentMeta.new_tag_override
        else if (currentMeta.is_new !== undefined) newTagOverride = currentMeta.is_new ? "always" : "never"

        if (currentMeta.base_price_4h !== undefined) basePrice4h = currentMeta.base_price_4h
        else if (currentMeta.price_4h !== undefined) basePrice4h = currentMeta.price_4h
        if (currentMeta.base_price_8h !== undefined) basePrice8h = currentMeta.base_price_8h
        else if (currentMeta.price_8h !== undefined) basePrice8h = currentMeta.price_8h
        if (currentMeta.vat_rate !== undefined) vatRate = currentMeta.vat_rate

        if (currentMeta.seo_title) seoTitle = currentMeta.seo_title
        if (currentMeta.seo_description) seoDescription = currentMeta.seo_description
        if (currentMeta.seo_keywords) seoKeywords = currentMeta.seo_keywords
      } catch (e) {
        console.error("Failed to parse trip metadata", e)
      }
    }
    if (!languages && tour.languages) languages = tour.languages
    if (!isFeatured && tour.is_featured) isFeatured = !!tour.is_featured
    if (!isRecommended && tour.is_recommended) isRecommended = !!tour.is_recommended
    setForm({
      title: tour.title || "",
      city: tour.destination || "",
      // Country → City → Tour (client feedback 23/11 §8.3): the tour is linked to
      // its Tours city record by id; the country comes from that record.
      destination_id: tour.destination_id || "",
      country: "",
      min_pax: tour.min_pax || 1,
      max_pax: tour.max_pax || 25,
      description: tour.description || "",
      cover_image: tour.cover_image || "",
      gallery: gallery,
      customizable: tour.customizable !== false,
      duration: tour.duration || (tour.duration_days && tour.duration_days > 1 ? `${tour.duration_days} Days` : "4h"),
      languages: languages,
      is_recommended: isRecommended,
      is_featured: isFeatured,
      new_tag_override: newTagOverride,
      base_price_4h: basePrice4h,
      base_price_8h: basePrice8h,
      vat_rate: vatRate,
      seo_title: seoTitle,
      seo_description: seoDescription,
      seo_keywords: seoKeywords,
      existingMeta: currentMeta,
    })
    setDestSearch(tour.destination || "")
    setIsOpenDest(false)
    setGalleryUrlInput("")
    setError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleSubmit = async () => {
    if (!form.title.trim()) { setError("Please enter a tour title."); return }
    if (!form.city.trim() || !form.destination_id) { setError("Please select the tour's city from the list (Country → City → Tour)."); return }
    if (!form.country.trim()) { setError("The selected city has no country. Set the country on the destination (sidebar Destinations → Destinations tab) first."); return }
    if (!form.cover_image) { setError("Please provide a hero image or image URL."); return }
    if (!form.description.trim()) { setError("Please enter a description."); return }

    setSubmitting(true)
    setError("")

    try {
      const existingMeta = form.existingMeta || {}
      // Merge against the latest stored translations (an import script or the
      // Translate modal may have written them since this form was opened).
      let storedTranslations = existingMeta.translations
      if (editingId) {
        try {
          const fresh = await tripsApi.get(editingId)
          const freshMeta = typeof fresh?.trip_metadata === "string" ? JSON.parse(fresh.trip_metadata || "{}") : (fresh?.trip_metadata || {})
          if (freshMeta.translations) storedTranslations = freshMeta.translations
        } catch {}
      }

      // Client item 3.1: each language keeps the ORIGINAL text of its legacy website
      // (source "wp:<domain>") or the text staff saved in Translate ("manual"); legacy
      // entries without a source are kept too. Only missing languages and earlier
      // machine drafts are (re)translated, and the result is a draft (source "mt")
      // that the websites never display until staff review and save it.
      const mtLanguages = SUPPORTED_LANGUAGES.map(l => l.code)
        .filter(code => canMachineTranslate(storedTranslations?.[code]))
      if (mtLanguages.length) showToast("Preparing machine-translation drafts for the languages without an original text...", "info")
      const machineDrafts = mtLanguages.length ? await translateTourAllLanguages({
        title: form.title.trim(),
        city: form.city.trim(),
        destination: form.city.trim(),
        description: form.description.trim(),
        seo_title: form.seo_title ? form.seo_title.trim() : null,
        seo_description: form.seo_description ? form.seo_description.trim() : null,
      }, null, mtLanguages) : {}

      const metaPayload = {
        ...existingMeta,
        tripType: "tour",
        country: form.country.trim(),
        gallery: form.gallery,
        languages: form.languages ? form.languages.trim() : null,
        languages_available: form.languages ? form.languages.trim() : null,
        is_recommended: !!form.is_recommended,
        recommended: !!form.is_recommended,
        is_featured: !!form.is_featured,
        featured: !!form.is_featured,
        new_tag_override: form.new_tag_override || "auto",
        base_price_4h: Number(form.base_price_4h || 400),
        base_price_8h: Number(form.base_price_8h || 700),
        vat_rate: Number(form.vat_rate !== undefined && form.vat_rate !== "" ? form.vat_rate : 21),
        seo_title: form.seo_title ? form.seo_title.trim() : null,
        seo_description: form.seo_description ? form.seo_description.trim() : null,
        seo_keywords: form.seo_keywords ? form.seo_keywords.trim() : null,
        translations: mergeMachineTranslations(storedTranslations, machineDrafts),
        ...(form.new_tag_override === "always" ? { is_new: true } : form.new_tag_override === "never" ? { is_new: false } : {})
      }

      const payload = {
        title: form.title.trim(),
        destination: form.city.trim(),
        destination_id: String(form.destination_id),
        description: form.description.trim(),
        cover_image: form.cover_image,
        duration_days: null,
        duration: form.duration.trim() || null,
        min_pax: form.min_pax ? Number(form.min_pax) : null,
        max_pax: form.max_pax ? Number(form.max_pax) : null,
        customizable: !!form.customizable,
        trip_metadata: JSON.stringify(metaPayload),
        status: "upcoming",
      }

      const res = editingId ? await tripsApi.update(editingId, payload) : await tripsApi.create(payload)

      // Background trigger for backend trip_translations if available
      const tourId = editingId || res?.id
      if (tourId && tripsApi.generateTranslations) {
        tripsApi.generateTranslations(tourId).catch(() => {})
      }

      resetForm()
      const draftNote = Object.keys(machineDrafts).length
        ? ` Machine-translation drafts (${Object.keys(machineDrafts).map(c => c.toUpperCase()).join(", ")}) are not shown on the website until you review and save them in Translate.`
        : ""
      showToast(`${editingId ? "Tour updated." : "Tour created — now live on the tours website in English."}${draftNote}`)
      fetchTours()
    } catch (err) {
      setError(err.message || "Failed to save tour.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (tour) => {
    if (!window.confirm(`Delete "${tour.title}"? This cannot be undone.`)) return
    setDeletingId(tour.id)
    tripsApi.delete(tour.id)
      .then(() => {
        if (editingId === tour.id) resetForm()
        showToast("Tour deleted.")
        fetchTours()
      })
      .catch(err => showToast(err.message || "Failed to delete tour.", "error"))
      .finally(() => setDeletingId(null))
  }

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg, padding: 40 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>

          <div style={{ marginBottom: 24 }}>
            <button onClick={() => navigate("/create-options")} style={{ background: "none", border: "none", color: C.primary, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", padding: 0, marginBottom: 12 }}>
              ← Back
            </button>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
              <div>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{editingId ? `${t("actions.edit", "Edit")} ${t("nav.tours", "Tour")}` : `${t("actions.create", "Create")} ${t("nav.tours", "Tour")}`}</h1>
                <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0 }}>Guided tours shown on the tours website's Tours pages.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsWebsiteSeoOpen(true)}
                style={{ height: 38, padding: "0 14px", border: "1px solid #2563EB", borderRadius: 8, fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", fontFamily: "inherit", color: "#2563EB", background: "#EFF6FF", display: "inline-flex", alignItems: "center", gap: 6 }}
                title="Manage SEO meta tags for public pages"
              >
                <Search size={15} /> Website Content SEO Manager
              </button>
            </div>
          </div>

          {/* Multilingual Notice (Requirement 2) */}
          <div style={{ marginBottom: 24, padding: "14px 18px", background: "#F0F9FF", border: "1.5px solid #BAE6FD", borderRadius: 8, fontSize: "0.82rem", color: "#0369A1", lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700, fontSize: "0.86rem", marginBottom: 4, display: "flex", alignItems: "center", gap: 6, color: "#0284C7" }}>
              <Globe size={16} /> Multilingual Tour Texts (EN / ES / FR / PT / CA)
            </div>
            <div>
              <strong>1. English:</strong> When adding or editing a tour, enter Title, City, and Description in <strong>English</strong>.<br />
              <strong>2. Other languages:</strong> each language shows the <strong>original text from its own website</strong> (artchitectours.es, .fr, .com.br, .cat) when one was imported; saving the tour never overwrites it. For languages without an original, saving prepares a <strong>machine-translation draft</strong> that is <strong>not shown on the website</strong> until it is reviewed.<br />
              <strong>3. Review &amp; edit:</strong> Click the <strong>Translate <Globe size={12} style={{ verticalAlign: "-2px" }} /></strong> button on any tour in the table below to review a language; the text you save there is what the website shows.
            </div>
          </div>

          <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
            {/* Form */}
            <div style={{ flex: "1 1 380px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: 28, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              <div style={fieldWrap}>
                <label style={label}>{t("form.title", "Title")} <span style={{ color: C.red }}>*</span></label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} style={input} placeholder="e.g. Barcelona Modernism Walk" />
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.destination", "City")} <span style={{ color: C.red }}>*</span></label>
                <div style={{ position: "relative" }} ref={destDropdownRef}>
                  <input
                    type="text"
                    style={input}
                    placeholder="Search and select destination..."
                    value={destSearch}
                    onFocus={() => setIsOpenDest(true)}
                    onChange={e => {
                      setDestSearch(e.target.value);
                      const match = destinations.find(d => d.name.toLowerCase() === e.target.value.toLowerCase());
                      setForm(p => ({ ...p, city: match ? match.name : "", destination_id: match ? match.id : "", country: match ? (match.country || "") : "" }));
                    }}
                  />
                  {isOpenDest && (
                    <div style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      background: "#fff",
                      border: `1px solid ${C.border}`,
                      borderRadius: 6,
                      maxHeight: 200,
                      overflowY: "auto",
                      zIndex: 1000,
                      boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
                      marginTop: 4
                    }}>
                      {destinations.filter(d => {
                        const term = destSearch.toLowerCase();
                        return d.name.toLowerCase().includes(term) || d.country.toLowerCase().includes(term);
                      }).length === 0 ? (
                        <div style={{ padding: "10px 12px", color: C.subtle, fontSize: "0.85rem" }}>
                          No destinations found
                        </div>
                      ) : (
                        destinations
                          .filter(d => {
                            const term = destSearch.toLowerCase();
                            return d.name.toLowerCase().includes(term) || d.country.toLowerCase().includes(term);
                          })
                          .map(d => (
                            <div
                              key={d.id}
                              onClick={() => {
                                setForm(p => ({ ...p, city: d.name, destination_id: d.id, country: d.country || "" }));
                                setDestSearch(d.name);
                                setIsOpenDest(false);
                              }}
                              style={{
                                padding: "10px 12px",
                                cursor: "pointer",
                                fontSize: "0.85rem",
                                color: C.dark,
                                background: form.city === d.name ? "#F0FDFA" : "#fff",
                                borderBottom: `1px solid ${C.border}`,
                                transition: "background 0.15s"
                              }}
                              onMouseEnter={e => e.target.style.background = "#F3F4F6"}
                              onMouseLeave={e => e.target.style.background = form.city === d.name ? "#F0FDFA" : "#fff"}
                            >
                              {d.name} ({d.country})
                            </div>
                          ))
                      )}
                    </div>
                  )}
                </div>
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 6 }}>
                  Select the Tours city this tour belongs to. The website navigation follows Country → City → Tour, so a tour without a city cannot be reached.
                </p>
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.country", "Country")} <span style={{ color: C.red }}>*</span></label>
                <input value={form.country} readOnly style={{ ...input, background: "#F3F4F6", color: form.country ? C.dark : C.subtle }} placeholder="Set automatically from the selected city" />
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 6 }}>
                  Taken from the city's destination record. To change it, edit the destination's country.
                </p>
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ ...fieldWrap, flex: 1 }}>
                  <label style={label}>Duration</label>
                  <input type="text" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} style={input} placeholder="e.g. 4h, 6h, 8h" />
                </div>
                <div style={{ ...fieldWrap, flex: 1 }}>
                  <label style={label}>Min group size</label>
                  <input type="number" min="1" value={form.min_pax} onChange={e => setForm(f => ({ ...f, min_pax: e.target.value }))} style={input} placeholder="1" />
                </div>
                <div style={{ ...fieldWrap, flex: 1 }}>
                  <label style={label}>Max group size</label>
                  <input type="number" min="1" value={form.max_pax} onChange={e => setForm(f => ({ ...f, max_pax: e.target.value }))} style={input} placeholder="12" />
                </div>
              </div>

              <div style={fieldWrap}>
                <label style={{ ...label, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={!!form.customizable}
                    onChange={e => setForm(f => ({ ...f, customizable: e.target.checked }))}
                    style={{ width: 16, height: 16, cursor: "pointer" }}
                  />
                  Customizable Tour
                </label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 4 }}>
                  Check this if the tour itinerary can be customized for private groups.
                </p>
              </div>

              {/* Languages Available */}
              <div style={fieldWrap}>
                <label style={label}>Languages Available</label>
                <input
                  type="text"
                  value={form.languages || ""}
                  onChange={e => setForm(f => ({ ...f, languages: e.target.value }))}
                  style={input}
                  placeholder="e.g. English, Spanish, French, German"
                />
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 4 }}>
                  Languages supported for this tour. Displayed below Duration, Group Size, and Customizable on the tour detail page.
                </p>
              </div>

              {/* Featured, Recommended & NEW Tag Controls */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
                <div style={{ background: "#F5F3FF", padding: 12, borderRadius: 8, border: "1px solid #DDD6FE" }}>
                  <label style={{ ...label, color: "#6D28D9", display: "flex", alignItems: "center", gap: 8, margin: 0, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={!!form.is_featured}
                      onChange={e => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                      style={{ width: 16, height: 16, cursor: "pointer" }}
                    />
                    <Sparkles size={14} /> Featured
                  </label>
                  <p style={{ fontSize: "0.72rem", color: "#7C3AED", margin: "6px 0 0 24px" }}>
                    Featured Itineraries showcase.
                  </p>
                </div>

                <div style={{ background: "#FEF3C7", padding: 12, borderRadius: 8, border: "1px solid #FDE68A" }}>
                  <label style={{ ...label, color: "#92400E", display: "flex", alignItems: "center", gap: 8, margin: 0, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={!!form.is_recommended}
                      onChange={e => setForm(f => ({ ...f, is_recommended: e.target.checked }))}
                      style={{ width: 16, height: 16, cursor: "pointer" }}
                    />
                    <Star size={14} /> Recommended
                  </label>
                  <p style={{ fontSize: "0.72rem", color: "#B45309", margin: "6px 0 0 24px" }}>
                    Recommended Tours row.
                  </p>
                </div>

                <div style={{ background: "#EFF6FF", padding: 12, borderRadius: 8, border: "1px solid #BFDBFE" }}>
                  <label style={{ ...label, color: "#1E40AF", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                    <Tag size={14} /> NEW Tag Mode
                  </label>
                  <select
                    style={{ ...input, height: 34, fontSize: "0.78rem" }}
                    value={form.new_tag_override || "auto"}
                    onChange={e => setForm(f => ({ ...f, new_tag_override: e.target.value }))}
                  >
                    <option value="auto">Auto (60 days)</option>
                    <option value="always">Always Show</option>
                    <option value="never">Hide NEW Tag</option>
                  </select>
                </div>
              </div>

              {/* Hero Image */}
              <div style={fieldWrap}>
                <label style={label}>Hero Image <span style={{ color: C.red }}>*</span></label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, margin: "0 0 10px" }}>
                  Upload a photo from device OR enter a direct Image URL.
                </p>

                {form.cover_image && (
                  <div style={{ position: "relative", marginBottom: 10 }}>
                    <img
                      src={form.cover_image}
                      alt="Hero preview"
                      style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 6, display: "block" }}
                      onError={(e) => { e.target.src = "https://placehold.co/600x200?text=Hero+Image+Preview" }}
                    />
                    <button
                      type="button"
                      onClick={() => setForm(f => ({ ...f, cover_image: "" }))}
                      style={{ position: "absolute", top: 6, right: 6, background: C.red, color: "#fff", border: "none", borderRadius: "50%", width: 22, height: 22, fontSize: "0.75rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Remove hero image"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}

                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option A: Enter Hero Image URL (Direct / Online)
                  </label>
                  <input
                    type="text"
                    value={form.cover_image}
                    onChange={e => setForm(f => ({ ...f, cover_image: e.target.value }))}
                    style={input}
                    placeholder="e.g. https://images.unsplash.com/photo-..."
                  />
                </div>

                <div>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option B: Upload Photo from Device
                  </label>
                  <input type="file" accept="image/*" onChange={handleHeroChange} disabled={uploadingHero} style={{ fontFamily: "inherit", fontSize: "0.82rem" }} />
                  {uploadingHero && <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 4 }}>Uploading…</p>}
                </div>
              </div>

              {/* Gallery Images */}
              <div style={fieldWrap}>
                <label style={label}>Gallery Images (optional)</label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, margin: "0 0 10px" }}>
                  Upload multiple photos from device OR enter Image URLs with the + button.
                </p>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option A: Add Gallery Image URL
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      value={galleryUrlInput}
                      onChange={e => setGalleryUrlInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAddGalleryUrl(); } }}
                      style={{ ...input, flex: 1 }}
                      placeholder="e.g. https://images.unsplash.com/photo-..."
                    />
                    <button
                      type="button"
                      onClick={handleAddGalleryUrl}
                      style={{ height: 40, padding: "0 16px", background: C.primary, color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, shrink: 0 }}
                    >
                      + Add URL
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option B: Upload Photos from Device
                  </label>
                  <input type="file" accept="image/*" multiple onChange={handleGalleryChange} disabled={uploadingGallery} style={{ fontFamily: "inherit", fontSize: "0.82rem" }} />
                  {uploadingGallery && <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 4 }}>Uploading…</p>}
                </div>

                {form.gallery.length > 0 && (
                  <div>
                    <label style={{ fontSize: "0.75rem", fontWeight: 600, color: C.subtle, display: "block", marginBottom: 6 }}>
                      Current Gallery ({form.gallery.length}):
                    </label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {form.gallery.map((url, i) => (
                        <div key={url + i} style={{ position: "relative" }}>
                          <img
                            src={url}
                            alt={`Gallery ${i + 1}`}
                            style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 6, display: "block" }}
                            onError={(e) => { e.target.src = "https://placehold.co/150x150?text=Image" }}
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(i)}
                            style={{ position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: "50%", background: C.red, color: "#fff", border: "none", cursor: "pointer", lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}
                            title="Remove image"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.description", "Description")} <span style={{ color: C.red }}>*</span></label>
                <textarea rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={textarea} placeholder="What guests experience on this tour…" />
              </div>

              {/* Tour Pricing & VAT Configuration (Requirement 1) */}
              <div style={{ ...fieldWrap, background: "#F8FAFC", border: "1px solid #CBD5E1", borderRadius: 8, padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: "0.88rem", color: "#0F172A", marginBottom: 6 }}>
                  <DollarSign size={16} color="#059669" />
                  Tour Pricing & VAT Settings
                </div>
                <p style={{ fontSize: "0.76rem", color: C.muted, margin: "0 0 14px 0" }}>
                  Set base package prices and tax rate. These values synchronize directly with the public website booking flow.
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label style={{ ...label, fontSize: "0.78rem" }}>4h Tour Base (€)</label>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={form.base_price_4h}
                      onChange={e => setForm(f => ({ ...f, base_price_4h: e.target.value }))}
                      style={input}
                      placeholder="400"
                    />
                  </div>
                  <div>
                    <label style={{ ...label, fontSize: "0.78rem" }}>8h Tour Base (€)</label>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={form.base_price_8h}
                      onChange={e => setForm(f => ({ ...f, base_price_8h: e.target.value }))}
                      style={input}
                      placeholder="700"
                    />
                  </div>
                  <div>
                    <label style={{ ...label, fontSize: "0.78rem" }}>VAT Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={form.vat_rate}
                      onChange={e => setForm(f => ({ ...f, vat_rate: e.target.value }))}
                      style={input}
                      placeholder="21"
                    />
                  </div>
                </div>
              </div>

              {/* Tour SEO Management (Requirement 3) */}
              <div style={{ ...fieldWrap, background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: "0.88rem", color: "#166534", marginBottom: 6 }}>
                  <Search size={16} color="#16A34A" />
                  SEO Information (Search Engine Optimization)
                </div>
                <p style={{ fontSize: "0.76rem", color: "#15803D", margin: "0 0 14px 0" }}>
                  Customize meta title, description, and keywords for Google search indexing and social previews.
                </p>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ ...label, fontSize: "0.78rem" }}>SEO Meta Title</label>
                  <input
                    type="text"
                    value={form.seo_title}
                    onChange={e => setForm(f => ({ ...f, seo_title: e.target.value }))}
                    style={input}
                    placeholder={form.title ? `${form.title} | Artchitectours` : "e.g. Barcelona Modernism & Gaudí Guided Tour | Artchitectours"}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ ...label, fontSize: "0.78rem" }}>SEO Meta Description</label>
                  <textarea
                    rows={2}
                    value={form.seo_description}
                    onChange={e => setForm(f => ({ ...f, seo_description: e.target.value }))}
                    style={{ ...textarea, fontSize: "0.82rem" }}
                    placeholder="Short summary (150-160 characters) shown in Google search results and link previews…"
                  />
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label style={{ ...label, fontSize: "0.78rem" }}>Focus Keywords</label>
                  <input
                    type="text"
                    value={form.seo_keywords}
                    onChange={e => setForm(f => ({ ...f, seo_keywords: e.target.value }))}
                    style={input}
                    placeholder="e.g. barcelona architecture, gaudi tour, modernism, private guide"
                  />
                </div>

                {/* Live Google Search Snippet Preview */}
                <div style={{ background: "#fff", border: "1px solid #DCFCE7", borderRadius: 6, padding: 12 }}>
                  <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#166534", textTransform: "uppercase", marginBottom: 6, display: "flex", alignItems: "center", gap: 4 }}>
                    <Eye size={12} /> Google SERP Snippet Preview
                  </div>
                  <div style={{ color: "#202124", fontSize: "0.75rem", marginBottom: 2 }}>
                    https://artchitectours.com › tour › {form.title ? form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "sample-tour"}
                  </div>
                  <div style={{ color: "#1a0dab", fontSize: "0.95rem", fontWeight: 500, textDecoration: "underline", cursor: "pointer", marginBottom: 4 }}>
                    {form.seo_title || (form.title ? `${form.title} | Artchitectours` : "Tour Title | Artchitectours")}
                  </div>
                  <div style={{ color: "#4d5156", fontSize: "0.78rem", lineHeight: 1.4 }}>
                    {form.seo_description || (form.description ? form.description.slice(0, 150) + "..." : "Explore architecture tours guided by local architects.")}
                  </div>
                </div>
              </div>

              {error && <p style={{ color: C.red, fontSize: "0.83rem", marginBottom: 16 }}>{error}</p>}

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={handleSubmit} disabled={submitting} style={submitBtn(submitting)}>
                  {submitting ? t("actions.loading", "Saving…") : editingId ? t("actions.save", "Save Changes") : `${t("actions.create", "Create")} ${t("nav.tours", "Tour")}`}
                </button>
                {editingId && (
                  <button onClick={resetForm} disabled={submitting} style={cancelBtn}>{t("actions.cancel", "Cancel")}</button>
                )}
              </div>
            </div>

            {/* List */}
            <div style={{ flex: "2 1 500px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
              <div style={{ padding: "18px 20px", borderBottom: `1px solid ${C.border}`, fontWeight: 600, color: C.dark, fontFamily: "inherit", fontSize: "0.95rem" }}>
                Live tours ({tours.length})
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 540, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                      <th style={th}></th>
                      <th style={th}>Title</th>
                      <th style={th}>City</th>
                      <th style={th}>Pricing</th>
                      <th style={th}>Duration</th>
                      <th style={th}>Featured</th>
                      <th style={th}>Recommended</th>
                      <th style={th}>NEW Tag</th>
                      <th style={th}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={9} style={emptyTd}>Loading tours…</td></tr>
                    ) : tours.length === 0 ? (
                      <tr><td colSpan={9} style={emptyTd}>No tours yet — create the first one.</td></tr>
                    ) : tours.map(t => (
                      <tr key={t.id} style={{ borderBottom: `1px solid ${C.border}`, background: editingId === t.id ? C.bg : "transparent" }}>
                        <td style={{ ...td, width: 56 }}>
                          <div style={{ width: 40, height: 40, position: "relative" }}>
                            {t.cover_image && (
                              <img
                                src={t.cover_image}
                                alt={t.title}
                                style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6, display: "block" }}
                                onError={(e) => {
                                   e.target.style.display = "none";
                                   if (e.target.nextSibling) e.target.nextSibling.style.display = "flex";
                                }}
                              />
                            )}
                            <div
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: 6,
                                background: C.bg,
                                display: t.cover_image ? "none" : "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                color: C.muted,
                                border: `1px solid ${C.border}`,
                              }}
                            >
                              {t.title ? t.title.slice(0, 2).toUpperCase() : "TO"}
                            </div>
                          </div>
                        </td>
                        <td style={td}>{t.title}</td>
                        <td style={td}>{t.destination || "—"}</td>

                        {/* Pricing & VAT */}
                        <td style={{ ...td, whiteSpace: "nowrap" }}>
                          {(() => {
                            let meta = {}
                            if (t.trip_metadata) {
                              try {
                                meta = typeof t.trip_metadata === "string" ? JSON.parse(t.trip_metadata) : t.trip_metadata
                              } catch {}
                            }
                            const p4 = meta.base_price_4h || meta.price_4h || 400
                            const p8 = meta.base_price_8h || meta.price_8h || 700
                            const vat = meta.vat_rate !== undefined ? meta.vat_rate : 21
                            return (
                              <div style={{ fontSize: "0.78rem" }}>
                                <div style={{ fontWeight: 600, color: C.dark }}>€{p4} / €{p8}</div>
                                <div style={{ color: C.muted, fontSize: "0.72rem" }}>+{vat}% VAT</div>
                              </div>
                            )
                          })()}
                        </td>

                        <td style={td}>{t.duration || (t.duration_days && t.duration_days > 1 ? `${t.duration_days} day${t.duration_days !== 1 ? "s" : ""}` : "4h")}</td>
                        
                        {/* Featured (Itinerary) Toggle */}
                        <td style={td}>
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(t)}
                            title={checkIsFeatured(t) ? "Featured: Click to unmark" : "Click to mark as Featured (Itinerary)"}
                            style={{
                              background: checkIsFeatured(t) ? "#F5F3FF" : "#F9FAFB",
                              border: `1px solid ${checkIsFeatured(t) ? "#8B5CF6" : C.border}`,
                              color: checkIsFeatured(t) ? "#6D28D9" : C.muted,
                              borderRadius: 16,
                              padding: "4px 9px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <Sparkles size={12} color={checkIsFeatured(t) ? "#7C3AED" : C.subtle} />
                            {checkIsFeatured(t) ? "Featured" : "Standard"}
                          </button>
                        </td>

                        {/* Recommended Toggle */}
                        <td style={td}>
                          <button
                            type="button"
                            onClick={() => handleToggleRecommended(t)}
                            title={checkIsRecommended(t) ? "Recommended: Click to remove" : "Click to mark as Recommended"}
                            style={{
                              background: checkIsRecommended(t) ? "#FEF3C7" : "#F9FAFB",
                              border: `1px solid ${checkIsRecommended(t) ? "#F59E0B" : C.border}`,
                              color: checkIsRecommended(t) ? "#B45309" : C.muted,
                              borderRadius: 16,
                              padding: "4px 9px",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <Star size={12} fill={checkIsRecommended(t) ? "#F59E0B" : "none"} color={checkIsRecommended(t) ? "#F59E0B" : C.subtle} />
                            {checkIsRecommended(t) ? "Rec" : "Normal"}
                          </button>
                        </td>

                        {/* NEW Tag Cycle Toggle */}
                        <td style={td}>
                          {(() => {
                            const newInfo = getNewTagInfo(t)
                            return (
                              <button
                                type="button"
                                onClick={() => handleCycleNewTag(t)}
                                title={`NEW Tag (${newInfo.mode}): Click to cycle`}
                                style={{
                                  background: newInfo.isNew ? "#EFF6FF" : "#F9FAFB",
                                  border: `1px solid ${newInfo.isNew ? "#3B82F6" : C.border}`,
                                  color: newInfo.isNew ? "#1D4ED8" : C.muted,
                                  borderRadius: 16,
                                  padding: "4px 8px",
                                  fontSize: "0.7rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <Tag size={11} color={newInfo.isNew ? "#2563EB" : C.subtle} />
                                {newInfo.isNew
                                  ? (newInfo.mode === "always" ? "NEW (Always)" : `NEW (${newInfo.daysLeft ? `${newInfo.daysLeft}d` : "Auto"})`)
                                  : (newInfo.mode === "never" ? "Hidden" : "None")}
                              </button>
                            )
                          })()}
                        </td>

                        <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            onClick={() => setTranslationTour(t)}
                            style={{ ...linkBtn, color: "#0284C7", display: "inline-flex", alignItems: "center", gap: 3 }}
                            title="Inspect and edit Spanish & French translations"
                          >
                            <Globe size={12} /> Translate
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/manage-tour/${t.id}`)}
                            style={{ ...linkBtn, color: "#4F46E5" }}
                            title="Manage bookings, schedule, pricing & rates"
                          >
                            Manage <ExternalLink size={12} style={{ verticalAlign: "-2px" }} />
                          </button>
                          <button onClick={() => startEdit(t)} style={linkBtn}>Edit</button>
                          <button onClick={() => handleDelete(t)} disabled={deletingId === t.id} style={dangerLinkBtn}>
                            {deletingId === t.id ? "Deleting…" : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {translationTour && (
          <TripTranslationsModal
            trip={translationTour}
            onClose={() => setTranslationTour(null)}
            showToast={showToast}
          />
        )}

        {isWebsiteSeoOpen && (
          <WebsiteContentSeoModal
            onClose={() => setIsWebsiteSeoOpen(false)}
            showToast={showToast}
          />
        )}

        {toast && (
          <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: toast.type === "error" ? C.red : C.green, color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
            {toast.message}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
