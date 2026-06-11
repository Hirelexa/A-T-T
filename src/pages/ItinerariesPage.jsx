import { useState, useRef, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence, motion } from "framer-motion"
import SmartImportModal from "../features/itineraries/components/SmartImportModal"
import { Pencil, Eye, MoreVertical, ChevronDown } from "lucide-react"

const CATEGORIES = [
  { id: "itineraries", label: "Itineraries", count: 25 },
  { id: "library",     label: "Library" },
  { id: "archived",    label: "Archived Itineraries" },
]

const MOCK_DATA = [
  { id: 1, name: "MILAN - CAMPARI - JUIN 2026", date: "Jun 22 - 23, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "Today, 13:41" },
  { id: 2, name: "fnauiof", date: "2026/06/04, 19:56", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/06/04, 19:56" },
  { id: 3, name: "Untitled Itinerary", date: "2026/06/04, 19:38", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/06/04, 19:38" },
  { id: 4, name: "Finlandia Agosto 2026", date: "Aug 23 - 27, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/06/02, 20:51" },
  { id: 5, name: "Copenhague Now Boarding", date: "2026/05/28, 20:57", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/28, 20:57" },
  { id: 6, name: "ISLANDE - Planète Architecture - MAI..", date: "May 20 - 22, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/23, 09:25" },
  { id: 7, name: "SUIZA - Descubrir las obras de Peter..", date: "2026/05/14, 14:47", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/14, 14:47" },
  { id: 8, name: "Copenhague 2027", date: "2026/05/06, 16:20", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/06, 16:20" },
  { id: 9, name: "El Corte Inglés UY", date: "Sep 16 - 24, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/04/29, 20:42" },
]

const LIBRARY_DATA = [
  { name: "Sample - Pricing & Inclusions", date: "2025/06/30, 16:29" },
  { name: "Sample - Location Overview", date: "2025/06/30, 16:29" },
  { name: "Sample - Contact us", date: "2025/06/30, 16:29" },
  { name: "Sample - Activity", date: "2025/06/30, 16:29" },
  { name: "Sample - Accommodation", date: "2025/06/30, 16:29" },
]

const ARCHIVED_DATA = [
  { name: "Untitled Itinerary", date: "2026/06/08, 13:04" },
  { name: "Untitled Itinerary", date: "2026/06/08, 13:04" },
  { name: "VIAJE A FINLANDIA - COAG (copy)", date: "2026/06/05, 12:51" },
  { name: "Untitled Itinerary", date: "2026/05/19, 12:57" },
  { name: "Copenhague 2027", date: "2026/04/30, 19:42" },
  { name: "Ilsande - Reperage", date: "2026/04/14, 15:07" },
  { name: "Rotterdam : ville à l'architecture circulaire", date: "2025/12/15, 18:26" },
  { name: "Untitled Itinerary", date: "2025/12/15, 18:17" },
  { name: "AUTRICHE + SUISSE - 4 Jours de voyage entre le Vorarlberg et les Grisons (co..", date: "2025/07/15, 14:45" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: active ? 600 : 500, color: active ? "#374151" : "#4B5563", background: "transparent", border: "none", cursor: "pointer", textAlign: "left", transition: "all 0.15s"
  }),
  iconBtn: {
    width: 32, height: 32, borderRadius: "50%", border: "none", background: "transparent",
    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280",
    transition: "background 0.2s"
  }
}

function StatusDropdown({ currentStatus, onStatusChange }) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false) }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  const statuses = ["Draft", "Shared", "Confirmed"]

  let bg = "#E0F2FE", color = "#0EA5B7"
  if (currentStatus === "Shared") { bg = "#FFF7ED"; color = "#F97316" }
  if (currentStatus === "Confirmed") { bg = "#DCFCE7"; color = "#22C55E" }

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px",
          borderRadius: 6, background: bg, color: color, border: "none", cursor: "pointer",
          fontSize: "0.8rem", fontWeight: 500, fontFamily: "inherit", width: 110, justifyContent: "space-between"
        }}
      >
        {currentStatus} <ChevronDown size={14} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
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
              boxShadow: "0 4px 20px rgba(0,0,0,0.1)", width: 140, overflow: "hidden", padding: "4px 0"
            }}
          >
            {statuses.map(st => (
              <button
                key={st}
                onClick={() => { onStatusChange(st); setIsOpen(false) }}
                style={{
                  width: "100%", padding: "8px 16px", border: "none", background: st === currentStatus ? "#E0F2FE" : "#fff",
                  color: st === currentStatus ? "#0EA5B7" : "#4B5563", cursor: "pointer", textAlign: "left",
                  fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 500, display: "block"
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

function ThreeDotsMenuItinerary() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(!open)}
        title="More Options"
        style={{
          width: 32, height: 32, borderRadius: "50%", border: open ? "1px solid #E5E7EB" : "none",
          background: open ? "#fff" : "transparent", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center", color: "#6B7280",
          transition: "background 0.2s"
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
              position: 'absolute', right: 0, top: '100%', marginTop: 8, zIndex: 200,
              background: '#fff', border: '1px solid #E5E7EB',
              borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              minWidth: 160, padding: '4px 0'
            }}
          >
            {/* Top triangle pointer */}
            <div style={{ position: "absolute", top: -5, right: 10, width: 10, height: 10, background: "#fff", borderTop: "1px solid #E5E7EB", borderLeft: "1px solid #E5E7EB", transform: "rotate(45deg)" }} />

            {['Duplicate', 'Change owner', 'Archive'].map((label, i) => (
              <button
                key={label}
                onClick={() => setOpen(false)}
                style={{
                  display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: 'none',
                  cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                  fontSize: '0.8rem', fontWeight: 500, color: '#4B5563',
                  borderBottom: i < 2 ? '1px solid #F3F4F6' : 'none', position: 'relative', zIndex: 2
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}
              >
                {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ThreeDotsMenuLibrary() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(!open)}
        title="More Options"
        style={{
          width: 32, height: 32, borderRadius: "50%", border: open ? "1px solid #E5E7EB" : "none",
          background: open ? "#fff" : "transparent", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center", color: "#6B7280",
          transition: "background 0.2s"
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
              position: 'absolute', right: 0, top: '100%', marginTop: 8, zIndex: 200,
              background: '#fff', border: '1px solid #E5E7EB',
              borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              minWidth: 160, padding: '4px 0'
            }}
          >
            <div style={{ position: "absolute", top: -5, right: 10, width: 10, height: 10, background: "#fff", borderTop: "1px solid #E5E7EB", borderLeft: "1px solid #E5E7EB", transform: "rotate(45deg)" }} />

            {['Duplicate', 'Rename', 'Delete'].map((label, i) => (
              <button
                key={label}
                onClick={() => setOpen(false)}
                style={{
                  display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: 'none',
                  cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                  fontSize: '0.8rem', fontWeight: 500, color: '#4B5563',
                  borderBottom: i < 2 ? '1px solid #F3F4F6' : 'none', position: 'relative', zIndex: 2
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
                onMouseLeave={e => e.currentTarget.style.background = 'none'}
              >
                {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function LibraryListRow({ row, isLast }) {
  const [hovered, setHovered] = useState(false)

  return (
    <tr
      style={{ borderBottom: isLast ? "none" : "1px solid #E5E7EB", transition: "background 0.2s", position: "relative", zIndex: hovered ? 10 : 1 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={hovered ? "row-hovered" : ""}
    >
      <td style={{ padding: "16px 24px", color: "#4B5563", fontFamily: "inherit", display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 48, height: 32, background: '#EEF1FA', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <span style={{ fontSize: '1.2rem', opacity: 0.5 }}>📷</span>
        </div>
        {row.name}
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit", textAlign: "left" }}>
        <span style={{ transition: "opacity 0.2s", opacity: hovered ? 0 : 1 }}>{row.date}</span>
      </td>
      <td style={{ padding: "16px 24px", position: "relative", zIndex: hovered ? 20 : 1, width: 120 }}>
        <div style={{ 
          position: 'absolute', right: 24, top: 0, bottom: 0,
          display: 'flex', alignItems: 'center', gap: 4, 
          opacity: hovered ? 1 : 0, 
          pointerEvents: hovered ? 'auto' : 'none', 
          transition: 'opacity 0.2s' 
        }}>
          <button style={s.iconBtn} onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} title="Edit"><Pencil size={18} strokeWidth={2} /></button>
          <ThreeDotsMenuLibrary />
        </div>
      </td>
    </tr>
  )
}

function ThreeDotsMenuArchived() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(!open)}
        title="More Options"
        style={{
          width: 32, height: 32, borderRadius: "50%", border: open ? "1px solid #E5E7EB" : "none",
          background: open ? "#fff" : "transparent", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center", color: "#6B7280",
          transition: "background 0.2s"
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
              position: 'absolute', right: 0, top: '100%', marginTop: 8, zIndex: 200,
              background: '#fff', border: '1px solid #E5E7EB',
              borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              minWidth: 160, padding: '4px 0'
            }}
          >
            <div style={{ position: "absolute", top: -5, right: 10, width: 10, height: 10, background: "#fff", borderTop: "1px solid #E5E7EB", borderLeft: "1px solid #E5E7EB", transform: "rotate(45deg)" }} />

            <button
              onClick={() => setOpen(false)}
              style={{
                display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: 'none',
                cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                fontSize: '0.8rem', fontWeight: 500, color: '#4B5563',
                position: 'relative', zIndex: 2
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#F9FAFB'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >
              Unarchive
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ArchivedListRow({ row, isLast }) {
  const [hovered, setHovered] = useState(false)

  return (
    <tr
      style={{ borderBottom: isLast ? "none" : "1px solid #E5E7EB", transition: "background 0.2s", position: "relative", zIndex: hovered ? 10 : 1 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={hovered ? "row-hovered" : ""}
    >
      <td style={{ padding: "16px 24px", color: "#4B5563", fontFamily: "inherit" }}>
        {row.name}
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit", textAlign: "left" }}>
        {row.date}
      </td>
      <td style={{ padding: "16px 24px", position: "relative", zIndex: hovered ? 20 : 1, width: 60 }}>
        <div style={{ 
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
        }}>
          <ThreeDotsMenuArchived />
        </div>
      </td>
    </tr>
  )
}

function ItineraryListRow({ row, isLast }) {
  const [hovered, setHovered] = useState(false)
  const [status, setStatus] = useState(row.status)

  return (
    <tr
      style={{ borderBottom: isLast ? "none" : "1px solid #E5E7EB", transition: "background 0.2s", position: "relative", zIndex: hovered ? 10 : 1 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={hovered ? "row-hovered" : ""}
    >
      <td style={{ padding: "16px 24px", color: "#4B5563", fontFamily: "inherit" }}>
        <div style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: 4, letterSpacing: '0.01em', fontWeight: 500 }}>{row.name}</div>
        <div style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.8rem' }}>{row.date.includes('2026/06') ? '🗨' : '📅'}</span> {row.date}
        </div>
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit" }}>{row.customer}</td>
      <td style={{ padding: "16px 24px", position: "relative", zIndex: hovered ? 10 : 1 }}>
        <StatusDropdown currentStatus={status} onStatusChange={setStatus} />
      </td>
      <td style={{ padding: "16px 24px" }}>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, fontFamily: "inherit" }}>{row.owner}</div>
      </td>
      <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit", position: "relative", zIndex: hovered ? 20 : 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
          <span style={{ transition: "opacity 0.2s", opacity: hovered ? 0 : 1 }}>{row.lastUpdated}</span>
          
          <div style={{ 
            position: 'absolute', right: 24, top: 0, bottom: 0,
            display: 'flex', alignItems: 'center', gap: 4, 
            opacity: hovered ? 1 : 0, 
            pointerEvents: hovered ? 'auto' : 'none', 
            transition: 'opacity 0.2s' 
          }}>
            <button style={s.iconBtn} onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} title="Edit"><Pencil size={18} strokeWidth={2} /></button>
            <button style={s.iconBtn} onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} title="View"><Eye size={18} strokeWidth={2} /></button>
            <ThreeDotsMenuItinerary />
          </div>
        </div>
      </td>
    </tr>
  )
}

function FiltersPopover() {
  const [isOpen, setIsOpen] = useState(false)
  const [filters, setFilters] = useState({ owner: false, status: false })
  const ref = useRef(null)

  useEffect(() => {
    const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setIsOpen(false) }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          height: 42, padding: "0 16px", minWidth: 140, border: "1.5px solid #E5E7EB", borderRadius: 8, 
          background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500, color: "#6B7280", 
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: 'space-between' 
        }}
      >
        Filters <ChevronDown size={16} color="#0EA5B7" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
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
              boxShadow: "0 10px 30px rgba(0,0,0,0.1)", width: 320, padding: 20
            }}
          >
            {/* Top triangle pointer */}
            <div style={{ position: "absolute", top: -6, left: 32, width: 12, height: 12, background: "#fff", borderTop: "1px solid #E5E7EB", borderLeft: "1px solid #E5E7EB", transform: "rotate(45deg)" }} />
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, position: 'relative' }}>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Filters</h3>
              <button 
                onClick={() => setFilters({ owner: false, status: false })}
                style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 4, padding: '4px 12px', fontSize: '0.75rem', color: '#6B7280', cursor: 'pointer', fontWeight: 500, fontFamily: 'inherit' }}
              >
                Clear All
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input type="checkbox" checked={filters.owner} onChange={(e) => setFilters(f => ({ ...f, owner: e.target.checked }))} style={{ accentColor: '#22C55E', width: 16, height: 16, cursor: 'pointer' }} />
                <span style={{ fontSize: '0.85rem', color: '#4B5563', fontFamily: 'inherit' }}>Owner</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input type="checkbox" checked={filters.status} onChange={(e) => setFilters(f => ({ ...f, status: e.target.checked }))} style={{ accentColor: '#22C55E', width: 16, height: 16, cursor: 'pointer' }} />
                <span style={{ fontSize: '0.85rem', color: '#4B5563', fontFamily: 'inherit' }}>Status</span>
              </label>
            </div>

            <button 
              onClick={() => setIsOpen(false)}
              style={{ width: '100%', height: 44, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 8, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
            >
              Apply
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ItinerariesPage() {
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState("itineraries")
  const [view, setView] = useState("list")
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)

  return (
    <DashboardShell>
      <style>{`
        .row-hovered { background: #F9FAFB !important; }
      `}</style>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 0" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button 
                  onClick={() => setActiveCategory(cat.id)} 
                  style={s.sidebarBtn(active)}
                  onMouseEnter={e => { if(!active) e.currentTarget.style.color = '#111827' }}
                  onMouseLeave={e => { if(!active) e.currentTarget.style.color = '#4B5563' }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {cat.label} {cat.count !== undefined && `(${cat.count})`}
                  </span>
                  {active && <span style={{ color: "#9CA3AF" }}>&gt;</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", overflowY: 'auto' }}>
        {/* Dynamic View based on Category */}
        {activeCategory === "library" ? (
          <>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0, letterSpacing: '-0.01em' }}>Library</h1>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, minHeight: '60vh' }}>
              <div style={{ position: "relative", width: "100%", marginBottom: 24 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search for library contents" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: '#4B5563' }} />
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem', width: '35%' }}>Internal name</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem' }}>Last Updated</th>
                    <th style={{ width: '20%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {LIBRARY_DATA.map((row, i) => (
                    <LibraryListRow key={i} row={row} isLast={i === LIBRARY_DATA.length - 1} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : activeCategory === "itineraries" ? (
          <>
            {/* Header row */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0, letterSpacing: '-0.01em' }}>Itineraries</h1>
              
              <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", background: '#fff' }}>
                <button 
                  onClick={() => setView("list")} 
                  style={{ padding: "0 16px", height: 38, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", background: view === "list" ? "#0EA5B7" : "#fff", color: view === "list" ? "#fff" : "#9CA3AF", display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span style={{ fontSize: '0.9rem' }}>☷</span> List view
                </button>
                <button 
                  onClick={() => setView("card")} 
                  style={{ padding: "0 16px", height: 38, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", borderLeft: "1px solid #E5E7EB", cursor: "pointer", background: view === "card" ? "#0EA5B7" : "#fff", color: view === "card" ? "#fff" : "#9CA3AF", display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span style={{ fontSize: '0.9rem' }}>◫</span> Card view
                </button>
              </div>
            </div>

            {/* Action row */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
              <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search for itineraries and customers" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: '#4B5563' }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", flex: 1, justifyContent: 'flex-start' }}>
                <FiltersPopover />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button 
                  onClick={() => setIsImportModalOpen(true)}
                  style={{ height: 42, padding: "0 20px", border: "1.5px solid #D946EF", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#D946EF", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  <span style={{ fontSize: '1.1rem' }}>✨</span> Smart Import
                </button>
                <button 
                  onClick={() => {}} 
                  style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  + Create New Itinerary
                </button>
              </div>
            </div>

            {view === "list" ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "visible" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #E5E7EB" }}>
                      {["Name","Customer","Status","Owner","Last Updated"].map(h => (
                        <th key={h} style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MOCK_DATA.map((row, i) => (
                      <ItineraryListRow key={row.id} row={row} isLast={i === MOCK_DATA.length - 1} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                {[
                  { title: 'Draft', count: 23, color: '#0EA5B7', bg: '#E0F2FE' },
                  { title: 'Shared', count: 0, color: '#F97316', bg: '#FFF7ED' },
                  { title: 'Confirmed', count: 2, color: '#22C55E', bg: '#DCFCE7' }
                ].map(col => (
                  <div key={col.title} style={{ background: '#F9FAFB', borderRadius: 8, padding: '16px', border: '1px solid #E5E7EB', minHeight: '60vh' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                      <span style={{ padding: '4px 12px', background: col.bg, color: col.color, borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, fontFamily: 'inherit' }}>{col.title}</span>
                      <span style={{ fontSize: '0.8rem', color: '#9CA3AF', fontWeight: 600 }}>{col.count}</span>
                    </div>
                    
                    {col.title === 'Draft' && MOCK_DATA.slice(0, 4).map((row, idx) => (
                      <div key={idx} style={{ background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB', padding: 16, marginBottom: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit', letterSpacing: '0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.name}</div>
                          <button style={s.iconBtn}><MoreVertical size={16} strokeWidth={2} /></button>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                          <span>{row.date.includes('2026/06') ? '🗨' : '📅'}</span> {row.date}
                        </div>
                        {(idx === 0 || idx === 3) && (
                          <div style={{ width: '100%', height: 100, borderRadius: 6, background: '#EEF1FA', marginBottom: 12, overflow: 'hidden' }}>
                             <div style={{ width: '100%', height: '100%', background: '#D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                               <span style={{ fontSize: '1.5rem' }}>📷</span>
                             </div>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6 }}>
                             <span>🗨</span> {row.lastUpdated}
                          </span>
                          <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, fontFamily: "inherit" }}>{row.owner}</div>
                        </div>
                      </div>
                    ))}
                    
                    {col.title === 'Confirmed' && [
                      { name: 'VIAJE A FINLANDIA - COAG', date: 'May 23 - 31, 2026', updated: '2026/02/26, 16:16' },
                      { name: 'VIAJE A FINLANDIA JAVIER Y SUS..', date: 'Aug 22 - 31, 2025', updated: '2025/08/22, 15:39' },
                    ].map((row, idx) => (
                      <div key={idx} style={{ background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB', padding: 16, marginBottom: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit', letterSpacing: '0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.name}</div>
                          <button style={s.iconBtn}><MoreVertical size={16} strokeWidth={2} /></button>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                          <span>📅</span> {row.date}
                        </div>
                        <div style={{ width: '100%', height: 100, borderRadius: 6, background: '#EEF1FA', marginBottom: 12, overflow: 'hidden' }}>
                           <div style={{ width: '100%', height: '100%', background: '#D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                             <span style={{ fontSize: '1.5rem' }}>📷</span>
                           </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6 }}>
                             <span>🗨</span> {row.updated}
                          </span>
                          <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, fontFamily: "inherit" }}>A</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : activeCategory === "archived" ? (
          <>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0, letterSpacing: '-0.01em' }}>Archived Itineraries</h1>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, minHeight: '60vh' }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem', width: '35%' }}>Name</th>
                    <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem' }}>Last Updated</th>
                    <th style={{ width: '10%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {ARCHIVED_DATA.map((row, i) => (
                    <ArchivedListRow key={i} row={row} isLast={i === ARCHIVED_DATA.length - 1} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {CATEGORIES.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>

      <AnimatePresence>
        {isImportModalOpen && <SmartImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} />}
      </AnimatePresence>
    </DashboardShell>
  )
}
