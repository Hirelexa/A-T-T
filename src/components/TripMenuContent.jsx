import React, { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { cmsPagesApi } from "../lib/api"
import { loadTripsSiteUrls, urlSuggestions, validateSiteUrl } from "../lib/siteUrls"
import { RotateCcw, X, Lock, ArrowUp, ArrowDown, Plus, Eye } from "lucide-react"

// Trips website menu (client feedback 05/12, contract C3).
// Data: CMS page "global-header", section "main_menu", one item per top-level
// entry: title = label (per language), link_url = URL (same in every language),
// sort_order, body = JSON array of sub-items [{label, to, hash?, search?}]
// (labels per language, URLs from the English structure).
// - New items are always created in English.
// - URLs (item URL, sub-item URL / #anchor) and the sub-item list itself are
//   edited in English only; Spanish / French edit the labels.
// - Each item is saved with its own Save button (unsaved items are flagged).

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
  amber: "#B45309",
  amberBg: "#FEF3C7",
}

const s = {
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "24px", marginBottom: 20 },
  pageTitle: { fontSize: "1.35rem", fontWeight: 700, color: C.dark, margin: "0 0 4px", fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem", color: C.muted, margin: "0 0 24px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 38, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  btnPrimary: { height: 38, padding: "0 18px", border: "none", borderRadius: 6, background: C.coral, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 6 },
  btnGhost: { height: 36, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4 },
  btnDanger: { height: 34, padding: "0 12px", border: `1px solid #FCA5A5`, borderRadius: 6, background: "#FEF2F2", color: C.redText, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 },
  btnIcon: { width: 32, height: 32, border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: C.mid },
  error: { fontSize: "0.7rem", color: C.redText, marginTop: 3 },
  hint: { fontSize: "0.7rem", color: C.subtle, marginTop: 3 },
}

const LANGS = [
  { code: "ENG", label: "English" },
  { code: "ESP", label: "Spanish" },
  { code: "FRA", label: "French" },
]
const langName = (code) => LANGS.find(l => l.code === code)?.label || code
const PAGE = "global-header"
const SECTION = "main_menu"
const DATALIST_ID = "trip-menu-url-suggestions"

const DEFAULT_TRIP_MENU = [
  {
    title: "TRIPS ·",
    link_url: "/trips",
    sub: [
      { label: "Next Departures", to: "/trips/next-departures" },
      { label: "Destinations", to: "/destinations" },
      { label: "Make Your Own Trip", to: "/make-your-own-trip" },
    ],
  },
  {
    title: "CLUB ·",
    link_url: "/club",
    sub: [
      { label: "Architecture Trips CLUB", to: "/club" },
      { label: "Member Privileges", to: "/club", hash: "privileges" },
    ],
  },
  {
    title: "TRAVEL SERVICES ·",
    link_url: "/services",
    sub: [
      { label: "Group Trips", to: "/services", search: { service: "group-trips" } },
      { label: "Custom Itineraries", to: "/services", search: { service: "custom-itineraries" } },
      { label: "Corporate Journeys", to: "/services", search: { service: "corporate" } },
    ],
  },
  {
    title: "ABOUT US ·",
    link_url: "/about",
    sub: [
      { label: "Booking Conditions", to: "/about", hash: "conditions" },
      { label: "CSR", to: "/about", hash: "csr" },
    ],
  },
  {
    title: "CONTACT ·",
    link_url: "/contact",
    sub: [
      { label: "Subscribe Newsletter", to: "/contact", hash: "newsletter" },
    ],
  },
]

function parseSubList(body) {
  try {
    const b = body ? JSON.parse(body) : []
    return Array.isArray(b) ? b.filter(x => x && typeof x === "object") : []
  } catch {
    return []
  }
}

