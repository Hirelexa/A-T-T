import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { toursApi, tripsApi, uploadsApi, crmApi, inquiriesApi, translationsApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import TripCalendarModal from "../components/TripCalendarModal"
import { getEffectiveTripStatus, resolveTripDates, TRIP_BADGE_LABEL, getToursOrigin } from "../features/my-trips/utils/tripUtils"
import { isRichHtml, richHtmlToPlainText } from "../features/my-trips/utils/richText"
import { formatDateRange } from "../utils/dates"
import BrevoInquiriesPage from "./brevo/BrevoInquiriesPage"
import {
  Plus,
  Trash2,
  Edit3,
  Search,
  MapPin,
  Calendar,
  Clock,
  Users,
  CheckCircle,
  Tag,
  AlertCircle,
  Upload,
  Globe,
  Copy,
  Star,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  X,
  Check,
  TriangleAlert,
  Lock,
  LockOpen,
  Inbox
} from "lucide-react"

const C = {
  primary: "#2563EB", 
  dark: "#1F2937", 
  mid: "#4B5563", 
  muted: "#6B7280", 
  subtle: "#9CA3AF",
  border: "#E5E7EB", 
  bg: "#F9FAFB", 
  white: "#fff",
  green: "#10B981", 
  red: "#EF4444",
}

const s = {
  container: { display: "flex", gap: 32, minHeight: "calc(100vh - 120px)", fontFamily: "inherit" },
  sidebar: { width: 240, flexShrink: 0, display: "flex", flexDirection: "column", gap: 6 },
  sidebarBtn: (active) => ({
    display: "flex",
    alignItems: "center",
    gap: 12,
    width: "100%",
    padding: "12px 18px",
    border: "none",
    background: active ? "#F0FDFA" : "transparent",
    color: active ? C.primary : C.mid,
    borderRadius: 8,
    fontWeight: 600,
    fontSize: "0.85rem",
    cursor: "pointer",
    textAlign: "left",
    fontFamily: "inherit",
    transition: "all 0.2s"
  }),
  contentArea: { flex: 1, minWidth: 0 },
  cardFlat: { background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.02)" },
  btnPrimary: { display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 18px", borderRadius: 8, background: C.primary, color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", transition: "background 0.2s" },
  btnSecondary: { display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 18px", borderRadius: 8, background: "#fff", color: C.mid, border: `1px solid ${C.border}`, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", transition: "all 0.2s" },
  btnDanger: { display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 18px", borderRadius: 8, background: C.red, color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" },
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", background: "#fff" },
  textarea: { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", background: "#fff", resize: "vertical" },
  select: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", background: "#fff", cursor: "pointer" },
  fieldWrap: { marginBottom: 16 },
  label: { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.mid, marginBottom: 6, fontFamily: "inherit" },
  badge: (color) => {
    const map = {
      green: { bg: "#DEF7EC", text: "#03543F" },
      red: { bg: "#FDE8E8", text: "#9B1C1C" },
      blue: { bg: "#E1EFFE", text: "#1E429F" },
      gray: { bg: "#F3F4F6", text: "#374151" }
    }
    const c = map[color] || map.gray
    return { display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600, background: c.bg, color: c.text }
  }
}

function RichTextEditor({ value, onChange, placeholder }) {
  const editorRef = useRef(null);

  useEffect(() => {
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCmd = (command, val = null) => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
    document.execCommand(command, false, val);
    handleInput();
  };

  const toolbarStyle = {
    display: "flex",
    gap: "4px",
    background: "#f9fafb",
    border: `1px solid ${C.border}`,
    borderBottom: "none",
    borderTopLeftRadius: "6px",
    borderTopRightRadius: "6px",
    padding: "6px 8px",
    flexWrap: "wrap"
  };

  const btnStyle = {
    background: "#fff",
    border: `1px solid ${C.border}`,
    borderRadius: "4px",
    padding: "2px 6px",
    fontSize: "0.78rem",
    fontWeight: "bold",
    cursor: "pointer",
    outline: "none",
    minWidth: "26px",
    height: "26px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: C.mid
  };

  const areaStyle = {
    minHeight: "120px",
    maxHeight: "300px",
    padding: "10px 12px",
    border: `1px solid ${C.border}`,
    borderBottomLeftRadius: "6px",
    borderBottomRightRadius: "6px",
    outline: "none",
    background: "#fff",
    fontSize: "0.85rem",
    fontFamily: "inherit",
    overflowY: "auto",
    boxSizing: "border-box"
  };

  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <style>{`
        .rte-content, .rte-content *:not(a) {
          color: #1f2937 !important;
          background-color: transparent !important;
        }
        .rte-content a {
          color: #2563EB !important;
        }
        .rte-content ul {
          list-style-type: disc !important;
          padding-left: 24px !important;
          margin-top: 6px !important;
          margin-bottom: 6px !important;
        }
        .rte-content ol {
          list-style-type: decimal !important;
          padding-left: 24px !important;
          margin-top: 6px !important;
          margin-bottom: 6px !important;
        }
        .rte-content li {
          display: list-item !important;
          margin-bottom: 3px !important;
        }
        .rte-content h3 {
          font-size: 1.15rem !important;
          font-weight: bold !important;
          margin-top: 10px !important;
          margin-bottom: 6px !important;
        }
        .rte-content p {
          margin-top: 4px !important;
          margin-bottom: 4px !important;
        }
      `}</style>
      <div style={toolbarStyle}>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("bold")} style={btnStyle} title="Bold">B</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("italic")} style={btnStyle} title="Italic"><i>I</i></button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("underline")} style={btnStyle} title="Underline"><u>U</u></button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("strikeThrough")} style={btnStyle} title="Strikethrough"><del>S</del></button>
        <div style={{ width: "1px", background: C.border, margin: "4px 2px" }} />
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("insertUnorderedList")} style={btnStyle} title="Bullet List">• List</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("insertOrderedList")} style={btnStyle} title="Numbered List">1. List</button>
        <div style={{ width: "1px", background: C.border, margin: "4px 2px" }} />
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("formatBlock", "p")} style={btnStyle} title="Paragraph">P</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("formatBlock", "h3")} style={btnStyle} title="Heading">H</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => {
          const url = prompt("Enter URL link:");
          if (url) execCmd("createLink", url);
        }} style={btnStyle} title="Insert Link">Link</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("unlink")} style={btnStyle} title="Remove Link">Unlink</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => execCmd("removeFormat")} style={btnStyle} title="Clear Formatting">Clear</button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        style={areaStyle}
        className="rte-content"
      />
    </div>
  );
}

// ════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════
function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: "1.35rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h1>
        {subtitle && <p style={{ margin: "4px 0 0 0", fontSize: "0.82rem", color: C.muted, fontFamily: "inherit" }}>{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

function Modal({ show, onClose, title, children, footer }) {
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 580, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.15)" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>
          <h2 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", padding: 0, display: "flex", alignItems: "center" }}><X size={18} /></button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
        {footer && <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, justifyContent: "flex-end" }}>{footer}</div>}
      </div>
    </div>
  )
}

function Toast({ message, type, onClose }) {
  if (!message) return null
  const isErr = type === "error"
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: isErr ? "#FDE8E8" : "#EAFDF4", border: `1px solid ${isErr ? C.red : C.green}`, borderRadius: 8, padding: "12px 18px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", zIndex: 300, display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ color: isErr ? C.red : C.green, display: "flex", alignItems: "center" }}>{isErr ? <TriangleAlert size={16} /> : <Check size={16} />}</span>
      <span style={{ fontSize: "0.82rem", fontWeight: 600, color: isErr ? "#9B1C1C" : "#03543F" }}>{message}</span>
      <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", marginLeft: 8, padding: 0, display: "flex", alignItems: "center" }}><X size={14} /></button>
    </div>
  )
}

// ════════════════════════════════════════
//  TAB 1 — DESTINATIONS
// ════════════════════════════════════════
// Form values of a destination in the create/edit modal.
const destinationToForm = (d) => ({
  name: d.name || "",
  country: d.country || "",
  region: d.region || "",
  description: d.description || "",
  cover_image: d.cover_image || "",
  is_featured: !!d.is_featured,
  destination_type: d.destination_type || "tours"
})

// Client feedback 04/12: Tours city texts are edited in one place only,
// Content → City Pages (they take precedence on the website); the destination's
// old description is only shown while the City Page has no introduction.
const isToursCityType = (type) => !type || type === "tours" || type === "both"

