import { useState, useRef, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import { DashboardShell } from "../components/DashboardShell"

/* ─── SVG icon helpers (replacing lucide-react) ──────────────────────────── */

function IconGlobe({ size = 24, color = "currentColor", strokeWidth = 1.3 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <path d="M2 12h20M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/>
    </svg>
  )
}

function IconPlane({ size = 24, color = "currentColor", strokeWidth = 1.5 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"/>
    </svg>
  )
}

function IconMap({ size = 24, color = "currentColor", strokeWidth = 1.5 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3V7z"/><path d="M9 4v13M15 7v13"/>
    </svg>
  )
}

function IconRoute({ size = 24, color = "currentColor", strokeWidth = 1.5 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 17V9a2 2 0 012-2h8"/>
    </svg>
  )
}

function IconAlertTriangle({ size = 16, color = "#F58220" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  )
}

function IconSearch({ size = 16, color = "#9CA3AF" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
    </svg>
  )
}

function IconChevronDown({ size = 16, color = "#6B7280" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline-block" }}>
      <path d="M6 9l6 6 6-6"/>
    </svg>
  )
}

function IconX({ size = 20, color = "#6B7280" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  )
}

function IconPlus({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14"/>
    </svg>
  )
}

function IconTag({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><circle cx="7" cy="7" r="1"/>
    </svg>
  )
}

function IconSettings({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
  )
}

function IconTrash({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
    </svg>
  )
}

function IconEdit({ size = 16, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
    </svg>
  )
}

/* ─── Constants ──────────────────────────────────────────────────────────── */

const CATEGORIES = [
  { id: "upcoming",    label: "Upcoming Trips" },
  { id: "past",        label: "Past Trips" },
  { id: "draft",       label: "Draft Trips", count: 2 },
  { id: "deactivated", label: "Deactivated Trips" },
  { id: "archived",    label: "Archived Trips" },
]

const CATEGORY_LABELS = {
  upcoming: "Upcoming Trips",
  past: "Past Trips",
  draft: "Draft Trips",
  deactivated: "Deactivated Trips",
  archived: "Archived Trips",
}

const EMPTY_MESSAGES = {
  past: "You don't have any past trips",
  deactivated: "You don't have any deactivated trips",
  archived: "You don't have any archived trips",
  draft: "You don't have any draft trips",
}

const SORT_OPTIONS = [
  "Date Created: Latest",
  "Date Created: Earliest",
  "Departure Date: Earliest",
  "Departure Date: Latest",
  "Trip Name: A to Z",
  "Trip Name: Z to A",
]


/* ─── Verification banner ────────────────────────────────────────────────── */

function VerificationBanner() {
  function handleVerification() {
    alert("Verification Process Started — Check your email for the verification link.")
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 12, background: "#EEF6FB", border: "1px solid #D4EAF7", borderRadius: 12, padding: "14px 20px", marginBottom: 24 }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <div style={{ width: 24, height: 24, borderRadius: "50%", background: "rgba(245,130,32,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
          <IconAlertTriangle size={14} color="#F58220" />
        </div>
        <p style={{ margin: 0, fontSize: "0.82rem", color: "#1F2937", fontFamily: "inherit", lineHeight: 1.5 }}>
          <strong>Your account is not verified.</strong> Your trip pages will not be visible until verification is completed.
        </p>
      </div>
      <button onClick={handleVerification} style={{ whiteSpace: "nowrap", height: 40, padding: "0 16px", borderRadius: 8, background: "#fff", border: "1.5px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, color: "#1F2937", cursor: "pointer", flexShrink: 0 }}>
        Start your verification
      </button>
    </motion.div>
  )
}

/* ─── Search / filter bar ────────────────────────────────────────────────── */

function SearchFilterBar({ showDateSort = true, showViewToggle = true, view = "list", setView = () => {} }) {
  const [filterOpen, setFilterOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const filterRef = useRef(null)
  const sortRef = useRef(null)
  const [activeFilters, setActiveFilters] = useState({ Owner: false, Availability: false, "Departure Date": false, "Trip Status": false })
  const activeCount = Object.values(activeFilters).filter(Boolean).length
  const [activeSort, setActiveSort] = useState(SORT_OPTIONS[0])

  useEffect(() => {
    function onOutside(e) {
      if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false)
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false)
    }
    document.addEventListener("mousedown", onOutside)
    return () => document.removeEventListener("mousedown", onOutside)
  }, [])

  const toggleFilter = (f) => setActiveFilters(prev => ({ ...prev, [f]: !prev[f] }))

  return (
    <div style={{ marginTop: 24, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
      {/* Search */}
      <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
        <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }}>
          <IconSearch size={16} color="#9CA3AF" />
        </span>
        <input
          type="text"
          placeholder="Search for participants and trips"
          style={{ width: "100%", height: 44, paddingLeft: 38, paddingRight: 14, borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#111", outline: "none", boxSizing: "border-box" }}
        />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        {/* Filters popover */}
        <div style={{ position: "relative" }} ref={filterRef}>
          <button
            onClick={() => { setFilterOpen(v => !v); setSortOpen(false) }}
            style={{ height: 44, padding: "0 16px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#1F2937", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8, minWidth: 140 }}
          >
            Filters
            {activeCount > 0 && (
              <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", fontSize: "0.65rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>
                {activeCount}
              </span>
            )}
          </button>
          <AnimatePresence>
            {filterOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                style={{ position: "absolute", left: 0, top: 50, zIndex: 50, width: 300, background: "#F9FAFB", border: "1.5px solid #E5E7EB", borderRadius: 12, boxShadow: "0 4px 24px rgba(0,0,0,0.1)", padding: 16 }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                  <span style={{ fontFamily: "inherit", fontWeight: 600, fontSize: "0.82rem", color: "#374151" }}>Filters</span>
                  <button onClick={() => setActiveFilters({ Owner: false, Availability: false, "Departure Date": false, "Trip Status": false })} style={{ fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 500, color: "#4B5563", padding: "4px 8px", background: "#fff", border: "1px solid #D1D5DB", borderRadius: 4, cursor: "pointer" }}>
                    Clear All
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                  {[
                    { key: "Owner", options: null },
                    { key: "Availability", options: ["No Booking","Partially Booked","Sold Out"] },
                    { key: "Departure Date", options: "date" },
                    { key: "Trip Status", options: ["One-time","Recurring"] },
                  ].map(({ key, options }) => (
                    <div key={key}>
                      <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "6px 0" }}>
                        <div style={{ position: "relative", width: 16, height: 16, border: "1.5px solid #D1D5DB", borderRadius: 3, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <input type="checkbox" checked={activeFilters[key]} onChange={() => toggleFilter(key)} style={{ opacity: 0, position: "absolute", inset: 0, cursor: "pointer" }} />
                          {activeFilters[key] && <div style={{ width: 8, height: 8, background: "#0EA5B7", borderRadius: 2 }} />}
                        </div>
                        <span style={{ fontSize: "0.82rem", color: "#4B5563", fontFamily: "inherit" }}>{key}</span>
                      </label>
                      {activeFilters[key] && options === null && (
                        <div style={{ paddingLeft: 26, marginBottom: 8 }}>
                          <select style={{ width: "100%", height: 36, border: "1.5px solid #E5E7EB", borderRadius: 4, fontSize: "0.82rem", padding: "0 8px", fontFamily: "inherit", outline: "none" }}><option>Me</option></select>
                        </div>
                      )}
                      {activeFilters[key] && Array.isArray(options) && (
                        <div style={{ paddingLeft: 26, marginBottom: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                          {options.map(opt => (
                            <label key={opt} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                              <input type="checkbox" style={{ accentColor: "#0EA5B7" }} />
                              <span style={{ fontSize: "0.72rem", color: "#6B7280", fontFamily: "inherit" }}>{opt}</span>
                            </label>
                          ))}
                        </div>
                      )}
                      {activeFilters[key] && options === "date" && (
                        <div style={{ paddingLeft: 26, marginBottom: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                          <select style={{ width: "100%", height: 36, border: "1.5px solid #E5E7EB", borderRadius: 4, fontSize: "0.82rem", padding: "0 8px", fontFamily: "inherit", outline: "none" }}><option>Is Between</option></select>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <input type="date" style={{ flex: 1, height: 36, border: "1.5px solid #E5E7EB", borderRadius: 4, fontSize: "0.72rem", padding: "0 6px", fontFamily: "inherit", outline: "none" }} />
                            <span style={{ color: "#9CA3AF" }}>→</span>
                            <input type="date" style={{ flex: 1, height: 36, border: "1.5px solid #E5E7EB", borderRadius: 4, fontSize: "0.72rem", padding: "0 6px", fontFamily: "inherit", outline: "none" }} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <button onClick={() => setFilterOpen(false)} style={{ marginTop: 16, width: "100%", background: "#34C759", color: "#fff", fontFamily: "inherit", fontWeight: 500, padding: "10px 0", borderRadius: 8, fontSize: "0.82rem", border: "none", cursor: "pointer" }}>
                  Apply
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sort */}
        {showDateSort && (
          <div style={{ position: "relative" }} ref={sortRef}>
            <button
              onClick={() => { setSortOpen(v => !v); setFilterOpen(false) }}
              style={{ height: 44, padding: "0 16px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#1F2937", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8, whiteSpace: "nowrap", minWidth: 210 }}
            >
              <span style={{ flex: 1, textAlign: "left" }}>{activeSort}</span>
              <span style={{ transition: "transform 0.2s", transform: sortOpen ? "rotate(180deg)" : "rotate(0deg)", display: "inline-flex" }}>
                <IconChevronDown size={16} color="#6B7280" />
              </span>
            </button>
            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  style={{ position: "absolute", right: 0, top: 50, zIndex: 50, width: "100%", minWidth: 210, background: "#fff", border: "1.5px solid #E5E7EB", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", overflow: "hidden" }}
                >
                  {SORT_OPTIONS.map(opt => (
                    <button key={opt} onClick={() => { setActiveSort(opt); setSortOpen(false) }} style={{ width: "100%", padding: "10px 16px", fontFamily: "inherit", fontSize: "0.82rem", textAlign: "left", border: "none", cursor: "pointer", background: opt === activeSort ? "#1A73E8" : "#fff", color: opt === activeSort ? "#fff" : "#374151" }}>
                      {opt}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* View toggle */}
        {showViewToggle && (
          <div style={{ display: "inline-flex", border: "1.5px solid #E5E7EB", borderRadius: 8, overflow: "hidden", height: 44, marginLeft: "auto" }}>
            <button onClick={() => setView("list")} style={{ padding: "0 16px", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", background: view === "list" ? "#0EA5B7" : "#fff", color: view === "list" ? "#fff" : "#4B5563", display: "flex", alignItems: "center", gap: 6 }}>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>
              List
            </button>
            <button onClick={() => setView("calendar")} style={{ padding: "0 16px", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", borderLeft: "1.5px solid #E5E7EB", cursor: "pointer", background: view === "calendar" ? "#0EA5B7" : "#fff", color: view === "calendar" ? "#fff" : "#4B5563", display: "flex", alignItems: "center", gap: 6 }}>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              Calendar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Empty trips panel ──────────────────────────────────────────────────── */

function EmptyTripsPanel({ category }) {
  return (
    <div style={{ marginTop: 24, borderRadius: 16, border: "1.5px solid #E5E7EB", background: "#F8F9FB", minHeight: 260, padding: 40, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <p style={{ fontFamily: "inherit", fontWeight: 600, fontSize: "1rem", color: "#374151", margin: "0 0 4px" }}>No trips found</p>
      <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#9CA3AF", margin: 0 }}>{EMPTY_MESSAGES[category]}</p>
    </div>
  )
}

/* ─── Tag manager ────────────────────────────────────────────────────────── */

function TagManager() {
  const [tags, setTags] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [editingTag, setEditingTag] = useState(null)
  const [editValue, setEditValue] = useState("")
  const searchRef = useRef(null)
  const editRef = useRef(null)

  useEffect(() => {
    if (modalOpen) setTimeout(() => searchRef.current?.focus(), 80)
  }, [modalOpen])

  useEffect(() => {
    if (editingTag !== null) editRef.current?.focus()
  }, [editingTag])

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") { setModalOpen(false); setSearch(""); setEditingTag(null) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function addTag(raw) {
    const trimmed = raw.trim()
    if (trimmed && !tags.includes(trimmed)) setTags(prev => [...prev, trimmed])
    setSearch("")
  }

  function removeTag(tag) {
    setTags(prev => prev.filter(t => t !== tag))
    if (editingTag === tag) setEditingTag(null)
  }

  function startEdit(tag) { setEditingTag(tag); setEditValue(tag) }

  function commitEdit() {
    if (!editingTag) return
    const trimmed = editValue.trim()
    if (trimmed && trimmed !== editingTag && !tags.includes(trimmed)) {
      setTags(prev => prev.map(t => t === editingTag ? trimmed : t))
    }
    setEditingTag(null)
  }

  const filtered = tags.filter(t => t.toLowerCase().includes(search.toLowerCase()))
  const canCreate = search.trim() !== "" && !tags.some(t => t.toLowerCase() === search.trim().toLowerCase())

  return (
    <div style={{ marginTop: 32, paddingTop: 24, borderTop: "1px solid #E5E7EB" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: "0.6rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.12em", color: "#6B7280", fontFamily: "inherit" }}>Filter by tags</span>
        <button onClick={() => setTags([])} style={{ padding: 4, background: "none", border: "none", cursor: "pointer", borderRadius: 4 }} title="Clear all tags">
          <IconSettings size={16} color="#9CA3AF" />
        </button>
      </div>

      {tags.length > 0 && (
        <ul style={{ listStyle: "none", margin: "0 0 12px", padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {tags.map(tag => (
            <motion.li key={tag} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} transition={{ duration: 0.15 }} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 4px" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: "#374151", fontFamily: "inherit" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#9CA3AF", flexShrink: 0 }} />
                {tag}
              </span>
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#0EA5B7" strokeWidth={2.5}>
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </motion.li>
          ))}
        </ul>
      )}

      <button onClick={() => setModalOpen(true)} style={{ width: "100%", display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 999, border: "1.5px solid #D1D5DB", background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#4B5563", cursor: "pointer" }}>
        <IconTag size={16} color="#4B5563" />
        Add tags
      </button>

      <AnimatePresence>
        {modalOpen && (
          <>
            <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)", backdropFilter: "blur(2px)", zIndex: 100 }} onClick={() => { setModalOpen(false); setSearch(""); setEditingTag(null) }} />
            <motion.div key="dialog" initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 20 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} style={{ position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", zIndex: 101, width: "100%", maxWidth: 448, background: "#fff", borderRadius: 16, boxShadow: "0 8px 40px rgba(0,0,0,0.15)", overflow: "hidden" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px 16px", borderBottom: "1px solid #E5E7EB" }}>
                <h2 style={{ fontFamily: "inherit", fontWeight: 600, fontSize: "1rem", color: "#111827", margin: 0 }}>Manage Tags</h2>
                <button onClick={() => { setModalOpen(false); setSearch(""); setEditingTag(null) }} style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", background: "none", border: "none", cursor: "pointer" }}>
                  <IconX size={20} color="#6B7280" />
                </button>
              </div>

              <div style={{ padding: "16px 24px 8px" }}>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>
                    <IconSearch size={16} color="#9CA3AF" />
                  </span>
                  <input
                    ref={searchRef}
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && canCreate) addTag(search) }}
                    placeholder="Search or create new tag"
                    style={{ width: "100%", height: 44, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", outline: "none", boxSizing: "border-box" }}
                  />
                </div>
                {canCreate && (
                  <motion.button initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} onClick={() => addTag(search)} style={{ marginTop: 8, width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 8, border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "0.82rem", color: "#0EA5B7", textAlign: "left" }}>
                    <IconPlus size={16} color="#0EA5B7" />
                    Create tag "<strong>{search.trim()}</strong>"
                  </motion.button>
                )}
              </div>

              <div style={{ padding: "0 24px 20px", maxHeight: 256, overflowY: "auto" }}>
                {filtered.length === 0 && !canCreate && (
                  <p style={{ padding: "24px 0", textAlign: "center", fontSize: "0.82rem", color: "#9CA3AF", fontFamily: "inherit" }}>
                    {tags.length === 0 ? "No tags yet — type above to create one." : "No tags match your search."}
                  </p>
                )}
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  <AnimatePresence>
                    {filtered.map(tag => (
                      <motion.li
                        key={tag}
                        initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8 }}
                        onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#9CA3AF", flexShrink: 0 }} />
                        {editingTag === tag ? (
                          <input
                            ref={editRef}
                            value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            onKeyDown={e => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setEditingTag(null) }}
                            onBlur={commitEdit}
                            style={{ flex: 1, fontSize: "0.82rem", borderBottom: "1.5px solid #0EA5B7", border: "none", borderBottom: "1.5px solid #0EA5B7", outline: "none", background: "transparent", fontFamily: "inherit", paddingBottom: 2 }}
                          />
                        ) : (
                          <span style={{ flex: 1, fontSize: "0.82rem", color: "#374151", fontFamily: "inherit" }}>{tag}</span>
                        )}
                        <div style={{ display: "flex", gap: 4 }}>
                          <button onClick={() => removeTag(tag)} style={{ padding: 6, borderRadius: 4, background: "none", border: "none", cursor: "pointer" }} title="Delete">
                            <IconTrash size={14} color="#9CA3AF" />
                          </button>
                          <button onClick={() => startEdit(tag)} style={{ padding: 6, borderRadius: 4, background: "none", border: "none", cursor: "pointer" }} title="Rename">
                            <IconEdit size={14} color="#9CA3AF" />
                          </button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ─── Content panels ─────────────────────────────────────────────────────── */

function UpcomingPanel() {
  const navigate = useNavigate()
  const [view, setView] = useState("list")

  return (
    <>
      <VerificationBanner />
      <SearchFilterBar view={view} setView={setView} showViewToggle />
      <div style={{ marginTop: 24, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "clamp(1.4rem, 2.5vw, 1.875rem)", fontWeight: 600, color: "#111827", margin: 0, letterSpacing: "-0.01em" }}>
          Upcoming Trips
        </h1>
      </div>
      <div style={{ marginTop: 24, borderRadius: 16, border: "1.5px solid #E5E7EB", background: "#F8F9FB", minHeight: 500, padding: 48, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <div style={{ position: "relative", width: 160, height: 160, marginBottom: 24 }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "linear-gradient(135deg, rgba(14,165,183,0.1), rgba(245,130,32,0.1))", filter: "blur(24px)" }} />
          <div style={{ position: "relative", width: "100%", height: "100%", display: "grid", placeItems: "center" }}>
            <IconGlobe size={112} color="#0EA5B7" strokeWidth={1.3} />
            <span style={{ position: "absolute", top: -8, right: -8, transform: "rotate(12deg)" }}>
              <IconPlane size={48} color="#F58220" strokeWidth={1.5} />
            </span>
            <span style={{ position: "absolute", bottom: -4, left: -12 }}>
              <IconMap size={44} color="#22D3EE" strokeWidth={1.5} />
            </span>
            <span style={{ position: "absolute", bottom: 8, right: 4 }}>
              <IconRoute size={40} color="#16A34A" strokeWidth={1.5} />
            </span>
          </div>
        </div>
        <h2 style={{ fontFamily: "inherit", fontWeight: 700, fontSize: "clamp(1.4rem, 2.5vw, 1.875rem)", color: "#111827", margin: "0 0 12px", letterSpacing: "-0.01em" }}>
          Welcome to artchitectours!
        </h2>
        <p style={{ fontFamily: "inherit", fontSize: "0.9rem", color: "#6B7280", margin: "0 0 32px", maxWidth: 400 }}>
          Start creating unforgettable experiences for your customers today.
        </p>
        <button onClick={() => navigate("/trips")} style={{ height: 48, padding: "0 28px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 700, letterSpacing: "0.04em", border: "none", cursor: "pointer", boxShadow: "0 1px 6px rgba(0,0,0,0.12)" }}>
          Create Your Trip
        </button>
      </div>
    </>
  )
}

function DraftPanel() {
  const [view, setView] = useState("list")
  return (
    <>
      <VerificationBanner />
      <SearchFilterBar view={view} setView={setView} showViewToggle />
      <h1 style={{ marginTop: 24, fontFamily: "inherit", fontSize: "clamp(1.4rem, 2.5vw, 1.875rem)", fontWeight: 600, color: "#111827", letterSpacing: "-0.01em" }}>Draft Trips</h1>
      <EmptyTripsPanel category="draft" />
    </>
  )
}

function EmptyPanel({ category }) {
  const [view, setView] = useState("list")
  return (
    <>
      <VerificationBanner />
      <SearchFilterBar showDateSort={category !== "deactivated"} view={view} setView={setView} showViewToggle />
      <h1 style={{ marginTop: 24, fontFamily: "inherit", fontSize: "clamp(1.4rem, 2.5vw, 1.875rem)", fontWeight: 600, color: "#111827", letterSpacing: "-0.01em" }}>
        {CATEGORY_LABELS[category]}
      </h1>
      <EmptyTripsPanel category={category} />
    </>
  )
}

/* ─── Main dashboard page ────────────────────────────────────────────────── */

export default function DashboardPage() {
  const [activeCategory, setActiveCategory] = useState("upcoming")

  function renderPanel() {
    switch (activeCategory) {
      case "upcoming":    return <UpcomingPanel />
      case "draft":       return <DraftPanel />
      case "past":        return <EmptyPanel category="past" />
      case "deactivated": return <EmptyPanel category="deactivated" />
      case "archived":    return <EmptyPanel category="archived" />
      default:            return null
    }
  }

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 240, flexShrink: 0, background: "#fff", borderRight: "2px solid #d0d0d0", minHeight: "calc(100vh - 160px)", padding: 20 }}>
        <p style={{ fontSize: "0.6rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.14em", color: "#2346C8", paddingBottom: 10, borderBottom: "2px solid #2346C8", marginBottom: 12, fontFamily: "inherit" }}>
          TRIP CATEGORIES
        </p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button
                  onClick={() => setActiveCategory(cat.id)}
                  style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 10px", fontFamily: "inherit", fontSize: "0.65rem", fontWeight: active ? 700 : 600, letterSpacing: "0.06em", textTransform: "uppercase", color: active ? "#2346C8" : "#555", background: active ? "#f0f2fa" : "transparent", border: "none", borderLeft: active ? "3px solid #2346C8" : "3px solid transparent", cursor: "pointer", textAlign: "left" }}
                >
                  <span>
                    {cat.label}
                    {cat.count !== undefined && (
                      <span style={{ marginLeft: 4, color: active ? "#2346C8" : "#9CA3AF" }}>({cat.count})</span>
                    )}
                  </span>
                  {active && <span style={{ fontSize: "1rem", color: "#2346C8" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <TagManager />
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px" }}>
        <AnimatePresence mode="wait">
          <motion.div key={activeCategory} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: "easeInOut" }}>
            {renderPanel()}
          </motion.div>
        </AnimatePresence>
      </main>
    </DashboardShell>
  )
}