function parseMenu(page) {
  const menuSec = (page?.sections || []).find(sec => sec.section_key === SECTION)
  return (menuSec?.items || [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map(item => ({
      id: item.id,
      title: item.title || "",
      link_url: item.link_url || "",
      sort_order: item.sort_order ?? 0,
      sub: parseSubList(item.body),
    }))
}

const searchString = (search) => {
  if (!search) return ""
  if (typeof search === "string") return search.replace(/^\?/, "")
  if (typeof search === "object") return new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)])).toString()
  return ""
}
const cleanHash = (h) => String(h || "").trim().replace(/^#+/, "")
/** Full link of a sub-item as visitors get it. */
const subHref = (sub) => {
  const to = String(sub?.to || "")
  const q = searchString(sub?.search)
  const h = cleanHash(sub?.hash)
  return `${to}${q ? (to.includes("?") ? "&" : "?") + q : ""}${h ? `#${h}` : ""}`
}

/** The language-dependent part of an item (what its Save button sends). */
const editableSnapshot = (item) => JSON.stringify({
  title: item.title,
  link_url: item.link_url,
  sub: (item.sub || []).map(sb => ({ label: sb.label || "", to: sb.to || "", hash: cleanHash(sb.hash), search: sb.search || null })),
})

/** Sub-items stored in the body: English structure, cleaned. */
const bodyFromSub = (sub) => JSON.stringify((sub || []).map(sb => {
  const out = { label: String(sb.label || "").trim(), to: String(sb.to || "").trim() }
  const h = cleanHash(sb.hash)
  if (h) out.hash = h
  if (sb.search && (typeof sb.search === "string" ? sb.search : Object.keys(sb.search).length)) out.search = sb.search
  return out
}))

// Translated labels matched to the English sub-items: by position when both
// lists have the same length, else by (to, hash), else empty.
function matchLabels(engSub, langSub) {
  if (langSub.length === engSub.length) return engSub.map((_, i) => langSub[i]?.label || "")
  return engSub.map(e => {
    const hit = langSub.find(l => (l.to || "") === (e.to || "") && cleanHash(l.hash) === cleanHash(e.hash))
    return hit?.label || ""
  })
}

export default function TripMenuContent() {
  const [selectedLang, setSelectedLang] = useState("ENG")
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [items, setItems] = useState([])
  const [snapshots, setSnapshots] = useState({})
  const [savingItemId, setSavingItemId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const [urlOptions, setUrlOptions] = useState([])
  const [previewId, setPreviewId] = useState(null)
  const isEng = selectedLang === "ENG"

  const showToast = (message, ok = true) => {
    setToast({ message, ok })
    setTimeout(() => setToast(null), 4000)
  }

  // Known site URLs for the URL inputs (datalist). Optional: failures ignored.
  useEffect(() => {
    let alive = true
    loadTripsSiteUrls()
      .then(({ rows }) => { if (alive) setUrlOptions(urlSuggestions(rows)) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  // Only the latest load may update the state (fast language switches).
  const loadSeq = useRef(0)
  const loadMenu = useCallback(async () => {
    const seq = ++loadSeq.current
    setLoading(true)
    setLoadError("")
    try {
      const engItems = parseMenu(await cmsPagesApi.getPage(PAGE, "ENG"))
      let model = engItems.map(it => ({ ...it, engTitle: it.title, engSub: it.sub }))
      if (selectedLang !== "ENG") {
        const langItems = parseMenu(await cmsPagesApi.getPage(PAGE, selectedLang))
        const byId = Object.fromEntries(langItems.map(it => [it.id, it]))
        model = engItems.map(eng => {
          const tr = byId[eng.id]
          const labels = matchLabels(eng.sub, tr?.sub || [])
          return {
            ...eng,
            engTitle: eng.title,
            engSub: eng.sub,
            title: tr?.title || "",
            // URLs always from English; only the labels are this language's.
            sub: eng.sub.map((sb, i) => ({ ...sb, label: labels[i] })),
          }
        })
      }
      if (seq !== loadSeq.current) return
      setItems(model)
      setSnapshots(Object.fromEntries(model.map(it => [it.id, editableSnapshot(it)])))
    } catch (e) {
      if (seq !== loadSeq.current) return
      setItems([])
      setSnapshots({})
      setLoadError(e?.message || "The menu could not be loaded")
    } finally {
      if (seq === loadSeq.current) setLoading(false)
    }
  }, [selectedLang])

  useEffect(() => { loadMenu() }, [loadMenu])

  const dirtyIds = useMemo(
    () => items.filter(it => snapshots[it.id] !== undefined && snapshots[it.id] !== editableSnapshot(it)).map(it => it.id),
    [items, snapshots],
  )
  const hasDirty = dirtyIds.length > 0

  // Leaving the page with unsaved menu items asks first.
  useEffect(() => {
    if (!hasDirty) return undefined
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [hasDirty])

  const confirmDiscard = (what) => !hasDirty || window.confirm(`${dirtyIds.length} menu item${dirtyIds.length === 1 ? " has" : "s have"} unsaved changes. ${what} and lose them?`)

  const switchLang = (code) => {
    if (code === selectedLang) return
    if (!confirmDiscard(`Switch to ${langName(code)}`)) return
    setSelectedLang(code)
  }

  // ── validation ──
  const itemErrors = (item) => {
    const errs = { sub: [] }
    if (isEng) {
      if (!String(item.title || "").trim()) errs.title = "Enter a label"
      const u = validateSiteUrl(item.link_url)
      if (u) errs.link_url = u
    }
    ;(item.sub || []).forEach((sb, i) => {
      const e = {}
      if (isEng) {
        if (!String(sb.label || "").trim()) e.label = "Enter a label"
        const u = validateSiteUrl(sb.to)
        if (u) e.to = u
        if (/\s/.test(String(sb.hash || "").trim())) e.hash = "No spaces"
      }
      errs.sub[i] = e
    })
    return errs
  }
  const hasErrors = (errs) => !!(errs.title || errs.link_url || errs.sub.some(e => e && Object.keys(e).length))

  // ── local edits ──
  const handleUpdateItemField = (id, field, value) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, [field]: value } : it))
  }

  const handleUpdateSubItem = (itemId, subIndex, subField, val) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      const nextSub = [...it.sub]
      nextSub[subIndex] = { ...nextSub[subIndex], [subField]: val }
      return { ...it, sub: nextSub }
    }))
  }

  const handleAddSubItem = (itemId) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      return { ...it, sub: [...(it.sub || []), { label: "New sub-item", to: it.link_url || "/" }] }
    }))
  }

  const handleDeleteSubItem = (itemId, subIndex) => {
    setItems(prev => prev.map(it => it.id !== itemId ? it : { ...it, sub: it.sub.filter((_, idx) => idx !== subIndex) }))
  }

  const handleMoveSubItem = (itemId, subIndex, direction) => {
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it
      const targetIndex = subIndex + direction
      if (targetIndex < 0 || targetIndex >= it.sub.length) return it
      const nextSub = [...it.sub]
      const [moved] = nextSub.splice(subIndex, 1)
      nextSub.splice(targetIndex, 0, moved)
      return { ...it, sub: nextSub }
    }))
  }

  // ── save one item ──
  const handleSaveItem = (item) => {
    const errs = itemErrors(item)
    if (hasErrors(errs)) {
      showToast("Fix the highlighted fields first", false)
      return
    }
    let before = {}
    try { before = JSON.parse(snapshots[item.id] || "{}") } catch { before = {} }
    const payload = {}
    if (isEng) {
      // Only what changed: saving English machine-translates the label and the
      // sub-item labels it receives into Spanish and French.
      const title = String(item.title || "").trim()
      if (title !== before.title) payload.title = title
      const url = String(item.link_url || "").trim()
      if (url !== before.link_url) payload.link_url = url
      const body = bodyFromSub(item.sub)
      if (body !== bodyFromSub(before.sub || [])) payload.body = body
    } else {
      // Spanish / French: labels only, on the English structure (so URLs never
      // drift between languages). An empty label keeps the English one.
      const title = String(item.title || "").trim() || item.engTitle || ""
      if (title !== before.title) payload.title = title
      const sub = item.engSub.map((sb, i) => ({ ...sb, label: String(item.sub[i]?.label || "").trim() || sb.label || "" }))
      const body = bodyFromSub(sub)
      if (body !== bodyFromSub(before.sub || [])) payload.body = body
    }
    if (Object.keys(payload).length === 0) {
      showToast("No changes to save")
      setSnapshots(p => ({ ...p, [item.id]: editableSnapshot(item) }))
      return
    }
    setSavingItemId(item.id)
    cmsPagesApi.updateItem(PAGE, SECTION, item.id, payload, selectedLang)
      .then(() => {
        // Keep other items' unsaved edits: refresh only this item's baseline.
        const saved = isEng ? item : { ...item, title: payload.title ?? item.title, sub: payload.body ? JSON.parse(payload.body) : item.sub }
        setItems(prev => prev.map(it => it.id === item.id ? { ...it, title: saved.title, sub: saved.sub } : it))
        setSnapshots(p => ({ ...p, [item.id]: editableSnapshot(saved) }))
        showToast(isEng
          ? `"${item.title || "Untitled"}" saved${payload.title || payload.body ? " — Spanish and French labels updated" : ""}`
          : `"${item.title || item.engTitle || "Untitled"}" saved (${langName(selectedLang)})`)
      })
      .catch(e => showToast(e.message || "Failed to save item", false))
      .finally(() => setSavingItemId(null))
  }

  // ── structure (same in every language) ──
  const handleDeleteItem = (itemId, itemTitle) => {
    if (!window.confirm(`Delete menu item "${itemTitle || "Untitled"}"? It disappears from the website navigation in every language.`)) return
    if (!confirmDiscard("Delete it")) return
    setBusy(true)
    cmsPagesApi.deleteItem(PAGE, SECTION, itemId)
      .then(() => { showToast("Menu item deleted"); return loadMenu() })
      .catch(e => showToast(e.message || "Failed to delete item", false))
      .finally(() => setBusy(false))
  }

  // Renumber 10, 20, 30… in the new order and save only the changed rows (the
  // order is the same in every language). Local edits are kept.
  const handleMoveItem = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= items.length) return
    const next = [...items]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    const renumbered = next.map((it, i) => ({ ...it, sort_order: (i + 1) * 10 }))
    const updates = renumbered
      .filter(it => Number(items.find(o => o.id === it.id)?.sort_order) !== it.sort_order)
      .map(it => cmsPagesApi.updateItem(PAGE, SECTION, it.id, { sort_order: it.sort_order }, "ENG"))
    setBusy(true)
    Promise.all(updates)
      .then(() => { setItems(renumbered); showToast("Menu order saved") })
      .catch(e => { showToast(e.message || "Failed to reorder", false); loadMenu() })
      .finally(() => setBusy(false))
  }

  const handleAddItem = () => {
    if (!confirmDiscard("Add an item (the menu reloads)")) return
    setBusy(true)
    const nextOrder = items.length > 0 ? Math.max(...items.map(it => Number(it.sort_order) || 0)) + 10 : 10
    // Always created in English: the URL and the item itself are shared by
    // every language; Spanish / French get a machine translation of the label.
    cmsPagesApi.createItem(PAGE, SECTION, {
      title: "NEW ITEM ·",
      link_url: "/",
      sort_order: nextOrder,
      body: JSON.stringify([]),
    }, "ENG")
      .then(created => {
        if (created?.id) setPreviewId(created.id)
        if (selectedLang !== "ENG") {
          showToast("Item created in English — set its label and URL here, then translate the label in Spanish / French")
          setSelectedLang("ENG")
        } else {
          showToast("New menu item created at the end — set its label and URL, then Save")
          return loadMenu()
        }
        return null
      })
      .catch(e => showToast(e.message || "Failed to add item", false))
      .finally(() => setBusy(false))
  }

  const handleResetToDefault = () => {
    if (!window.confirm("Replace the whole menu with the default Trips structure (TRIPS, CLUB, TRAVEL SERVICES, ABOUT US, CONTACT)? Every current item is deleted, in every language.")) return
    setBusy(true)
    setLoading(true)
    Promise.all(items.map(it => cmsPagesApi.deleteItem(PAGE, SECTION, it.id)))
      .then(() => DEFAULT_TRIP_MENU.reduce((chain, def, idx) => chain.then(() =>
        cmsPagesApi.createItem(PAGE, SECTION, {
          title: def.title,
          link_url: def.link_url,
          sort_order: (idx + 1) * 10,
          body: JSON.stringify(def.sub || []),
        }, "ENG")), Promise.resolve()))
      .then(() => {
        showToast("Menu reset to the default structure")
        if (selectedLang !== "ENG") setSelectedLang("ENG")
        else return loadMenu()
        return null
      })
      .catch(e => { showToast(e.message || "Reset failed", false); loadMenu() })
      .finally(() => setBusy(false))
  }

  // ── preview ──
  const previewItems = items.map(it => ({
    id: it.id,
    label: String(it.title || "").trim() || it.engTitle || "",
    url: it.link_url,
    sub: (it.sub || []).map((sb, i) => ({ label: String(sb.label || "").trim() || it.engSub?.[i]?.label || "", href: subHref(sb) })).filter(sb => sb.label),
  })).filter(it => it.label)
  const activePreview = previewItems.find(p => p.id === previewId) || previewItems[0] || null

  const urlInputProps = (value, onChange, error, placeholder, extraStyle = {}) => isEng
    ? {
        type: "text",
        list: DATALIST_ID,
        style: { ...s.input, ...extraStyle, border: `1px solid ${error ? C.red : C.border}` },
        value: value || "",
        placeholder,
        onChange: e => onChange(e.target.value),
      }
    : {
        type: "text",
        readOnly: true,
        tabIndex: -1,
        title: "URLs are the same in every language — edit them in English",
        style: { ...s.input, ...extraStyle, background: C.bg, color: C.muted, cursor: "not-allowed", fontFamily: "monospace" },
        value: value || "",
      }

  return (
    <div style={{ maxWidth: 980 }}>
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
          maxWidth: 460,
        }}>
          {toast.message}
        </div>
      )}

      <datalist id={DATALIST_ID}>
        {urlOptions.map(o => <option key={o.path} value={o.path}>{o.label}</option>)}
      </datalist>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 420px" }}>
          <h1 style={s.pageTitle}>Trips Website Menu Management</h1>
          <p style={{ ...s.pageSubtitle, marginBottom: 0 }}>
            The vertical menu of the Trips website: top-level items and the sub-items shown when hovering them.
            Labels are translated per language; <strong>URLs and the list of sub-items are the same in every language and are edited in English</strong>.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={handleResetToDefault} disabled={busy} style={s.btnGhost} title="Replaces the current menu with the standard Trips structure">
            <RotateCcw size={13} style={{ marginRight: 2 }} />Restore Default Menu
          </button>
          <button type="button" onClick={handleAddItem} disabled={busy} style={s.btnPrimary} title="New items are always created in English">
            <Plus size={14} /> Add Menu Item
          </button>
        </div>
      </div>

      {/* Editing Language Bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, background: "#f5f5f7", padding: "12px 18px", borderRadius: 8, border: "1px solid #e5e5ea", flexWrap: "wrap" }}>
        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: C.mid, textTransform: "uppercase", letterSpacing: "0.05em" }}>Editing Language:</span>
        <div style={{ display: "flex", gap: 6 }}>
          {LANGS.map(lang => (
            <button
              key={lang.code}
              type="button"
              onClick={() => switchLang(lang.code)}
              style={{
                padding: "6px 14px",
                fontSize: "0.75rem",
                fontWeight: 700,
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                transition: "background 0.2s, color 0.2s",
                background: selectedLang === lang.code ? C.coral : "#e5e5ea",
                color: selectedLang === lang.code ? "#ffffff" : "#48484a",
              }}
            >
              {lang.label}
            </button>
          ))}
        </div>
        <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: C.muted }}>
          {isEng
            ? "English: labels, URLs and sub-items. Saving a changed label machine-translates it into Spanish and French."
            : `${langName(selectedLang)}: labels only — URLs are shown read-only (edit them in English).`}
        </span>
      </div>

      {hasDirty && (
        <div role="status" style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 8, background: C.amberBg, border: "1px solid #FCD34D", color: C.amber, fontSize: "0.8rem", fontWeight: 600 }}>
          ● {dirtyIds.length} menu item{dirtyIds.length === 1 ? " has" : "s have"} unsaved changes — press its “Save” button. Nothing changes on the website until then.
        </div>
      )}

      {/* Live preview of the website menu */}
      {!loading && previewItems.length > 0 && (
        <div style={{ ...s.card, padding: 18 }} data-testid="menu-preview">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Eye size={15} color={C.primary} />
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: C.dark, textTransform: "uppercase", letterSpacing: "0.04em" }}>Live preview</span>
            <span style={{ fontSize: "0.72rem", color: C.subtle }}>({langName(selectedLang)}, includes unsaved edits — hover or click an item to see its sub-menu)</span>
          </div>
          <div style={{ display: "flex", gap: 18, alignItems: "stretch", flexWrap: "wrap" }}>
            <div style={{ display: "flex", border: "1.5px solid #1c1c1e", borderRadius: 4, background: "#f6f3ee", minHeight: 210, overflowX: "auto", overflowY: "hidden", maxWidth: "100%" }}>
              {previewItems.map((p, i) => {
                const active = activePreview?.id === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onMouseEnter={() => setPreviewId(p.id)}
                    onFocus={() => setPreviewId(p.id)}
                    onClick={() => setPreviewId(p.id)}
                    title={p.url}
                    style={{ width: 44, flexShrink: 0, borderTop: "none", borderBottom: "none", borderRight: "none", borderLeft: i === 0 ? "none" : "1.5px solid #1c1c1e", background: active ? "#dbe7f5" : "transparent", cursor: "pointer", display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "14px 0", fontFamily: "inherit" }}
                  >
                    <span style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: "0.86rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "-0.01em", color: "#1c1c1e", whiteSpace: "nowrap" }}>
                      {p.label}
                    </span>
                  </button>
                )
              })}
            </div>
            {activePreview && (
              <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                <div style={{ fontSize: "0.72rem", color: C.muted, marginBottom: 8 }}>
                  <strong style={{ color: C.dark }}>{activePreview.label}</strong> → <span style={{ fontFamily: "monospace" }}>{activePreview.url || "(no URL)"}</span>
                </div>
                {activePreview.sub.length === 0 ? (
                  <div style={{ fontSize: "0.75rem", color: C.subtle, fontStyle: "italic" }}>No sub-menu — the item opens its URL directly.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 7 }}>
                    {activePreview.sub.map((sb, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ background: C.coral, color: "#1c1c1e", border: "1.5px solid #1c1c1e", boxShadow: "2px 2px 0 0 #1c1c1e", borderRadius: 10, padding: "6px 14px", fontSize: "0.72rem", fontWeight: 800, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                          {sb.label}
                        </span>
                        <span style={{ fontFamily: "monospace", fontSize: "0.7rem", color: C.subtle }}>{sb.href}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 48, textAlign: "center", color: C.muted, background: C.white, borderRadius: 8, border: `1px solid ${C.border}` }}>
          Loading menu structure…
        </div>
      ) : loadError ? (
        <div style={{ ...s.card, textAlign: "center", padding: "36px 24px", color: C.redText }}>
          {loadError}
          <div style={{ marginTop: 12 }}><button type="button" onClick={loadMenu} style={s.btnGhost}>Try again</button></div>
        </div>
      ) : items.length === 0 ? (
        <div style={{ ...s.card, textAlign: "center", padding: "48px 24px" }}>
          <div style={{ fontSize: "1.1rem", fontWeight: 700, color: C.dark, marginBottom: 8 }}>
            No Custom Menu Items Found
          </div>
          <p style={{ fontSize: "0.85rem", color: C.muted, maxWidth: 480, margin: "0 auto 20px" }}>
            The Trips website is currently displaying the built-in system navigation (TRIPS, CLUB, TRAVEL SERVICES, ABOUT US, CONTACT).
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
            <button type="button" onClick={handleResetToDefault} disabled={busy} style={s.btnPrimary}>
              Initialize Custom Menu with Defaults
            </button>
            <button type="button" onClick={handleAddItem} disabled={busy} style={s.btnGhost}>
              + Create Empty Item
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {items.map((item, index) => {
            const isSaving = savingItemId === item.id
            const isDirty = dirtyIds.includes(item.id)
            const errs = itemErrors(item)
            const invalid = hasErrors(errs)
            return (
              <div key={item.id} data-testid="menu-item-card" style={{ ...s.card, marginBottom: 0, border: `1px solid ${isDirty ? "#FCD34D" : C.border}`, boxShadow: isDirty ? "0 0 0 3px rgba(252, 211, 77, 0.25)" : "none", position: "relative" }}>
                {/* Header bar of menu item */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, borderBottom: `1px solid ${C.border}`, paddingBottom: 12, gap: 10, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 700, background: "#f0f0f5", padding: "3px 8px", borderRadius: 4, color: C.mid }}>
                      #{index + 1}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: "0.95rem", color: C.dark }}>
                      {item.title || item.engTitle || "Untitled Menu Item"}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: C.muted, fontFamily: "monospace" }}>
                      {item.link_url || "(no URL)"}
                    </span>
                    {isDirty && (
                      <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.amber, background: C.amberBg, padding: "2px 8px", borderRadius: 12 }}>● Unsaved changes</span>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button
                      type="button"
                      disabled={index === 0 || busy}
                      onClick={() => handleMoveItem(index, -1)}
                      style={{ ...s.btnIcon, opacity: index === 0 ? 0.35 : 1, cursor: index === 0 ? "not-allowed" : "pointer" }}
                      title="Move up (all languages)"
                      aria-label="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1 || busy}
                      onClick={() => handleMoveItem(index, 1)}
                      style={{ ...s.btnIcon, opacity: index === items.length - 1 ? 0.35 : 1, cursor: index === items.length - 1 ? "not-allowed" : "pointer" }}
                      title="Move down (all languages)"
                      aria-label="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id, item.title || item.engTitle)}
                      disabled={busy}
                      style={s.btnDanger}
                      title="Delete menu item (all languages)"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Top-level fields */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                  <div>
                    <label style={s.label}>
                      Menu item label ({langName(selectedLang)})
                    </label>
                    <input
                      type="text"
                      style={{ ...s.input, border: `1px solid ${errs.title ? C.red : C.border}` }}
                      value={item.title}
                      placeholder={isEng ? "e.g. TRIPS ·" : `English: ${item.engTitle}`}
                      onChange={e => handleUpdateItemField(item.id, "title", e.target.value)}
                    />
                    {errs.title ? <div style={s.error}>{errs.title}</div> : !isEng && !String(item.title || "").trim() && <div style={s.hint}>Empty = the English label is used.</div>}
                  </div>
                  <div>
                    <label style={{ ...s.label, display: "flex", alignItems: "center", gap: 5 }}>
                      {!isEng && <Lock size={11} />} URL (all languages)
                    </label>
                    <input
                      {...urlInputProps(item.link_url, v => handleUpdateItemField(item.id, "link_url", v), errs.link_url, "e.g. /trips or /pages/special-tour", isEng ? {} : { fontSize: "0.78rem" })}
                      aria-label="Menu item URL"
                    />
                    {errs.link_url
                      ? <div style={s.error}>{errs.link_url}</div>
                      : isEng
                        ? <div style={s.hint}>Pick a page from the suggestions or type /path, #anchor or https://…</div>
                        : <div style={s.hint}>Read-only here. <button type="button" onClick={() => switchLang("ENG")} style={{ background: "none", border: "none", padding: 0, color: C.primary, fontSize: "0.7rem", fontWeight: 600, cursor: "pointer" }}>Edit in English</button></div>}
                  </div>
                </div>

                {/* Sub-Items section */}
                <div style={{ background: "#FAFAFA", border: `1px solid #EEEEEE`, borderRadius: 6, padding: "16px", marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10 }}>
                    <div>
                      <div style={{ fontSize: "0.8rem", fontWeight: 700, color: C.mid }}>
                        Sub-menu items ({item.sub?.length || 0})
                      </div>
                      <div style={{ fontSize: "0.72rem", color: C.muted }}>
                        {isEng
                          ? "Shown when hovering the item. URL = page, optional #anchor = section of that page."
                          : "Translate the labels. Adding, removing or reordering sub-items and their URLs is done in English."}
                      </div>
                    </div>
                    {isEng && (
                      <button
                        type="button"
                        onClick={() => handleAddSubItem(item.id)}
                        style={{ ...s.btnGhost, height: 28, fontSize: "0.72rem" }}
                      >
                        + Add Sub-Item
                      </button>
                    )}
                  </div>

                  {(!item.sub || item.sub.length === 0) ? (
                    <div style={{ fontSize: "0.75rem", color: C.subtle, fontStyle: "italic", padding: "8px 0" }}>
                      No sub-items. This menu item links directly to its URL.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {item.sub.map((sub, sIdx) => {
                        const se = errs.sub[sIdx] || {}
                        const q = searchString(sub.search)
                        return (
                          <div key={sIdx} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 10px" }}>
                            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                              <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.subtle, width: 20, paddingTop: 9 }}>
                                {sIdx + 1}.
                              </span>
                              <div style={{ flex: 2, minWidth: 0 }}>
                                <input
                                  type="text"
                                  style={{ ...s.input, height: 32, fontSize: "0.8rem", border: `1px solid ${se.label ? C.red : C.border}` }}
                                  placeholder={isEng ? "Label" : `English: ${item.engSub?.[sIdx]?.label || ""}`}
                                  aria-label={`Sub-item ${sIdx + 1} label (${langName(selectedLang)})`}
                                  value={sub.label || ""}
                                  onChange={e => handleUpdateSubItem(item.id, sIdx, "label", e.target.value)}
                                />
                                {se.label && <div style={s.error}>{se.label}</div>}
                              </div>
                              <div style={{ flex: 2, minWidth: 0 }}>
                                <input
                                  {...urlInputProps(sub.to, v => handleUpdateSubItem(item.id, sIdx, "to", v), se.to, "URL, e.g. /trips/next-departures", { height: 32, fontSize: "0.8rem" })}
                                  aria-label={`Sub-item ${sIdx + 1} URL`}
                                />
                                {se.to && <div style={s.error}>{se.to}</div>}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <input
                                  type="text"
                                  readOnly={!isEng}
                                  tabIndex={isEng ? 0 : -1}
                                  style={{ ...s.input, height: 32, fontSize: "0.8rem", ...(isEng ? {} : { background: C.bg, color: C.muted, cursor: "not-allowed" }), border: `1px solid ${se.hash ? C.red : C.border}` }}
                                  placeholder={isEng ? "#anchor (optional)" : ""}
                                  aria-label={`Sub-item ${sIdx + 1} anchor`}
                                  value={sub.hash || ""}
                                  onChange={e => isEng && handleUpdateSubItem(item.id, sIdx, "hash", e.target.value)}
                                />
                                {se.hash && <div style={s.error}>{se.hash}</div>}
                              </div>
                              {isEng && (
                                <>
                                  <button
                                    type="button"
                                    disabled={sIdx === 0}
                                    onClick={() => handleMoveSubItem(item.id, sIdx, -1)}
                                    style={{ ...s.btnIcon, width: 28, height: 28, opacity: sIdx === 0 ? 0.3 : 1 }}
                                    title="Move sub-item up"
                                    aria-label="Move sub-item up"
                                  >
                                    <ArrowUp size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={sIdx === item.sub.length - 1}
                                    onClick={() => handleMoveSubItem(item.id, sIdx, 1)}
                                    style={{ ...s.btnIcon, width: 28, height: 28, opacity: sIdx === item.sub.length - 1 ? 0.3 : 1 }}
                                    title="Move sub-item down"
                                    aria-label="Move sub-item down"
                                  >
                                    <ArrowDown size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSubItem(item.id, sIdx)}
                                    style={{ ...s.btnIcon, width: 28, height: 28, color: C.red }}
                                    title="Remove sub-item"
                                    aria-label="Remove sub-item"
                                  >
                                    <X size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                            <div style={{ ...s.hint, marginLeft: 28 }}>
                              Opens <span style={{ fontFamily: "monospace" }}>{subHref(sub) || "—"}</span>
                              {q && <span> · query <span style={{ fontFamily: "monospace" }}>?{q}</span> kept from the default menu</span>}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Save button for this menu item */}
                <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12 }}>
                  {invalid && <span style={{ fontSize: "0.74rem", color: C.redText }}>Fix the highlighted fields to save.</span>}
                  {!invalid && !isDirty && <span style={{ fontSize: "0.74rem", color: C.greenText }}>✓ Saved</span>}
                  <button
                    type="button"
                    disabled={isSaving || invalid}
                    onClick={() => handleSaveItem(item)}
                    style={{ ...s.btnPrimary, background: isDirty ? C.coral : C.primary, opacity: isSaving || invalid ? 0.6 : 1, cursor: invalid ? "not-allowed" : "pointer" }}
                  >
                    {isSaving ? "Saving…" : isDirty ? `Save changes (${langName(selectedLang)})` : `Save item (${langName(selectedLang)})`}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
