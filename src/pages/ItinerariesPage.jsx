import { useState, useRef, useEffect, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence, motion } from "framer-motion"
import ItineraryEditor, { getDefaultSections, LocationSearchInput, AirportAutocompleteInput } from "../components/ItineraryEditor"
import DateInput from "../components/DateInput"
import MediaPicker, { uploadImageFile, useUploadLimits } from "../components/MediaPicker"
import { formatDate, formatDateRange as formatDmyRange } from "../utils/dates"
import { TRANSPORT_MODES, getTransportMode, normalizeExternalUrl, normalizeInlineLinks } from "../features/itineraries/itineraryUtils"
import { Pencil, Eye, MoreVertical, ChevronDown, X, Copy, Check, Trash2, ArrowUp, ArrowDown, Plus, CornerDownLeft, Undo, Redo, Image, Link, List, Bed, Camera, Utensils, Car, Plane, Info, FileText, Megaphone, MousePointer, Eraser, BookOpen, Briefcase, Archive,
  Calendar, Clock, MapPin, BedDouble, LogIn, LogOut, Phone, Hourglass, Map as MapIcon, ExternalLink, EyeOff, ListOrdered, Smile, Upload, Search, Library } from "lucide-react"
import { ItineraryIcon } from "../features/itineraries/itineraryIcons"

// Small icon sitting inline before a line of text.
const INLINE_ICON = { verticalAlign: "-2px", marginRight: 4, flexShrink: 0 }
import { itineraryDocsApi, libraryBlocksApi, authApi, paymentsApi } from "../lib/api"
import { useLanguage } from "../i18n"
import CRMPage from "./CRMPage"

const STATUSES = ["Draft", "Shared", "Confirmed"]

function formatUpdated(isoStr) {
  if (!isoStr) return ""
  const d = new Date(isoStr)
  const today = new Date()
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
  if (isToday) return `Today, ${hhmm}`
  // DD/MM/YYYY (client 2.4)
  return `${formatDate(d)}, ${hhmm}`
}

// "DD/MM/YYYY – DD/MM/YYYY" without UTC off-by-one (client 2.4)
function formatDateRange(startIso, endIso) {
  if (!startIso) return null
  return formatDmyRange(startIso, endIso) || null
}

function getBlockImage(block) {
  try {
    if (block?.content) {
      const parsed = typeof block.content === "string" ? JSON.parse(block.content) : block.content
      if (parsed && typeof parsed === "object") {
        if (parsed.image) return parsed.image
        if (Array.isArray(parsed.items) && parsed.items[0]?.images?.[0]) return parsed.items[0].images[0]
      }
    }
  } catch {}
  const type = block?.block_type || "custom"
  const images = {
    accommodation: "/csr/sustainable-travel-5.jpg",
    activity: "/csr/sustainable-travel-3.jpg",
    meal: "/travel-services.jpg",
    transport: "/contact/client-1.jpg",
    flight: "/heroes/hero-booking.jpg",
    information: "/rotterdam-cube-houses.jpg",
    text: "/rotterdam-cube-houses.jpg",
    highlight: "/csr/sustainable-travel-5.jpg",
    image: "/csr/sustainable-travel-3.jpg",
    bookingButton: "/heroes/hero-booking.jpg",
    custom: "/rotterdam-cube-houses.jpg"
  }
  return images[type] || images.custom
}

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 16px", fontFamily: "inherit", fontSize: "0.85rem",
    fontWeight: active ? 600 : 500, color: active ? "#2563EB" : "#4B5563",
    background: "transparent", border: "none", cursor: "pointer", textAlign: "left", transition: "all 0.15s",
  }),
  iconBtn: {
    width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent",
    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
    color: "#6B7280", transition: "background 0.2s",
  },
}

function StatusDropdown({ currentStatus, onStatusChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false) }
    document.addEventListener("mousedown", fn)
    return () => document.removeEventListener("mousedown", fn)
  }, [])

  let bg = "#E0F2FE", color = "#2563EB"
  if (currentStatus === "Shared")    { bg = "#FFF7ED"; color = "#F97316" }
  if (currentStatus === "Confirmed") { bg = "#DCFCE7"; color = "#22C55E" }

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px",
          borderRadius: 6, background: bg, color, border: "none", cursor: "pointer",
          fontSize: "0.8rem", fontWeight: 500, fontFamily: "inherit", width: 110, justifyContent: "space-between",
        }}
      >
        {currentStatus}
        <ChevronDown size={14} style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "absolute", top: "100%", left: 0, marginTop: 4, zIndex: 50,
              background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8,
              boxShadow: "0 4px 20px rgba(0,0,0,0.1)", width: 140, overflow: "hidden", padding: "4px 0",
            }}
          >
            {STATUSES.map(st => (
              <button
                key={st}
                onClick={() => { onStatusChange(st); setIsOpen(false) }}
                style={{
                  width: "100%", padding: "8px 16px", border: "none",
                  background: st === currentStatus ? "#E0F2FE" : "#fff",
                  color: st === currentStatus ? "#2563EB" : "#4B5563",
                  cursor: "pointer", textAlign: "left", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 500,
                }}
                onMouseEnter={e => { if (st !== currentStatus) e.currentTarget.style.background = "#F9FAFB" }}
                onMouseLeave={e => { if (st !== currentStatus) e.currentTarget.style.background = "#fff" }}
              >
                {st}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ThreeDotsMenu({ options, onOpenChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (onOpenChange) onOpenChange(open)
  }, [open, onOpenChange])

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener("mousedown", fn)
    return () => document.removeEventListener("mousedown", fn)
  }, [])

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: 32, height: 32, borderRadius: "50%",
          border: open ? "1px solid #E5E7EB" : "none",
          background: open ? "#fff" : "transparent",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          color: "#6B7280", transition: "background 0.2s",
        }}
        onMouseEnter={e => { if (!open) e.currentTarget.style.background = "#F3F4F6" }}
        onMouseLeave={e => { if (!open) e.currentTarget.style.background = "transparent" }}
      >
        <MoreVertical size={18} strokeWidth={2} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "absolute", right: 0, top: "100%", marginTop: 8, zIndex: 200,
              background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8,
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)", minWidth: 160, padding: "4px 0",
            }}
          >
            <div style={{
              position: "absolute", top: -5, right: 10, width: 10, height: 10,
              background: "#fff", borderTop: "1px solid #E5E7EB", borderLeft: "1px solid #E5E7EB",
              transform: "rotate(45deg)",
            }} />
            {options.map((opt, i) => (
              <button
                key={opt.label}
                onClick={() => { opt.onClick(); setOpen(false) }}
                style={{
                  display: "block", width: "100%", padding: "10px 16px", border: "none", background: "none",
                  cursor: "pointer", textAlign: "left", fontFamily: "inherit", fontSize: "0.8rem",
                  fontWeight: 500, color: opt.danger ? "#EF4444" : "#4B5563",
                  borderBottom: i < options.length - 1 ? "1px solid #F3F4F6" : "none",
                  position: "relative", zIndex: 2,
                }}
                onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                onMouseLeave={e => e.currentTarget.style.background = "none"}
              >
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function OwnerAvatar({ initial }) {
  return (
    <div style={{
      width: 28, height: 28, borderRadius: "50%", background: "#2563EB", color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: "0.75rem", fontWeight: 700, fontFamily: "inherit",
    }}>
      {initial || "?"}
    </div>
  )
}

function ItineraryListRow({ row, isLast, onStatusChange, onDuplicate, onArchive, onDelete, onEdit, onView, onRecordPayment, onRowClick }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const dateRange = formatDateRange(row.start_date, row.end_date)
  const dateLabel = dateRange || formatUpdated(row.created_at)
  const hasRange = !!row.start_date

  const showActions = hovered || menuOpen

  return (
    <motion.tr
      onClick={() => onRowClick && onRowClick(row)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        borderBottom: isLast ? "none" : "1px solid #E5E7EB",
        transition: "all 0.2s ease", position: "relative", zIndex: showActions ? 10 : 1,
        backgroundColor: hovered ? "#F9FAFB" : "transparent",
        boxShadow: hovered ? "0 4px 12px rgba(0,0,0,0.05)" : "none",
        cursor: "pointer"
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={hovered ? "row-hovered" : ""}
    >
      <td style={{ padding: "16px 24px", color: "#4B5563", fontFamily: "inherit" }}>
        <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 4, letterSpacing: "0.01em", fontWeight: 500 }}>
          {row.name}
        </div>
        <div style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 6 }}>
          {hasRange ? <Calendar size={13} /> : <Clock size={13} />} {dateLabel}
        </div>
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit" }}>{row.customer_name || ""}</td>
      <td style={{ padding: "16px 24px", position: "relative", zIndex: showActions ? 10 : 1 }} onClick={e => e.stopPropagation()}>
        <StatusDropdown currentStatus={row.status} onStatusChange={(st) => onStatusChange(row.id, st)} />
      </td>
      <td style={{ padding: "16px 24px" }} onClick={e => e.stopPropagation()}>
        <OwnerAvatar initial={row.owner_initial} />
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit", position: "relative", zIndex: showActions ? 20 : 1 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 32 }}>
          <span style={{ transition: "opacity 0.2s", opacity: showActions ? 0 : 1 }}>{formatUpdated(row.updated_at || row.created_at)}</span>
          <div style={{
            position: "absolute", right: 24, top: 0, bottom: 0, display: "flex", alignItems: "center", gap: 4,
            opacity: showActions ? 1 : 0, pointerEvents: showActions ? "auto" : "none", transition: "opacity 0.2s",
          }}>
            <button onClick={() => onEdit(row)} style={s.iconBtn} title="Edit"
              onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            ><Pencil size={18} strokeWidth={2} /></button>
            <button onClick={() => onView(row)} style={s.iconBtn} title="View"
              onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            ><Eye size={18} strokeWidth={2} /></button>
            <ThreeDotsMenu 
              onOpenChange={setMenuOpen}
              options={[
                { label: "Download PDF", onClick: () => navigate(`/i/editor/itenary/${row.id}?print=true`) },
                row.status === "Confirmed" ? { label: "Record Payment", onClick: () => onRecordPayment(row) } : null,
                { label: "Duplicate", onClick: () => onDuplicate(row.id) },
                { label: "Delete",    onClick: () => onDelete(row.id), danger: true },
              ].filter(Boolean)} 
            />
          </div>
        </div>
      </td>
    </motion.tr>
  )
}

function ArchivedListRow({ row, isLast, onUnarchive, onDelete }) {
  const [hovered, setHovered] = useState(false)
  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ 
        borderBottom: isLast ? "none" : "1px solid #E5E7EB", 
        transition: "all 0.2s ease", position: "relative", zIndex: hovered ? 10 : 1,
        backgroundColor: hovered ? "#F9FAFB" : "transparent",
        boxShadow: hovered ? "0 4px 12px rgba(0,0,0,0.05)" : "none",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={hovered ? "row-hovered" : ""}
    >
      <td style={{ padding: "16px 24px", color: "#4B5563", fontFamily: "inherit" }}>{row.name}</td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit" }}>{formatUpdated(row.updated_at || row.created_at)}</td>
      <td style={{ padding: "16px 24px", position: "relative", zIndex: hovered ? 20 : 1, width: 60 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
          <ThreeDotsMenu options={[
            { label: "Unarchive", onClick: () => onUnarchive(row.id) },
            { label: "Delete",    onClick: () => onDelete(row.id), danger: true },
          ]} />
        </div>
      </td>
    </motion.tr>
  )
}

function FiltersPopover({ filters, onApply }) {
  const [isOpen, setIsOpen] = useState(false)
  const [local, setLocal] = useState({ statuses: [], onlyMine: false })
  const ref = useRef(null)

  useEffect(() => {
    setLocal({ statuses: filters.statuses || [], onlyMine: filters.onlyMine || false })
  }, [filters])

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false) }
    document.addEventListener("mousedown", fn)
    return () => document.removeEventListener("mousedown", fn)
  }, [])

  const toggleStatus = (st) => {
    setLocal(prev => ({
      ...prev,
      statuses: prev.statuses.includes(st) ? prev.statuses.filter(s => s !== st) : [...prev.statuses, st],
    }))
  }

  const activeCount = (local.statuses.length > 0 ? 1 : 0) + (local.onlyMine ? 1 : 0)

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          height: 42, padding: "0 16px", minWidth: 140, border: `1.5px solid ${activeCount > 0 ? "#2563EB" : "#E5E7EB"}`,
          borderRadius: 8, background: activeCount > 0 ? "#E0F2FE" : "#fff",
          fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500,
          color: activeCount > 0 ? "#2563EB" : "#6B7280",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
        }}
      >
        Filters {activeCount > 0 && <span style={{ background: "#2563EB", color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: "0.7rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{activeCount}</span>}
        <ChevronDown size={16} color="#2563EB" style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "absolute", top: "100%", left: 0, marginTop: 8, zIndex: 100,
              background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8,
              boxShadow: "0 10px 30px rgba(0,0,0,0.1)", width: 300, padding: 20,
            }}
          >
            <div style={{ position: "absolute", top: -6, left: 32, width: 12, height: 12, background: "#fff", borderTop: "1px solid #E5E7EB", borderLeft: "1px solid #E5E7EB", transform: "rotate(45deg)" }} />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Filters</h3>
              <button
                onClick={() => setLocal({ statuses: [], onlyMine: false })}
                style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, padding: "4px 12px", fontSize: "0.75rem", color: "#6B7280", cursor: "pointer", fontWeight: 500, fontFamily: "inherit" }}
              >
                Clear All
              </button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Status</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {STATUSES.map(st => (
                  <label key={st} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                    <input type="checkbox" checked={local.statuses.includes(st)} onChange={() => toggleStatus(st)} style={{ accentColor: "#2563EB", width: 16, height: 16, cursor: "pointer" }} />
                    <span style={{ fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }}>{st}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Owner</div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={local.onlyMine} onChange={e => setLocal(prev => ({ ...prev, onlyMine: e.target.checked }))} style={{ accentColor: "#2563EB", width: 16, height: 16, cursor: "pointer" }} />
                <span style={{ fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }}>Only mine</span>
              </label>
            </div>

            <button
              onClick={() => { onApply(local); setIsOpen(false) }}
              style={{ width: "100%", height: 44, background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
            >
              Apply
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const BLOCK_TYPES = [
  { value: "accommodation", label: "Accommodation", color: "#3B82F6", bg: "#EFF6FF" },
  { value: "activity",      label: "Activity",      color: "#10B981", bg: "#ECFDF5" },
  { value: "meal",          label: "Meal",          color: "#D97706", bg: "#FEF3C7" },
  { value: "transport",     label: "Transport",     color: "#4F46E5", bg: "#EEF2FF" },
  { value: "flight",        label: "Flight",        color: "#2563EB", bg: "#ECFEFF" },
  { value: "information",   label: "Information",   color: "#2563EB", bg: "#EFF6FF" },
  { value: "text",          label: "Text",          color: "#6B7280", bg: "#F3F4F6" },
  { value: "highlight",     label: "Highlight",     color: "#EF4444", bg: "#FEF2F2" },
  { value: "image",         label: "Image",         color: "#8B5CF6", bg: "#F5F3FF" },
  { value: "bookingButton", label: "Booking Button", color: "#EC4899", bg: "#FDF2F8" }
]

const ALL_ICONS_BY_CATEGORY = {
  Activity: [
    { name: "camera" },
    { name: "binoculars" },
    { name: "ticket" },
    { name: "bicycle" },
    { name: "users" },
    { name: "ski" },
    { name: "attraction" },
    { name: "graduation" },
    { name: "golf" },
    { name: "pray" },
    { name: "music" },
    { name: "soccer" },
    { name: "football" },
    { name: "hiking" },
    { name: "mountain" },
    { name: "chef" },
    { name: "yoga" },
    { name: "spa" },
    { name: "beach" },
    { name: "swimming" },
    { name: "snorkeling" },
    { name: "surfing" },
    { name: "kayaking" },
    { name: "boat" },
    { name: "leaf" },
    { name: "sledding" },
    { name: "campfire" },
    { name: "palette" },
    { name: "dumbbell" },
    { name: "archery" },
    { name: "horse" },
    { name: "running" }
  ],
  General: [
    { name: "compass" },
    { name: "book" },
    { name: "location" },
    { name: "weather" },
    { name: "check" },
    { name: "x" },
    { name: "info" },
    { name: "warning" },
    { name: "megaphone" },
    { name: "lightbulb" },
    { name: "userCircle" },
    { name: "accessibility" },
    { name: "mail" },
    { name: "facebook" },
    { name: "instagram" },
    { name: "whatsapp" }
  ],
  Accommodation: [
    { name: "bed" },
    { name: "home" },
    { name: "building" },
    { name: "tent" }
  ],
  Meal: [
    { name: "utensils" },
    { name: "riceBowl" },
    { name: "coffee" },
    { name: "wine" },
    { name: "cocktail" },
    { name: "beer" },
    { name: "pizza" },
    { name: "burger" }
  ],
  Transport: [
    { name: "car" },
    { name: "bus" },
    { name: "train" },
    { name: "ship" },
    { name: "taxi" },
    { name: "motorcycle" },
    { name: "helicopter" },
    { name: "path" }
  ],
  Flight: [
    { name: "airplane" },
    { name: "takeoff" },
    { name: "landing" },
    { name: "globe" }
  ]
}

function blockTypeMeta(value) {
  const found = BLOCK_TYPES.find(t => t.value === value)
  if (found) return found
  if (value === "pricing") return { value: "pricing", label: "Pricing", color: "#8B5CF6", bg: "#F5F3FF" }
  if (value === "contact") return { value: "contact", label: "Contact", color: "#6B7280", bg: "#F9FAFB" }
  if (value === "location") return { value: "location", label: "Location", color: "#F97316", bg: "#FFF7ED" }
  if (value === "overview") return { value: "overview", label: "Overview", color: "#2563EB", bg: "#E0F2FE" }
  if (value === "map") return { value: "map", label: "Map", color: "#0D9488", bg: "#F0FDFA" }
  if (value === "whatsIncluded") return { value: "whatsIncluded", label: "What's included", color: "#16A34A", bg: "#F0FDF4" }
  return { value: "custom", label: "Custom", color: "#9CA3AF", bg: "#F3F4F6" }
}

function TypeBadge({ type, small }) {
  const { t } = useLanguage()
  const m = blockTypeMeta(type)
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", padding: small ? "2px 8px" : "3px 10px",
      borderRadius: 4, background: m.bg, color: m.color,
      fontSize: small ? "0.7rem" : "0.75rem", fontWeight: 600, fontFamily: "inherit",
    }}>
      {t("crm.block_type_" + m.value, m.label)}
    </span>
  )
}

function CopyButton({ content }) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(content || "").then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button
      onClick={handleCopy}
      title={t("crm.copy_content", "Copy content")}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5, height: 32, padding: "0 12px",
        border: "1.5px solid #E5E7EB", borderRadius: 6, background: copied ? "#ECFDF5" : "#fff",
        color: copied ? "#10B981" : "#6B7280", fontFamily: "inherit", fontSize: "0.78rem",
        fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
      }}
    >
      {copied ? <Check size={13} strokeWidth={2.5} /> : <Copy size={13} strokeWidth={2} />}
      {copied ? t("crm.copied", "Copied!") : t("crm.copy", "Copy")}
    </button>
  )
}

