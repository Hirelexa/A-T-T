import { useState, useRef, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence, motion } from "framer-motion"
import SmartImportModal from "../features/itineraries/components/SmartImportModal"
import { Pencil, Eye, MoreVertical, ChevronDown, X, Copy, Check } from "lucide-react"
import { itineraryDocsApi, libraryBlocksApi, authApi, paymentsApi } from "../lib/api"
import { useLanguage } from "../i18n"

const STATUSES = ["Draft", "Shared", "Confirmed"]

function formatUpdated(isoStr) {
  if (!isoStr) return ""
  const d = new Date(isoStr)
  const today = new Date()
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  const hhmm = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })
  if (isToday) return `Today, ${hhmm}`
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}/${mm}/${dd}, ${hhmm}`
}

function formatDateRange(startIso, endIso) {
  if (!startIso) return null
  const start = new Date(startIso)
  const end = endIso ? new Date(endIso) : null
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
  if (!end) return `${months[start.getMonth()]} ${start.getDate()}, ${start.getFullYear()}`
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${months[start.getMonth()]} ${start.getDate()} - ${end.getDate()}, ${start.getFullYear()}`
  }
  return `${months[start.getMonth()]} ${start.getDate()} - ${months[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`
}

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "12px 16px", fontFamily: "inherit", fontSize: "0.85rem",
    fontWeight: active ? 600 : 500, color: active ? "#0EA5B7" : "#4B5563",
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

  let bg = "#E0F2FE", color = "#0EA5B7"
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
                  color: st === currentStatus ? "#0EA5B7" : "#4B5563",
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
      width: 28, height: 28, borderRadius: "50%", background: "#0EA5B7", color: "#fff",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: "0.75rem", fontWeight: 700, fontFamily: "inherit",
    }}>
      {initial || "?"}
    </div>
  )
}