function DestinationsTab({ showToast }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [destinations, setDestinations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingDest, setEditingDest] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")

  // One definition for the cards' counts and the filter (platform tests 25/11 #1.6).
  const isTourDestination = d => d.destination_type === "tours" || d.destination_type === "both" || !d.destination_type
  const isTripDestination = d => d.destination_type === "trips" || d.destination_type === "both"
  const filteredDestinations = destinations.filter(d => {
    if (typeFilter === "tours") {
      if (!isTourDestination(d)) return false
    } else if (typeFilter === "trips") {
      if (!isTripDestination(d)) return false
    } else if (typeFilter === "both") {
      if (d.destination_type !== "both") return false
    }
    const term = searchTerm.toLowerCase()
    return (
      (d.name && d.name.toLowerCase().includes(term)) ||
      (d.country && d.country.toLowerCase().includes(term)) ||
      (d.region && d.region.toLowerCase().includes(term)) ||
      (d.destination_type && d.destination_type.toLowerCase().includes(term))
    )
  })

  const [form, setForm] = useState({
    name: "", country: "", region: "", description: "", cover_image: "", is_featured: false, destination_type: "tours"
  })

  const load = useCallback(() => {
    setLoading(true)
    toursApi.listDestinations()
      .then(setDestinations)
      .catch(() => setDestinations([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  // Live updates: a destination created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "destination.created" || event_type === "destination.updated" || event_type === "destination.deleted") {
        load()
      }
    })
    return unsubscribe
  }, [load])

  const openCreate = () => {
    setForm({ name: "", country: "", region: "", description: "", cover_image: "", is_featured: false, destination_type: "tours" })
    setEditingDest(null)
    setShowModal(true)
  }

  const openEdit = (d) => {
    setForm(destinationToForm(d))
    setEditingDest(d)
    setShowModal(true)
  }

  // "Edit city page texts →": open Content → City Pages with this city selected
  // (CityPagesContent reads the selected destination id from artch.city_page).
  const openCityPageEditor = () => {
    if (!editingDest) return
    const dirty = JSON.stringify(form) !== JSON.stringify(destinationToForm(editingDest))
    if (dirty && !window.confirm("Leave without saving your changes to this destination?")) return
    try {
      localStorage.setItem("artch.city_page", String(editingDest.id))
      localStorage.setItem("artch.content_module", "tours")
    } catch { /* storage blocked — the city can be picked by hand */ }
    setShowModal(false)
    navigate("/content/city-pages")
  }

  const handleSave = () => {
    if (!form.name.trim() || !form.country.trim()) {
      showToast("Name and Country are required", "error")
      return
    }
    setSaving(true)
    const p = editingDest 
      ? toursApi.updateDestination(editingDest.id, form)
      : toursApi.createDestination(form)

    p.then(() => {
      load()
      setShowModal(false)
      showToast(editingDest ? "Destination updated" : "Destination created")
    })
    .catch(e => showToast(e.message, "error"))
    .finally(() => setSaving(false))
  }

  const handleDelete = (id, name, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete destination "${name}"? This cannot be undone.`)) return
    toursApi.deleteDestination(id)
      .then(() => {
        load()
        showToast("Destination deleted")
      })
      .catch(e => showToast(e.message, "error"))
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadsApi.upload(file)
      setForm(prev => ({ ...prev, cover_image: res.url }))
      showToast("Cover image uploaded")
    } catch (err) {
      showToast(`Photo upload failed: ${err?.message || "unknown error"}`, "error")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  return (
    <div>
      <PageHeader 
        title={t("nav.destinations", "Destinations")} 
        subtitle={t("destinations.subtitle", "Manage public destinations and cities across sites.")}
        action={<button onClick={openCreate} style={s.btnPrimary}><Plus size={15} /> {t("actions.add_destination", "Add Destination")}</button>}
      />

      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <div 
          onClick={() => setTypeFilter("all")} 
          style={{ 
            flex: "1 1 180px", 
            background: "#fff", 
            border: `1.5px solid ${typeFilter === "all" ? C.primary : C.border}`, 
            borderRadius: 10, 
            padding: "14px 20px", 
            display: "flex", 
            flexDirection: "column", 
            gap: 4, 
            cursor: "pointer", 
            transition: "all 0.2s",
            boxShadow: typeFilter === "all" ? "0 2px 8px rgba(37,99,235,0.12)" : "none"
          }}
        >
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: typeFilter === "all" ? C.primary : C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("destinations.total", "Total Destinations")}</span>
          <span data-testid="dest-count-all" style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark }}>{destinations.length}</span>
        </div>
        <div 
          onClick={() => setTypeFilter("tours")} 
          style={{ 
            flex: "1 1 180px", 
            background: "#fff", 
            border: `1.5px solid ${typeFilter === "tours" ? C.primary : C.border}`, 
            borderRadius: 10, 
            padding: "14px 20px", 
            display: "flex", 
            flexDirection: "column", 
            gap: 4, 
            cursor: "pointer", 
            transition: "all 0.2s",
            boxShadow: typeFilter === "tours" ? "0 2px 8px rgba(37,99,235,0.12)" : "none"
          }}
        >
          {/* Counts = what the card's filter lists (Tours incl. "Both" and untyped) — #1.6 */}
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: typeFilter === "tours" ? C.primary : C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Tours <span style={{ fontWeight: 600, textTransform: "none", letterSpacing: 0 }}>(incl. both)</span></span>
          <span data-testid="dest-count-tours" style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark }}>{destinations.filter(isTourDestination).length}</span>
        </div>
        <div 
          onClick={() => setTypeFilter("trips")} 
          style={{ 
            flex: "1 1 180px", 
            background: "#fff", 
            border: `1.5px solid ${typeFilter === "trips" ? C.primary : C.border}`, 
            borderRadius: 10, 
            padding: "14px 20px", 
            display: "flex", 
            flexDirection: "column", 
            gap: 4, 
            cursor: "pointer", 
            transition: "all 0.2s",
            boxShadow: typeFilter === "trips" ? "0 2px 8px rgba(37,99,235,0.12)" : "none"
          }}
        >
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: typeFilter === "trips" ? C.primary : C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Trips <span style={{ fontWeight: 600, textTransform: "none", letterSpacing: 0 }}>(incl. both)</span></span>
          <span data-testid="dest-count-trips" style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark }}>{destinations.filter(isTripDestination).length}</span>
        </div>
        <div 
          onClick={() => setTypeFilter("both")} 
          style={{ 
            flex: "1 1 180px", 
            background: "#fff", 
            border: `1.5px solid ${typeFilter === "both" ? C.primary : C.border}`, 
            borderRadius: 10, 
            padding: "14px 20px", 
            display: "flex", 
            flexDirection: "column", 
            gap: 4, 
            cursor: "pointer", 
            transition: "all 0.2s",
            boxShadow: typeFilter === "both" ? "0 2px 8px rgba(37,99,235,0.12)" : "none"
          }}
        >
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: typeFilter === "both" ? C.primary : C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("destinations.both", "Both")}</span>
          <span data-testid="dest-count-both" style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark }}>{destinations.filter(d => d.destination_type === "both").length}</span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div style={{ position: "relative", width: 320 }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
            <Search size={16} />
          </span>
          <input 
            type="text" 
            placeholder={t("actions.search_destinations", "Search destinations...")} 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)} 
            style={{ ...s.input, paddingLeft: 36 }}
          />
        </div>

        <div style={{ display: "inline-flex", background: "#F3F4F6", padding: 4, borderRadius: 8, gap: 4 }}>
          {[
            { key: "all", label: "All" },
            { key: "tours", label: "Tours (incl. both)" },
            { key: "trips", label: "Trips (incl. both)" },
            { key: "both", label: "Both" },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setTypeFilter(f.key)}
              style={{
                padding: "6px 16px",
                fontSize: "0.8rem",
                fontWeight: 600,
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                background: typeFilter === f.key ? "#fff" : "transparent",
                color: typeFilter === f.key ? C.primary : C.muted,
                boxShadow: typeFilter === f.key ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.15s",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
          <div style={{ flex: 1 }}>{t("table.cover", "COVER")}</div>
          <div style={{ flex: 2.5 }}>{t("table.name", "NAME")}</div>
          <div style={{ flex: 2 }}>{t("table.country", "COUNTRY")}</div>
          <div style={{ flex: 2 }}>{t("table.region", "REGION")}</div>
          <div style={{ flex: 1.5 }}>{t("table.type", "TYPE")}</div>
          <div style={{ flex: 1 }}>{t("table.featured", "FEATURED")}</div>
          <div style={{ flex: 1.5, textAlign: "right" }}>{t("table.actions", "ACTIONS")}</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading destinations…")}</div>
        ) : filteredDestinations.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>
            {searchTerm ? t("destinations.no_matches", "No destinations match your search.") : t("destinations.no_found", "No destinations found.")}
          </div>
        ) : filteredDestinations.map(d => (
          <div key={d.id} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem" }}>
            <div style={{ flex: 1 }}>
              <img src={d.cover_image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=100&auto=format&fit=crop"} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }} />
            </div>
            <div style={{ flex: 2.5, fontWeight: 600, color: C.dark }}>{d.name}</div>
            <div style={{ flex: 2, color: C.mid }}>{d.country}</div>
            <div style={{ flex: 2, color: C.mid }}>{d.region || "—"}</div>
            <div style={{ flex: 1.5 }}>
              <span style={s.badge(d.destination_type === "both" ? "blue" : d.destination_type === "trips" ? "green" : "gray")}>
                {d.destination_type || "tours"}
              </span>
            </div>
            <div style={{ flex: 1 }}>
              {d.is_featured ? <span style={{ color: C.green, display: "inline-flex", alignItems: "center", gap: 4 }}><Star size={12} fill="currentColor" /> Yes</span> : <span style={{ color: C.subtle }}>—</span>}
            </div>
            <div style={{ flex: 1.5, display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button onClick={() => openEdit(d)} style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontWeight: 600, padding: 0 }}><Edit3 size={15} /></button>
              <button onClick={(e) => handleDelete(d.id, d.name, e)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontWeight: 600, padding: 0 }}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editingDest ? t("actions.edit_destination", "Edit Destination") : t("actions.new_destination", "New Destination")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnSecondary}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.loading", "Saving…") : t("actions.save", "Save")}</button></>}
      >
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.destination_name", "Destination Name *")}</label>
          <input type="text" style={s.input} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Barcelona" />
        </div>
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.country", "Country *")}</label>
          <input type="text" style={s.input} value={form.country} onChange={e => setForm(p => ({ ...p, country: e.target.value }))} placeholder="e.g. Spain" />
        </div>
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.region", "Region / Continent")}</label>
          <input type="text" style={s.input} value={form.region} onChange={e => setForm(p => ({ ...p, region: e.target.value }))} placeholder="e.g. Europe" />
        </div>
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.description", "Description")}</label>
          {isToursCityType(form.destination_type) ? (
            <div data-testid="dest-city-page-notice" style={{ padding: "12px 14px", borderRadius: 8, background: "#EFF6FF", border: "1px solid #BFDBFE", fontSize: "0.8rem", color: "#1E3A8A", lineHeight: 1.5 }}>
              {editingDest ? (
                <>
                  The texts of this city's page are edited in <strong>Content → City Pages</strong> (they take precedence). The old description{form.description ? " below" : ""} is only shown while the City Page has no introduction.
                  <div style={{ marginTop: 10 }}>
                    <button type="button" onClick={openCityPageEditor} style={{ ...s.btnPrimary, height: 34 }}>Edit city page texts →</button>
                  </div>
                </>
              ) : (
                <>The texts of a Tours city page are edited in <strong>Content → City Pages</strong> once the destination is saved.</>
              )}
              {form.description && (
                <details style={{ marginTop: 12 }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600, color: C.mid }}>Old description (fallback)</summary>
                  <div style={{ marginTop: 8, padding: "10px 12px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 6, color: C.mid, whiteSpace: "pre-wrap", maxHeight: 220, overflowY: "auto" }}>
                    {isRichHtml(form.description) ? richHtmlToPlainText(form.description) : form.description}
                  </div>
                </details>
              )}
            </div>
          ) : (
            <RichTextEditor
              value={form.description}
              onChange={val => setForm(p => ({ ...p, description: val }))}
              placeholder="Brief summary description..."
            />
          )}
        </div>
        <div style={s.fieldWrap}>
          {/* Client item 8.2: Tours and Trips destinations are managed independently —
              one website per record, same as /create-destination. */}
          <label style={s.label}>{t("form.site", "Website")} *</label>
          <select style={s.select} value={form.destination_type} onChange={e => setForm(p => ({ ...p, destination_type: e.target.value }))}>
            <option value="tours">Tours website</option>
            <option value="trips">Trips website</option>
            {form.destination_type === "both" && <option value="both">Both (legacy shared record)</option>}
          </select>
          {form.destination_type === "both" ? (
            <div data-testid="dest-both-warning" style={{ marginTop: 8, padding: "10px 12px", borderRadius: 6, background: "#FEF2F2", border: `1px solid #FECACA`, color: "#991B1B", fontSize: "0.78rem", lineHeight: 1.5 }}>
              <strong>Shared record — must be split.</strong> This destination is used by both websites, so its text and Featured status cannot differ per site. The backend script <code>fix_destination_hierarchy.py</code> splits it into one Tours and one Trips record. Saving keeps it shared unless you choose one website above.
            </div>
          ) : (
            <p style={{ fontSize: "0.75rem", color: C.subtle, margin: "6px 0 0" }}>
              Tours and Trips destinations are separate: each website shows only its own destinations, with its own text and Featured status. Create one record per website if a city is on both.
            </p>
          )}
        </div>
        <div style={{ ...s.fieldWrap, display: "flex", gap: 12, alignItems: "center" }}>
          <input type="checkbox" id="dest-featured" checked={form.is_featured} onChange={e => setForm(p => ({ ...p, is_featured: e.target.checked }))} />
          <label htmlFor="dest-featured" style={{ fontSize: "0.83rem", fontWeight: 600, color: C.mid, cursor: "pointer", margin: 0 }}>
            {form.destination_type === "trips" ? "Featured on the Trips website" : form.destination_type === "both" ? "Featured (shared record: applies to both websites)" : "Featured on the Tours website"}
          </label>
        </div>
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.cover_image", "Cover Image *")}</label>
          <p style={{ fontSize: "0.75rem", color: C.muted, margin: "0 0 10px" }}>
            Provide a cover image using either option below.
          </p>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
              Option A: Enter Image URL
            </label>
            <input
              type="text"
              style={s.input}
              value={form.cover_image}
              onChange={e => setForm(p => ({ ...p, cover_image: e.target.value }))}
              placeholder="e.g. https://images.unsplash.com/photo-..."
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
              Option B: Upload Photo from Device
            </label>
            <input
              type="file"
              ref={fileRef}
              onChange={handlePhotoUpload}
              accept="image/*"
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              style={s.btnSecondary}
            >
              <Upload size={14} /> {uploading ? t("actions.loading", "Uploading...") : t("actions.upload", "Upload Photo")}
            </button>
          </div>

          {form.cover_image && (
            <div style={{ marginTop: 10 }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 600, color: C.subtle, display: "block", marginBottom: 6 }}>
                Cover Image Preview:
              </label>
              <img
                src={form.cover_image}
                alt="Cover Preview"
                style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.border}` }}
                onError={(e) => { e.target.src = "https://placehold.co/600x200?text=Invalid+Image+URL" }}
              />
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  TAB 2 — TRIPS
// ════════════════════════════════════════
// Badge words: the client's trip types (Catalogue / Open / Past) + Draft /
// Deactivated — one rule with the backend and the trips site (#1.1).
const STATUS_LABEL = TRIP_BADGE_LABEL

const STATUS_TABS = [
  { key: "all", label: "All" },
  // "upcoming" = trips whose backend trip_type is "catalogue" (no dates).
  { key: "upcoming", label: "Catalogue" },
  { key: "draft", label: "Draft" },
  { key: "active", label: "Active" },
  { key: "past", label: "Past" },
  { key: "archived", label: "Deactivated" },
]

const SORT_OPTIONS = [
  { key: "created-desc", label: "Newest created" },
  { key: "created-asc", label: "Oldest created" },
  { key: "name-asc", label: "Name (A–Z)" },
  { key: "name-desc", label: "Name (Z–A)" },
  { key: "start-asc", label: "Start date (soonest)" },
  { key: "start-desc", label: "Start date (latest)" },
]

function tripStatusBadgeColor(status) {
  if (status === "active" || status === "upcoming") return "green"
  if (status === "draft") return "gray"
  if (status === "archived" || status === "deactivated" || status === "cancelled") return "red"
  if (status === "past") return "blue"
  return "gray"
}

function TripTranslationsModal({ trip, onClose, showToast }) {
  const [targetLang, setTargetLang] = useState("es")
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  
  const [titleTrans, setTitleTrans] = useState("")
  const [destTrans, setDestTrans] = useState("")
  const [descTrans, setDescTrans] = useState("")

  const loadTranslations = useCallback(async () => {
    if (!trip) return
    setLoading(true)
    try {
      const [tRes, dRes, descRes] = await Promise.all([
        translationsApi.translate(trip.title || "", targetLang),
        translationsApi.translate(trip.destination || "", targetLang),
        translationsApi.translate(trip.description || "", targetLang),
      ])
      setTitleTrans(tRes?.translated_text || "")
      setDestTrans(dRes?.translated_text || "")
      setDescTrans(descRes?.translated_text || "")
    } catch (e) {
      showToast(e.message || "Failed to load translations", "error")
    } finally {
      setLoading(false)
    }
  }, [trip, targetLang, showToast])

  useEffect(() => {
    loadTranslations()
  }, [loadTranslations])

  const handleSave = async () => {
    setSaving(true)
    try {
      await Promise.all([
        trip.title ? translationsApi.update(trip.title, targetLang, titleTrans) : null,
        trip.destination ? translationsApi.update(trip.destination, targetLang, destTrans) : null,
        trip.description ? translationsApi.update(trip.description, targetLang, descTrans) : null,
      ])
      showToast(`Translations saved for ${targetLang === 'es' ? 'Spanish (.com)' : 'French (.fr)'}`)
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
      title={`Manage Web App Translations: ${trip.title}`}
      footer={
        <>
          <button onClick={onClose} style={s.btnSecondary}>Cancel</button>
          <button onClick={handleSave} disabled={saving || loading} style={s.btnPrimary}>
            {saving ? "Saving..." : "Save Custom Translations"}
          </button>
        </>
      }
    >
      <div style={{ marginBottom: 16, padding: "12px 16px", background: "#F0FDFA", border: "1px solid #2563EB", borderRadius: 8, fontSize: "0.8rem", color: "#03543F" }}>
        <strong style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Globe size={14} style={{ flexShrink: 0 }} /> Multi-Language Web Application Sync:</strong> Trips are automatically published to all 3 web applications (English .com, Spanish .com, French .fr). Custom edits saved below will update the content served to the selected web application.
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => setTargetLang("es")}
          style={{
            ...s.btnSecondary,
            background: targetLang === "es" ? "#2563EB" : "#fff",
            color: targetLang === "es" ? "#fff" : C.mid,
            borderColor: targetLang === "es" ? "#2563EB" : C.border,
            fontWeight: 600,
          }}
        >
          Spanish Website (.com)
        </button>
        <button
          type="button"
          onClick={() => setTargetLang("fr")}
          style={{
            ...s.btnSecondary,
            background: targetLang === "fr" ? "#2563EB" : "#fff",
            color: targetLang === "fr" ? "#fff" : C.mid,
            borderColor: targetLang === "fr" ? "#2563EB" : C.border,
            fontWeight: 600,
          }}
        >
          French Website (.fr)
        </button>
      </div>

      {loading ? (
        <div style={{ padding: 30, textAlign: "center", color: C.subtle }}>Loading translation preview...</div>
      ) : (
        <>
          <div style={s.fieldWrap}>
            <label style={s.label}>Trip Title ({targetLang === "es" ? "Spanish" : "French"})</label>
            <input
              type="text"
              style={s.input}
              value={titleTrans}
              onChange={e => setTitleTrans(e.target.value)}
              placeholder="Translated Title"
            />
          </div>

          <div style={s.fieldWrap}>
            <label style={s.label}>Destination Name ({targetLang === "es" ? "Spanish" : "French"})</label>
            <input
              type="text"
              style={s.input}
              value={destTrans}
              onChange={e => setDestTrans(e.target.value)}
              placeholder="Translated Destination"
            />
          </div>

          <div style={s.fieldWrap}>
            <label style={s.label}>Description / About ({targetLang === "es" ? "Spanish" : "French"})</label>
            <textarea
              style={{ ...s.textarea, minHeight: 100 }}
              value={descTrans}
              onChange={e => setDescTrans(e.target.value)}
              placeholder="Translated Description"
            />
          </div>
        </>
      )}
    </Modal>
  )
}

function TripsTab({ showToast }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [calendarTrip, setCalendarTrip] = useState(null)
  const [translationTrip, setTranslationTrip] = useState(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusTab, setStatusTab] = useState("all")
  const [sortBy, setSortBy] = useState("created-desc")
  const [duplicatingId, setDuplicatingId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([
      tripsApi.list(0, 2000),
      toursApi.list(0, 2000).catch(() => [])
    ])
      .then(([tripsData, toursData]) => {
        const toursByTrip = {}
        ;(toursData || []).forEach(tour => {
          if (tour.trip_id) {
            toursByTrip[tour.trip_id] = toursByTrip[tour.trip_id] || []
            toursByTrip[tour.trip_id].push(tour)
          }
        })

        const mapped = (tripsData || [])
          .filter(t => {
            let tripType = ""
            if (t.trip_metadata) {
              try { tripType = (JSON.parse(t.trip_metadata).tripType || "").toLowerCase() } catch { /* ignore */ }
            }
            return !tripType || tripType === "trip" || tripType === "both"
          })
          .map(t => {
            const { startDate, endDate } = resolveTripDates(t, toursByTrip[t.id])
            return {
              ...t,
              start_date: t.start_date || startDate,
              end_date: t.end_date || endDate,
              tours: toursByTrip[t.id] || []
            }
          })
        setTrips(mapped)
      })
      .catch(() => setTrips([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  // Stable, human-friendly display ID (TRIP_0001, TRIP_0002, …) derived from creation
  // order. Purely a UI label — the real UUID (t.id) still drives every API call below.
  const friendlyIds = useMemo(() => {
    const sorted = [...trips].sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
    const map = new Map()
    sorted.forEach((trip, i) => map.set(trip.id, `TRIP_${String(i + 1).padStart(4, "0")}`))
    return map
  }, [trips])

  const counts = useMemo(() => {
    const c = { all: trips.length, upcoming: 0, draft: 0, active: 0, past: 0, archived: 0 }
    trips.forEach(t => {
      const effective = getEffectiveTripStatus(t)
      if (c[effective] !== undefined) c[effective]++
    })
    return c
  }, [trips])

  const visibleTrips = useMemo(() => {
    let list = trips
    if (statusTab !== "all") {
      list = list.filter(t => getEffectiveTripStatus(t) === statusTab)
    }

    const term = searchTerm.toLowerCase()
    if (term) {
      list = list.filter(t =>
        (t.title && t.title.toLowerCase().includes(term)) ||
        (t.destination && t.destination.toLowerCase().includes(term)) ||
        // Trip ID (trip_ref), e.g. "TRIP 000289" or "T2703_Japón" (#1.4)
        (t.trip_ref && String(t.trip_ref).toLowerCase().includes(term)) ||
        (friendlyIds.get(t.id) || "").toLowerCase().includes(term) ||
        (t.id && String(t.id).toLowerCase().includes(term))
      )
    }

    const sorted = [...list]
    switch (sortBy) {
      case "created-asc": sorted.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0)); break
      case "name-asc": sorted.sort((a, b) => (a.title || "").localeCompare(b.title || "")); break
      case "name-desc": sorted.sort((a, b) => (b.title || "").localeCompare(a.title || "")); break
      case "start-asc": sorted.sort((a, b) => String(a.start_date || "9999").slice(0, 10).localeCompare(String(b.start_date || "9999").slice(0, 10))); break
      case "start-desc": sorted.sort((a, b) => String(b.start_date || "").slice(0, 10).localeCompare(String(a.start_date || "").slice(0, 10))); break
      case "created-desc":
      default: sorted.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    }
    return sorted
  }, [trips, statusTab, searchTerm, sortBy, friendlyIds])

  const handleDelete = (id, title, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete trip "${title}"? This cannot be undone.`)) return
    tripsApi.delete(id)
      .then(() => {
        load()
        showToast("Trip deleted")
      })
      .catch(e => showToast(e.message, "error"))
  }

  const handleDeactivate = (id, title, e) => {
    e.stopPropagation()
    if (!window.confirm(`Deactivate trip "${title}"? It will be hidden from customers until restored.`)) return
    tripsApi.update(id, { status: "archived" })
      .then(() => {
        load()
        showToast("Trip deactivated")
      })
      .catch(e => showToast(e.message, "error"))
  }

  const handleRestore = (id, title, e) => {
    e.stopPropagation()
    tripsApi.update(id, { status: "upcoming" })
      .then(() => {
        load()
        showToast("Trip restored")
      })
      .catch(e => showToast(e.message, "error"))
  }


  const handleDuplicate = async (trip, e) => {
    e.stopPropagation()
    if (!window.confirm(`Duplicate trip "${trip.title}"? A new draft copy will be created without any participants.`)) return
    setDuplicatingId(trip.id)
    try {
      const full = await tripsApi.get(trip.id)
      const created = await tripsApi.create({
        title: `${full.title} (Copy)`,
        destination: full.destination || "",
        destination_id: full.destination_id || null,
        description: full.description || "",
        duration_days: full.duration_days ?? null,
        min_pax: full.min_pax ?? null,
        max_pax: full.max_pax ?? null,
        cover_image: full.cover_image || null,
        includes: full.includes || null,
        excludes: full.excludes || null,
        category: full.category || null,
        start_date: full.start_date || null,
        end_date: full.end_date || null,
        trip_metadata: full.trip_metadata || null,
        customizable: full.customizable ?? false,
        duration: full.duration || null,
        status: "draft",
      })

      await Promise.all((full.packages || []).map(pkg =>
        tripsApi.addPackage(created.id, {
          name: pkg.name, price: pkg.price, type: pkg.type,
          min_pax: pkg.min_pax, max_pax: pkg.max_pax, description: pkg.description,
        }).catch(() => {})
      ))
      await Promise.all((full.tasks || []).map(task =>
        tripsApi.addTask(created.id, {
          title: task.title, description: task.description, is_mandatory: task.is_mandatory,
        }).catch(() => {})
      ))
      const itinerary = await tripsApi.listItinerary(trip.id).catch(() => [])
      for (const day of (itinerary || [])) {
        await tripsApi.addItineraryDay(created.id, {
          day_number: day.day_number, title: day.title, description: day.description, overnight_city: day.overnight_city,
        }).catch(() => {})
      }

      load()
      showToast("Trip duplicated as a new draft")
    } catch (err) {
      showToast(err.message, "error")
    } finally {
      setDuplicatingId(null)
    }
  }

  const activeTabLabel = STATUS_TABS.find(tab => tab.key === statusTab)?.label
  const addButtonLabel = statusTab === "all" ? t("actions.create_trip", "Create Trip")
    : statusTab === "upcoming" ? "Add Catalogue Trip"
    : `Add ${activeTabLabel}`
  // From the Catalogue tab, start the new trip in Catalogue mode (no dates required).
  const createTripPath = statusTab === "upcoming" ? "/create-trip?offered=catalogue" : "/create-trip"

  return (
    <div>
      <PageHeader
        title={t("nav.trips", "Trips")}
        subtitle={t("trips.subtitle", "Manage website booking trips and itineraries.")}
        action={<button onClick={() => navigate(createTripPath)} style={s.btnPrimary}><Plus size={15} /> {addButtonLabel}</button>}
      />

      <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
        <div style={{ flex: "1 1 180px", maxWidth: 240, background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("trips.total", "Total Trips")}</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark }}>{trips.length}</span>
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 20, flexWrap: "wrap" }}>
        {STATUS_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            style={{
              padding: "10px 16px",
              border: "none",
              borderBottom: statusTab === tab.key ? `2px solid ${C.primary}` : "2px solid transparent",
              background: "none",
              color: statusTab === tab.key ? C.primary : C.muted,
              fontWeight: 600,
              fontSize: "0.83rem",
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            {tab.label} {tab.key !== "all" && <span style={{ color: C.subtle, fontWeight: 500 }}>({counts[tab.key] || 0})</span>}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 16, marginBottom: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", maxWidth: 320, flex: "1 1 240px" }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder={t("actions.search_trips", "Search trips...")}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ ...s.input, paddingLeft: 36 }}
          />
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...s.select, width: 200 }}>
          {SORT_OPTIONS.map(opt => <option key={opt.key} value={opt.key}>{opt.label}</option>)}
        </select>
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
          <div style={{ flex: 3 }}>{t("table.trip_title", "TRIP TITLE")}</div>
          <div style={{ flex: 1.5 }}>{t("table.trip_id", "TRIP ID")}</div>
          <div style={{ flex: 1.5 }}>{t("table.status", "STATUS")}</div>
          <div style={{ flex: 2 }}>{t("table.destination", "DESTINATION")}</div>
          <div style={{ flex: 2.5, textAlign: "right" }}>{t("table.actions", "ACTIONS")}</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading trips…")}</div>
        ) : visibleTrips.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>
            {searchTerm ? t("trips.no_matches", "No trips match your search.") : t("trips.no_found", "No trips found.")}
          </div>
        ) : visibleTrips.map(t => {
          const effectiveStatus = getEffectiveTripStatus(t)
          return (
            <div
              key={t.id}
              onClick={() => navigate(`/manage-trip/${t.id}`)}
              style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem", cursor: "pointer" }}
            >
              <div style={{ flex: 3, fontWeight: 600, color: C.dark }}>{t.title}</div>
              <div style={{ flex: 1.5, color: C.muted }}>{t.trip_ref || friendlyIds.get(t.id) || "—"}</div>
              <div style={{ flex: 1.5 }}>
                <span style={s.badge(tripStatusBadgeColor(effectiveStatus))}>
                  {STATUS_LABEL[effectiveStatus] || effectiveStatus}
                </span>
              </div>
              <div style={{ flex: 2, color: C.mid }}>
                <div style={{ fontWeight: 500 }}>{t.destination || "—"}</div>
                {t.start_date && effectiveStatus !== "upcoming" && (
                  <div style={{ fontSize: "0.74rem", color: C.subtle, marginTop: 2 }}>
                    {formatDateRange(t.start_date, t.end_date)}
                  </div>
                )}
              </div>
              <div style={{ flex: 2.5, display: "flex", gap: 12, justifyContent: "flex-end", alignItems: "center" }}>
                {effectiveStatus === "archived" ? (
                  <button onClick={(e) => handleRestore(t.id, t.title, e)} style={{ ...s.btnSecondary, height: 28, padding: "0 10px", fontSize: "0.74rem", color: C.green, borderColor: C.green }}>
                    Restore
                  </button>
                ) : (effectiveStatus === "active" || effectiveStatus === "upcoming") ? (
                  <button onClick={(e) => handleDeactivate(t.id, t.title, e)} style={{ ...s.btnSecondary, height: 28, padding: "0 10px", fontSize: "0.74rem", color: C.red, borderColor: C.red }}>
                    Deactivate
                  </button>
                ) : null}
                <button onClick={(e) => handleDuplicate(t, e)} disabled={duplicatingId === t.id} title="Duplicate trip" style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontWeight: 600, padding: 0, opacity: duplicatingId === t.id ? 0.5 : 1 }}><Copy size={15} /></button>
                <button onClick={(e) => { e.stopPropagation(); setTranslationTrip(t) }} title="Manage translations (ES / FR)" style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontWeight: 600, padding: 0 }}><Globe size={15} /></button>
                <button onClick={(e) => { e.stopPropagation(); setCalendarTrip(t) }} title="Manage dates" style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontWeight: 600, padding: 0 }}><Calendar size={15} /></button>
                <button onClick={(e) => { e.stopPropagation(); navigate(`/edit-trip/${t.id}`) }} style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontWeight: 600, padding: 0 }}><Edit3 size={15} /></button>
                <button onClick={(e) => handleDelete(t.id, t.title, e)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontWeight: 600, padding: 0 }}><Trash2 size={15} /></button>
              </div>
            </div>
          )
        })}
      </div>

      {calendarTrip && (
        <TripCalendarModal trip={calendarTrip} onClose={() => setCalendarTrip(null)} />
      )}
      {translationTrip && (
        <TripTranslationsModal trip={translationTrip} onClose={() => setTranslationTrip(null)} showToast={showToast} />
      )}
    </div>
  )
}