function BlockFormModal({ block, onClose, onSave }) {
  const { t } = useLanguage()
  const isEdit = !!block && !block.isNew
  const [form, setForm] = useState({
    name: block?.name || "",
    block_type: block?.block_type || "accommodation",
    content: block?.content || "",
  })
  const [saving, setSaving] = useState(false)
  const [nameError, setNameError] = useState("")
  const nameRef = useRef(null)

  useEffect(() => {
    nameRef.current?.focus()
    const fn = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))
  const meta = blockTypeMeta(form.block_type)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setNameError(t("crm.name_required_error", "Name is required")); return }
    setSaving(true)
    try {
      await onSave({ name: form.name.trim(), block_type: form.block_type, content: form.content })
    } finally { setSaving(false) }
  }

  const inputStyle = {
    width: "100%", padding: "10px 14px", border: "1.5px solid #E5E7EB", borderRadius: 8,
    fontFamily: "inherit", fontSize: "0.88rem", color: "#374151", outline: "none",
    background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.18 }}
        style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 600, maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden" }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #F3F4F6", flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>
            {isEdit ? t("crm.edit_block", "Edit Block") : t("crm.new_library_block", "New Library Block")}
          </h2>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          ><X size={18} strokeWidth={2} /></button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: 24, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Name */}
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
              {t("crm.itinerary_name", "Name")} <span style={{ color: "#EF4444" }}>*</span>
            </label>
            <input
              ref={nameRef}
              value={form.name}
              onChange={e => { set("name", e.target.value); setNameError("") }}
              placeholder="e.g. Standard Hotel Description"
              style={{ ...inputStyle, height: 42, padding: "0 14px", borderColor: nameError ? "#EF4444" : "#E5E7EB" }}
              onFocus={e => { if (!nameError) e.target.style.borderColor = "#2563EB" }}
              onBlur={e => { e.target.style.borderColor = nameError ? "#EF4444" : "#E5E7EB" }}
            />
            {nameError && <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#EF4444", fontFamily: "inherit" }}>{nameError}</p>}
          </div>

          {/* Type */}
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 8 }}>
              {t("crm.block_type", "Block Type")}
            </label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {BLOCK_TYPES.map(bt => (
                <button
                  key={bt.value}
                  type="button"
                  onClick={() => set("block_type", bt.value)}
                  style={{
                    padding: "6px 14px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600,
                    border: `1.5px solid ${form.block_type === bt.value ? bt.color : "#E5E7EB"}`,
                    background: form.block_type === bt.value ? bt.bg : "#fff",
                    color: form.block_type === bt.value ? bt.color : "#6B7280",
                    cursor: "pointer", transition: "all 0.15s",
                  }}
                >
                  {t("crm.block_type_" + bt.value, bt.label)}
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
              {t("crm.content", "Content")}
            </label>
            <textarea
              value={form.content}
              onChange={e => set("content", e.target.value)}
              placeholder={t("crm.block_desc_placeholder", "Write the reusable content for this block...") + "\n\n" + t("crm.block_desc_hint", "This text will be available to copy and paste into any itinerary document.")}
              style={{ ...inputStyle, resize: "vertical", minHeight: 180, lineHeight: 1.6 }}
              onFocus={e => e.target.style.borderColor = "#2563EB"}
              onBlur={e => e.target.style.borderColor = "#E5E7EB"}
            />
            <p style={{ margin: "6px 0 0", fontSize: "0.75rem", color: "#9CA3AF", fontFamily: "inherit" }}>
              {t("crm.copy_to_itinerary_info", "This content will be available to copy into any itinerary document.")}
            </p>
          </div>

          {/* Footer */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", paddingTop: 8 }}>
            <button type="button" onClick={onClose}
              style={{ height: 42, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280", cursor: "pointer" }}
            >
              {t("actions.cancel", "Cancel")}
            </button>
            <button type="submit" disabled={saving}
              style={{ height: 42, padding: "0 24px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.75 : 1 }}
            >
              {saving ? t("crm.saving", "Saving...") : isEdit ? t("crm.save_changes", "Save Changes") : t("crm.create_block", "Create Block")}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

function BlockPreviewModal({ block, onClose, onEdit }) {
  const { t } = useLanguage()
  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.18 }}
        style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 580, maxHeight: "85vh", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden" }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #F3F4F6", flexShrink: 0 }}>
          <div>
            <div style={{ marginBottom: 6 }}><TypeBadge type={block.block_type} /></div>
            <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>{block.name}</h2>
            <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#9CA3AF", fontFamily: "inherit" }}>
              {t("crm.last_updated", "Last Updated")} {formatUpdated(block.updated_at || block.created_at)}
            </p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF", flexShrink: 0 }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          ><X size={18} strokeWidth={2} /></button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {block.content ? (
            <pre style={{ margin: 0, fontFamily: "inherit", fontSize: "0.9rem", color: "#374151", lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {block.content}
            </pre>
          ) : (
            <div style={{ textAlign: "center", color: "#D1D5DB", paddingTop: 40, fontFamily: "inherit", fontSize: "0.88rem" }}>
              {t("crm.no_content_click_edit", "No content yet. Click Edit to add content.")}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", borderTop: "1px solid #F3F4F6", flexShrink: 0 }}>
          <CopyButton content={block.content} />
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={onClose}
              style={{ height: 38, padding: "0 18px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, color: "#6B7280", cursor: "pointer" }}
            >
              {t("actions.close", "Close")}
            </button>
            <button onClick={() => { onClose(); onEdit(block) }}
              style={{ height: 38, padding: "0 18px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}
            >
              {t("actions.edit", "Edit")}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

function CreateItineraryModal({ onClose, onConfirm, currentUser }) {
  const { t } = useLanguage()
  const [form, setForm] = useState({ name: "", customer_name: "", customer_email: "", status: "Draft", description: "" })
  const [saving, setSaving] = useState(false)
  const [nameError, setNameError] = useState("")
  const nameRef = useRef(null)

  useEffect(() => {
    nameRef.current?.focus()
    const fn = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  const ownerLabel = currentUser?.full_name || currentUser?.email || t("crm.owner_you", "You")
  const ownerInitial = ownerLabel[0]?.toUpperCase() || "?"

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setNameError(t("crm.name_required_error", "Name is required")); return }
    setSaving(true)
    try {
      await onConfirm({ 
        name: form.name.trim(), 
        customer_name: form.customer_name.trim() || null, 
        customer_email: form.customer_email.trim() || null,
        status: form.status, 
        description: form.description.trim() || null,
        category: "itinerary" 
      })
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: "100%", height: 42, padding: "0 14px", border: "1.5px solid #E5E7EB",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.88rem", color: "#374151",
    outline: "none", background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
  }

  let statusBg = "#E0F2FE", statusColor = "#2563EB"
  if (form.status === "Shared")    { statusBg = "#FFF7ED"; statusColor = "#F97316" }
  if (form.status === "Confirmed") { statusBg = "#DCFCE7"; statusColor = "#22C55E" }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.18 }}
        style={{
          background: "#fff", borderRadius: 12, width: "100%", maxWidth: 520,
          boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #F3F4F6" }}>
          <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>
            {t("crm.create_new_itinerary", "Create New Itinerary")}
          </h2>
          <button
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 20px" }}>

            {/* Name */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.itinerary_name", "Name")} <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <input
                ref={nameRef}
                value={form.name}
                onChange={e => { set("name", e.target.value); setNameError("") }}
                placeholder="e.g. Paris - Summer 2026"
                style={{ ...inputStyle, borderColor: nameError ? "#EF4444" : "#E5E7EB" }}
                onFocus={e => { if (!nameError) e.target.style.borderColor = "#2563EB" }}
                onBlur={e => { e.target.style.borderColor = nameError ? "#EF4444" : "#E5E7EB" }}
              />
              {nameError && <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#EF4444", fontFamily: "inherit" }}>{nameError}</p>}
            </div>

            {/* Customer */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.customer_name", "Customer Name")}
              </label>
              <input
                value={form.customer_name}
                onChange={e => set("customer_name", e.target.value)}
                placeholder={t("crm.customer_name_placeholder", "Customer name (optional)")}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>

            {/* Customer Email */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.customer_email", "Customer Email")}
              </label>
              <input
                type="email"
                value={form.customer_email}
                onChange={e => set("customer_email", e.target.value)}
                placeholder={t("crm.customer_email_placeholder", "Customer email (optional - required for email notifications)")}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>

            {/* Status */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.status", "Status")}
              </label>
              <div style={{ position: "relative" }}>
                <select
                  value={form.status}
                  onChange={e => set("status", e.target.value)}
                  style={{ ...inputStyle, appearance: "none", paddingRight: 36, background: statusBg, color: statusColor, fontWeight: 600, borderColor: statusBg, cursor: "pointer" }}
                >
                  {STATUSES.map(st => <option key={st} value={st}>{t(`crm.itinerary_status_${st.toLowerCase()}`, st)}</option>)}
                </select>
                <ChevronDown size={16} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: statusColor, pointerEvents: "none" }} />
              </div>
            </div>

            {/* Owner */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.owner", "Owner")}
              </label>
              <div style={{ height: 42, padding: "0 14px", border: "1.5px solid #F3F4F6", borderRadius: 8, background: "#F9FAFB", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, flexShrink: 0 }}>
                  {ownerInitial}
                </div>
                <span style={{ fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {ownerLabel}
                </span>
                <span style={{ fontSize: "0.72rem", color: "#9CA3AF", fontFamily: "inherit", marginLeft: "auto", flexShrink: 0 }}>{t("crm.owner_you", "you")}</span>
              </div>
            </div>

            {/* Description / Content */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.itinerary_desc", "Itinerary Content / Description")}
              </label>
              <textarea
                value={form.description}
                onChange={e => set("description", e.target.value)}
                placeholder={t("crm.itinerary_desc_placeholder", "Paste your copied library blocks or write custom travel details here...")}
                style={{
                  ...inputStyle,
                  height: 120,
                  padding: "10px 14px",
                  resize: "vertical"
                }}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>

          </div>

          {/* Footer */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 28 }}>
            <button
              type="button"
              onClick={onClose}
              style={{ height: 42, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280", cursor: "pointer" }}
            >
              {t("actions.cancel", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ height: 42, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.75 : 1 }}
            >
              {saving ? t("crm.creating", "Creating...") : `+ ${t("crm.create_itinerary", "Create Itinerary")}`}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

function EditItineraryModal({ doc, onClose, onConfirm, currentUser }) {
  const { t } = useLanguage()
  const [form, setForm] = useState({ 
    name: doc?.name || "", 
    customer_name: doc?.customer_name || "", 
    customer_email: doc?.customer_email || "",
    status: doc?.status || "Draft",
    description: doc?.description || ""
  })
  const [saving, setSaving] = useState(false)
  const [nameError, setNameError] = useState("")
  const nameRef = useRef(null)

  useEffect(() => {
    nameRef.current?.focus()
    const fn = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  const ownerLabel = currentUser?.full_name || currentUser?.email || t("crm.owner_you", "You")
  const ownerInitial = ownerLabel[0]?.toUpperCase() || "?"

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setNameError(t("crm.name_required_error", "Name is required")); return }
    setSaving(true)
    try {
      await onConfirm(doc.id, { 
        name: form.name.trim(), 
        customer_name: form.customer_name.trim() || null, 
        customer_email: form.customer_email.trim() || null,
        status: form.status,
        description: form.description.trim() || null
      })
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: "100%", height: 42, padding: "0 14px", border: "1.5px solid #E5E7EB",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.88rem", color: "#374151",
    outline: "none", background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
  }

  let statusBg = "#E0F2FE", statusColor = "#2563EB"
  if (form.status === "Shared")    { statusBg = "#FFF7ED"; statusColor = "#F97316" }
  if (form.status === "Confirmed") { statusBg = "#DCFCE7"; statusColor = "#22C55E" }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000,
        display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.18 }}
        style={{
          background: "#fff", borderRadius: 12, width: "100%", maxWidth: 520,
          boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden", margin: "auto"
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #F3F4F6" }}>
          <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>
            {t("crm.edit_itinerary", "Edit Itinerary")}
          </h2>
          <button
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 20px" }}>
            {/* Name */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.itinerary_name", "Name")} <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <input
                ref={nameRef}
                value={form.name}
                onChange={e => { set("name", e.target.value); setNameError("") }}
                placeholder="e.g. Paris - Summer 2026"
                style={{ ...inputStyle, borderColor: nameError ? "#EF4444" : "#E5E7EB" }}
                onFocus={e => { if (!nameError) e.target.style.borderColor = "#2563EB" }}
                onBlur={e => { e.target.style.borderColor = nameError ? "#EF4444" : "#E5E7EB" }}
              />
              {nameError && <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#EF4444", fontFamily: "inherit" }}>{nameError}</p>}
            </div>

            {/* Customer */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.customer_name", "Customer Name")}
              </label>
              <input
                value={form.customer_name}
                onChange={e => set("customer_name", e.target.value)}
                placeholder={t("crm.customer_name_placeholder", "Customer name (optional)")}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>

            {/* Customer Email */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.customer_email", "Customer Email")}
              </label>
              <input
                type="email"
                value={form.customer_email}
                onChange={e => set("customer_email", e.target.value)}
                placeholder={t("crm.customer_email_placeholder", "Customer email (optional - required for email notifications)")}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>

            {/* Status */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.status", "Status")}
              </label>
              <div style={{ position: "relative" }}>
                <select
                  value={form.status}
                  onChange={e => set("status", e.target.value)}
                  style={{ ...inputStyle, appearance: "none", paddingRight: 36, background: statusBg, color: statusColor, fontWeight: 600, borderColor: statusBg, cursor: "pointer" }}
                >
                  {STATUSES.map(st => <option key={st} value={st}>{t(`crm.itinerary_status_${st.toLowerCase()}`, st)}</option>)}
                </select>
                <ChevronDown size={16} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: statusColor, pointerEvents: "none" }} />
              </div>
            </div>

            {/* Owner */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.owner", "Owner")}
              </label>
              <div style={{ height: 42, padding: "0 14px", border: "1.5px solid #F3F4F6", borderRadius: 8, background: "#F9FAFB", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, flexShrink: 0 }}>
                  {ownerInitial}
                </div>
                <span style={{ fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {ownerLabel}
                </span>
                <span style={{ fontSize: "0.72rem", color: "#9CA3AF", fontFamily: "inherit", marginLeft: "auto", flexShrink: 0 }}>{t("crm.owner_you", "you")}</span>
              </div>
            </div>

            {/* Description / Content */}
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                {t("crm.itinerary_desc", "Itinerary Content / Description")}
              </label>
              <textarea
                value={form.description}
                onChange={e => set("description", e.target.value)}
                placeholder={t("crm.itinerary_desc_placeholder", "Paste your copied library blocks or write custom travel details here...")}
                style={{
                  ...inputStyle,
                  height: 120,
                  padding: "10px 14px",
                  resize: "vertical"
                }}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 28 }}>
            <button
              type="button"
              onClick={onClose}
              style={{ height: 42, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280", cursor: "pointer" }}
            >
              {t("actions.cancel", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ height: 42, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.75 : 1 }}
            >
              {saving ? t("crm.saving", "Saving...") : t("crm.save_changes", "Save Changes")}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

function ViewItineraryModal({ doc, onClose }) {
  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  let statusBg = "#E0F2FE", statusColor = "#2563EB"
  if (doc.status === "Shared")    { statusBg = "#FFF7ED"; statusColor = "#F97316" }
  if (doc.status === "Confirmed") { statusBg = "#DCFCE7"; statusColor = "#22C55E" }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.18 }}
        style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 500, boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden", margin: "auto" }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #F3F4F6", flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>Itinerary Details</h2>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          ><X size={18} strokeWidth={2} /></button>
        </div>

        {/* Body */}
        <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Trip Name</span>
            <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#111827", marginTop: 4 }}>{doc.name}</div>
          </div>

          <div>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Customer</span>
            <div style={{ fontSize: "0.9rem", color: "#4B5563", marginTop: 4 }}>
              {doc.customer_name || "—"} {doc.customer_email ? `(${doc.customer_email})` : ""}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Status</span>
              <div style={{ marginTop: 6 }}>
                <span style={{ padding: "4px 10px", borderRadius: 6, background: statusBg, color: statusColor, fontSize: "0.78rem", fontWeight: 600 }}>
                  {doc.status}
                </span>
              </div>
            </div>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Owner</span>
              <div style={{ fontSize: "0.9rem", color: "#4B5563", marginTop: 4 }}>{doc.owner_name || "You"}</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, borderTop: "1px solid #F3F4F6", paddingTop: 16 }}>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Created At</span>
              <div style={{ fontSize: "0.8rem", color: "#6B7280", marginTop: 4 }}>{formatUpdated(doc.created_at)}</div>
            </div>
            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Last Updated</span>
              <div style={{ fontSize: "0.8rem", color: "#6B7280", marginTop: 4 }}>{formatUpdated(doc.updated_at || doc.created_at)}</div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid #F3F4F6", paddingTop: 16 }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Itinerary Content</span>
            <div style={{
              fontSize: "0.9rem", color: "#4B5563", marginTop: 6, lineHeight: 1.5,
              background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8,
              padding: "12px 16px", maxHeight: 200, overflowY: "auto", whiteSpace: "pre-wrap"
            }}>
              {doc.description || <em style={{ color: "#D1D5DB" }}>No description added yet.</em>}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: "16px 24px", background: "#F9FAFB", borderTop: "1px solid #F3F4F6", display: "flex", justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ height: 38, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, color: "#6B7280", cursor: "pointer" }}>
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

function RecordPaymentModal({ doc, onClose, onConfirm }) {
  const [form, setForm] = useState({ 
    amount: "1500", 
    currency: "USD", 
    method: "Credit Card",
    provider_ref: "" 
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const fn = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const amt = parseFloat(form.amount)
    if (isNaN(amt) || amt <= 0) { alert("Please enter a valid amount"); return }
    setSaving(true)
    try {
      await onConfirm({
        amount: amt,
        currency: form.currency,
        method: form.method,
        provider_ref: form.provider_ref.trim() || null,
        customer_email: doc.customer_email || null
      })
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = {
    width: "100%", height: 42, padding: "0 14px", border: "1.5px solid #E5E7EB",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.88rem", color: "#374151",
    outline: "none", background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.18 }}
        style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 500, boxShadow: "0 24px 64px rgba(0,0,0,0.18)", overflow: "hidden", margin: "auto" }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #F3F4F6" }}>
          <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>
            Record Customer Payment
          </h2>
          <button
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px 20px" }}>
            {/* Itinerary info (read only) */}
            <div style={{ gridColumn: "1 / -1" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Trip / Itinerary</span>
              <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#111827", marginTop: 4 }}>{doc.name}</div>
            </div>

            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Customer</span>
              <div style={{ fontSize: "0.9rem", color: "#4B5563", marginTop: 4 }}>{doc.customer_name || "—"}</div>
            </div>

            <div>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>Customer Email</span>
              <div style={{ fontSize: "0.9rem", color: "#4B5563", marginTop: 4 }}>{doc.customer_email || "—"}</div>
            </div>

            {/* Amount */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                Amount Paid
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={e => set("amount", e.target.value)}
                placeholder="0.00"
                style={inputStyle}
                required
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>

            {/* Currency */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                Currency
              </label>
              <select
                value={form.currency}
                onChange={e => set("currency", e.target.value)}
                style={inputStyle}
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            {/* Method */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                Payment Method
              </label>
              <select
                value={form.method}
                onChange={e => set("method", e.target.value)}
                style={inputStyle}
              >
                <option value="Credit Card">Credit Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="PayPal">PayPal</option>
                <option value="Cash">Cash</option>
              </select>
            </div>

            {/* Provider Reference */}
            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#374151", fontFamily: "inherit", marginBottom: 6 }}>
                Reference / Receipt #
              </label>
              <input
                value={form.provider_ref}
                onChange={e => set("provider_ref", e.target.value)}
                placeholder="TXN-98213-NY"
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = "#2563EB"}
                onBlur={e => e.target.style.borderColor = "#E5E7EB"}
              />
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 28 }}>
            <button
              type="button"
              onClick={onClose}
              style={{ height: 42, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280", cursor: "pointer" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ height: 42, padding: "0 24px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.75 : 1 }}
            >
              {saving ? "Saving..." : "Record Payment"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

function CardItem({ row, onStatusChange, onDuplicate, onArchive, onDelete, onEdit, onView, onRecordPayment }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)
  const dateRange = formatDateRange(row.start_date, row.end_date)
  const dateLabel = dateRange || formatUpdated(row.created_at)
  const hasRange = !!row.start_date

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onView(row)}
      style={{ 
        background: "#fff", borderRadius: 8, border: "1px solid #E5E7EB", padding: 16, marginBottom: 12, 
        transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: hovered ? "0 10px 25px rgba(0,0,0,0.1)" : "0 1px 2px rgba(0,0,0,0.05)",
        transform: hovered ? "translateY(-4px)" : "translateY(0)",
        cursor: "pointer"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div style={{ fontSize: "0.8rem", fontWeight: 500, color: "#4B5563", fontFamily: "inherit", letterSpacing: "0.01em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, marginRight: 8 }}>
          {row.name}
        </div>
        <div onClick={e => e.stopPropagation()}>
          <ThreeDotsMenu options={[
            { label: "Edit",      onClick: () => onEdit(row) },
            { label: "Download PDF", onClick: () => navigate(`/i/editor/itenary/${row.id}?print=true`) },
            row.status === "Confirmed" ? { label: "Record Payment", onClick: () => onRecordPayment(row) } : null,
            { label: "Duplicate", onClick: () => onDuplicate(row.id) },
            { label: "Delete",    onClick: () => onDelete(row.id), danger: true },
          ].filter(Boolean)} />
        </div>
      </div>
      <div style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        {hasRange ? <Calendar size={13} /> : <Clock size={13} />} {dateLabel}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 6 }}>
          <Clock size={13} /> {formatUpdated(row.updated_at || row.created_at)}
        </span>
        <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700 }}>
          {row.owner_initial || "?"}
        </div>
      </div>
    </motion.div>
  )
}

function BlockSplitEditor({ block, onClose, onSave, onDuplicate, onDelete }) {
  const { t } = useLanguage()

  // Parse initial content
  const getInitialForm = useCallback(() => {
    let initialForm = {
      title: block.name || "Untitled Block",
      subtitle: "",
      headline: "",
      image: getBlockImage(block),
      items: []
    }
    try {
      if (block.content) {
        const parsed = JSON.parse(block.content)
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          initialForm = { ...initialForm, ...parsed }
        } else {
          initialForm.headline = block.content
        }
      }
    } catch (e) {
      initialForm.headline = block.content
    }
    return initialForm
  }, [block])

  const [form, setForm] = useState(getInitialForm)
  const [editMode, setEditMode] = useState("section") // "section" or "item"
  const [activeItemIndex, setActiveItemIndex] = useState(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [isMoreIconsOpen, setIsMoreIconsOpen] = useState(false)
  // Media picker (client 2.7): { target: "section" } | { target: "item", index, multiple }
  const [mediaPicker, setMediaPicker] = useState(null)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const descriptionRef = useRef(null)
  const uploadLimits = useUploadLimits()

  // Latest form for async callbacks: an upload finishing after the admin typed
  // something must not bring the old text back (client 2.3).
  const formRef = useRef(form)
  formRef.current = form

  // History for undo/redo (one object so updates are atomic)
  const [hist, setHist] = useState(() => ({ stack: [form], index: 0 }))
  const histRef = useRef(hist)
  histRef.current = hist
  const history = hist.stack
  const historyIndex = hist.index

  const updateForm = (updates) => {
    const base = formRef.current
    const nextForm = { ...base, ...(typeof updates === "function" ? updates(base) : updates) }
    formRef.current = nextForm
    setForm(nextForm)
    setHist(h => {
      const stack = h.stack.slice(0, h.index + 1)
      stack.push(nextForm)
      const trimmed = stack.length > 150 ? stack.slice(stack.length - 150) : stack
      return { stack: trimmed, index: trimmed.length - 1 }
    })
  }

  // Update one item of the LATEST form (by id, index as fallback).
  const updateItemAt = (index, itemId, updates) => {
    updateForm(f => ({
      items: (f.items || []).map((it, i) => {
        const match = itemId ? it.id === itemId : i === index
        if (!match) return it
        return { ...it, ...(typeof updates === "function" ? updates(it) : updates) }
      })
    }))
  }

  const handleImageUpload = async (e) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const res = await uploadImageFile(file)
      updateForm({ image: res.url })
    } catch (err) {
      console.error("Image upload failed:", err)
      alert(err.message || "Failed to upload image. Please try again.")
    } finally {
      setUploadingImage(false)
      if (input) input.value = ""
    }
  }

  const jumpTo = (idx) => {
    const h = histRef.current
    if (idx < 0 || idx >= h.stack.length) return
    setHist({ ...h, index: idx })
    formRef.current = h.stack[idx]
    setForm(h.stack[idx])
  }
  const undo = () => jumpTo(histRef.current.index - 1)
  const redo = () => jumpTo(histRef.current.index + 1)
  const undoRef = useRef(undo)
  const redoRef = useRef(redo)
  undoRef.current = undo
  redoRef.current = redo

  // Block-level undo, except while typing in a field (native undo of the field).
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const key = (e.key || "").toLowerCase()
      if (key !== "z" && key !== "y") return
      const el = e.target
      const tag = (el && el.tagName ? el.tagName : "").toLowerCase()
      if (tag === "input" || tag === "textarea" || tag === "select" || (el && el.isContentEditable)) return
      e.preventDefault()
      if (key === "z" && !e.shiftKey) undoRef.current()
      else redoRef.current()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Formatting toolbar of the description (same syntax as the itinerary builder).
  const applyLibFormat = (formatType, updateItem) => {
    const textarea = descriptionRef.current
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const currentVal = textarea.value || ""
    const selected = currentVal.substring(start, end)
    let replacement = ""
    switch (formatType) {
      case "bold": replacement = selected ? `**${selected}**` : "**bold text**"; break
      case "italic": replacement = selected ? `*${selected}*` : "*italic text*"; break
      case "underline": replacement = selected ? `<u>${selected}</u>` : "<u>underlined text</u>"; break
      case "strike": replacement = selected ? `~~${selected}~~` : "~~strikethrough~~"; break
      case "bullet": replacement = selected ? selected.split("\n").map(l => `• ${l.replace(/^[•\-*]\s*/, "")}`).join("\n") : "\n• "; break
      case "number": replacement = selected ? selected.split("\n").map((l, i) => `${i + 1}. ${l.replace(/^(\d+\.|•|-|\*)\s*/, "")}`).join("\n") : "\n1. "; break
      case "link": {
        const raw = window.prompt("Enter the web address (e.g. https://www.louvre.fr):", "https://")
        if (!raw) return
        const url = normalizeExternalUrl(raw)
        if (!url) {
          alert("That is not a valid web address. Use a full address such as https://www.louvre.fr")
          return
        }
        replacement = selected ? `[${selected}](${url})` : `[Resource Link](${url})`
        break
      }
      default: return
    }
    const nextVal = currentVal.substring(0, start) + replacement + currentVal.substring(end)
    updateItem({ description: nextVal, highlightText: nextVal })
    const pos = start + replacement.length
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(pos, pos)
    }, 30)
  }

  const insertLibEmoji = (em, updateItem) => {
    const textarea = descriptionRef.current
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const currentVal = textarea.value || ""
    const nextVal = currentVal.substring(0, start) + em + currentVal.substring(end)
    updateItem({ description: nextVal, highlightText: nextVal })
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(start + em.length, start + em.length)
    }, 30)
  }

  const addImagesToItem = (index, itemId, urls) => {
    const clean = (urls || []).filter(Boolean)
    if (!clean.length) return
    updateItemAt(index, itemId, it => {
      const current = Array.isArray(it.images) && it.images.length ? it.images : (it.image ? [it.image] : [])
      return { image: clean[0], images: [...clean, ...current.filter(u => u && !clean.includes(u))] }
    })
  }

  const importImagesFromWebsite = async (index, itemId) => {
    const raw = window.prompt("Enter an image address or a web page to import images from (https://…):", "")
    if (!raw || !raw.trim()) return
    const url = raw.trim()
    if (/^https?:\/\/\S+\.(jpe?g|png|webp|gif|avif|svg)(\?|$)/i.test(url)) {
      addImagesToItem(index, itemId, [url])
      return
    }
    try {
      const extracted = await itineraryDocsApi.extractSite(url)
      const images = (extracted?.images || []).filter(Boolean)
      if (images.length === 0) {
        alert("No images found at this link. Enter a direct image address or upload a file.")
        return
      }
      addImagesToItem(index, itemId, images)
    } catch (err) {
      alert("Could not import images from this link: " + (err.message || "please try again."))
    }
  }

  const getSelectableIconsForType = (itemType) => {
    switch (itemType) {
      case "accommodation":
        return [
          { name: "bed" },
          { name: "home" },
          { name: "building" },
          { name: "tent" }
        ]
      case "activity":
        return [
          { name: "camera" },
          { name: "binoculars" },
          { name: "ticket" },
          { name: "bicycle" },
          { name: "group" },
          { name: "ski" },
          { name: "attraction" }
        ]
      case "meal":
        return [
          { name: "utensils" },
          { name: "food" },
          { name: "coffee" },
          { name: "wine" },
          { name: "glass" },
          { name: "beer" },
          { name: "pizza" }
        ]
      case "transport":
        return [
          { name: "car" },
          { name: "bus" },
          { name: "train" },
          { name: "boat" },
          { name: "taxi" },
          { name: "motorcycle" }
        ]
      case "flight":
        return [
          { name: "airplane" },
          { name: "takeoff" },
          { name: "landing" },
          { name: "globe" }
        ]
      case "information":
        return [
          { name: "compass" },
          { name: "book" },
          { name: "location" },
          { name: "weather" },
          { name: "check" },
          { name: "x" },
          { name: "info" }
        ]
      default:
        return []
    }
  }

  const getDefaultIconForType = (itemType) => {
    const list = getSelectableIconsForType(itemType)
    return list.length > 0 ? list[0].name : "info"
  }

  const handleSelectItemType = (itemType) => {
    const newItem = {
      id: "item-" + Math.random().toString(36).substring(2, 9),
      type: itemType,
      title: itemType.charAt(0).toUpperCase() + itemType.slice(1),
      icon: getDefaultIconForType(itemType),
      description: "",
      images: [],
      // Accom:
      address: "",
      checkInDate: "",
      checkInTime: "",
      checkInHideDate: false,
      checkOutDate: "",
      checkOutTime: "",
      checkOutHideDate: false,
      roomType: "",
      phone: "",
      website: "",
      // Activity / Meal:
      date: "",
      time: "",
      hideDate: false,
      duration: "",
      // Transport:
      depAddress: "",
      depDate: "",
      depTime: "",
      depHideDate: false,
      arrAddress: "",
      arrDate: "",
      arrTime: "",
      arrHideDate: false,
      // Flight:
      airline: "",
      flightNumber: "",
      depAirportCode: "",
      depAirportName: "",
      arrAirportCode: "",
      arrAirportName: "",
      // Booking button:
      buttonText: "Book Now",
      buttonUrl: "",
      // Highlight:
      highlightText: "",
      linkTitle: "",
      linkUrl: ""
    }

    const currentItems = form.items || []
    updateForm({ items: [...currentItems, newItem] })
    setActiveItemIndex(currentItems.length)
    setEditMode("item")
    setIsAddModalOpen(false)
  }

  const deleteItem = (idx) => {
    const nextItems = (form.items || []).filter((_, i) => i !== idx)
    updateForm({ items: nextItems })
    if (activeItemIndex === idx) {
      setActiveItemIndex(null)
      setEditMode("section")
    } else if (activeItemIndex > idx) {
      setActiveItemIndex(activeItemIndex - 1)
    }
  }

  const moveItem = (idx, dir) => {
    const nextItems = [...(form.items || [])]
    const targetIdx = idx + dir
    if (targetIdx < 0 || targetIdx >= nextItems.length) return
    const temp = nextItems[idx]
    nextItems[idx] = nextItems[targetIdx]
    nextItems[targetIdx] = temp
    updateForm({ items: nextItems })
    if (activeItemIndex === idx) setActiveItemIndex(targetIdx)
    else if (activeItemIndex === targetIdx) setActiveItemIndex(idx)
  }

  const duplicateItem = (idx) => {
    const nextItems = [...(form.items || [])]
    const targetItem = nextItems[idx]
    const duplicated = {
      ...targetItem,
      id: "item-" + Math.random().toString(36).substring(2, 9),
      title: targetItem.title ? `${targetItem.title} Copy` : "Copy Item"
    }
    nextItems.splice(idx + 1, 0, duplicated)
    updateForm({ items: nextItems })
  }

  const clearItem = (idx) => {
    if (confirm("Are you sure you want to clear this item's content?")) {
      const nextItems = [...(form.items || [])]
      const currentItem = nextItems[idx]
      nextItems[idx] = {
        id: currentItem.id,
        type: currentItem.type,
        title: currentItem.title || `Untitled ${currentItem.type}`,
        icon: currentItem.icon,
        description: "",
        address: "",
        phone: "",
        website: "",
        checkInDate: "",
        checkInTime: "",
        checkOutDate: "",
        checkOutTime: "",
        roomType: "",
        airline: "",
        flightNumber: "",
        depAirportCode: "",
        depAirportName: "",
        depDate: "",
        depTime: "",
        arrAirportCode: "",
        arrAirportName: "",
        arrDate: "",
        arrTime: "",
        buttonText: "",
        buttonUrl: "",
        highlightText: "",
        highlightColor: ""
      }
      updateForm({ items: nextItems })
      if (activeItemIndex === idx) {
        // refresh edit pane
        setActiveItemIndex(null)
        setTimeout(() => setActiveItemIndex(idx), 50)
      }
    }
  }

  const clearBlockContent = () => {
    if (confirm("Are you sure you want to clear this block's content?")) {
      updateForm({
        subtitle: "",
        headline: "",
        image: "",
        items: []
      })
    }
  }

  const handleSave = () => {
    onSave(formRef.current)
  }


  const renderDescriptionContent = (text, title = "") => {
    if (!text) return null
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean)
    const isBulleted = lines.some(l => l.startsWith("•") || l.startsWith("-") || l.startsWith("*"))
    const isList = isBulleted || title.toLowerCase().includes("inclusion") || title.toLowerCase().includes("exclusion")
    
    if (isList) {
      return (
        <ul style={{ margin: 0, paddingLeft: 20, color: "#4B5563", lineHeight: 1.7, fontFamily: "inherit" }}>
          {lines.map((line, i) => {
            const cleanLine = line.replace(/^[•\-\*]\s*/, "")
            return <li key={i} style={{ marginBottom: 6 }}>{cleanLine}</li>
          })}
        </ul>
      )
    }
    return <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, color: "#4B5563" }}>{text}</div>
  }

  const sidebarInputStyle = {
    width: "100%", height: 42, padding: "0 14px", border: "1.5px solid #E5E7EB",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.88rem", color: "#374151",
    outline: "none", background: "#fff", boxSizing: "border-box", transition: "border-color 0.15s",
  }

  const fieldLabelStyle = {
    display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#4B5563", marginBottom: 6
  }

  const twoColGridStyle = {
    display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12
  }

  const hideToggleStyle = {
    float: "right", color: "#2563EB", cursor: "pointer", fontSize: "0.72rem", fontWeight: 500
  }

  const searchBtnStyle = {
    width: "100%", height: 40, border: "1.5px solid #E5E7EB", borderRadius: 8,
    background: "#F9FAFB", color: "#374151", fontWeight: 600, fontSize: "0.85rem",
    cursor: "pointer", outline: "none", display: "flex", alignItems: "center", justifyContent: "center",
    transition: "background 0.2s"
  }

  const iconBtnStyle = {
    width: 32, height: 32, borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff",
    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
    color: "#6B7280", transition: "background 0.2s"
  }

  const renderDynamicPreview = (item) => {
    switch (item.type) {
      case "accommodation":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {item.address && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}><MapPin size={14} style={INLINE_ICON} />{item.address}</div>}
            {item.roomType && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}><BedDouble size={14} style={INLINE_ICON} />Room type: {item.roomType}</div>}
            <div style={twoColGridStyle}>
              {!item.checkInHideDate && item.checkInDate && (
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><LogIn size={13} style={INLINE_ICON} />Check in: {item.checkInDate} {item.checkInTime ? `${item.checkInTime}` : ""}</div>
              )}
              {!item.checkOutHideDate && item.checkOutDate && (
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><LogOut size={13} style={INLINE_ICON} />Check out: {item.checkOutDate} {item.checkOutTime ? `${item.checkOutTime}` : ""}</div>
              )}
            </div>
            {item.phone && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><Phone size={13} style={INLINE_ICON} />{item.phone}</div>}
            {item.website && <div style={{ fontSize: "0.85rem", color: "#2563EB" }}><Link size={13} style={INLINE_ICON} />{item.website}</div>}
          </div>
        )
      case "activity":
      case "meal":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {item.address && <div style={{ fontSize: "0.88rem", color: "#4B5563" }}><MapPin size={14} style={INLINE_ICON} />{item.address}</div>}
            <div style={twoColGridStyle}>
              {!item.hideDate && item.date && (
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><Calendar size={13} style={INLINE_ICON} />Date: {item.date} {item.time ? `${item.time}` : ""}</div>
              )}
              {item.duration && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><Hourglass size={13} style={INLINE_ICON} />Duration: {item.duration}</div>}
            </div>
            {item.phone && <div style={{ fontSize: "0.85rem", color: "#6B7280" }}><Phone size={13} style={INLINE_ICON} />{item.phone}</div>}
            {item.website && <div style={{ fontSize: "0.85rem", color: "#2563EB" }}><Link size={13} style={INLINE_ICON} />{item.website}</div>}
          </div>
        )
      case "transport":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8, borderLeft: "2px solid #E5E7EB", paddingLeft: 12 }}>
            <div>
              <div style={{ fontSize: "0.82rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>Departure</div>
              {item.depAddress && <div style={{ fontSize: "0.88rem", color: "#374151" }}><MapPin size={14} style={INLINE_ICON} />{item.depAddress}</div>}
              {!item.depHideDate && item.depDate && (
                <div style={{ fontSize: "0.82rem", color: "#6B7280" }}><Calendar size={13} style={INLINE_ICON} />{item.depDate} {item.depTime ? `${item.depTime}` : ""}</div>
              )}
            </div>
            <div>
              <div style={{ fontSize: "0.82rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>Arrival</div>
              {item.arrAddress && <div style={{ fontSize: "0.88rem", color: "#374151" }}><MapPin size={14} style={INLINE_ICON} />{item.arrAddress}</div>}
              {!item.arrHideDate && item.arrDate && (
                <div style={{ fontSize: "0.82rem", color: "#6B7280" }}><Calendar size={13} style={INLINE_ICON} />{item.arrDate} {item.arrTime ? `${item.arrTime}` : ""}</div>
              )}
            </div>
          </div>
        )
      case "flight":
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            {(item.airline || item.flightNumber) && (
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#111827" }}>
                <Plane size={14} style={INLINE_ICON} />{item.airline} {item.flightNumber}
              </div>
            )}
            <div style={twoColGridStyle}>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase" }}>Takeoff</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{item.depAirportCode}</div>
                {item.depAirportName && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.depAirportName}</div>}
                {!item.depHideDate && item.depDate && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.depDate} {item.depTime ? `${item.depTime}` : ""}</div>}
              </div>
              <div>
                <div style={{ fontSize: "0.8rem", color: "#9CA3AF", textTransform: "uppercase" }}>Landing</div>
                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{item.arrAirportCode}</div>
                {item.arrAirportName && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.arrAirportName}</div>}
                {!item.arrHideDate && item.arrDate && <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{item.arrDate} {item.arrTime ? `${item.arrTime}` : ""}</div>}
              </div>
            </div>
          </div>
        )
      case "bookingButton":
        return (
          <div style={{ marginTop: 12 }}>
            <a 
              href={item.buttonUrl || "#"} 
              target="_blank" 
              rel="noreferrer" 
              style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                height: 42, padding: "0 24px", background: "#2563EB", color: "#fff",
                borderRadius: 8, fontWeight: 600, fontSize: "0.9rem", textDecoration: "none"
              }}
            >
              {item.buttonText || "Book Now"}
            </a>
          </div>
        )
      case "highlight": {
        const color = item.highlightColor || "#FFFBEB";
        const colorMap = {
          "#F1F5F9": { border: "#CBD5E1", text: "#334155" },
          "#E0F2FE": { border: "#BAE6FD", text: "#0369A1" },
          "#DCFCE7": { border: "#BBF7D0", text: "#15803D" },
          "#FEF9C3": { border: "#FDE68A", text: "#78350F" },
          "#FFFBEB": { border: "#FDE68A", text: "#78350F" },
          "#FCE7F3": { border: "#FBCFE8", text: "#BE185D" },
          "#FFFFFF": { border: "#E2E8F0", text: "#334155" }
        };
        const theme = colorMap[color] || { border: "#E2E8F0", text: "#334155" };
        return (
          <div style={{ display: "flex", gap: 12, padding: "16px", background: color, border: `1.5px solid ${theme.border}`, borderRadius: 8, color: theme.text, fontSize: "0.85rem", marginTop: 12 }}>
            <Megaphone size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ lineHeight: 1.5, fontFamily: "inherit", flex: 1 }}>{item.description || item.highlightText}</div>
          </div>
        );
      }
      case "map": {
        const mapQuery = item.address || item.title || "";
        const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
        return (
          <div style={{ marginTop: 12, borderRadius: 8, overflow: "hidden", border: "1px solid #E2E8F0" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: "0.88rem", color: "#1E293B" }}>
                <MapIcon size={16} style={{ flexShrink: 0 }} />
                <span>{item.title || "Interactive Map"}</span>
                {item.address && <span style={{ fontWeight: 400, color: "#64748B", fontSize: "0.8rem" }}>({item.address})</span>}
              </div>
              {mapQuery && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#2563EB", fontSize: "0.8rem", textDecoration: "none", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  Open Maps <ExternalLink size={12} />
                </a>
              )}
            </div>
            {mapQuery ? (
              <iframe
                title={item.title || "Interactive Map"}
                src={embedUrl}
                width="100%"
                height="280"
                style={{ border: 0, display: "block" }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div style={{ padding: 24, textAlign: "center", color: "#64748B", background: "#F8FAFC", fontSize: "0.85rem" }}>
                Enter an address to display the interactive map preview.
              </div>
            )}
          </div>
        );
      }
      default:
        return null
    }
  }

  const renderDynamicItemFields = (item, updateItem) => {
    const selectableIcons = getSelectableIconsForType(item.type)
    
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Icon selector if applicable */}
        {selectableIcons.length > 0 && (
          <div style={{ position: "relative" }}>
            <label style={fieldLabelStyle}>Icon</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {selectableIcons.map(ic => (
                <button
                  key={ic.name}
                  type="button"
                  onClick={() => updateItem({ icon: ic.name })}
                  style={{
                    width: 36, height: 36, borderRadius: "50%",
                    border: item.icon === ic.name ? "2px solid #1E293B" : "1px solid #E2E8F0",
                    background: "#fff",
                    color: "#475569",
                    fontSize: "1rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                    outline: "none"
                  }}
                >
                  <ItineraryIcon name={ic.name} size={17} />
                </button>
              ))}
              <span 
                onClick={() => setIsMoreIconsOpen(prev => !prev)}
                style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748B", cursor: "pointer", marginLeft: 6, display: "inline-flex", alignItems: "center", gap: 2 }}
              >
                More <ChevronDown size={13} style={{ transform: isMoreIconsOpen ? "rotate(180deg)" : "none" }} />
              </span>
            </div>

            {/* Expanded Icons Popover Menu */}
            {isMoreIconsOpen && (
              <div style={{
                position: "absolute", left: 0, right: 0, top: 64, zIndex: 100,
                background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8,
                boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)", padding: 16,
                maxHeight: 300, overflowY: "auto"
              }}>
                {Object.entries(ALL_ICONS_BY_CATEGORY).map(([category, itemsList]) => (
                  <div key={category} style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{category}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
                      {itemsList.map(ic => (
                        <button
                          key={ic.name}
                          type="button"
                          onClick={() => {
                            updateItem({ icon: ic.name })
                            setIsMoreIconsOpen(false)
                          }}
                          style={{
                            width: 32, height: 32, borderRadius: "50%",
                            border: item.icon === ic.name ? "2px solid #1E293B" : "1px solid #E2E8F0",
                            background: "#fff",
                            color: "#475569",
                            fontSize: "0.95rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                            outline: "none"
                          }}
                        >
                          <ItineraryIcon name={ic.name} size={17} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Dynamic type fields */}
        {(() => {
          // Address search with suggestions (OpenStreetMap), the same as in the
          // itinerary builder. Library blocks had plain boxes labelled "Search
          // Google Maps" and dead "Search and Add" buttons (Agathe feedback 05/12).
          const addrId = `lib-addr-${activeItemIndex}`
          const focusAddress = () => {
            const el = document.getElementById(addrId)
            if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }) }
          }
          const searchButton = (label) => (
            <button type="button" style={searchBtnStyle} onClick={focusAddress} title="Search the address field below">{label}</button>
          )
          const addressSearch = (placeholder, field = "address") => (
            <LocationSearchInput
              key={`${addrId}-${field}`}
              inputId={field === "address" ? addrId : `${addrId}-${field}`}
              value={item[field] || ""}
              onChange={val => updateItem({ [field]: val })}
              onSelectPlace={place => updateItem(field === "address"
                ? { address: place.address, latitude: place.lat, longitude: place.lon, ...(item.title ? {} : { title: place.name }) }
                : { [field]: place.address })}
              placeholder={placeholder}
            />
          )
          switch (item.type) {
            case "accommodation":
              return (
                <>
                  <div>
                    {searchButton(t("crm.search_and_add_accommodation", "Search and Add Accommodation"))}
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    {addressSearch("Search an address or place…")}
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Check in date <span onClick={() => updateItem({ checkInHideDate: !item.checkInHideDate })} style={hideToggleStyle}>{item.checkInHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.checkInDate || ""} onChange={e => updateItem({ checkInDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Check in time</label>
                      <input type="time" value={item.checkInTime || ""} onChange={e => updateItem({ checkInTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Check out date <span onClick={() => updateItem({ checkOutHideDate: !item.checkOutHideDate })} style={hideToggleStyle}>{item.checkOutHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.checkOutDate || ""} onChange={e => updateItem({ checkOutDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Check out time</label>
                      <input type="time" value={item.checkOutTime || ""} onChange={e => updateItem({ checkOutTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Room type</label>
                    <input value={item.roomType || ""} onChange={e => updateItem({ roomType: e.target.value })} style={sidebarInputStyle} placeholder="Enter room type" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Phone number</label>
                    <input value={item.phone || ""} onChange={e => updateItem({ phone: e.target.value })} style={sidebarInputStyle} placeholder="Enter phone number" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Website</label>
                    <input value={item.website || ""} onChange={e => updateItem({ website: e.target.value })} style={sidebarInputStyle} placeholder="Enter website" />
                  </div>
                </>
              )
            case "activity":
              return (
                <>
                  <div>
                    {searchButton("Search and Add Attraction")}
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    {addressSearch("Search an address or place…")}
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Date <span onClick={() => updateItem({ hideDate: !item.hideDate })} style={hideToggleStyle}>{item.hideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.date || ""} onChange={e => updateItem({ date: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Time</label>
                      <input type="time" value={item.time || ""} onChange={e => updateItem({ time: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Duration</label>
                    <input value={item.duration || ""} onChange={e => updateItem({ duration: e.target.value })} style={sidebarInputStyle} placeholder="e.g. 1 hour 30 minutes, 30-60 minutes" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Phone number</label>
                    <input value={item.phone || ""} onChange={e => updateItem({ phone: e.target.value })} style={sidebarInputStyle} placeholder="Enter phone number" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Website</label>
                    <input value={item.website || ""} onChange={e => updateItem({ website: e.target.value })} style={sidebarInputStyle} placeholder="Enter website" />
                  </div>
                </>
              )
            case "meal":
              return (
                <>
                  <div>
                    {searchButton("Search and Add Restaurant")}
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Address</label>
                    {addressSearch("Search an address or place…")}
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Date <span onClick={() => updateItem({ hideDate: !item.hideDate })} style={hideToggleStyle}>{item.hideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.date || ""} onChange={e => updateItem({ date: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Time</label>
                      <input type="time" value={item.time || ""} onChange={e => updateItem({ time: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Phone number</label>
                    <input value={item.phone || ""} onChange={e => updateItem({ phone: e.target.value })} style={sidebarInputStyle} placeholder="Enter phone number" />
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Website</label>
                    <input value={item.website || ""} onChange={e => updateItem({ website: e.target.value })} style={sidebarInputStyle} placeholder="Enter website" />
                  </div>
                </>
              )
            case "transport":
              return (
                <>
                  <div>
                    <label style={fieldLabelStyle}>Transport mode</label>
                    <select
                      data-testid="transport-mode-select"
                      value={(getTransportMode(item) || {}).value || ""}
                      onChange={e => {
                        const mode = TRANSPORT_MODES.find(m => m.value === e.target.value)
                        updateItem(mode ? { transportMode: mode.value, icon: mode.icon } : { transportMode: "" })
                      }}
                      style={sidebarInputStyle}
                    >
                      <option value="">Choose a mode…</option>
                      {TRANSPORT_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div style={{ padding: "10px 0", borderBottom: "1px solid #F3F4F6", fontWeight: 600, color: "#111827" }}>Departure Point</div>
                  <div>
                    <label style={fieldLabelStyle}>Departure Address</label>
                    {addressSearch("Search a station, airport or address…", "depAddress")}
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Departure Date <span onClick={() => updateItem({ depHideDate: !item.depHideDate })} style={hideToggleStyle}>{item.depHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.depDate || ""} onChange={e => updateItem({ depDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Departure Time</label>
                      <input type="time" value={item.depTime || ""} onChange={e => updateItem({ depTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                  
                  <div style={{ padding: "10px 0", borderBottom: "1px solid #F3F4F6", fontWeight: 600, color: "#111827", marginTop: 10 }}>Arrival Point</div>
                  <div>
                    <label style={fieldLabelStyle}>Destination Address</label>
                    {addressSearch("Search a station, airport or address…", "arrAddress")}
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Arrival Date <span onClick={() => updateItem({ arrHideDate: !item.arrHideDate })} style={hideToggleStyle}>{item.arrHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.arrDate || ""} onChange={e => updateItem({ arrDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Arrival Time</label>
                      <input type="time" value={item.arrTime || ""} onChange={e => updateItem({ arrTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                </>
              )
            case "flight":
              return (
                <>
                  {/* The live flight search (Search and Add Flight) needs an itinerary to add the
                      flight to, so it lives in the itinerary builder; here airports autocomplete. */}
                  <div style={{ fontSize: "0.75rem", color: "#64748B", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 6, padding: "8px 10px", lineHeight: 1.45 }}>
                    Type an airport code or city to pick the airports. The live flight search (“Search and Add Flight”) is available once this block is in an itinerary.
                  </div>
                  <div>
                    <label style={fieldLabelStyle}>Title</label>
                    <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Airline</label>
                      <input value={item.airline || ""} onChange={e => updateItem({ airline: e.target.value })} style={sidebarInputStyle} placeholder="Airline name" />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Flight Number</label>
                      <input value={item.flightNumber || ""} onChange={e => updateItem({ flightNumber: e.target.value })} style={sidebarInputStyle} placeholder="e.g. AA123" />
                    </div>
                  </div>
                  
                  <div style={{ padding: "10px 0", borderBottom: "1px solid #F3F4F6", fontWeight: 600, color: "#111827" }}>Departure Flight Info</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <label style={fieldLabelStyle}>Departure airport (search code or city)</label>
                      <AirportAutocompleteInput
                        value={item.depAirportCode || ""}
                        placeholder="e.g. JFK, BCN…"
                        onChange={(code) => updateItem({ depAirportCode: code })}
                        onSelectAirport={(airport) => updateItem({ depAirportCode: airport.code, depAirportName: `${airport.name} (${airport.city}, ${airport.country})` })}
                      />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Dep Airport Name</label>
                      <input value={item.depAirportName || ""} onChange={e => updateItem({ depAirportName: e.target.value })} style={sidebarInputStyle} placeholder="Airport name" />
                    </div>
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Dep Date <span onClick={() => updateItem({ depHideDate: !item.depHideDate })} style={hideToggleStyle}>{item.depHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.depDate || ""} onChange={e => updateItem({ depDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Dep Time</label>
                      <input type="time" value={item.depTime || ""} onChange={e => updateItem({ depTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>

                  <div style={{ padding: "10px 0", borderBottom: "1px solid #F3F4F6", fontWeight: 600, color: "#111827", marginTop: 10 }}>Arrival Flight Info</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <label style={fieldLabelStyle}>Arrival airport (search code or city)</label>
                      <AirportAutocompleteInput
                        value={item.arrAirportCode || ""}
                        placeholder="e.g. CDG, LIS…"
                        onChange={(code) => updateItem({ arrAirportCode: code })}
                        onSelectAirport={(airport) => updateItem({ arrAirportCode: airport.code, arrAirportName: `${airport.name} (${airport.city}, ${airport.country})` })}
                      />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Arr Airport Name</label>
                      <input value={item.arrAirportName || ""} onChange={e => updateItem({ arrAirportName: e.target.value })} style={sidebarInputStyle} placeholder="Airport name" />
                    </div>
                  </div>
                  <div style={twoColGridStyle}>
                    <div>
                      <label style={fieldLabelStyle}>Arr Date <span onClick={() => updateItem({ arrHideDate: !item.arrHideDate })} style={hideToggleStyle}>{item.arrHideDate ? <><Eye size={12} style={INLINE_ICON} />Show</> : <><EyeOff size={12} style={INLINE_ICON} />Hide</>}</span></label>
                      <DateInput value={item.arrDate || ""} onChange={e => updateItem({ arrDate: e.target.value })} style={sidebarInputStyle} />
                    </div>
                    <div>
                      <label style={fieldLabelStyle}>Arr Time</label>
                      <input type="time" value={item.arrTime || ""} onChange={e => updateItem({ arrTime: e.target.value })} style={sidebarInputStyle} />
                    </div>
                  </div>
                </>
              )
            case "bookingButton":
              return (
                <>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <label style={{ ...fieldLabelStyle, marginBottom: 0 }}>Button label</label>
                      <span style={{ fontSize: "0.78rem", color: "#94A3B8" }}>{62 - (item.buttonText ?? "").length}</span>
                    </div>
                    <input 
                      value={item.buttonText ?? ""} 
                      onChange={e => updateItem({ buttonText: e.target.value.slice(0, 62) })} 
                      style={sidebarInputStyle} 
                      placeholder="Book Now"
                    />
                  </div>

                  <div>
                    <label style={{ ...fieldLabelStyle, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>Highlight color</span>
                      <span style={{ fontSize: "0.68rem", color: "#64748B", cursor: "pointer", border: "1px solid #CBD5E1", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }} title="Customize the background color accent of this button">i</span>
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, ...sidebarInputStyle, padding: "0 10px", background: "#fff", cursor: "pointer" }}>
                      <div style={{ width: 18, height: 18, borderRadius: "50%", background: item.highlightColor || "#334155", border: "1px solid #CBD5E1" }} />
                      <span style={{ fontSize: "0.85rem", color: "#374151" }}>{item.highlightColor || "#334155"}</span>
                    </div>
                  </div>

                  <div>
                    <label style={fieldLabelStyle}>Button text</label>
                    <select 
                      value={item.buttonTextTheme || "Light"} 
                      onChange={e => updateItem({ buttonTextTheme: e.target.value })} 
                      style={{ ...sidebarInputStyle, appearance: "none", backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: "no-repeat", backgroundPosition: "right 14px top 50%", backgroundSize: "10px auto" }}
                    >
                      <option value="Light">Light</option>
                      <option value="Dark">Dark</option>
                    </select>
                  </div>
                </>
              )
            case "highlight":
              return (
                <div>
                  <label style={fieldLabelStyle}>Color</label>
                  <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                    {[
                      { hex: "#F1F5F9", name: "gray" },
                      { hex: "#E0F2FE", name: "blue" },
                      { hex: "#DCFCE7", name: "green" },
                      { hex: "#FEF9C3", name: "yellow" },
                      { hex: "#FCE7F3", name: "pink" },
                      { hex: "#FFFFFF", name: "white" }
                    ].map(col => {
                      const isActive = (item.highlightColor || "#F1F5F9") === col.hex;
                      return (
                        <div
                          key={col.hex}
                          onClick={() => updateItem({ highlightColor: col.hex })}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            background: col.hex,
                            border: isActive ? "2px solid #2563EB" : "1.5px solid #CBD5E1",
                            cursor: "pointer",
                            transition: "all 0.15s"
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              )
            case "text":
            case "image":
            case "information":
              // These items have a title too (client 2.3).
              return (
                <div>
                  <label style={fieldLabelStyle}>{item.type === "image" ? "Image title / caption" : "Title"}</label>
                  <input
                    value={item.title || ""}
                    onChange={e => updateItem({ title: e.target.value })}
                    style={sidebarInputStyle}
                    placeholder={item.type === "text" ? "Title (optional)" : item.type === "image" ? "Image title or caption" : "e.g. Practical information"}
                    data-testid="lib-item-title"
                  />
                </div>
              )
            default:
              return (
                <div>
                  <label style={fieldLabelStyle}>Title</label>
                  <input value={item.title || ""} onChange={e => updateItem({ title: e.target.value })} style={sidebarInputStyle} />
                </div>
              )
          }
        })()}

        {/* Common fields: Description */}
        {item.type !== "image" && item.type !== "bookingButton" && (
          <div>
            <label style={fieldLabelStyle}>{item.type === "text" ? "Text" : "Description"}</label>
            {/* Formatting toolbar (same syntax as the itinerary builder) */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#F1F5F9", border: "1px solid #E2E8F0", borderBottom: "none", borderTopLeftRadius: 8, borderTopRightRadius: 8, padding: "6px 12px" }}>
              <div style={{ display: "flex", gap: 6, color: "#475569", fontSize: "0.9rem", fontWeight: 600 }} data-testid="lib-format-toolbar">
                {[
                  { k: "bold", label: "B", title: "Bold", style: {} },
                  { k: "italic", label: "I", title: "Italic", style: { fontStyle: "italic" } },
                  { k: "underline", label: "U", title: "Underline", style: { textDecoration: "underline" } },
                  { k: "strike", label: "S", title: "Strikethrough", style: { textDecoration: "line-through" } },
                  { k: "bullet", label: <List size={15} />, title: "Bulleted list", style: {} },
                  { k: "number", label: <ListOrdered size={15} />, title: "Numbered list", style: {} },
                  { k: "link", label: <Link size={14} />, title: "Insert link", style: {} },
                ].map(b => (
                  <button
                    key={b.k}
                    type="button"
                    title={b.title}
                    aria-label={b.title}
                    onMouseDown={e => e.preventDefault()}
                    onClick={() => applyLibFormat(b.k, updateItem)}
                    style={{ minWidth: 26, height: 26, border: "none", background: "transparent", borderRadius: 4, cursor: "pointer", color: "#475569", fontWeight: 700, fontFamily: "inherit", display: "inline-flex", alignItems: "center", justifyContent: "center", ...b.style }}
                  >
                    {b.label}
                  </button>
                ))}
                <button type="button" title="Emoji" aria-label="Emoji" onClick={() => setShowEmojiPicker(v => !v)} style={{ minWidth: 26, height: 26, border: "none", background: "transparent", borderRadius: 4, cursor: "pointer", color: "#475569", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Smile size={16} /></button>
              </div>
            </div>
            {showEmojiPicker && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 6, padding: 8, background: "#fff", border: "1px solid #E2E8F0", borderBottom: "none" }}>
                {["📍", "🏛️", "⭐", "✨", "🏨", "🍽️", "✈️", "🚗", "🗺️", "🎒", "⏳", "📅", "😊", "🏷️", "📸", "💡"].map(em => (
                  <button key={em} type="button" onClick={() => { insertLibEmoji(em, updateItem); setShowEmojiPicker(false) }} style={{ background: "transparent", border: "none", fontSize: "1.1rem", cursor: "pointer", padding: 4 }}>{em}</button>
                ))}
              </div>
            )}
            <textarea
              ref={descriptionRef}
              value={item.description || item.highlightText || ""}
              onChange={e => updateItem({ description: e.target.value, highlightText: e.target.value })}
              onBlur={e => {
                const fixed = normalizeInlineLinks(e.target.value)
                if (fixed !== e.target.value) updateItem({ description: fixed, highlightText: fixed })
              }}
              style={{ ...sidebarInputStyle, height: 140, borderTopLeftRadius: 0, borderTopRightRadius: 0, resize: "vertical", padding: 10 }}
              placeholder={item.type === "highlight" ? "Callout highlight message..." : "Enter details..."}
            />
          </div>
        )}

        {/* Images: upload / media library / website images, or import from a web page */}
        {(item.type === "accommodation" || item.type === "activity" || item.type === "meal" || item.type === "transport" || item.type === "flight" || item.type === "image") && (() => {
          const imgs = (Array.isArray(item.images) && item.images.length ? item.images : (item.image ? [item.image] : [])).filter(Boolean)
          const openPicker = () => setMediaPicker({ target: "item", index: activeItemIndex, itemId: item.id, multiple: true })
          return (
            <div>
              <label style={fieldLabelStyle}>Image(s)</label>
              {imgs.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8, marginBottom: 10 }}>
                  {imgs.map((url, i) => (
                    <div key={`${url}-${i}`} style={{ position: "relative", height: 80, borderRadius: 8, overflow: "hidden", border: i === 0 ? "2px solid #2563EB" : "1px solid #E2E8F0" }}>
                      <img src={url} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() => updateItem(it => {
                          const cur = (Array.isArray(it.images) && it.images.length ? it.images : (it.image ? [it.image] : [])).filter(Boolean)
                          const next = cur.filter((_, j) => j !== i)
                          return { images: next, image: next[0] || "" }
                        })}
                        style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,0.65)", color: "#fff", border: "none", borderRadius: "50%", width: 22, height: 22, cursor: "pointer", fontSize: "0.75rem", display: "flex", alignItems: "center", justifyContent: "center" }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div
                role="button"
                tabIndex={0}
                data-testid="lib-add-image"
                onClick={openPicker}
                onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPicker() } }}
                style={{ border: "1.5px dashed #E2E8F0", borderRadius: 12, padding: imgs.length ? "12px 16px" : "24px 16px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", background: "#FAFBFD" }}
              >
                <span style={{ fontSize: "1.3rem", color: "#64748B" }}>+</span>
                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#334155" }}>{imgs.length ? "Add more images" : "Add image"}</span>
                <span style={{ fontSize: "0.7rem", color: "#64748B" }}>Upload · media library · website images (max {uploadLimits.max_image_mb} MB)</span>
              </div>
              <div style={{ textAlign: "center", margin: "10px 0", fontSize: "0.78rem", color: "#64748B" }}>or</div>
              <button
                type="button"
                data-testid="lib-import-website"
                onClick={() => importImagesFromWebsite(activeItemIndex, item.id)}
                style={{ display: "block", margin: "0 auto", background: "transparent", border: "none", fontSize: "0.82rem", color: "#2563EB", cursor: "pointer", fontWeight: 600, fontFamily: "inherit" }}
              >
                <Link size={13} style={INLINE_ICON} />Import from website
              </button>
            </div>
          )
        })()}
      </div>
    )
  }

  const renderSectionEditor = () => {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827" }}>{t("crm.edit_section", "Edit section")}</h3>
        
        {/* Title */}
        <div>
          <label style={fieldLabelStyle}>Title</label>
          <input 
            value={form.title || ""} 
            onChange={e => updateForm({ title: e.target.value })} 
            style={sidebarInputStyle}
          />
        </div>

        {/* Subtitle */}
        <div>
          <label style={fieldLabelStyle}>Subtitle</label>
          <input 
            value={form.subtitle || ""} 
            onChange={e => updateForm({ subtitle: e.target.value })} 
            style={sidebarInputStyle}
          />
        </div>

        {/* Headline */}
        <div>
          <label style={fieldLabelStyle}>Headline</label>
          <textarea 
            value={form.headline || ""} 
            onChange={e => updateForm({ headline: e.target.value })} 
            style={{ ...sidebarInputStyle, height: 80, resize: "vertical", padding: 10 }}
          />
        </div>

        {/* Image */}
        <div>
          <label style={fieldLabelStyle}>Main Image</label>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              data-testid="lib-section-choose-image"
              onClick={() => setMediaPicker({ target: "section", multiple: false })}
              style={{ flex: 1, height: 42, border: "1.5px solid #2563EB", borderRadius: 8, background: "#EFF6FF", color: "#1D4ED8", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <Image size={15} /> Choose image
            </button>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageUpload} 
              style={{ display: "none" }} 
              id="block-section-image-upload" 
            />
            <label 
              htmlFor="block-section-image-upload" 
              style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                height: 42, padding: "0 16px", border: "1.5px solid #E5E7EB", borderRadius: 8,
                background: "#F9FAFB", color: "#374151", fontWeight: 600, fontSize: "0.85rem",
                cursor: "pointer", whiteSpace: "nowrap", gap: 6
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#E5E7EB"}
              onMouseLeave={e => e.currentTarget.style.background = "#F9FAFB"}
            >
              <Upload size={15} /> Upload
            </label>
          </div>
          <input 
            value={form.image || ""} 
            onChange={e => updateForm({ image: e.target.value })} 
            style={{ ...sidebarInputStyle, marginTop: 8, fontSize: "0.78rem", height: 36 }}
            placeholder="or paste an image URL"
            aria-label="Main image URL"
          />
          <div style={{ fontSize: "0.72rem", color: "#64748B", marginTop: 4 }}>
            {uploadingImage ? "Uploading cover image..." : `Upload, pick from the media library or website images · max ${uploadLimits.max_image_mb} MB`}
          </div>
        </div>

        {/* Items list */}
        <div>
          <label style={fieldLabelStyle}>Item(s)</label>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(form.items || []).map((item, idx) => (
              <div key={item.id || idx} style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, border: "1px solid #E5E7EB", borderRadius: 6, background: "#F9FAFB" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "#374151", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.title || "Untitled Item"}
                </span>
                <button onClick={() => moveItem(idx, -1)} disabled={idx === 0} style={iconBtnStyle}><ArrowUp size={14} /></button>
                <button onClick={() => moveItem(idx, 1)} disabled={idx === (form.items || []).length - 1} style={iconBtnStyle}><ArrowDown size={14} /></button>
                <button onClick={() => { setEditMode("item"); setActiveItemIndex(idx) }} style={iconBtnStyle}><Pencil size={14} /></button>
                <button onClick={() => deleteItem(idx)} style={{ ...iconBtnStyle, color: "#EF4444" }}><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <button 
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            style={{ 
              width: "100%", height: 72, border: "1px dashed #E5E7EB", borderRadius: 8, 
              background: "#fff", display: "flex", flexDirection: "column", alignItems: "center", 
              justifyContent: "center", gap: 6, cursor: "pointer", transition: "all 0.2s", marginTop: 12
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#2563EB" }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#E5E7EB" }}
          >
            <div style={{ border: "1px solid #94A3B8", borderRadius: 4, width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", color: "#64748B" }}>
              <Plus size={12} strokeWidth={2.5} />
            </div>
            <span style={{ fontSize: "0.78rem", fontWeight: 500, color: "#64748B", fontFamily: "inherit" }}>Add item</span>
          </button>
        </div>
      </div>
    )
  }

  const renderItemEditor = () => {
    const item = (form.items || [])[activeItemIndex]
    if (!item) return null

    // Merged into the LATEST copy of the item (safe after uploads / pickers).
    const updateItem = (updates) => updateItemAt(activeItemIndex, item.id, updates)

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #F3F4F6", paddingBottom: 14, marginBottom: 4 }}>
          <button onClick={() => { setEditMode("section"); setActiveItemIndex(null) }} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#6B7280" }}>
            <CornerDownLeft size={18} />
          </button>
          <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827" }}>Edit item</h3>
        </div>

        {renderDynamicItemFields(item, updateItem)}

        <button 
          onClick={() => { setEditMode("section"); setActiveItemIndex(null) }}
          style={{ width: "100%", marginTop: 12, height: 40, background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
        >
          Done
        </button>
      </div>
    )
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "#F3F4F6", zIndex: 1000, display: "flex", flexDirection: "column", fontFamily: "inherit" }}>
      {/* Top bar */}
      <div style={{ height: 64, background: "#1F2937", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", color: "#fff", borderBottom: "1px solid #374151", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "inherit", fontSize: "0.9rem" }}>
            <X size={20} /> {t("actions.close", "Close")}
          </button>
          <div style={{ width: 1, height: 24, background: "#4B5563" }} />
          <button onClick={undo} disabled={historyIndex <= 0} style={{ opacity: historyIndex <= 0 ? 0.4 : 1, background: "transparent", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Undo size={18} />
          </button>
          <button onClick={redo} disabled={historyIndex >= history.length - 1} style={{ opacity: historyIndex >= history.length - 1 ? 0.4 : 1, background: "transparent", border: "none", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Redo size={18} />
          </button>
        </div>
        <div style={{ fontWeight: 600, fontSize: "1.05rem" }}>{form.title || block.name}</div>
        <button onClick={handleSave} style={{ background: "#2563EB", border: "none", color: "#fff", height: 38, padding: "0 20px", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", fontSize: "0.85rem" }}>
          {t("actions.done", "Done")}
        </button>
      </div>

      {/* Split workspace */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        {/* Left pane: Live preview */}
        <div style={{ flex: 1, overflowY: "auto", padding: 40, display: "flex", justifyContent: "center", alignItems: "flex-start", background: "#E5E7EB" }}>
          <div style={{ width: "100%", maxWidth: 1000, background: "#fff", borderRadius: 12, boxShadow: "0 4px 24px rgba(0,0,0,0.06)", overflow: "hidden", display: "flex", minHeight: 600 }}>
            {/* Left cover image & title overlay (exactly like itinerary section split preview) */}
            <div 
              onClick={() => { setEditMode("section"); setActiveItemIndex(null) }}
              style={{ 
                width: "40%", 
                background: "#E6F3F5", 
                padding: "60px 40px", 
                display: "flex", 
                flexDirection: "column", 
                justifyContent: "space-between",
                borderRight: "1px solid #E2E8F0",
                backgroundImage: form.image ? `url(${form.image})` : "none",
                backgroundSize: "cover",
                backgroundPosition: "center",
                position: "relative",
                color: form.image ? "#fff" : "#334155",
                cursor: "pointer",
                boxSizing: "border-box",
                minHeight: 600,
                outline: editMode === "section" ? "2.5px solid #00A6C4" : "none",
                outlineOffset: "-2.5px"
              }}
            >
              {form.image && (
                <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)", zIndex: 1 }} />
              )}
              {/* Floating vertical control toolbar for main block in library */}
              {editMode === "section" && (
                <div 
                  style={{
                    position: "absolute",
                    right: -16,
                    top: "50%",
                    transform: "translateY(-50%)",
                    zIndex: 100,
                    display: "flex",
                    flexDirection: "column",
                    background: "#fff",
                    border: "1.5px solid #E2E8F0",
                    borderRadius: 8,
                    padding: "8px 4px",
                    gap: 12,
                    alignItems: "center",
                    boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
                    width: 32,
                    boxSizing: "border-box"
                  }} 
                  onClick={e => e.stopPropagation()}
                >
                  <button 
                    disabled={true} 
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#CBD5E1",
                      cursor: "not-allowed",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                      borderRadius: 4,
                      outline: "none"
                    }}
                    title="Move Up (Disabled)"
                  >
                    <ArrowUp size={16} strokeWidth={2.5} />
                  </button>
                  <button 
                    disabled={true} 
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#CBD5E1",
                      cursor: "not-allowed",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                      borderRadius: 4,
                      outline: "none"
                    }}
                    title="Move Down (Disabled)"
                  >
                    <ArrowDown size={16} strokeWidth={2.5} />
                  </button>
                  <button 
                    onClick={() => onDuplicate && onDuplicate()} 
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#475569",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                      borderRadius: 4,
                      transition: "all 0.15s",
                      outline: "none"
                    }}
                    title="Duplicate Block"
                  >
                    <Copy size={16} strokeWidth={2.2} />
                  </button>
                  <button 
                    onClick={clearBlockContent} 
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#475569",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                      borderRadius: 4,
                      transition: "all 0.15s",
                      outline: "none"
                    }}
                    title="Clear block content"
                  >
                    <Eraser size={16} strokeWidth={2} />
                  </button>
                  <button 
                    onClick={() => onDelete && onDelete()} 
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#EF4444",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                      borderRadius: 4,
                      transition: "all 0.15s",
                      outline: "none"
                    }}
                    title="Delete Block"
                  >
                    <Trash2 size={16} strokeWidth={2.2} />
                  </button>
                </div>
              )}
              <div style={{ position: "relative", zIndex: 2 }}>
                <h2 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 300, textTransform: "uppercase", letterSpacing: "0.1em", lineHeight: 1.3 }}>
                  {form.title || "Untitled Block"}
                </h2>
                {form.subtitle && (
                  <p style={{ margin: "10px 0 0", fontSize: "0.85rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: form.image ? "#E2E8F0" : "#2563EB" }}>
                    {form.subtitle}
                  </p>
                )}
              </div>
              <div style={{ position: "relative", zIndex: 2, fontSize: "0.8rem", opacity: 0.8, fontWeight: 500 }}>
                {t("crm.click_to_edit_section", "Click cover to edit Section Info")}
              </div>
            </div>

            {/* Right content area */}
            <div style={{ width: "60%", padding: "48px 40px", display: "flex", flexDirection: "column", boxSizing: "border-box" }}>
              {/* Headline */}
              {form.headline && (
                <div 
                  onClick={() => { setEditMode("section"); setActiveItemIndex(null) }}
                  style={{ cursor: "pointer", padding: "8px", borderRadius: 6, border: "2px dashed transparent", marginBottom: 24, transition: "border-color 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = "#2563EB"}
                  onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}
                >
                  <p style={{ margin: 0, fontSize: "1.08rem", color: "#374151", lineHeight: 1.6 }}>
                    {form.headline}
                  </p>
                </div>
              )}

              {/* List Items */}
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {(form.items || []).map((item, idx) => {
                  const isItemActive = editMode === "item" && activeItemIndex === idx;
                  return (
                    <div 
                      key={item.id || idx}
                      onClick={() => { setEditMode("item"); setActiveItemIndex(idx) }}
                      style={{ 
                        cursor: "pointer", 
                        padding: "16px", 
                        borderRadius: 8, 
                        border: isItemActive ? "2.5px solid #00A6C4" : "1.5px solid #E5E7EB", 
                        background: isItemActive ? "#F0FDFA" : "transparent", 
                        transition: "all 0.2s",
                        position: "relative"
                      }}
                      onMouseEnter={e => { if (!isItemActive) e.currentTarget.style.borderColor = "#2563EB" }}
                      onMouseLeave={e => { if (!isItemActive) e.currentTarget.style.borderColor = "transparent" }}
                    >
                      {/* Floating vertical control toolbar for item (Move Up, Move Down, Duplicate, Clear, Delete) */}
                      {isItemActive && (
                        <div 
                          style={{
                            position: "absolute",
                            right: -16,
                            top: "50%",
                            transform: "translateY(-50%)",
                            zIndex: 100,
                            display: "flex",
                            flexDirection: "column",
                            background: "#fff",
                            border: "1.5px solid #E2E8F0",
                            borderRadius: 8,
                            padding: "8px 4px",
                            gap: 12,
                            alignItems: "center",
                            boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
                            width: 32,
                            boxSizing: "border-box"
                          }} 
                          onClick={e => e.stopPropagation()}
                        >
                          <button 
                            onClick={() => moveItem(idx, -1)} 
                            disabled={idx === 0} 
                            style={{
                              background: "transparent",
                              border: "none",
                              color: idx === 0 ? "#CBD5E1" : "#475569",
                              cursor: idx === 0 ? "not-allowed" : "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: 4,
                              borderRadius: 4,
                              transition: "all 0.15s",
                              outline: "none"
                            }}
                            title="Move Up"
                          >
                            <ArrowUp size={16} strokeWidth={2.5} />
                          </button>
                          <button 
                            onClick={() => moveItem(idx, 1)} 
                            disabled={idx === (form.items || []).length - 1} 
                            style={{
                              background: "transparent",
                              border: "none",
                              color: idx === (form.items || []).length - 1 ? "#CBD5E1" : "#475569",
                              cursor: idx === (form.items || []).length - 1 ? "not-allowed" : "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: 4,
                              borderRadius: 4,
                              transition: "all 0.15s",
                              outline: "none"
                            }}
                            title="Move Down"
                          >
                            <ArrowDown size={16} strokeWidth={2.5} />
                          </button>
                          <button 
                            onClick={() => duplicateItem(idx)} 
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "#475569",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: 4,
                              borderRadius: 4,
                              transition: "all 0.15s",
                              outline: "none"
                            }}
                            title="Duplicate"
                          >
                            <Copy size={16} strokeWidth={2.2} />
                          </button>
                          <button 
                            onClick={() => clearItem(idx)} 
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "#475569",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: 4,
                              borderRadius: 4,
                              transition: "all 0.15s",
                              outline: "none"
                            }}
                            title="Clear content"
                          >
                            <Eraser size={16} strokeWidth={2} />
                          </button>
                          <button 
                            onClick={() => deleteItem(idx)} 
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "#EF4444",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: 4,
                              borderRadius: 4,
                              transition: "all 0.15s",
                              outline: "none"
                            }}
                            title="Delete"
                          >
                            <Trash2 size={16} strokeWidth={2.2} />
                          </button>
                        </div>
                      )}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, color: "#111827", fontSize: "1.05rem", marginBottom: 8 }}>
                        <ItineraryIcon name={item.icon} size={18} style={{ flexShrink: 0, color: "#475569" }} />
                        <span>{item.title}</span>
                      </div>
                      {renderDescriptionContent(item.description, item.title)}
                      {renderDynamicPreview(item)}
                    </div>
                  )
                })}

                {/* Add Item canvas trigger box */}
                <button 
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setIsAddModalOpen(true) }}
                  style={{ 
                    width: "100%", height: 38, border: "1.5px dashed #2563EB", borderRadius: 8, 
                    background: "#fff", color: "#2563EB", fontWeight: 600, cursor: "pointer", 
                    fontSize: "0.85rem", display: "flex", alignItems: "center", justifyContent: "center", 
                    gap: 6, marginTop: 8 
                  }}
                >
                  <Plus size={16} /> Add Item
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right pane: Sidebar panel */}
        <div style={{ width: 420, borderLeft: "1px solid #E5E7EB", background: "#fff", display: "flex", flexDirection: "column", overflowY: "auto", padding: 24, flexShrink: 0 }}>
          {editMode === "section" ? renderSectionEditor() : renderItemEditor()}
        </div>
      </div>

      {/* Add Item Centered Modal */}
      {isAddModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(17, 24, 39, 0.6)", backdropFilter: "blur(4px)" }}>
          <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 720, padding: "28px 32px", overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.15)", position: "relative" }}>
            {/* Modal Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <span style={{ fontWeight: 600, color: "#1E293B", fontSize: "1.05rem", fontFamily: "inherit" }}>Add item</span>
              <button onClick={() => setIsAddModalOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
                <X size={20} />
              </button>
            </div>

            {/* Search Bar */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ position: "relative" }}>
                <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                <input 
                  placeholder="Search library items" 
                  style={{ width: "100%", height: 42, paddingLeft: 40, paddingRight: 14, border: "1.5px solid #E2E8F0", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", boxSizing: "border-box" }} 
                />
              </div>
            </div>

            {/* Grid of Types */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", rowGap: 28, columnGap: 12, paddingBottom: 12 }}>
              {[
                { value: "accommodation", label: "Accommodation", icon: <Bed size={26} strokeWidth={1.5} /> },
                { value: "activity",      label: "Activity",      icon: <Camera size={26} strokeWidth={1.5} /> },
                { value: "meal",          label: "Meal",          icon: <Utensils size={26} strokeWidth={1.5} /> },
                { value: "transport",     label: "Transport",     icon: <Car size={26} strokeWidth={1.5} /> },
                { value: "flight",        label: "Flight",        icon: <Plane size={26} strokeWidth={1.5} /> },
                { value: "information",   label: "Information",   icon: <Info size={26} strokeWidth={1.5} /> },
                { value: "text",          label: "Text",          icon: <span style={{ fontSize: "1.45rem", fontWeight: 700, fontFamily: "sans-serif" }}>Aa</span> },
                { value: "highlight",     label: "Highlight",     icon: <Megaphone size={26} strokeWidth={1.5} /> },
                { value: "image",         label: "Image",         icon: <Image size={26} strokeWidth={1.5} /> },
                { value: "bookingButton", label: "Booking Button", icon: <MousePointer size={26} strokeWidth={1.5} /> }
              ].map(type => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => handleSelectItemType(type.value)}
                  style={{
                    border: "none", background: "transparent", cursor: "pointer", outline: "none",
                    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                    gap: 12, padding: "8px 4px", borderRadius: 8, transition: "transform 0.15s, color 0.15s",
                    color: "#475569"
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = "#2563EB"
                    e.currentTarget.style.transform = "scale(1.05)"
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = "#475569"
                    e.currentTarget.style.transform = "scale(1)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 32 }}>
                    {type.icon}
                  </div>
                  <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "inherit", textAlign: "center", whiteSpace: "nowrap", fontFamily: "inherit" }}>
                    {type.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Image picker: upload / media library / website images (client 2.7) */}
      <MediaPicker
        open={Boolean(mediaPicker)}
        multiple={Boolean(mediaPicker?.multiple)}
        title={mediaPicker?.target === "section" ? "Block image" : "Add images"}
        onClose={() => setMediaPicker(null)}
        onSelect={(urls) => {
          const mp = mediaPicker
          if (!mp || !urls || urls.length === 0) return
          if (mp.target === "section") updateForm({ image: urls[0] })
          else addImagesToItem(mp.index, mp.itemId, urls)
        }}
      />
    </div>
  )
}

export default function ItinerariesPage({ embed = false, embeddedTab = null }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { tab, id } = useParams()
  const [activeCategory, setActiveCategory] = useState("itineraries")
  const [isAddBlockTypeModalOpen, setAddBlockTypeModalOpen] = useState(false)

  useEffect(() => {
    if (embed) {
      if (embeddedTab) {
        setActiveCategory(embeddedTab)
      }
    } else if (tab) {
      if (["itineraries", "library", "opportunities", "archived"].includes(tab)) {
        setActiveCategory(tab)
      }
    } else {
      const path = window.location.pathname
      if (path.startsWith("/itineraries/library") || path.startsWith("/library/library") || path.includes("/editor/library")) {
        setActiveCategory("library")
      } else if (path.startsWith("/itineraries/opportunities") || path.startsWith("/library/opportunities")) {
        setActiveCategory("opportunities")
      } else if (path.startsWith("/itineraries/archived") || path.startsWith("/library/archived") || path.startsWith("/archived-itineraries")) {
        setActiveCategory("archived")
      } else {
        setActiveCategory("itineraries")
      }
    }
  }, [embed, embeddedTab, tab, navigate])

  const [view, setView] = useState("list")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editItinerary, setEditItinerary] = useState(null)
  const [viewItinerary, setViewItinerary] = useState(null)
  const [activeItinerary, setActiveItinerary] = useState(null)
  const [recordPaymentDoc, setRecordPaymentDoc] = useState(null)
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filters, setFilters] = useState({ statuses: [], onlyMine: false })
  const currentUser = authApi.getUser()

  // Library state
  const [blocks, setBlocks] = useState([])
  const [blocksLoading, setBlocksLoading] = useState(false)
  const [libSearch, setLibSearch] = useState("")
  const [libTypeFilter, setLibTypeFilter] = useState("")
  const [blockFormModal, setBlockFormModal] = useState(null) // null | "new" | block-object
  const [previewBlock, setPreviewBlock] = useState(null)
  const [editingBlock, setEditingBlock] = useState(null)

  useEffect(() => {
    if (id) {
      const isLibraryEditor = window.location.pathname.includes("/editor/library");
      if (isLibraryEditor) {
        const fetchOneBlock = async () => {
          try {
            // Stored texts, not the machine translation of the admin UI language (client 2.3)
            const block = await libraryBlocksApi.getSource(id)
            if (block) {
              setEditingBlock(block)
            }
          } catch (e) {
            console.error("Failed to fetch library block for editing by id", e)
          }
        }
        fetchOneBlock()
      } else {
        const fetchOneItinerary = async () => {
          try {
            // The builder edits the stored (source-language) document, never the
            // machine translation of the admin UI language (client 2.3).
            const doc = await itineraryDocsApi.getSource(id)
            if (doc) {
              setActiveItinerary(doc)
            }
          } catch (e) {
            console.error("Failed to fetch itinerary for editing by id", e)
          }
        }
        fetchOneItinerary()
      }
    } else {
      setEditingBlock(null)
      setActiveItinerary(null)
    }
  }, [id])

  const fetchDocs = useCallback(async () => {
    setLoading(true)
    try {
      // Source texts: the list feeds the edit/duplicate forms, which save them back.
      const data = await itineraryDocsApi.list({ translate: "false", lang: "en" })
      setDocs(data)
    } catch (e) {
      console.error("Failed to load itineraries", e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDocs() }, [fetchDocs])

  const handleStatusChange = async (id, status) => {
    setDocs(prev => prev.map(d => d.id === id ? { ...d, status } : d))
    try {
      await itineraryDocsApi.update(id, { status })
    } catch (e) {
      console.error("Failed to update status", e)
      fetchDocs()
    }
  }

  const handleDuplicate = async (id) => {
    try {
      const newDoc = await itineraryDocsApi.duplicate(id)
      setDocs(prev => [newDoc, ...prev])
    } catch (e) { console.error("Failed to duplicate", e) }
  }

  const handleArchive = async (id) => {
    setDocs(prev => prev.map(d => d.id === id ? { ...d, category: "archived" } : d))
    try {
      await itineraryDocsApi.update(id, { category: "archived" })
    } catch (e) { console.error("Failed to archive", e); fetchDocs() }
  }

  const handleUnarchive = async (id) => {
    setDocs(prev => prev.map(d => d.id === id ? { ...d, category: "itinerary" } : d))
    try {
      await itineraryDocsApi.update(id, { category: "itinerary" })
    } catch (e) { console.error("Failed to unarchive", e); fetchDocs() }
  }

  const handleDelete = async (id) => {
    setDocs(prev => prev.filter(d => d.id !== id))
    try {
      await itineraryDocsApi.delete(id)
    } catch (e) { console.error("Failed to delete", e); fetchDocs() }
  }

  const handleCreate = async (formData) => {
    try {
      const initialSections = getDefaultSections(formData.name, formData.destination)
      const payload = {
        ...formData,
        description: (formData.description && formData.description.trim())
          ? formData.description.trim()
          : JSON.stringify(initialSections)
      }
      const doc = await itineraryDocsApi.create(payload)
      setDocs(prev => [doc, ...prev])
      setIsCreateModalOpen(false)
      navigate(`/i/editor/itenary/${doc.id}`)
    } catch (e) { console.error("Failed to create", e) }
  }

  const handleQuickCreate = async () => {
    try {
      const initialSections = getDefaultSections("Untitled Itinerary")
      const doc = await itineraryDocsApi.create({
        name: "Untitled Itinerary",
        status: "Draft",
        description: JSON.stringify(initialSections)
      })
      setDocs(prev => [doc, ...prev])
      navigate(`/i/editor/itenary/${doc.id}`)
    } catch (e) {
      console.error("Failed to quickly create itinerary", e)
    }
  }

  const handleUpdate = async (id, formData) => {
    try {
      const updated = await itineraryDocsApi.update(id, formData)
      setDocs(prev => prev.map(d => d.id === id ? updated : d))
      setEditItinerary(null)
    } catch (e) { console.error("Failed to update itinerary", e) }
  }

  const handleRecordPaymentConfirm = async (paymentData) => {
    try {
      await paymentsApi.createManual(paymentData)
      setRecordPaymentDoc(null)
      alert("Payment recorded successfully! Redirecting to Payments portal...")
      navigate("/payments")
    } catch (e) {
      console.error("Failed to record manual payment:", e)
      alert("Failed to record payment. Please try again.")
    }
  }

  const fetchBlocks = useCallback(async () => {
    setBlocksLoading(true)
    try {
      const data = await libraryBlocksApi.listSource()
      setBlocks(data)
    } catch (e) { console.error("Failed to load library blocks", e) }
    finally { setBlocksLoading(false) }
  }, [])

  useEffect(() => {
    if (activeCategory === "library") fetchBlocks()
  }, [activeCategory, fetchBlocks])

  const handleBlockSave = async (formData) => {
    try {
      const isEdit = Boolean(blockFormModal && typeof blockFormModal === "object" && blockFormModal.id && !blockFormModal.isNew)
      if (isEdit) {
        const updated = await libraryBlocksApi.update(blockFormModal.id, formData)
        setBlocks(prev => prev.map(b => b.id === updated.id ? updated : b))
        setBlockFormModal(null)
      } else {
        // Prepare structured content payload with initial item
        let contentPayload = formData.content
        let parsed = null
        if (contentPayload && typeof contentPayload === "string") {
          try { parsed = JSON.parse(contentPayload) } catch {}
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          const typeIcons = {
            accommodation: "bed", activity: "camera", meal: "utensils",
            transport: "car", flight: "airplane", information: "info",
            text: "info", highlight: "info", image: "camera", bookingButton: "info"
          }
          const initialData = {
            title: formData.name,
            subtitle: "",
            headline: formData.content || "",
            image: "",
            items: [
              {
                id: "item-" + Math.random().toString(36).substring(2, 9),
                type: formData.block_type || "accommodation",
                title: formData.name,
                icon: typeIcons[formData.block_type] || "info",
                description: formData.content || "",
                images: [],
              }
            ]
          }
          contentPayload = JSON.stringify(initialData)
        }
        const created = await libraryBlocksApi.create({
          name: formData.name,
          block_type: formData.block_type || "custom",
          content: contentPayload,
        })
        setBlocks(prev => [created, ...prev])
        setBlockFormModal(null)
        navigate(`/i/editor/library/${created.id}`)
      }
    } catch (e) {
      console.error("Failed to save block", e)
      alert(e.message || "Failed to save block. Please check that you are logged in.")
    }
  }

  const handleBlockDuplicate = async (id) => {
    try {
      const dup = await libraryBlocksApi.duplicate(id)
      setBlocks(prev => [dup, ...prev])
    } catch (e) { console.error("Failed to duplicate block", e) }
  }

  const handleBlockDelete = async (id) => {
    setBlocks(prev => prev.filter(b => b.id !== id))
    try { await libraryBlocksApi.delete(id) }
    catch (e) { console.error("Failed to delete block", e); fetchBlocks() }
  }

  const filteredBlocks = blocks.filter(b => {
    const matchSearch = !libSearch.trim() || b.name.toLowerCase().includes(libSearch.toLowerCase())
    const matchType = !libTypeFilter || b.block_type === libTypeFilter
    return matchSearch && matchType
  })

  const itineraryDocs = docs.filter(d => d.category === "itinerary")
  const libraryDocs   = blocks  // library blocks come from their own API
  const archivedDocs  = docs.filter(d => d.category === "archived")

  const applyFilters = (list) => {
    let result = list
    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase()
      result = result.filter(d =>
        d.name.toLowerCase().includes(lower) ||
        (d.customer_name || "").toLowerCase().includes(lower)
      )
    }
    if (filters.statuses.length > 0) {
      const lowerStatuses = filters.statuses.map(s => s.toLowerCase())
      result = result.filter(d => lowerStatuses.includes((d.status || "").toLowerCase()))
    }
    if (filters.onlyMine && currentUser?.id) {
      result = result.filter(d => d.owner_id === currentUser.id)
    }
    return result
  }

  const visibleItineraries = applyFilters(itineraryDocs)

  const CATEGORIES = [
    { id: "itineraries", label: t("nav.itineraries", "Itineraries"), count: itineraryDocs.length, icon: FileText },
    { id: "library",     label: t("nav.library", "Library"),     count: libraryDocs.length || null, icon: BookOpen },
    { id: "opportunities", label: t("nav.opportunities", "Opportunities"), icon: Briefcase },
    { id: "archived",    label: t("nav.archived_itineraries", "Archived Itineraries"), count: archivedDocs.length, icon: Archive },
  ]

  const cardGroups = [
    { title: "Draft",     color: "#2563EB", bg: "#E0F2FE" },
    { title: "Shared",    color: "#F97316", bg: "#FFF7ED" },
    { title: "Confirmed", color: "#22C55E", bg: "#DCFCE7" },
  ]

  if (activeItinerary) {
    return (
      <ItineraryEditor 
        key={activeItinerary.id}
        itinerary={activeItinerary}
        onClose={() => {
          fetchDocs()
          navigate("/itineraries")
        }}
        currentUser={currentUser}
      />
    )
  }

  const content = (
    <div style={{ display: "flex", flex: 1, minWidth: 0, overflow: "hidden", height: "100%" }}>
      <style>{`.row-hovered { background: #F9FAFB !important; }`}</style>

      {!embed && (
        <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 16px" }}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {CATEGORIES.map(cat => {
              const active = cat.id === activeCategory
              const IconComp = cat.icon
              return (
                <li key={cat.id}>
                  <button
                    onClick={() => {
                      if (!embed) {
                        navigate(cat.id === "itineraries" ? "/itineraries" : `/itineraries/${cat.id}`)
                      } else {
                        setActiveCategory(cat.id)
                      }
                    }}
                    style={{
                      ...s.sidebarBtn(active),
                      background: active ? "#EFF6FF" : "transparent",
                      color: active ? "#2563EB" : "#4B5563",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background = "#F9FAFB" }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent" }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      {IconComp && <IconComp size={16} color={active ? "#2563EB" : "#6B7280"} />}
                      <span>{cat.label}</span>
                      {cat.count != null && cat.count > 0 && (
                        <span style={{
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          background: active ? "#DBEAFE" : "#F3F4F6",
                          color: active ? "#1D4ED8" : "#6B7280",
                          borderRadius: 12,
                          padding: "2px 8px",
                          marginLeft: 4
                        }}>
                          {cat.count}
                        </span>
                      )}
                    </span>
                    {active && <span style={{ color: "#2563EB", fontWeight: 700, fontSize: "0.85rem" }}>&gt;</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </aside>
      )}

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: embed ? "0px" : "24px 32px", overflowY: "auto" }}>

        {/* ── ITINERARIES TAB ── */}
        {activeCategory === "itineraries" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("nav.itineraries", "Itineraries")}</h1>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
              <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
                <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB" }} />
                <input
                  placeholder={t("crm.search_itineraries_placeholder", "Search for itineraries and customers")}
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
                <FiltersPopover filters={filters} onApply={setFilters} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <button
                  onClick={handleQuickCreate}
                  style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  + {t("crm.create_new_itinerary", "Create New Itinerary")}
                </button>
              </div>
            </div>

            {loading ? (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "40vh", color: "#9CA3AF", fontFamily: "inherit" }}>
                {t("crm.loading_itineraries", "Loading itineraries...")}
              </div>
            ) : view === "list" ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "visible" }}>
                {visibleItineraries.length === 0 ? (
                  <div style={{ padding: "60px 24px", textAlign: "center", color: "#9CA3AF", fontFamily: "inherit" }}>
                    {searchTerm || filters.statuses.length > 0 ? t("crm.no_itineraries_match", "No itineraries match your filters.") : t("crm.no_itineraries_yet", "No itineraries yet. Create your first one!")}
                  </div>
                ) : (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid #E5E7EB" }}>
                        {["Name","Customer","Status","Owner","Last Updated"].map(h => {
                          const headerTranslations = {
                            "Name": t("crm.itinerary_name", "Name"),
                            "Customer": t("crm.customer", "Customer"),
                            "Status": t("crm.status", "Status"),
                            "Owner": t("crm.owner", "Owner"),
                            "Last Updated": t("crm.last_updated", "Last Updated")
                          }
                          return (
                            <th key={h} style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: "0.8rem" }}>{headerTranslations[h]}</th>
                          )
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleItineraries.map((row, i) => (
                        <ItineraryListRow
                          key={row.id}
                          row={row}
                          isLast={i === visibleItineraries.length - 1}
                          onStatusChange={handleStatusChange}
                          onDuplicate={handleDuplicate}
                          onArchive={handleArchive}
                          onDelete={handleDelete}
                          onEdit={(doc) => navigate(`/i/editor/itenary/${doc.id}`)}
                          onRowClick={(doc) => navigate(`/i/editor/itenary/${doc.id}`)}
                          onView={setViewItinerary}
                          onRecordPayment={setRecordPaymentDoc}
                        />
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
                {cardGroups.map(col => {
                  const colDocs = visibleItineraries.filter(d => d.status === col.title)
                  return (
                    <div key={col.title} style={{ background: "#F9FAFB", borderRadius: 8, padding: 16, border: "1px solid #E5E7EB", minHeight: "60vh" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                        <span style={{ padding: "4px 12px", background: col.bg, color: col.color, borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, fontFamily: "inherit" }}>{col.title}</span>
                        <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontWeight: 600 }}>{colDocs.length}</span>
                      </div>
                      {colDocs.map(row => (
                        <CardItem
                          key={row.id}
                          row={row}
                          onStatusChange={handleStatusChange}
                          onDuplicate={handleDuplicate}
                          onArchive={handleArchive}
                          onDelete={handleDelete}
                          onEdit={setEditItinerary}
                          onView={setViewItinerary}
                          onRecordPayment={setRecordPaymentDoc}
                        />
                      ))}
                      {colDocs.length === 0 && (
                        <div style={{ textAlign: "center", color: "#D1D5DB", paddingTop: 40, fontSize: "0.8rem", fontFamily: "inherit" }}>No items</div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* ── LIBRARY TAB ── */}
        {activeCategory === "library" && (
          <>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <div>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("nav.library", "Library")}</h1>
              </div>
              <button 
                onClick={() => setAddBlockTypeModalOpen(true)}
                style={{ height: 40, padding: "0 18px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", transition: "background 0.2s" }}
                onMouseEnter={e => e.currentTarget.style.background = "#1D4ED8"}
                onMouseLeave={e => e.currentTarget.style.background = "#2563EB"}
              >
                <span>+</span> {t("crm.create_block", "Create Block")}
              </button>
            </div>

            {/* Search */}
            <div style={{ position: "relative", marginBottom: 24 }}>
              <Search size={16} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB" }} />
              <input
                value={libSearch}
                onChange={e => setLibSearch(e.target.value)}
                placeholder={t("crm.search_library_placeholder", "Search for library contents")}
                style={{ width: "100%", height: 44, paddingLeft: 40, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.9rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
              />
            </div>

            {blocksLoading ? (
              <div style={{ textAlign: "center", color: "#9CA3AF", paddingTop: 60, fontFamily: "inherit" }}>{t("crm.loading", "Loading...")}</div>
            ) : filteredBlocks.length === 0 ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "60px 24px", textAlign: "center" }}>
                <Library size={32} style={{ marginBottom: 12, color: "#94A3B8" }} />
                <p style={{ fontFamily: "inherit", fontWeight: 600, color: "#4B5563", margin: "0 0 6px" }}>
                  {t("crm.no_library_found", "No library contents found.")}
                </p>
              </div>
            ) : (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "inherit" }}>
                  <thead>
                    <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                      <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#4B5563", fontSize: "0.85rem" }}>
                        {t("crm.internal_name", "Internal name")}
                      </th>
                      <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#4B5563", fontSize: "0.85rem" }}>
                        {t("crm.last_updated", "Last Updated")}
                      </th>
                      <th style={{ padding: "16px 24px", textAlign: "right" }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBlocks.map((block, i) => (
                      <tr 
                        key={block.id} 
                        style={{ borderBottom: i === filteredBlocks.length - 1 ? "none" : "1px solid #E5E7EB", background: "#fff", cursor: "pointer", transition: "background 0.2s" }}
                        onClick={() => navigate(`/i/editor/library/${block.id}`)}
                        onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                        onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                      >
                        <td style={{ padding: "12px 24px", display: "flex", alignItems: "center" }}>
                          <img src={getBlockImage(block)} style={{ width: 80, height: 48, borderRadius: 6, objectFit: "cover", marginRight: 16 }} />
                          <span style={{ fontWeight: 500, color: "#374151", fontSize: "0.9rem" }}>{block.name}</span>
                        </td>
                        <td style={{ padding: "12px 24px", color: "#6B7280", fontSize: "0.85rem" }}>
                          {formatUpdated(block.updated_at || block.created_at)}
                        </td>
                        <td style={{ padding: "12px 24px", textAlign: "right" }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
                            <ThreeDotsMenu options={[
                              { label: t("actions.edit", "Edit"),      onClick: () => navigate(`/i/editor/library/${block.id}`) },
                              { label: t("crm.duplicate", "Duplicate"), onClick: () => handleBlockDuplicate(block.id) },
                              { label: t("crm.delete", "Delete"),    onClick: () => handleBlockDelete(block.id), danger: true },
                            ]} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ── ARCHIVED TAB ── */}
        {activeCategory === "archived" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>
                {t("nav.archived_itineraries", "Archived Itineraries")}
              </h1>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
              {loading ? (
                <div style={{ textAlign: "center", color: "#9CA3AF", paddingTop: 60, height: 200, fontFamily: "inherit" }}>
                  {t("crm.loading", "Loading...")}
                </div>
              ) : archivedDocs.length === 0 ? (
                <div style={{ textAlign: "center", color: "#9CA3AF", paddingTop: 60, height: 200, fontFamily: "inherit" }}>
                  {t("crm.no_archived_found", "No archived itineraries found.")}
                </div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "inherit" }}>
                  <thead>
                    <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                      {["Name", "Last Updated", ""].map(h => {
                        const headerTranslations = {
                          "Name": t("crm.itinerary_name", "Name"),
                          "Last Updated": t("crm.last_updated", "Last Updated")
                        }
                        return (
                          <th key={h} style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: "0.8rem" }}>
                            {headerTranslations[h] || h}
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {archivedDocs.map((row, i) => (
                      <ArchivedListRow
                        key={row.id}
                        row={row}
                        isLast={i === archivedDocs.length - 1}
                        onUnarchive={handleUnarchive}
                        onDelete={handleDelete}
                      />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
        {/* ── OPPORTUNITIES TAB ── */}
        {activeCategory === "opportunities" && (
          <CRMPage embed={true} embeddedTab="opportunities" />
        )}

      </main>

      <AnimatePresence>
        {isCreateModalOpen && (
          <CreateItineraryModal
            currentUser={currentUser}
            onClose={() => setIsCreateModalOpen(false)}
            onConfirm={handleCreate}
          />
        )}
        {editItinerary && (
          <EditItineraryModal
            doc={editItinerary}
            currentUser={currentUser}
            onClose={() => setEditItinerary(null)}
            onConfirm={handleUpdate}
          />
        )}
        {viewItinerary && (
          <ViewItineraryModal
            doc={viewItinerary}
            onClose={() => setViewItinerary(null)}
          />
        )}
        {recordPaymentDoc && (
          <RecordPaymentModal
            doc={recordPaymentDoc}
            onClose={() => setRecordPaymentDoc(null)}
            onConfirm={handleRecordPaymentConfirm}
          />
        )}
        {isAddBlockTypeModalOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
            style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.3)", backdropFilter: "blur(4px)", zIndex: 1050, display: "flex", alignItems: "center", justifyContent: "center" }}
            onClick={e => { if (e.target === e.currentTarget) setAddBlockTypeModalOpen(false) }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }} transition={{ duration: 0.18 }}
              style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 720, padding: "28px 32px", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.15)", position: "relative" }}
            >
              {/* Close Button */}
              <button 
                onClick={() => setAddBlockTypeModalOpen(false)}
                style={{ position: "absolute", right: 24, top: 24, border: "none", background: "none", cursor: "pointer", color: "#64748B" }}
              >
                <X size={20} />
              </button>

              <h3 style={{ margin: "0 0 28px 0", fontSize: "1.05rem", fontWeight: 600, color: "#1E293B", fontFamily: "inherit" }}>Add item</h3>

              {/* Grid of Types */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", rowGap: 28, columnGap: 12, paddingBottom: 12 }}>
                {[
                  { value: "accommodation", label: "Accommodation", icon: <Bed size={26} strokeWidth={1.5} /> },
                  { value: "activity",      label: "Activity",      icon: <Camera size={26} strokeWidth={1.5} /> },
                  { value: "meal",          label: "Meal",          icon: <Utensils size={26} strokeWidth={1.5} /> },
                  { value: "transport",     label: "Transport",     icon: <Car size={26} strokeWidth={1.5} /> },
                  { value: "flight",        label: "Flight",        icon: <Plane size={26} strokeWidth={1.5} /> },
                  { value: "information",   label: "Information",   icon: <Info size={26} strokeWidth={1.5} /> },
                  { value: "text",          label: "Text",          icon: <span style={{ fontSize: "1.45rem", fontWeight: 700, fontFamily: "sans-serif" }}>Aa</span> },
                  { value: "highlight",     label: "Highlight",     icon: <Megaphone size={26} strokeWidth={1.5} /> },
                  { value: "image",         label: "Image",         icon: <Image size={26} strokeWidth={1.5} /> },
                  { value: "bookingButton", label: "Booking Button", icon: <MousePointer size={26} strokeWidth={1.5} /> }
                ].map(type => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => {
                      setBlockFormModal({ isNew: true, block_type: type.value, name: "", content: "" })
                      setAddBlockTypeModalOpen(false)
                    }}
                    style={{
                      border: "none", background: "transparent", cursor: "pointer", outline: "none",
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                      gap: 12, padding: "8px 4px", borderRadius: 8, transition: "transform 0.15s, color 0.15s",
                      color: "#475569"
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.color = "#2563EB"
                      e.currentTarget.style.transform = "scale(1.05)"
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.color = "#475569"
                      e.currentTarget.style.transform = "scale(1)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 32 }}>
                      {type.icon}
                    </div>
                    <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "inherit", textAlign: "center", whiteSpace: "nowrap", fontFamily: "inherit" }}>
                      {type.label}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
        {blockFormModal && (
          <BlockFormModal
            block={blockFormModal === "new" ? null : blockFormModal}
            onClose={() => setBlockFormModal(null)}
            onSave={handleBlockSave}
          />
        )}
        {previewBlock && (
          <BlockPreviewModal
            block={previewBlock}
            onClose={() => setPreviewBlock(null)}
            onEdit={(b) => setBlockFormModal(b)}
          />
        )}
        {editingBlock && (
          <BlockSplitEditor
            block={editingBlock}
            onClose={() => navigate("/itineraries/library")}
            onSave={async (updatedData) => {
              const updatedName = updatedData?.title || editingBlock.name
              const updatedContent = JSON.stringify(updatedData)
              setBlocks(prev => prev.map(b => b.id === editingBlock.id ? { ...b, name: updatedName, content: updatedContent } : b))
              try {
                await libraryBlocksApi.update(editingBlock.id, {
                  name: updatedName,
                  content: updatedContent
                })
              } catch (e) {
                console.error("Failed to save block content in split editor", e)
                fetchBlocks()
              }
              navigate("/itineraries/library")
            }}
            onDuplicate={async () => {
              await handleBlockDuplicate(editingBlock.id)
              navigate("/itineraries/library")
            }}
            onDelete={async () => {
              if (confirm("Are you sure you want to delete this block?")) {
                await handleBlockDelete(editingBlock.id)
                navigate("/itineraries/library")
              }
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )

  if (embed) return content
  return <DashboardShell>{content}</DashboardShell>
}