function ItineraryListRow({ row, isLast, onStatusChange, onDuplicate, onArchive, onDelete, onEdit, onView, onRecordPayment }) {
  const [hovered, setHovered] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const dateRange = formatDateRange(row.start_date, row.end_date)
  const dateLabel = dateRange || formatUpdated(row.created_at)
  const hasRange = !!row.start_date

  const showActions = hovered || menuOpen

  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        borderBottom: isLast ? "none" : "1px solid #E5E7EB",
        transition: "all 0.2s ease", position: "relative", zIndex: showActions ? 10 : 1,
        backgroundColor: hovered ? "#F9FAFB" : "transparent",
        boxShadow: hovered ? "0 4px 12px rgba(0,0,0,0.05)" : "none",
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
          <span>{hasRange ? "📅" : "🗨"}</span> {dateLabel}
        </div>
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit" }}>{row.customer_name || ""}</td>
      <td style={{ padding: "16px 24px", position: "relative", zIndex: showActions ? 10 : 1 }}>
        <StatusDropdown currentStatus={row.status} onStatusChange={(st) => onStatusChange(row.id, st)} />
      </td>
      <td style={{ padding: "16px 24px" }}>
        <OwnerAvatar initial={row.owner_initial} />
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit", position: "relative", zIndex: showActions ? 20 : 1 }}>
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
                row.status === "Confirmed" ? { label: "💳 Record Payment", onClick: () => onRecordPayment(row) } : null,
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
          height: 42, padding: "0 16px", minWidth: 140, border: `1.5px solid ${activeCount > 0 ? "#0EA5B7" : "#E5E7EB"}`,
          borderRadius: 8, background: activeCount > 0 ? "#E0F2FE" : "#fff",
          fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500,
          color: activeCount > 0 ? "#0EA5B7" : "#6B7280",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
        }}
      >
        Filters {activeCount > 0 && <span style={{ background: "#0EA5B7", color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: "0.7rem", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{activeCount}</span>}
        <ChevronDown size={16} color="#0EA5B7" style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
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
                    <input type="checkbox" checked={local.statuses.includes(st)} onChange={() => toggleStatus(st)} style={{ accentColor: "#0EA5B7", width: 16, height: 16, cursor: "pointer" }} />
                    <span style={{ fontSize: "0.85rem", color: "#4B5563", fontFamily: "inherit" }}>{st}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>Owner</div>
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={local.onlyMine} onChange={e => setLocal(prev => ({ ...prev, onlyMine: e.target.checked }))} style={{ accentColor: "#0EA5B7", width: 16, height: 16, cursor: "pointer" }} />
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
  { value: "pricing",       label: "Pricing",       color: "#8B5CF6", bg: "#F5F3FF" },
  { value: "contact",       label: "Contact",       color: "#6B7280", bg: "#F9FAFB" },
  { value: "location",      label: "Location",      color: "#F97316", bg: "#FFF7ED" },
  { value: "overview",      label: "Overview",      color: "#0EA5B7", bg: "#E0F2FE" },
  { value: "custom",        label: "Custom",        color: "#9CA3AF", bg: "#F3F4F6" },
]

function blockTypeMeta(value) {
  return BLOCK_TYPES.find(t => t.value === value) || BLOCK_TYPES[BLOCK_TYPES.length - 1]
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
  const isEdit = !!block
  const [form, setForm] = useState({
    name: block?.name || "",
    block_type: block?.block_type || "custom",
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
              onFocus={e => { if (!nameError) e.target.style.borderColor = "#0EA5B7" }}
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
              onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
              style={{ height: 42, padding: "0 24px", borderRadius: 8, background: "#0EA5B7", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.75 : 1 }}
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
              style={{ height: 38, padding: "0 18px", borderRadius: 8, background: "#0EA5B7", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}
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

  let statusBg = "#E0F2FE", statusColor = "#0EA5B7"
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
                onFocus={e => { if (!nameError) e.target.style.borderColor = "#0EA5B7" }}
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, flexShrink: 0 }}>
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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

  let statusBg = "#E0F2FE", statusColor = "#0EA5B7"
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
                onFocus={e => { if (!nameError) e.target.style.borderColor = "#0EA5B7" }}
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, flexShrink: 0 }}>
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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

  let statusBg = "#E0F2FE", statusColor = "#0EA5B7"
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
                onFocus={e => e.target.style.borderColor = "#0EA5B7"}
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
              style={{ height: 42, padding: "0 24px", borderRadius: 8, background: "#0EA5B7", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.75 : 1 }}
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
            row.status === "Confirmed" ? { label: "💳 Record Payment", onClick: () => onRecordPayment(row) } : null,
            { label: "Duplicate", onClick: () => onDuplicate(row.id) },
            { label: "Delete",    onClick: () => onDelete(row.id), danger: true },
          ].filter(Boolean)} />
        </div>
      </div>
      <div style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        <span>{hasRange ? "📅" : "🗨"}</span> {dateLabel}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 6 }}>
          <span>🗨</span> {formatUpdated(row.updated_at || row.created_at)}
        </span>
        <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700 }}>
          {row.owner_initial || "?"}
        </div>
      </div>
    </motion.div>
  )
}