// ════════════════════════════════════════
//  TAB 3 — TOURS
// ════════════════════════════════════════
function ToursTab({ showToast }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [tours, setTours] = useState([])
  const [destinations, setDestinations] = useState([])
  const [categories, setCategories] = useState(["Private Tour", "Shared Group", "Architectural Talk", "Educational Workshop"])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [lockStatusFilter, setLockStatusFilter] = useState("all") // "all" | "unlocked" | "locked"

  const checkIsBookable = useCallback((t) => {
    let isBookable = t.is_bookable !== false
    if (t.trip_metadata) {
      try {
        const meta = typeof t.trip_metadata === "string" ? JSON.parse(t.trip_metadata) : t.trip_metadata
        if (meta && meta.is_bookable !== undefined) isBookable = !!meta.is_bookable
      } catch { /* ignore */ }
    }
    return isBookable
  }, [])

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

  const filteredTours = tours.filter(t => {
    const term = searchTerm.toLowerCase()
    const matchTerm =
      (t.title && t.title.toLowerCase().includes(term)) ||
      (t.destination && t.destination.toLowerCase().includes(term))
    const isBookable = checkIsBookable(t)
    const isRecommended = checkIsRecommended(t)
    const isFeatured = checkIsFeatured(t)
    const newTag = getNewTagInfo(t)

    let matchLock = true
    if (lockStatusFilter === "unlocked") matchLock = isBookable
    else if (lockStatusFilter === "locked") matchLock = !isBookable
    else if (lockStatusFilter === "recommended") matchLock = isRecommended
    else if (lockStatusFilter === "featured") matchLock = isFeatured
    else if (lockStatusFilter === "new") matchLock = newTag.isNew
    return matchTerm && matchLock
  })

  const [showModal, setShowModal] = useState(false)
  const [editingTourId, setEditingTourId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploadingHero, setUploadingHero] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const fileRef = useRef(null)
  const galleryFileRef = useRef(null)
  const destDropdownRef = useRef(null)

  const [form, setForm] = useState({
    title: "", city: "", description: "", cover_image: "", gallery: [], category: "", highlights: []
  })
  const [newHighlightInput, setNewHighlightInput] = useState("")
  const [galleryUrlInput, setGalleryUrlInput] = useState("")
  const [destSearch, setDestSearch] = useState("")
  const [isOpenDest, setIsOpenDest] = useState(false)

  const [inquiries, setInquiries] = useState([])

  const load = useCallback(() => {
    setLoading(true)
    tripsApi.list()
      .then(data => setTours((data || []).filter(t => {
        if (t.status === "draft") return false
        let tripType = ""
        if (t.trip_metadata) {
          try { tripType = (JSON.parse(t.trip_metadata).tripType || "").toLowerCase() } catch { /* ignore */ }
        }
        return !tripType || tripType === "tour" || tripType === "both"
      })))
      .catch(() => setTours([]))
      .finally(() => setLoading(false))
  }, [])

  const loadDestinations = useCallback(() => {
    toursApi.listDestinations()
      .then(data => {
        const tourDestinations = (data || []).filter(dest => dest.destination_type === "tours" || dest.destination_type === "both")
        setDestinations(tourDestinations)
      })
      .catch(() => setDestinations([]))
  }, [])

  const loadInquiries = useCallback(() => {
    inquiriesApi.list()
      .then(res => setInquiries(res?.data || []))
      .catch(() => setInquiries([]))
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "trip.created" || event_type === "trip.updated" || event_type === "trip.deleted") {
        load()
      } else if (event_type === "destination.created" || event_type === "destination.updated" || event_type === "destination.deleted") {
        loadDestinations()
      } else if (event_type === "inquiry.created" || event_type === "inquiry.updated") {
        loadInquiries()
      }
    })
    return unsubscribe
  }, [load, loadDestinations, loadInquiries])

  useEffect(() => {
    load()
    loadDestinations()
    loadInquiries()

    tripsApi.listCategories().then(data => {
      const defaults = ["Private Tour", "Shared Group", "Architectural Talk", "Educational Workshop"]
      const combined = Array.from(new Set([...defaults, ...(data || [])]))
      setCategories(combined)
    }).catch(() => {})
  }, [load])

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

  const openCreate = () => {
    setForm({
      title: "",
      city: "",
      description: "",
      cover_image: "",
      gallery: [],
      duration: "4h",
      min_pax: 1,
      max_pax: 25,
      customizable: true,
      languages: "English, Spanish, French, German",
      is_bookable: true,
      is_recommended: false,
      is_featured: false,
      new_tag_override: "auto",
      highlights: [],
      existingMeta: {},
    })
    setNewHighlightInput("")
    setGalleryUrlInput("")
    setDestSearch("")
    setIsOpenDest(false)
    setEditingTourId(null)
    setShowModal(true)
  }

  const openEdit = (tour, e) => {
    if (e) e.stopPropagation();
    let gallery = []
    let isBookable = tour.is_bookable !== false
    let isRecommended = false
    let isFeatured = false
    let languages = ""
    let newTagOverride = "auto"
    let currentMeta = {}
    let highlights = []
    if (tour.trip_metadata) {
      try {
        const meta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : tour.trip_metadata
        currentMeta = meta || {}
        gallery = currentMeta.gallery || []
        if (currentMeta.is_bookable !== undefined) isBookable = !!currentMeta.is_bookable
        if (currentMeta.is_recommended !== undefined) isRecommended = !!currentMeta.is_recommended
        else if (currentMeta.recommended !== undefined) isRecommended = !!currentMeta.recommended
        if (currentMeta.is_featured !== undefined) isFeatured = !!currentMeta.is_featured
        else if (currentMeta.featured !== undefined) isFeatured = !!currentMeta.featured
        languages = currentMeta.languages || currentMeta.languages_available || ""
        if (currentMeta.new_tag_override) newTagOverride = currentMeta.new_tag_override
        else if (currentMeta.is_new !== undefined) newTagOverride = currentMeta.is_new ? "always" : "never"
        if (Array.isArray(currentMeta.highlights)) {
          highlights = [...currentMeta.highlights]
        }
      } catch (e) {
        console.error("Failed to parse trip metadata", e)
      }
    }
    if (!highlights.length && Array.isArray(tour.highlights)) {
      highlights = [...tour.highlights]
    }
    if (!languages && tour.languages) languages = tour.languages
    if (!isFeatured && tour.is_featured) isFeatured = !!tour.is_featured
    if (!isRecommended && tour.is_recommended) isRecommended = !!tour.is_recommended
    setForm({
      title: tour.title || "",
      city: tour.destination || "",
      description: tour.description || "",
      cover_image: tour.cover_image || "",
      gallery: gallery,
      duration: tour.duration || (tour.duration_days && tour.duration_days > 1 ? `${tour.duration_days} Days` : "4h"),
      min_pax: tour.min_pax || 1,
      max_pax: tour.max_pax || 25,
      customizable: tour.customizable !== false,
      languages: languages,
      is_bookable: isBookable,
      is_recommended: isRecommended,
      is_featured: isFeatured,
      new_tag_override: newTagOverride,
      highlights: highlights,
      existingMeta: currentMeta,
    })
    setNewHighlightInput("")
    setDestSearch(tour.destination || "")
    setIsOpenDest(false)
    setEditingTourId(tour.id)
    setGalleryUrlInput("")
    setShowModal(true)
  }

  const handleAddHighlight = () => {
    if (!newHighlightInput.trim()) return
    const text = newHighlightInput.trim()
    setForm(prev => ({
      ...prev,
      highlights: [...(prev.highlights || []), text]
    }))
    setNewHighlightInput("")
  }

  const handleEditHighlight = (index, value) => {
    setForm(prev => {
      const next = [...(prev.highlights || [])]
      next[index] = value
      return { ...prev, highlights: next }
    })
  }

  const handleDeleteHighlight = (index) => {
    setForm(prev => ({
      ...prev,
      highlights: (prev.highlights || []).filter((_, i) => i !== index)
    }))
  }

  const handleMoveHighlight = (index, direction) => {
    setForm(prev => {
      const list = [...(prev.highlights || [])]
      const targetIndex = direction === "up" ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= list.length) return prev
      const temp = list[index]
      list[index] = list[targetIndex]
      list[targetIndex] = temp
      return { ...prev, highlights: list }
    })
  }

  const handleToggleLock = (tour, e) => {
    e.stopPropagation()
    let currentIsBookable = tour.is_bookable !== false
    let currentMeta = {}
    if (tour.trip_metadata) {
      try {
        currentMeta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : tour.trip_metadata
        if (currentMeta.is_bookable !== undefined) currentIsBookable = !!currentMeta.is_bookable
      } catch { /* ignore */ }
    }
    const newIsBookable = !currentIsBookable
    const updatedMeta = JSON.stringify({ ...currentMeta, tripType: currentMeta.tripType || "tour", is_bookable: newIsBookable })

    tripsApi.update(tour.id, {
      is_bookable: newIsBookable,
      trip_metadata: updatedMeta
    }).then(() => {
      load()
      showToast(newIsBookable ? "Tour Unlocked (Online Booking Enabled)" : "Tour Locked (Available On Request Only)")
    }).catch(err => showToast(err.message, "error"))
  }

  const handleToggleRecommended = (tour, e) => {
    e.stopPropagation()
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
      load()
      showToast(newIsRec ? "Tour added to Recommended" : "Tour removed from Recommended")
    }).catch(err => showToast(err.message, "error"))
  }

  const handleToggleFeatured = (tour, e) => {
    e.stopPropagation()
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
      load()
      showToast(newIsFeat ? "Tour set as Featured (Itinerary)" : "Tour unmarked from Featured")
    }).catch(err => showToast(err.message, "error"))
  }

  const handleCycleNewTag = (tour, e) => {
    e.stopPropagation()
    const info = getNewTagInfo(tour)
    let currentMeta = {}
    if (tour.trip_metadata) {
      try {
        currentMeta = typeof tour.trip_metadata === "string" ? JSON.parse(tour.trip_metadata) : (tour.trip_metadata || {})
      } catch { /* ignore */ }
    }
    // Cycle: auto -> always -> never -> auto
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
    if (isNewVal !== undefined) {
      metaPayload.is_new = isNewVal
    } else {
      delete metaPayload.is_new
    }

    tripsApi.update(tour.id, {
      trip_metadata: JSON.stringify(metaPayload)
    }).then(() => {
      load()
      const labelMap = {
        always: "NEW Tag: Always Visible (Manual Override)",
        never: "NEW Tag: Hidden (Manual Override)",
        auto: "NEW Tag: Automatic (Active for 60 days)"
      }
      showToast(labelMap[nextMode] || "NEW Tag status updated")
    }).catch(err => showToast(err.message, "error"))
  }

  const handleSave = () => {
    if (!form.title.trim()) { showToast("Please enter a tour title.", "error"); return }
    if (!form.city.trim()) { showToast("Please select a destination.", "error"); return }
    if (!form.cover_image) { showToast("Please provide a hero image.", "error"); return }
    if (!form.description.trim()) { showToast("Please enter a description.", "error"); return }

    setSaving(true)
    const existingMeta = form.existingMeta || {}
    const cleanedHighlights = (form.highlights || [])
      .map(h => (typeof h === "string" ? h.trim() : ""))
      .filter(Boolean)

    const metaPayload = {
      ...existingMeta,
      tripType: "tour",
      highlights: cleanedHighlights,
      gallery: form.gallery,
      languages: form.languages ? form.languages.trim() : null,
      languages_available: form.languages ? form.languages.trim() : null,
      is_bookable: !!form.is_bookable,
      is_recommended: !!form.is_recommended,
      recommended: !!form.is_recommended,
      is_featured: !!form.is_featured,
      featured: !!form.is_featured,
      new_tag_override: form.new_tag_override || "auto",
      ...(form.new_tag_override === "always" ? { is_new: true } : form.new_tag_override === "never" ? { is_new: false } : {})
    }

    const payload = {
      title: form.title.trim(),
      destination: form.city.trim(),
      description: form.description.trim(),
      cover_image: form.cover_image,
      duration_days: null,
      duration: form.duration.trim() || null,
      min_pax: form.min_pax ? Number(form.min_pax) : null,
      max_pax: form.max_pax ? Number(form.max_pax) : null,
      customizable: !!form.customizable,
      is_bookable: !!form.is_bookable,
      trip_metadata: JSON.stringify(metaPayload),
      status: "upcoming",
    }

    const p = editingTourId ? tripsApi.update(editingTourId, payload) : tripsApi.create(payload)
    p.then(() => {
      load()
      setShowModal(false)
      showToast(editingTourId ? "Tour updated" : "Tour created successfully")
    })
    .catch(e => showToast(e.message, "error"))
    .finally(() => setSaving(false))
  }

  const handleDelete = (id, title, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete tour "${title}"? This cannot be undone.`)) return
    tripsApi.delete(id)
      .then(() => {
        load()
        showToast("Tour deleted")
      })
      .catch(e => showToast(e.message, "error"))
  }

  const handleHeroUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadingHero(true)
    try {
      const res = await uploadsApi.upload(file)
      setForm(prev => ({ ...prev, cover_image: res.url }))
      showToast("Hero image uploaded")
    } catch (err) {
      showToast(err.message || "Hero upload failed", "error")
    } finally {
      setUploadingHero(false)
      e.target.value = ""
    }
  }

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    setUploadingGallery(true)
    try {
      const results = await Promise.all(files.map(file => uploadsApi.upload(file)))
      setForm(prev => ({ ...prev, gallery: [...(prev.gallery || []), ...results.map(r => r.url)] }))
      showToast("Gallery images uploaded successfully")
    } catch (err) {
      showToast(err.message || "Gallery upload failed", "error")
    } finally {
      setUploadingGallery(false)
      e.target.value = ""
    }
  }

  const handleAddGalleryUrl = () => {
    if (!galleryUrlInput.trim()) return
    const url = galleryUrlInput.trim()
    setForm(prev => ({ ...prev, gallery: [...(prev.gallery || []), url] }))
    setGalleryUrlInput("")
  }

  const removeGalleryImage = (idx) => {
    setForm(prev => ({ ...prev, gallery: (prev.gallery || []).filter((_, i) => i !== idx) }))
  }

  return (
    <div>
      <PageHeader 
        title={t("nav.tours", "Tours")} 
        subtitle={t("tours.subtitle", "Manage public guided custom tours.")}
        action={<button onClick={openCreate} style={s.btnPrimary}><Plus size={15} /> {t("actions.new_tour", "New Tour")}</button>}
      />

      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 150px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("tours.total", "Total Tours")}</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark }}>{tours.length}</span>
        </div>
        <div style={{ flex: "1 1 150px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Unlocked (Bookable)</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: C.green }}>{tours.filter(t => checkIsBookable(t)).length}</span>
        </div>
        <div style={{ flex: "1 1 150px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Locked (On Request)</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: C.red }}>{tours.filter(t => !checkIsBookable(t)).length}</span>
        </div>
        <div style={{ flex: "1 1 150px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.05em", display: "inline-flex", alignItems: "center", gap: 6 }}><Sparkles size={13} /> Featured</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#6D28D9" }}>{tours.filter(t => checkIsFeatured(t)).length}</span>
        </div>
        <div style={{ flex: "1 1 150px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#B45309", textTransform: "uppercase", letterSpacing: "0.05em", display: "inline-flex", alignItems: "center", gap: 6 }}><Star size={13} fill="#F59E0B" color="#F59E0B" /> Recommended</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#D97706" }}>{tours.filter(t => checkIsRecommended(t)).length}</span>
        </div>
        <div style={{ flex: "1 1 150px", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 20px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#1D4ED8", textTransform: "uppercase", letterSpacing: "0.05em", display: "inline-flex", alignItems: "center", gap: 6 }}><Tag size={13} /> New Tours</span>
          <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#2563EB" }}>{tours.filter(t => getNewTagInfo(t).isNew).length}</span>
        </div>
      </div>

      {/* Lock & Feature Filter Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <button
          onClick={() => setLockStatusFilter("all")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "all" ? C.dark : "#fff", color: lockStatusFilter === "all" ? "#fff" : C.mid, height: 34, fontSize: "0.78rem" }}
        >
          All Tours ({tours.length})
        </button>
        <button
          onClick={() => setLockStatusFilter("unlocked")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "unlocked" ? C.green : "#fff", color: lockStatusFilter === "unlocked" ? "#fff" : C.mid, borderColor: lockStatusFilter === "unlocked" ? C.green : C.border, height: 34, fontSize: "0.78rem" }}
        >
          <LockOpen size={14} color={lockStatusFilter === "unlocked" ? "#fff" : C.green} /> Unlocked ({tours.filter(t => checkIsBookable(t)).length})
        </button>
        <button
          onClick={() => setLockStatusFilter("locked")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "locked" ? C.red : "#fff", color: lockStatusFilter === "locked" ? "#fff" : C.mid, borderColor: lockStatusFilter === "locked" ? C.red : C.border, height: 34, fontSize: "0.78rem" }}
        >
          <Lock size={14} color={lockStatusFilter === "locked" ? "#fff" : C.red} /> Locked ({tours.filter(t => !checkIsBookable(t)).length})
        </button>
        <button
          onClick={() => setLockStatusFilter("featured")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "featured" ? "#7C3AED" : "#fff", color: lockStatusFilter === "featured" ? "#fff" : "#6D28D9", borderColor: lockStatusFilter === "featured" ? "#7C3AED" : "#DDD6FE", height: 34, fontSize: "0.78rem", fontWeight: 600 }}
        >
          <Sparkles size={14} /> Featured ({tours.filter(t => checkIsFeatured(t)).length})
        </button>
        <button
          onClick={() => setLockStatusFilter("recommended")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "recommended" ? "#D97706" : "#fff", color: lockStatusFilter === "recommended" ? "#fff" : "#B45309", borderColor: lockStatusFilter === "recommended" ? "#D97706" : "#FDE68A", height: 34, fontSize: "0.78rem", fontWeight: 600 }}
        >
          <Star size={14} /> Recommended ({tours.filter(t => checkIsRecommended(t)).length})
        </button>
        <button
          onClick={() => setLockStatusFilter("new")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "new" ? "#2563EB" : "#fff", color: lockStatusFilter === "new" ? "#fff" : "#1D4ED8", borderColor: lockStatusFilter === "new" ? "#2563EB" : "#BFDBFE", height: 34, fontSize: "0.78rem", fontWeight: 600 }}
        >
          <Tag size={14} /> New Tours ({tours.filter(t => getNewTagInfo(t).isNew).length})
        </button>
        <button
          onClick={() => setLockStatusFilter("inquiries")}
          style={{ ...s.btnSecondary, background: lockStatusFilter === "inquiries" ? C.primary : "#fff", color: lockStatusFilter === "inquiries" ? "#fff" : C.mid, borderColor: lockStatusFilter === "inquiries" ? C.primary : C.border, height: 34, fontSize: "0.78rem" }}
        >
          <Inbox size={14} /> Tour Inquiries & Requests ({inquiries.length})
        </button>
      </div>

      <div style={{ marginBottom: 16, position: "relative", maxWidth: 320 }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
          <Search size={16} />
        </span>
        <input 
          type="text" 
          placeholder={t("actions.search_tours", "Search tours...")} 
          value={searchTerm} 
          onChange={e => setSearchTerm(e.target.value)} 
          style={{ ...s.input, paddingLeft: 36 }}
        />
      </div>

      {lockStatusFilter === "inquiries" ? (
        <BrevoInquiriesPage />
      ) : (
        <div style={s.cardFlat}>
          <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
            <div style={{ flex: 0.8 }}>{t("table.hero", "HERO")}</div>
            <div style={{ flex: 2.3 }}>{t("table.tour_title", "TOUR TITLE")}</div>
            <div style={{ flex: 1.2 }}>{t("table.destination", "DESTINATION")}</div>
            <div style={{ flex: 0.9 }}>{t("table.duration", "DURATION")}</div>
            <div style={{ flex: 1.1 }}>FEATURED</div>
            <div style={{ flex: 1.2 }}>RECOMMENDED</div>
            <div style={{ flex: 1.1 }}>NEW TAG</div>
            <div style={{ flex: 1.1 }}>BOOKING</div>
            <div style={{ flex: 0.8 }}>TAX</div>
            <div style={{ flex: 0.8, textAlign: "right" }}>{t("table.actions", "ACTIONS")}</div>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{t("actions.loading", "Loading tours…")}</div>
          ) : filteredTours.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>
              {searchTerm ? t("tours.no_matches", "No tours match your search.") : t("tours.no_found", "No tours found.")}
            </div>
          ) : filteredTours.map(t => {
            const isBookable = checkIsBookable(t)
            const isRec = checkIsRecommended(t)
            const isFeat = checkIsFeatured(t)
            const newInfo = getNewTagInfo(t)
            const isSpain = (t.destination || "").toLowerCase().includes("spain") || ["barcelona", "madrid", "seville", "valencia", "bilbao"].some(c => (t.destination || "").toLowerCase().includes(c))
            const vatRate = isSpain ? "21% VAT" : "0% (N/A)"
            return (
              <div key={t.id} onClick={() => navigate(`/manage-tour/${t.id}`)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem", cursor: "pointer" }}>
                <div style={{ flex: 0.8 }}>
                  <img src={t.cover_image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=100&auto=format&fit=crop"} alt="" style={{ width: 44, height: 44, borderRadius: 6, objectFit: "cover", border: `1px solid ${C.border}` }} />
                </div>
                <div style={{ flex: 2.3, fontWeight: 600, color: C.dark, paddingRight: 8 }}>{t.title}</div>
                <div style={{ flex: 1.2, color: C.mid }}>{t.destination || "—"}</div>
                <div style={{ flex: 0.9, color: C.dark }}>{t.duration || (t.duration_days && t.duration_days > 1 ? `${t.duration_days} Day${t.duration_days !== 1 ? "s" : ""}` : "4h")}</div>
                
                {/* Featured (Itinerary) Toggle */}
                <div style={{ flex: 1.1 }}>
                  <button
                    type="button"
                    onClick={(e) => handleToggleFeatured(t, e)}
                    title={isFeat ? "Featured: Click to unmark" : "Click to mark as Featured (Itinerary)"}
                    style={{
                      background: isFeat ? "#F5F3FF" : "#F9FAFB",
                      border: `1px solid ${isFeat ? "#8B5CF6" : C.border}`,
                      color: isFeat ? "#6D28D9" : C.muted,
                      borderRadius: 16,
                      padding: "4px 9px",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      transition: "all 0.15s"
                    }}
                  >
                    <Sparkles size={12} color={isFeat ? "#7C3AED" : C.subtle} />
                    {isFeat ? "Featured" : "Standard"}
                  </button>
                </div>

                {/* Recommended Toggle */}
                <div style={{ flex: 1.2 }}>
                  <button
                    type="button"
                    onClick={(e) => handleToggleRecommended(t, e)}
                    title={isRec ? "Recommended: Click to remove" : "Click to set as Recommended"}
                    style={{
                      background: isRec ? "#FEF3C7" : "#F9FAFB",
                      border: `1px solid ${isRec ? "#F59E0B" : C.border}`,
                      color: isRec ? "#B45309" : C.muted,
                      borderRadius: 16,
                      padding: "4px 10px",
                      fontSize: "0.74rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      transition: "all 0.15s"
                    }}
                  >
                    <Star size={13} fill={isRec ? "#F59E0B" : "none"} color={isRec ? "#F59E0B" : C.subtle} />
                    {isRec ? "Rec" : "Normal"}
                  </button>
                </div>

                {/* NEW Tag Cycle Toggle */}
                <div style={{ flex: 1.1 }}>
                  <button
                    type="button"
                    onClick={(e) => handleCycleNewTag(t, e)}
                    title={`NEW Tag (${newInfo.mode}): Click to cycle (Auto -> Always -> Never)`}
                    style={{
                      background: newInfo.isNew ? "#EFF6FF" : "#F9FAFB",
                      border: `1px solid ${newInfo.isNew ? "#3B82F6" : C.border}`,
                      color: newInfo.isNew ? "#1D4ED8" : C.muted,
                      borderRadius: 16,
                      padding: "4px 8px",
                      fontSize: "0.70rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      transition: "all 0.15s"
                    }}
                  >
                    <Tag size={12} color={newInfo.isNew ? "#2563EB" : C.subtle} />
                    {newInfo.isNew
                      ? (newInfo.mode === "always" ? "NEW (Always)" : `NEW (${newInfo.daysLeft ? `${newInfo.daysLeft}d` : "Auto"})`)
                      : (newInfo.mode === "never" ? "Hidden" : "None")}
                  </button>
                </div>

                {/* Online Booking Lock Toggle */}
                <div style={{ flex: 1.1 }}>
                  <button
                    type="button"
                    onClick={(e) => handleToggleLock(t, e)}
                    title="Click to toggle Lock/Unlock status"
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                  >
                    <span style={{ ...s.badge(isBookable ? "green" : "red"), border: `1px solid ${isBookable ? C.green : C.red}`, padding: "4px 8px", fontSize: "0.68rem", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      {isBookable ? <><LockOpen size={11} /> Open</> : <><Lock size={11} /> Lock</>}
                    </span>
                  </button>
                </div>

                <div style={{ flex: 0.8 }}>
                  <span style={s.badge(isSpain ? "blue" : "gray")}>
                    {vatRate}
                  </span>
                </div>
                <div style={{ flex: 0.8, display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  {t.slug && (
                    /* Tour on the public tours site: VITE_TOURS_SITE_URL + /tour/<slug> (#1.5) */
                    <a href={`${getToursOrigin()}/tour/${encodeURIComponent(t.slug)}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} title="Open page on the tours site" aria-label={`Open the page of ${t.title || "this tour"} on the tours site`} data-testid="tour-open-page" style={{ color: C.primary, display: "inline-flex", alignItems: "center", padding: 0 }}><ExternalLink size={15} /></a>
                  )}
                  <button onClick={(e) => openEdit(t, e)} title="Edit Tour" style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontWeight: 600, padding: 0 }}><Edit3 size={15} /></button>
                  <button onClick={(e) => handleDelete(t.id, t.title, e)} title="Delete Tour" style={{ background: "none", border: "none", color: C.red, cursor: "pointer", fontWeight: 600, padding: 0 }}><Trash2 size={15} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editingTourId ? t("actions.edit_tour", "Edit Tour") : t("actions.new_tour", "New Tour")}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnSecondary}>{t("actions.cancel", "Cancel")}</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? t("actions.loading", "Saving…") : t("actions.save", "Save")}</button></>}
      >
        {/* Featured, Recommended & NEW Tag Controls */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div style={{ background: "#F5F3FF", padding: 12, borderRadius: 8, border: "1px solid #DDD6FE" }}>
            <label style={{ ...s.label, color: "#6D28D9", display: "flex", alignItems: "center", gap: 8, margin: 0, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={!!form.is_featured}
                onChange={e => setForm(p => ({ ...p, is_featured: e.target.checked }))}
                style={{ width: 16, height: 16, cursor: "pointer" }}
              />
              <Sparkles size={14} /> Featured Tour
            </label>
            <p style={{ fontSize: "0.72rem", color: "#7C3AED", margin: "6px 0 0 24px" }}>
              Featured Itineraries showcase.
            </p>
          </div>

          <div style={{ background: "#FEF3C7", padding: 12, borderRadius: 8, border: "1px solid #FDE68A" }}>
            <label style={{ ...s.label, color: "#92400E", display: "flex", alignItems: "center", gap: 8, margin: 0, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={!!form.is_recommended}
                onChange={e => setForm(p => ({ ...p, is_recommended: e.target.checked }))}
                style={{ width: 16, height: 16, cursor: "pointer" }}
              />
              <Star size={14} /> Recommended
            </label>
            <p style={{ fontSize: "0.72rem", color: "#B45309", margin: "6px 0 0 24px" }}>
              Recommended Tours row.
            </p>
          </div>

          <div style={{ background: "#EFF6FF", padding: 12, borderRadius: 8, border: "1px solid #BFDBFE" }}>
            <label style={{ ...s.label, color: "#1E40AF", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
              <Tag size={14} /> NEW Tag Mode
            </label>
            <select
              style={{ ...s.select, height: 34, fontSize: "0.78rem" }}
              value={form.new_tag_override || "auto"}
              onChange={e => setForm(p => ({ ...p, new_tag_override: e.target.value }))}
            >
              <option value="auto">Auto (60 days)</option>
              <option value="always">Always Show</option>
              <option value="never">Hide NEW Tag</option>
            </select>
          </div>
        </div>

        {/* Online Booking Status Selection */}
        <div style={{ ...s.fieldWrap, background: "#F9FAFB", padding: 14, borderRadius: 8, border: `1px solid ${C.border}` }}>
          <label style={{ ...s.label, color: C.dark }}>Online Booking Lock Status</label>
          <select
            style={s.select}
            value={form.is_bookable ? "unlocked" : "locked"}
            onChange={e => setForm(p => ({ ...p, is_bookable: e.target.value === "unlocked" }))}
          >
            <option value="unlocked">UNLOCKED — Allow Direct Online Booking</option>
            <option value="locked">LOCKED — Available Upon Request Only (Enquiry Form)</option>
          </select>
          <p style={{ fontSize: "0.72rem", color: C.muted, marginTop: 6, marginBottom: 0 }}>
            When Locked, online checkout is disabled and customers on the public site see "REQUEST QUOTE BY EMAIL".
          </p>
        </div>

        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.tour_title", "Tour Title *")}</label>
          <input type="text" style={s.input} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Modern Architecture of Helsinki" />
        </div>
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.destination", "Destination *")}</label>
          <div style={{ position: "relative" }} ref={destDropdownRef}>
            <input
              type="text"
              style={s.input}
              placeholder="Search and select destination..."
              value={destSearch}
              onFocus={() => setIsOpenDest(true)}
              onChange={e => {
                setDestSearch(e.target.value);
                const match = destinations.find(d => d.name.toLowerCase() === e.target.value.toLowerCase());
                setForm(p => ({ ...p, city: match ? match.name : "" }));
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
                          setForm(p => ({ ...p, city: d.name }));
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
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ ...s.fieldWrap, flex: 1 }}>
            <label style={s.label}>Duration</label>
            <input type="text" style={s.input} value={form.duration || ""} onChange={e => setForm(p => ({ ...p, duration: e.target.value }))} placeholder="e.g. 4h, 6h, 8h" />
          </div>
          <div style={{ ...s.fieldWrap, flex: 1 }}>
            <label style={s.label}>Min group size</label>
            <input type="number" min="1" style={s.input} value={form.min_pax || ""} onChange={e => setForm(p => ({ ...p, min_pax: e.target.value }))} placeholder="1" />
          </div>
          <div style={{ ...s.fieldWrap, flex: 1 }}>
            <label style={s.label}>Max group size</label>
            <input type="number" min="1" style={s.input} value={form.max_pax || ""} onChange={e => setForm(p => ({ ...p, max_pax: e.target.value }))} placeholder="12" />
          </div>
        </div>

        <div style={s.fieldWrap}>
          <label style={{ ...s.label, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={!!form.customizable}
              onChange={e => setForm(p => ({ ...p, customizable: e.target.checked }))}
              style={{ width: 16, height: 16, cursor: "pointer" }}
            />
            Customizable Tour
          </label>
        </div>

        <div style={s.fieldWrap}>
          <label style={s.label}>Languages Available</label>
          <input
            type="text"
            style={s.input}
            value={form.languages || ""}
            onChange={e => setForm(p => ({ ...p, languages: e.target.value }))}
            placeholder="e.g. English, Spanish, French, German"
          />
          <p style={{ fontSize: "0.72rem", color: C.muted, marginTop: 4, marginBottom: 0 }}>
            Languages supported for this tour. Displayed below Duration, Group Size, and Customizable on the tour detail page.
          </p>
        </div>

        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.description", "Description")}</label>
          <RichTextEditor
            value={form.description}
            onChange={val => setForm(p => ({ ...p, description: val }))}
            placeholder="Full tour description..."
          />
        </div>

        {/* Tour Highlights Management */}
        <div style={{ ...s.fieldWrap, background: "#F8FAFC", border: `1px solid ${C.border}`, borderRadius: 8, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <label style={{ ...s.label, color: C.dark, margin: 0, fontSize: "0.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <Sparkles size={15} color="#2563EB" /> {t("tours.tour_highlights", "Tour Highlights")}
              <span style={{ fontSize: "0.72rem", fontWeight: 600, color: C.muted, background: "#fff", border: `1px solid ${C.border}`, padding: "2px 8px", borderRadius: 10 }}>
                {(form.highlights || []).length} {form.highlights?.length === 1 ? "item" : "items"}
              </span>
            </label>
          </div>
          <p style={{ fontSize: "0.74rem", color: C.muted, margin: "0 0 12px 0" }}>
            Add, edit, or delete key architectural landmarks and route highlights shown in the Tour Highlights section of the public website.
          </p>

          {/* Existing Highlights List */}
          {(form.highlights || []).length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
              {form.highlights.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    background: "#ffffff",
                    border: `1px solid ${C.border}`,
                    borderRadius: 6,
                    padding: "6px 10px",
                  }}
                >
                  <span style={{ color: "#FF6B5A", fontWeight: 900, fontSize: "1.2rem", lineHeight: 1, userSelect: "none" }}>·</span>
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleEditHighlight(idx, e.target.value)}
                    placeholder="Landmark name..."
                    style={{
                      flex: 1,
                      border: "none",
                      outline: "none",
                      fontFamily: "inherit",
                      fontSize: "0.84rem",
                      color: C.dark,
                      background: "transparent",
                      padding: "4px 0",
                    }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMoveHighlight(idx, "up")}
                        title="Move up"
                        style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", padding: "3px 4px", display: "flex", alignItems: "center" }}
                      >
                        <ArrowUp size={13} />
                      </button>
                    )}
                    {idx < form.highlights.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleMoveHighlight(idx, "down")}
                        title="Move down"
                        style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", padding: "3px 4px", display: "flex", alignItems: "center" }}
                      >
                        <ArrowDown size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteHighlight(idx)}
                      title="Delete highlight"
                      style={{
                        background: "none",
                        border: "none",
                        color: C.red,
                        cursor: "pointer",
                        padding: "3px",
                        display: "flex",
                        alignItems: "center",
                        borderRadius: 4,
                        marginLeft: 4,
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: "12px 14px", background: "#ffffff", border: `1px dashed ${C.border}`, borderRadius: 6, color: C.subtle, fontSize: "0.8rem", textAlign: "center", marginBottom: 12 }}>
              No highlights configured yet. Add landmarks below to display them on the tour page.
            </div>
          )}

          {/* Add Highlight Input Row */}
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              value={newHighlightInput}
              onChange={(e) => setNewHighlightInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddHighlight();
                }
              }}
              placeholder="e.g. Sagrada Família, Eiffel Tower, Le Monolithe..."
              style={{ ...s.input, flex: 1, height: 36, fontSize: "0.84rem" }}
            />
            <button
              type="button"
              onClick={handleAddHighlight}
              style={{ ...s.btnPrimary, height: 36, whiteSpace: "nowrap", padding: "0 14px", fontSize: "0.82rem" }}
            >
              + Add Highlight
            </button>
          </div>
        </div>
        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.hero_image", "Hero Image *")}</label>
          <p style={{ fontSize: "0.75rem", color: C.muted, margin: "0 0 10px" }}>
            Provide a hero image using either option below.
          </p>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
              Option A: Enter Image URL
            </label>
            <input
              type="text"
              style={s.input}
              value={form.cover_image}
              onChange={e => setForm(p => ({ ...p, cover_image: e.target.value }))}
              placeholder="e.g. https://images.unsplash.com/photo-..."
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
              Option B: Upload Photo from Device
            </label>
            <input
              type="file"
              ref={fileRef}
              onChange={handleHeroUpload}
              accept="image/*"
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingHero}
              style={s.btnSecondary}
            >
              <Upload size={14} /> {uploadingHero ? t("actions.loading", "Uploading...") : t("actions.upload", "Upload Photo")}
            </button>
          </div>

          {form.cover_image && (
            <div style={{ marginTop: 10 }}>
              <label style={{ fontSize: "0.75rem", fontWeight: 600, color: C.subtle, display: "block", marginBottom: 6 }}>
                Hero Image Preview:
              </label>
              <img
                src={form.cover_image}
                alt="Hero Preview"
                style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 8, border: `1px solid ${C.border}` }}
                onError={(e) => { e.target.src = "https://placehold.co/600x200?text=Invalid+Image+URL" }}
              />
            </div>
          )}
        </div>

        <div style={s.fieldWrap}>
          <label style={s.label}>{t("form.gallery_images", "Gallery Images (optional)")}</label>
          <p style={{ fontSize: "0.75rem", color: C.muted, margin: "0 0 10px" }}>
            Upload multiple photos from device OR enter Image URLs with the + button.
          </p>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
              Option A: Add Gallery Image URL
            </label>
            <div style={{ display: "flex", gap: 10 }}>
              <input
                type="text"
                value={galleryUrlInput}
                onChange={e => setGalleryUrlInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAddGalleryUrl(); } }}
                style={{ ...s.input, flex: 1 }}
                placeholder="e.g. https://images.unsplash.com/photo-..."
              />
              <button
                type="button"
                onClick={handleAddGalleryUrl}
                style={s.btnPrimary}
              >
                + Add URL
              </button>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
              Option B: Upload Photos from Device
            </label>
            <input
              type="file"
              ref={galleryFileRef}
              onChange={handleGalleryUpload}
              accept="image/*"
              multiple
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => galleryFileRef.current?.click()}
              disabled={uploadingGallery}
              style={s.btnSecondary}
            >
              <Upload size={14} /> {uploadingGallery ? "Uploading..." : "Upload Photos"}
            </button>
          </div>

          {form.gallery && form.gallery.length > 0 && (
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
                      style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 6, display: "block", border: `1px solid ${C.border}` }}
                      onError={(e) => { e.target.src = "https://placehold.co/150x150?text=Image" }}
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(i)}
                      style={{ position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: "50%", background: C.red, color: "#fff", border: "none", fontSize: "0.7rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}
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
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  MAIN COMPONENT
// ════════════════════════════════════════
export default function CataloguePage() {
  const navigate = useNavigate()
  const { tab } = useParams()
  const { t } = useLanguage()

  // "/catalogue/destinitions" (old misspelt URL) still opens Destinations for
  // existing bookmarks; an unknown tab falls back to it instead of an empty panel.
  const activeTab = ["trips", "tours"].includes(tab) ? tab : "destinations"
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (!tab) {
      navigate("/catalogue/destinations", { replace: true })
    }
  }, [tab, navigate])

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const renderContent = () => {
    switch (activeTab) {
      case "destinations": return <DestinationsTab showToast={showToast} />
      case "trips": return <TripsTab showToast={showToast} />
      case "tours": return <ToursTab showToast={showToast} />
      default: return null
    }
  }

  return (
    <DashboardShell>
      <div style={{ padding: "24px 32px", overflowY: "auto", flex: 1, minHeight: 0 }}>
        <Toast {...toast} onClose={() => setToast(null)} />
        
        <div style={s.container}>
          {/* Left Sidebar Menu */}
          <aside style={s.sidebar}>
            <button 
              onClick={() => navigate("/catalogue/destinations")} 
              style={s.sidebarBtn(activeTab === "destinations")}
            >
              <MapPin size={16} /> {t("nav.destinations", "Destinations")}
            </button>
            <button 
              onClick={() => navigate("/catalogue/trips")} 
              style={s.sidebarBtn(activeTab === "trips")}
            >
              <Globe size={16} /> {t("nav.trips", "Trips")}
            </button>
            <button 
              onClick={() => navigate("/catalogue/tours")} 
              style={s.sidebarBtn(activeTab === "tours")}
            >
              <Clock size={16} /> {t("nav.tours", "Tours")}
            </button>
          </aside>

          {/* Right Main Content */}
          <main style={s.contentArea}>
            {renderContent()}
          </main>
        </div>
      </div>
    </DashboardShell>
  )
}