export default function ItinerariesPage({ embed = false, embeddedTab = null }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState("itineraries")

  useEffect(() => {
    if (embed && embeddedTab) {
      setActiveCategory(embeddedTab)
    }
  }, [embed, embeddedTab])

  const [view, setView] = useState("list")
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editItinerary, setEditItinerary] = useState(null)
  const [viewItinerary, setViewItinerary] = useState(null)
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

  const fetchDocs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await itineraryDocsApi.list()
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
      const doc = await itineraryDocsApi.create(formData)
      setDocs(prev => [doc, ...prev])
      setIsCreateModalOpen(false)
    } catch (e) { console.error("Failed to create", e) }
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
      const data = await libraryBlocksApi.list()
      setBlocks(data)
    } catch (e) { console.error("Failed to load library blocks", e) }
    finally { setBlocksLoading(false) }
  }, [])

  useEffect(() => {
    if (activeCategory === "library") fetchBlocks()
  }, [activeCategory, fetchBlocks])

  const handleBlockSave = async (formData) => {
    try {
      if (blockFormModal && blockFormModal !== "new") {
        const updated = await libraryBlocksApi.update(blockFormModal.id, formData)
        setBlocks(prev => prev.map(b => b.id === updated.id ? updated : b))
      } else {
        const created = await libraryBlocksApi.create(formData)
        setBlocks(prev => [created, ...prev])
      }
      setBlockFormModal(null)
    } catch (e) { console.error("Failed to save block", e) }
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
      result = result.filter(d => filters.statuses.includes(d.status))
    }
    if (filters.onlyMine && currentUser?.id) {
      result = result.filter(d => d.owner_id === currentUser.id)
    }
    return result
  }

  const visibleItineraries = applyFilters(itineraryDocs)

  const CATEGORIES = [
    { id: "itineraries", label: "Itineraries", count: itineraryDocs.length },
    { id: "library",     label: "Library",     count: libraryDocs.length || null },
  ]

  const cardGroups = [
    { title: "Draft",     color: "#0EA5B7", bg: "#E0F2FE" },
    { title: "Shared",    color: "#F97316", bg: "#FFF7ED" },
    { title: "Confirmed", color: "#22C55E", bg: "#DCFCE7" },
  ]

  const content = (
    <div style={{ display: "flex", flex: 1, minWidth: 0, overflow: "hidden", height: "100%" }}>
      <style>{`.row-hovered { background: #F9FAFB !important; }`}</style>

      {!embed && (
        <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 0" }}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {CATEGORIES.map(cat => {
              const active = cat.id === activeCategory
              return (
                <li key={cat.id}>
                  <button
                    onClick={() => setActiveCategory(cat.id)}
                    style={s.sidebarBtn(active)}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.color = "#111827" }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.color = "#4B5563" }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {cat.label} {cat.count != null && cat.count > 0 && `(${cat.count})`}
                    </span>
                    {active && <span style={{ color: "#9CA3AF" }}>&gt;</span>}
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
              <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
                <button
                  onClick={() => setView("list")}
                  style={{ padding: "0 16px", height: 38, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", background: view === "list" ? "#0EA5B7" : "#fff", color: view === "list" ? "#fff" : "#9CA3AF", display: "flex", alignItems: "center", gap: 6 }}
                >
                  <span>☷</span> {t("crm.list_view", "List view")}
                </button>
                <button
                  onClick={() => setView("card")}
                  style={{ padding: "0 16px", height: 38, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", borderLeft: "1px solid #E5E7EB", cursor: "pointer", background: view === "card" ? "#0EA5B7" : "#fff", color: view === "card" ? "#fff" : "#9CA3AF", display: "flex", alignItems: "center", gap: 6 }}
                >
                  <span>◫</span> {t("crm.card_view", "Card view")}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
              <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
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
                  onClick={() => setIsImportModalOpen(true)}
                  style={{ height: 42, padding: "0 20px", border: "1.5px solid #D946EF", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#D946EF", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  <span>✨</span> {t("crm.smart_import", "Smart Import")}
                </button>
                <button
                  onClick={() => setIsCreateModalOpen(true)}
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
                          onEdit={setEditItinerary}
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
                <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "#9CA3AF", fontFamily: "inherit" }}>
                  {t("crm.library_subtitle", "Reusable content blocks — write once, insert into any itinerary")}
                </p>
              </div>
              <button
                onClick={() => setBlockFormModal("new")}
                style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#0EA5B7", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
              >
                + {t("crm.new_block", "New Block")}
              </button>
            </div>

            {/* Search + type filter */}
            <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
              <div style={{ position: "relative", flex: 1, maxWidth: 340 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input
                  value={libSearch}
                  onChange={e => setLibSearch(e.target.value)}
                  placeholder={t("crm.search_blocks_placeholder", "Search blocks...")}
                  style={{ width: "100%", height: 40, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button
                  onClick={() => setLibTypeFilter("")}
                  style={{ height: 40, padding: "0 14px", borderRadius: 8, border: `1.5px solid ${!libTypeFilter ? "#0EA5B7" : "#E5E7EB"}`, background: !libTypeFilter ? "#E0F2FE" : "#fff", color: !libTypeFilter ? "#0EA5B7" : "#6B7280", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
                >
                  {t("crm.all", "All")}
                </button>
                {BLOCK_TYPES.map(bt => (
                  <button
                    key={bt.value}
                    onClick={() => setLibTypeFilter(libTypeFilter === bt.value ? "" : bt.value)}
                    style={{ height: 40, padding: "0 14px", borderRadius: 8, border: `1.5px solid ${libTypeFilter === bt.value ? bt.color : "#E5E7EB"}`, background: libTypeFilter === bt.value ? bt.bg : "#fff", color: libTypeFilter === bt.value ? bt.color : "#6B7280", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", transition: "all 0.15s" }}
                  >
                    {t("crm.block_type_" + bt.value, bt.label)}
                  </button>
                ))}
              </div>
            </div>

            {blocksLoading ? (
              <div style={{ textAlign: "center", color: "#9CA3AF", paddingTop: 60, fontFamily: "inherit" }}>{t("crm.loading", "Loading...")}</div>
            ) : filteredBlocks.length === 0 ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "60px 24px", textAlign: "center" }}>
                <div style={{ fontSize: "2rem", marginBottom: 12 }}>📚</div>
                <p style={{ fontFamily: "inherit", fontWeight: 600, color: "#4B5563", margin: "0 0 6px" }}>
                  {libSearch || libTypeFilter ? t("crm.no_blocks_match", "No blocks match your search.") : t("crm.library_empty", "Your library is empty.")}
                </p>
                <p style={{ fontFamily: "inherit", fontSize: "0.85rem", color: "#9CA3AF", margin: 0 }}>
                  {!libSearch && !libTypeFilter && t("crm.create_first_block_info", "Create your first reusable block to get started.")}
                </p>
                {!libSearch && !libTypeFilter && (
                  <button
                    onClick={() => setBlockFormModal("new")}
                    style={{ marginTop: 20, height: 40, padding: "0 20px", borderRadius: 8, background: "#0EA5B7", color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    + {t("crm.new_block", "New Block")}
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
                {filteredBlocks.map(block => {
                  const meta = blockTypeMeta(block.block_type)
                  return (
                    <motion.div
                      key={block.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column", transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)", cursor: "pointer" }}
                      onMouseEnter={e => {
                        e.currentTarget.style.boxShadow = "0 12px 28px rgba(0,0,0,0.12)"
                        e.currentTarget.style.transform = "translateY(-6px)"
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.05)"
                        e.currentTarget.style.transform = "translateY(0)"
                      }}
                      onClick={() => setPreviewBlock(block)}
                    >
                      {/* Card top stripe */}
                      <div style={{ height: 4, background: meta.color, flexShrink: 0 }} />

                      <div style={{ padding: "16px 16px 12px", flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
                          <TypeBadge type={block.block_type} small />
                          <div onClick={e => e.stopPropagation()}>
                            <ThreeDotsMenu options={[
                              { label: t("actions.edit", "Edit"),      onClick: () => setBlockFormModal(block) },
                              { label: t("crm.duplicate", "Duplicate"), onClick: () => handleBlockDuplicate(block.id) },
                              { label: t("crm.delete", "Delete"),    onClick: () => handleBlockDelete(block.id), danger: true },
                            ]} />
                          </div>
                        </div>

                        <h3 style={{ margin: "8px 0 6px", fontSize: "0.9rem", fontWeight: 600, color: "#111827", fontFamily: "inherit", lineHeight: 1.4 }}>
                          {block.name}
                        </h3>

                        <p style={{ margin: 0, fontSize: "0.8rem", color: "#6B7280", fontFamily: "inherit", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                          {block.content || <em style={{ color: "#D1D5DB" }}>{t("crm.no_content_yet", "No content yet")}</em>}
                        </p>
                      </div>

                      {/* Card footer */}
                      <div style={{ padding: "10px 16px", borderTop: "1px solid #F3F4F6", display: "flex", alignItems: "center", justifyContent: "space-between" }}
                        onClick={e => e.stopPropagation()}
                      >
                        <span style={{ fontSize: "0.72rem", color: "#9CA3AF", fontFamily: "inherit" }}>
                          {t("crm.updated", "Updated")} {formatUpdated(block.updated_at || block.created_at)}
                        </span>
                        <CopyButton content={block.content} />
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </>
        )}


      </main>

      <AnimatePresence>
        {isImportModalOpen && <SmartImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} />}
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
      </AnimatePresence>
    </div>
  )

  if (embed) return content
  return <DashboardShell>{content}</DashboardShell>
}
