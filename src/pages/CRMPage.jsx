import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpDown, ChevronDown, ChevronUp, SlidersHorizontal, Settings, Info, Calendar as CalendarIcon, Search, Lock, GripVertical, Pencil, Trash2, Menu, MoreVertical, Eye, CheckCircle, X } from "lucide-react"
import { crmApi, tripsApi, inquiriesApi, websiteTripsApi, toursApi, siteStatsApi } from "../lib/api"
import ItinerariesPage from "./ItinerariesPage"
import NewsPage from "./NewsPage"
import ReviewsPage from "./ReviewsPage"
import BlogPostsPage from "./BlogPostsPage"

const CATEGORIES = [
  { id: "contacts",      label: "Contacts" },
  { id: "inquiries",     label: "Inquiries" },
  { id: "website-trips", label: "Website Trips" },
  { id: "calendar",      label: "Calendar" },
  { id: "itineraries",   label: "Itineraries" },
  { id: "library",       label: "Library" },
  { id: "news",          label: "News Articles" },
  { id: "reviews",       label: "Reviews" },
  { id: "blog-posts",    label: "Blog Posts" },
]

const CONTACT_SYSTEM_FIELDS = [
  { name: "First Name",    type: "Text Answer",  system: true },
  { name: "Last Name",     type: "Text Answer",  system: true },
  { name: "Email",         type: "Email",        system: true },
  { name: "Phone Number",  type: "Phone Number", system: true },
  { name: "Status",        type: "Dropdown",     system: true },
  { name: "Source",        type: "Text Answer",  system: true },
]

const OPP_SYSTEM_FIELDS = [
  { name: "Title",   type: "Text Answer", system: true },
  { name: "Stage",   type: "Dropdown",   system: true },
  { name: "Value",   type: "Number",     system: true },
  { name: "Source",  type: "Text Answer", system: true },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#0EA5B7" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

function Dropdown({ isOpen, onClose, children, style }) {
  const ref = useRef()
  useEffect(() => {
    const handleClick = (e) => {
      if (isOpen && ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [isOpen, onClose])

  if (!isOpen) return null
  return (
    <div ref={ref} onClick={e => e.stopPropagation()} style={{ position: "absolute", top: "100%", left: 0, marginTop: 8, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 50, ...style }}>
      {children}
    </div>
  )
}

function Badge({ label, color = "gray" }) {
  const map = {
    gray: ["#F3F4F6", "#4B5563"],
    green: ["#DCFCE7", "#166534"],
    red: ["#FEE2E2", "#991B1B"],
    yellow: ["#FEF9C3", "#78350F"],
    blue: ["#E0F2FE", "#075985"],
    purple: ["#EDE9FE", "#6D28D9"],
    orange: ["#FFEDD5", "#9A3412"]
  }
  const [bg, col] = map[color] || map.gray
  return (
    <span style={{ background: bg, color: col, padding: "3px 10px", borderRadius: 20, fontSize: "0.76rem", fontWeight: 600, fontFamily: "inherit", textTransform: "capitalize", whiteSpace: "nowrap" }}>
      {label}
    </span>
  )
}

const fmtDate = (dStr) => {
  if (!dStr) return "—"
  try {
    return new Date(dStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  } catch (e) {
    return String(dStr)
  }
}

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"]

// Month-by-month view of every scheduled departure (we_travel_service Tour rows)
// across all website trips, so an admin can see at a glance what's showing in
// Jan..Dec on the public site's calendar and add/remove dates per month without
// having to open each trip individually.
// Trip duration is stored as a display string ("5 days") — pull the number back
// out so an added departure gets a sensible return date without asking the admin.
function parseDurationDays(trip) {
  const match = /\d+/.exec(trip?.duration || "")
  return match ? Number(match[0]) : 7
}

function CalendarSection({ trips, tours, loading, onChange }) {
  const [addingMonth, setAddingMonth] = useState(null)
  const [formTripId, setFormTripId] = useState("")
  const [saving, setSaving] = useState(false)

  const now = new Date()
  const monthSlots = Array.from({ length: 12 }, (_, i) => ({ year: now.getFullYear(), month: i }))

  const tripsById = new Map(trips.map(t => [t.id, t]))

  // departure_date is a UTC instant ("2026-07-01T00:00:00Z") — read it back with
  // the UTC getters (not local getMonth/getFullYear) so a date entered as "July"
  // always groups under July here, matching what the public site shows, no
  // matter which timezone this browser is in.
  const toursByMonth = new Map()
  for (const t of tours) {
    if (!t.departure_date) continue
    const d = new Date(t.departure_date)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`
    if (!toursByMonth.has(key)) toursByMonth.set(key, [])
    toursByMonth.get(key).push(t)
  }

  const openAdd = (i) => {
    setAddingMonth(i)
    setFormTripId(trips[0]?.id || "")
  }

  const handleAdd = async (i) => {
    if (!formTripId) { alert("Select a trip"); return }
    const slot = monthSlots[i]
    const trip = tripsById.get(formTripId)
    // Default to day 1 of the month — except when that month is the current
    // month and day 1 has already gone by, in which case day 1 would be a
    // past-dated (and therefore invisible) departure the moment it's created.
    // Pick the next day that's still ahead of today instead.
    let day = 1
    if (slot.year === now.getFullYear() && slot.month === now.getMonth() && now.getDate() > 1) {
      const daysInMonth = new Date(slot.year, slot.month + 1, 0).getDate()
      day = Math.min(now.getDate() + 1, daysInMonth)
    }
    // Build the date directly in UTC (not the local Date constructor) — the
    // admin picked a calendar date, not a local instant, and converting a
    // local midnight to UTC can silently push it onto the previous day/month
    // depending on the admin's timezone offset, which is exactly what caused
    // trips to land under the wrong month.
    const departureDate = new Date(Date.UTC(slot.year, slot.month, day))
    const returnDate = new Date(Date.UTC(slot.year, slot.month, day + parseDurationDays(trip)))
    setSaving(true)
    try {
      await toursApi.create({
        trip_id: formTripId,
        departure_date: departureDate.toISOString(),
        return_date: returnDate.toISOString(),
        available_slots: 10,
        status: "scheduled",
      })
      setAddingMonth(null)
      onChange()
    } catch (err) {
      alert(err.message || "Failed to add departure")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (tourId) => {
    if (!window.confirm("Remove this scheduled date?")) return
    try {
      await toursApi.delete(tourId)
      onChange()
    } catch (err) {
      alert(err.message || "Failed to remove date")
    }
  }

  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <div style={{ padding: "24px 24px 0" }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Calendar</h1>
        <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>Which trip shows in each month on the trips website's "Scheduled Open Travel Packages" calendar. Add or remove dates per month here.</p>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 24px" }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>Loading…</div>
        ) : trips.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>No website trips yet — add one under Website Trips first.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {monthSlots.map((slot, i) => {
              const key = `${slot.year}-${slot.month}`
              const monthTours = toursByMonth.get(key) || []
              return (
                <div key={key} style={{ border: "1px solid #E5E7EB", borderRadius: 8, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>{MONTH_NAMES[slot.month]} {slot.year}</span>
                    <button onClick={() => openAdd(i)} title="Add trip to this month" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>+</button>
                  </div>
                  <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, minHeight: 40 }}>
                    {monthTours.length === 0 && addingMonth !== i && (
                      <div style={{ fontSize: "0.78rem", color: "#9CA3AF", padding: "4px 2px" }}>Nothing scheduled</div>
                    )}
                    {monthTours.map(t => {
                      const trip = tripsById.get(t.trip_id)
                      return (
                        <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#F0FDFE", borderRadius: 6 }}>
                          <div>
                            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{trip?.destination || "Unknown trip"}</div>
                            <div style={{ fontSize: "0.72rem", color: "#6B7280" }}>{fmtDate(t.departure_date)} · {t.booked_slots || 0}/{t.available_slots ?? "—"} booked</div>
                          </div>
                          <button onClick={() => handleDelete(t.id)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={14} /></button>
                        </div>
                      )
                    })}
                    {addingMonth === i && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, border: "1px dashed #0EA5B7", borderRadius: 6 }}>
                        <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Trip</label>
                        <select value={formTripId} onChange={e => setFormTripId(e.target.value)} style={{ height: 34, border: "1px solid #E5E7EB", borderRadius: 4, fontFamily: "inherit", fontSize: "0.8rem", color: "#4B5563" }}>
                          {trips.map(t => <option key={t.id} value={t.id}>{t.destination}</option>)}
                        </select>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <button onClick={() => setAddingMonth(null)} style={{ height: 28, padding: "0 10px", background: "#fff", border: "1px solid #E5E7EB", color: "#6B7280", borderRadius: 4, fontSize: "0.75rem", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
                          <button onClick={() => handleAdd(i)} disabled={saving} style={{ height: 28, padding: "0 10px", background: "#0EA5B7", border: "none", color: "#fff", borderRadius: 4, fontSize: "0.75rem", cursor: saving ? "default" : "pointer", fontFamily: "inherit", opacity: saving ? 0.6 : 1 }}>{saving ? "Saving…" : "Save"}</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// Manually-entered site-wide marketing numbers ("Countries visited", "Clients per
// year") shown on the public trips site's About page. Deliberately NOT computed
// from trip/booking records — the business wants to include off-platform history.
function SiteStatsPanel() {
  const [countriesVisited, setCountriesVisited] = useState("")
  const [clientsPerYear, setClientsPerYear] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    siteStatsApi.get()
      .then(s => {
        setCountriesVisited(s?.countries_visited || "")
        setClientsPerYear(s?.clients_per_year || "")
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSave = () => {
    setSaving(true)
    setSaved(false)
    siteStatsApi.update({ countries_visited: countriesVisited, clients_per_year: clientsPerYear })
      .then(() => {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      })
      .catch(err => alert(err.message || "Failed to save"))
      .finally(() => setSaving(false))
  }

  return (
    <div style={{ margin: "0 24px 20px", padding: 16, background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8 }}>
      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151", marginBottom: 2 }}>Trips Website Stats</div>
      <p style={{ margin: "0 0 12px 0", fontSize: "0.76rem", color: "#6B7280" }}>Shown on the trips website's About page. Entered manually — not calculated from trip records.</p>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.76rem", fontWeight: 600, color: "#6B7280" }}>
          Countries Visited
          <input
            value={countriesVisited}
            onChange={e => setCountriesVisited(e.target.value)}
            placeholder="e.g. 50"
            disabled={loading}
            style={{ height: 36, width: 160, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: "0.76rem", fontWeight: 600, color: "#6B7280" }}>
          Clients Per Year
          <input
            value={clientsPerYear}
            onChange={e => setClientsPerYear(e.target.value)}
            placeholder="e.g. 20,000"
            disabled={loading}
            style={{ height: 36, width: 160, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }}
          />
        </label>
        <button
          onClick={handleSave}
          disabled={loading || saving}
          style={{ height: 36, padding: "0 18px", background: saved ? "#16A34A" : "#0EA5B7", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.8rem", cursor: saving ? "default" : "pointer", fontFamily: "inherit", opacity: saving ? 0.6 : 1 }}
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  )
}

// Manage the real bookable departure dates (we_travel_service Tour rows) for one
// website trip — this is what powers the "Scheduled Open Travel Packages" calendar
// on the public trips site once a date is added here.
function TripCalendarModal({ trip, onClose }) {
  const [departures, setDepartures] = useState([])
  const [loading, setLoading] = useState(true)
  const [departureDate, setDepartureDate] = useState("")
  const [returnDate, setReturnDate] = useState("")
  const [slots, setSlots] = useState(10)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    toursApi.list(0, 200, trip.id)
      .then(rows => setDepartures(Array.isArray(rows) ? rows : []))
      .catch(() => setDepartures([]))
      .finally(() => setLoading(false))
  }, [trip.id])

  useEffect(() => { load() }, [load])

  const handleAdd = async () => {
    if (!departureDate || !returnDate) { alert("Departure and return dates are required"); return }
    setSaving(true)
    try {
      await toursApi.create({
        trip_id: trip.id,
        departure_date: new Date(departureDate).toISOString(),
        return_date: new Date(returnDate).toISOString(),
        available_slots: Number(slots) || 0,
        status: "scheduled",
      })
      setDepartureDate("")
      setReturnDate("")
      setSlots(10)
      load()
    } catch (err) {
      alert(err.message || "Failed to add departure date")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (tourId) => {
    if (!window.confirm("Remove this scheduled date?")) return
    try {
      await toursApi.delete(tourId)
      load()
    } catch (err) {
      alert(err.message || "Failed to remove date")
    }
  }

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxHeight: "82vh", display: "flex", flexDirection: "column", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Manage Calendar — {trip.destination}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer" }}><X size={18} /></button>
        </div>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: "#6B7280" }}>
          Scheduled dates added here appear on the trips website's calendar automatically.
        </p>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", padding: 14, background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, marginBottom: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Departure</label>
            <input type="date" value={departureDate} onChange={e => setDepartureDate(e.target.value)} style={{ height: 36, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Return</label>
            <input type="date" value={returnDate} onChange={e => setReturnDate(e.target.value)} style={{ height: 36, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Slots</label>
            <input type="number" min={0} value={slots} onChange={e => setSlots(e.target.value)} style={{ height: 36, width: 70, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
          </div>
          <button onClick={handleAdd} disabled={saving} style={{ height: 36, padding: "0 16px", background: "#0EA5B7", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.82rem", cursor: saving ? "default" : "pointer", fontFamily: "inherit", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Adding…" : "Add date"}
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          {loading ? (
            <div style={{ padding: 24, textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>Loading…</div>
          ) : departures.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>No scheduled dates yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {departures.map(d => (
                <div key={d.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", border: "1px solid #E5E7EB", borderRadius: 8 }}>
                  <div>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>
                      {fmtDate(d.departure_date)} → {fmtDate(d.return_date)}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "#6B7280" }}>
                      {d.booked_slots || 0}/{d.available_slots ?? "—"} booked · {d.status || "scheduled"}
                    </div>
                  </div>
                  <button onClick={() => handleDelete(d.id)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CRMPage() {
  const navigate = useNavigate()
  const { tab } = useParams()
  const activeCategory = tab || "contacts"
  const [view, setView] = useState("board")
  
  // Backend Data States
  const [contacts, setContacts] = useState([])
  const [opportunities, setOpportunities] = useState([])
  const [pipelineStages, setPipelineStages] = useState([])
  
  // Opportunities / Contacts Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newOppTitle, setNewOppTitle] = useState("")
  
  // Details View States
  const [selectedContactId, setSelectedContactId] = useState(null)
  const [selectedOpportunity, setSelectedOpportunity] = useState(null)
  const [opportunityDetailsTab, setOpportunityDetailsTab] = useState("activity")
  
  // Fields
  const [fieldsTab, setFieldsTab] = useState("contacts")
  const [isCreateFieldModalOpen, setIsCreateFieldModalOpen] = useState(false)
  const [fieldModalErrors, setFieldModalErrors] = useState({ name: false, type: false })
  const [newFieldData, setNewFieldData] = useState({ name: "", type: "" })
  
  const [activeDropdown, setActiveDropdown] = useState(null)

  // Search & filter state
  const [contactSearch, setContactSearch] = useState("")
  const [oppSearch, setOppSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  // Create Contact modal
  const [isCreateContactModalOpen, setIsCreateContactModalOpen] = useState(false)
  const [newContactData, setNewContactData] = useState({ first_name: "", last_name: "", email: "", phone: "", status: "Lead", source: "" })
  const [contactErrors, setContactErrors] = useState({ first_name: false, last_name: false, email: false })


  // Opportunity: contact + stage selector in modal
  const [newOppContactId, setNewOppContactId] = useState("")
  const [newOppStageId, setNewOppStageId] = useState("")

  // Custom fields (local state, no backend yet)
  const [customContactFields, setCustomContactFields] = useState([])
  const [customOppFields, setCustomOppFields] = useState([])

  // Inquiries State
  const [inquiries, setInquiries] = useState([])
  const [inquiriesLoading, setInquiriesLoading] = useState(false)
  const [inquirySearch, setInquirySearch] = useState("")
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("")
  const [selectedInquiry, setSelectedInquiry] = useState(null)
  const [replySubject, setReplySubject] = useState("")
  const [replyBody, setReplyBody] = useState("")
  const [replySending, setReplySending] = useState(false)
  const [replySuccess, setReplySuccess] = useState(false)
  const [replyError, setReplyError] = useState(null)

  const handleOpenInquiry = (inquiry) => {
    setSelectedInquiry(inquiry)
    setReplySubject(`Re: [We Travel] Inquiry Confirmation regarding ${inquiry.formType || "your request"}`)
    setReplyBody(`Dear ${inquiry.name},\n\nThank you for reaching out to We Travel regarding your request. \n\n`)
    setReplySending(false)
    setReplySuccess(false)
    setReplyError(null)
  }

  const handleSendInquiryReply = async () => {
    if (!replySubject.trim() || !replyBody.trim()) {
      setReplyError("Subject and Message body are required.")
      return
    }
    setReplySending(true)
    setReplyError(null)
    try {
      // 1. Dispatch custom reply email via SMTP gateway
      await crmApi.sendInquiryReply(selectedInquiry.email, replySubject, replyBody)
      setReplySuccess(true)
      
      // 2. Automatically update inquiry status to responded in database
      await inquiriesApi.update(selectedInquiry.id, "responded")
      
      // 3. Update active modal view status
      setSelectedInquiry(prev => prev ? { ...prev, status: "responded" } : null)
      
      // 4. Reload inquiries table list
      fetchInquiries()
    } catch (err) {
      console.error(err)
      setReplyError(err instanceof Error ? err.message : "Failed to send email reply.")
    } finally {
      setReplySending(false)
    }
  }

  // Website Trips State (trip-service catalogue, powers the public trips site)
  const [websiteTrips, setWebsiteTrips] = useState([])
  const [websiteTripsLoading, setWebsiteTripsLoading] = useState(false)
  const [websiteTripSearch, setWebsiteTripSearch] = useState("")
  const [selectedWebsiteTrip, setSelectedWebsiteTrip] = useState(null)
  const [websiteTripsPage, setWebsiteTripsPage] = useState(1)
  const websiteTripsPageSize = 10

  // Trips integration
  const [allTrips, setAllTrips] = useState([])
  const [tripSearchInput, setTripSearchInput] = useState("")
  const [selectedTripIds, setSelectedTripIds] = useState([])          // opp filter
  const [selectedContactTripIds, setSelectedContactTripIds] = useState([]) // contact filter
  const [contactTripSearch, setContactTripSearch] = useState("")
  const [contactTrips, setContactTrips] = useState([])                // trips for selected contact
  const [isAddTripModalOpen, setIsAddTripModalOpen] = useState(false) // add trip to opp
  const [addTripSearch, setAddTripSearch] = useState("")

  const [contactAmountFilter, setContactAmountFilter] = useState("")
  const [contactMoreFilters, setContactMoreFilters] = useState({
      createdAt: false, source: false, lastBookedAt: false, tags: false
  })

  const [oppSortBy, setOppSortBy] = useState("date-created-latest")
  const [selectedAssignees, setSelectedAssignees] = useState([])
  const [moreFilters, setMoreFilters] = useState({
    opportunityStatus: false, opportunityStatusValue: 'Active only',
    createdAt: false, createdAtStart: '', createdAtEnd: '',
    lastActivity: false, lastActivityStart: '', lastActivityEnd: '',
    tags: false, sources: false, selectedSources: []
  })

  // --- Phase 2 gap-filling additions ---
  // Activity tab: timeline / notes / tasks (contact-scoped; the opportunity view resolves these via its linked contact)
  const [contactTimeline, setContactTimeline] = useState([])
  const [contactNotes, setContactNotes] = useState([])
  const [contactTasks, setContactTasks] = useState([])
  const [newNoteBody, setNewNoteBody] = useState("")
  const [newTaskData, setNewTaskData] = useState({ title: "", due_date: "", assigned_to: "" })
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false)

  // Contact detail: edit modal
  const [isEditContactModalOpen, setIsEditContactModalOpen] = useState(false)
  const [editContactData, setEditContactData] = useState({ first_name: "", last_name: "", email: "", phone: "", status: "Lead", source: "" })
  const [editContactErrors, setEditContactErrors] = useState({ first_name: false, last_name: false, email: false })

  // Opportunity detail: edit modal
  const [isEditOppModalOpen, setIsEditOppModalOpen] = useState(false)
  const [editOppData, setEditOppData] = useState({ title: "", stage_id: "", source: "", value: "" })

  // Pipeline stage inline edit (Kanban column headers)
  const [editingStageId, setEditingStageId] = useState(null)
  const [editStageName, setEditStageName] = useState("")
  const [editStageColor, setEditStageColor] = useState("#E0F2FE")

  const selectedContact = contacts.find(c => c.id === selectedContactId)
  // Contact id backing the Activity tab — direct for the contact view, resolved via the linked contact for the opportunity view
  const activityContactId = selectedContactId || selectedOpportunity?.contact_id

  // Derived filtered lists
  const filteredContacts = contacts.filter(c => {
    const q = contactSearch.toLowerCase()
    const matchSearch = !q ||
      (c.first_name || "").toLowerCase().includes(q) ||
      (c.last_name  || "").toLowerCase().includes(q) ||
      (c.email      || "").toLowerCase().includes(q) ||
      (c.phone      || "").toLowerCase().includes(q)
    const matchStatus = !statusFilter || c.status === statusFilter
    const matchTrips = selectedContactTripIds.length === 0 || 
      (c.trips || []).some(t => selectedContactTripIds.includes(t.id))
    const matchAmount = !contactAmountFilter || (c.total_booked || 0) >= Number(contactAmountFilter)
    return matchSearch && matchStatus && matchTrips && matchAmount
  })

  const clearContactFilters = () => {
    setContactSearch("")
    setSelectedContactTripIds([])
    setContactAmountFilter("")
    setStatusFilter("")
    setContactMoreFilters({ createdAt: false, source: false, lastBookedAt: false, tags: false })
  }

  // trips visible in filter dropdowns (search filtered)
  const visibleFilterTrips = allTrips.filter(t =>
    !tripSearchInput || t.title.toLowerCase().includes(tripSearchInput.toLowerCase())
  )
  const visibleContactFilterTrips = allTrips.filter(t =>
    !contactTripSearch || t.title.toLowerCase().includes(contactTripSearch.toLowerCase())
  )

  const filteredOpportunities = [...opportunities].filter(o => {
    const q = oppSearch.toLowerCase()
    const matchSearch = !q ||
      (o.title || "").toLowerCase().includes(q) ||
      (o.contact?.email || "").toLowerCase().includes(q) ||
      (o.contact?.first_name || "").toLowerCase().includes(q) ||
      (o.contact?.last_name  || "").toLowerCase().includes(q)
    const matchTrips = selectedTripIds.length === 0 ||
      (o.trips || []).some(t => selectedTripIds.includes(t.id))
    const matchAssignees = selectedAssignees.length === 0 || selectedAssignees.includes(o.assigned_to || "Unassigned")
    return matchSearch && matchTrips && matchAssignees
  }).sort((a, b) => {
    if (oppSortBy === 'date-created-latest') return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    if (oppSortBy === 'date-created-earliest') return new Date(a.created_at || 0) - new Date(b.created_at || 0)
    if (oppSortBy === 'last-activity-latest') return new Date(b.last_activity_at || 0) - new Date(a.last_activity_at || 0)
    if (oppSortBy === 'last-activity-earliest') return new Date(a.last_activity_at || 0) - new Date(b.last_activity_at || 0)
    return 0
  })

  const clearFilters = () => {
    setOppSearch("")
    setOppSortBy("date-created-latest")
    setSelectedTripIds([])
    setSelectedAssignees([])
    setMoreFilters({
      opportunityStatus: false, opportunityStatusValue: 'Active only',
      createdAt: false, createdAtStart: '', createdAtEnd: '',
      lastActivity: false, lastActivityStart: '', lastActivityEnd: '',
      tags: false, sources: false, selectedSources: []
    })
  }

  const activeFilterCount = (selectedTripIds.length > 0 ? 1 : 0) + (selectedAssignees.length > 0 ? 1 : 0) + (moreFilters.opportunityStatus ? 1 : 0) + (moreFilters.createdAt ? 1 : 0) + (moreFilters.lastActivity ? 1 : 0) + (moreFilters.tags ? 1 : 0) + (moreFilters.sources ? 1 : 0)

  const sortLabels = {
     'date-created-latest': 'Date created: Latest',
     'date-created-earliest': 'Date created: Earliest',
     'last-activity-latest': 'Last activity: Latest',
     'last-activity-earliest': 'Last activity: Earliest'
  }

  // Fetch Data from Backend
  const fetchData = async () => {
    try {
      const [contactsData, oppsData, stagesData, tripsData] = await Promise.all([
        crmApi.listContacts(),
        crmApi.listOpportunities(),
        crmApi.listPipelineStages(),
        tripsApi.list(),
      ])
      setContacts(Array.isArray(contactsData) ? contactsData : [])
      setOpportunities(Array.isArray(oppsData) ? oppsData : [])
      setPipelineStages(Array.isArray(stagesData) ? stagesData : [])
      setAllTrips(Array.isArray(tripsData) ? tripsData : [])
    } catch (error) {
      console.error("Failed to fetch CRM data:", error)
    }
  }

  useEffect(() => { fetchData() }, [])

  const fetchInquiries = useCallback(() => {
    setInquiriesLoading(true)
    inquiriesApi.list()
      .then(res => setInquiries(res?.data || []))
      .catch(() => setInquiries([]))
      .finally(() => setInquiriesLoading(false))
  }, [])

  useEffect(() => {
    if (activeCategory === "inquiries") {
      fetchInquiries()
    }
  }, [activeCategory, fetchInquiries])

  const fetchWebsiteTrips = useCallback(() => {
    setWebsiteTripsLoading(true)
    websiteTripsApi.list()
      .then(rows => setWebsiteTrips(Array.isArray(rows) ? rows : []))
      .catch(() => setWebsiteTrips([]))
      .finally(() => setWebsiteTripsLoading(false))
  }, [])

  useEffect(() => {
    setWebsiteTripsPage(1)
  }, [websiteTripSearch])

  const filteredWebsiteTrips = useMemo(() => {
    const s = websiteTripSearch.toLowerCase()
    if (!s) return websiteTrips
    return websiteTrips.filter(t =>
      (t.title || "").toLowerCase().includes(s) ||
      (t.destination || "").toLowerCase().includes(s) ||
      (t.status || "").toLowerCase().includes(s)
    )
  }, [websiteTrips, websiteTripSearch])

  const websiteTripsTotalPages = Math.max(1, Math.ceil(filteredWebsiteTrips.length / websiteTripsPageSize))

  useEffect(() => {
    setWebsiteTripsPage(p => Math.min(p, websiteTripsTotalPages))
  }, [websiteTripsTotalPages])

  const paginatedWebsiteTrips = useMemo(() => {
    const start = (websiteTripsPage - 1) * websiteTripsPageSize
    return filteredWebsiteTrips.slice(start, start + websiteTripsPageSize)
  }, [filteredWebsiteTrips, websiteTripsPage])

  useEffect(() => {
    if (activeCategory === "website-trips" || activeCategory === "calendar") {
      fetchWebsiteTrips()
    }
  }, [activeCategory, fetchWebsiteTrips])

  const [allTours, setAllTours] = useState([])
  const [allToursLoading, setAllToursLoading] = useState(false)

  const fetchAllTours = useCallback(() => {
    setAllToursLoading(true)
    toursApi.list(0, 500)
      .then(rows => setAllTours(Array.isArray(rows) ? rows : []))
      .catch(() => setAllTours([]))
      .finally(() => setAllToursLoading(false))
  }, [])

  useEffect(() => {
    if (activeCategory === "calendar") {
      fetchAllTours()
    }
  }, [activeCategory, fetchAllTours])

  const openWebsiteTrip = (trip) => {
    setSelectedWebsiteTrip(trip)
    websiteTripsApi.get(trip.id)
      .then(full => setSelectedWebsiteTrip(full))
      .catch(() => {})
  }

  const handleDeleteWebsiteTrip = (trip) => {
    if (!window.confirm(`Delete trip "${trip.destination || ""}"? This cannot be undone.`)) return
    websiteTripsApi.delete(trip.id)
      .then(() => {
        if (selectedWebsiteTrip?.id === trip.id) setSelectedWebsiteTrip(null)
        fetchWebsiteTrips()
      })
      .catch(err => alert(err.message || "Failed to delete trip"))
  }

  const handleCompleteWebsiteTrip = (trip) => {
    if (!window.confirm(`Mark trip "${trip.destination || ""}" as completed? It will show under Completed on the trips site.`)) return
    websiteTripsApi.complete(trip.id)
      .then(() => fetchWebsiteTrips())
      .catch(err => alert(err.message || "Failed to complete trip"))
  }

  const [calendarTrip, setCalendarTrip] = useState(null)

  const handleUpdateInquiryStatus = (id, newStatus) => {
    inquiriesApi.update(id, newStatus)
      .then(() => {
        fetchInquiries()
      })
      .catch(err => alert(err.message || "Failed to update status"))
  }

  const handleDeleteInquiry = (id, name) => {
    if (!window.confirm(`Delete inquiry from "${name}"? This cannot be undone.`)) return
    inquiriesApi.delete(id)
      .then(() => {
        fetchInquiries()
      })
      .catch(err => alert(err.message || "Failed to delete inquiry"))
  }

  useEffect(() => {
    if (!selectedContactId) { setContactTrips([]); return }
    crmApi.listContactTrips(selectedContactId)
      .then(data => setContactTrips(Array.isArray(data) ? data : []))
      .catch(() => setContactTrips([]))
  }, [selectedContactId])

  // Activity tab data: timeline, notes, tasks — keyed off the resolved contact id
  useEffect(() => {
    setNewNoteBody("")
    setNewTaskData({ title: "", due_date: "", assigned_to: "" })
    setIsAddTaskOpen(false)
    if (!activityContactId) {
      setContactTimeline([])
      setContactNotes([])
      setContactTasks([])
      return
    }
    Promise.all([
      crmApi.getTimeline(activityContactId),
      crmApi.listNotes(activityContactId),
      crmApi.listTasks(activityContactId),
    ]).then(([timeline, notes, tasks]) => {
      setContactTimeline(Array.isArray(timeline) ? timeline : [])
      setContactNotes(Array.isArray(notes) ? notes : [])
      setContactTasks(Array.isArray(tasks) ? tasks : [])
    }).catch(() => {
      setContactTimeline([])
      setContactNotes([])
      setContactTasks([])
    })
  }, [activityContactId])

  // Create Opportunity Handler
  const handleCreateOpportunity = async () => {
    if (!newOppTitle.trim()) return
    const contactId = newOppContactId || (contacts.length > 0 ? contacts[0].id : null)
    if (!contactId) {
      alert("Please create at least one Contact first.")
      return
    }
    try {
      let stageId = newOppStageId || (pipelineStages.length > 0 ? pipelineStages[0].id : null)
      if (!stageId) {
        const newStage = await crmApi.createPipelineStage({ name: "New", color_code: "#E0F2FE" })
        stageId = newStage.id
        await fetchData()
      }
      await crmApi.createOpportunity({ title: newOppTitle, contact_id: contactId, stage_id: stageId })
      setIsCreateModalOpen(false)
      setNewOppTitle("")
      setNewOppContactId("")
      setNewOppStageId("")
      fetchData()
    } catch (error) {
      console.error("Failed to create opportunity:", error)
    }
  }

  // Create Contact Handler
  const handleCreateContact = async () => {
    const errors = {
      first_name: !newContactData.first_name.trim(),
      last_name:  !newContactData.last_name.trim(),
      email:      !newContactData.email.trim(),
    }
    setContactErrors(errors)
    if (errors.first_name || errors.last_name || errors.email) return
    try {
      await crmApi.createContact(newContactData)
      setIsCreateContactModalOpen(false)
      setNewContactData({ first_name: "", last_name: "", email: "", phone: "", status: "Lead", source: "" })
      setContactErrors({ first_name: false, last_name: false, email: false })
      fetchData()
    } catch (error) {
      console.error("Failed to create contact:", error)
    }
  }



  // --- Activity tab: notes & tasks handlers ---
  const handleAddNote = async () => {
    if (!newNoteBody.trim() || !activityContactId) return
    try {
      const note = await crmApi.addNote(activityContactId, newNoteBody.trim())
      setContactNotes(prev => [note, ...prev])
      setNewNoteBody("")
      crmApi.getTimeline(activityContactId).then(t => setContactTimeline(Array.isArray(t) ? t : [])).catch(() => {})
    } catch (error) {
      console.error("Failed to add note:", error)
    }
  }

  const handleAddTask = async () => {
    if (!newTaskData.title.trim() || !activityContactId) return
    try {
      const payload = { title: newTaskData.title.trim() }
      if (newTaskData.due_date) payload.due_date = new Date(newTaskData.due_date).toISOString()
      if (newTaskData.assigned_to.trim()) payload.assigned_to = newTaskData.assigned_to.trim()
      const task = await crmApi.addTask(activityContactId, payload)
      setContactTasks(prev => [task, ...prev])
      setNewTaskData({ title: "", due_date: "", assigned_to: "" })
      setIsAddTaskOpen(false)
      crmApi.getTimeline(activityContactId).then(t => setContactTimeline(Array.isArray(t) ? t : [])).catch(() => {})
    } catch (error) {
      console.error("Failed to add task:", error)
    }
  }

  // --- Contact detail: edit / delete / convert ---
  const openEditContactModal = () => {
    if (!selectedContact) return
    setEditContactData({
      first_name: selectedContact.first_name || "",
      last_name:  selectedContact.last_name || "",
      email:      selectedContact.email || "",
      phone:      selectedContact.phone || "",
      status:     selectedContact.status || "Lead",
      source:     selectedContact.source || "",
    })
    setEditContactErrors({ first_name: false, last_name: false, email: false })
    setIsEditContactModalOpen(true)
  }

  const handleUpdateContact = async () => {
    const errors = {
      first_name: !editContactData.first_name.trim(),
      last_name:  !editContactData.last_name.trim(),
      email:      !editContactData.email.trim(),
    }
    setEditContactErrors(errors)
    if (errors.first_name || errors.last_name || errors.email) return
    try {
      await crmApi.updateContact(selectedContactId, editContactData)
      setIsEditContactModalOpen(false)
      fetchData()
    } catch (error) {
      console.error("Failed to update contact:", error)
    }
  }

  const handleDeleteContact = async () => {
    if (!selectedContactId) return
    if (!window.confirm("Delete this contact? This cannot be undone.")) return
    try {
      await crmApi.deleteContact(selectedContactId)
      setSelectedContactId(null)
      fetchData()
    } catch (error) {
      console.error("Failed to delete contact:", error)
    }
  }

  const openEditContactForRow = (contact) => {
    setSelectedContactId(contact.id)
    setEditContactData({
      first_name: contact.first_name || "",
      last_name:  contact.last_name || "",
      email:      contact.email || "",
      phone:      contact.phone || "",
      status:     contact.status || "Lead",
      source:     contact.source || "",
    })
    setEditContactErrors({ first_name: false, last_name: false, email: false })
    setIsEditContactModalOpen(true)
  }

  const handleDeleteContactForRow = async (contact) => {
    if (!window.confirm(`Are you sure you want to delete contact "${contact.first_name || ""} ${contact.last_name || ""}"? This cannot be undone.`)) return
    try {
      await crmApi.deleteContact(contact.id)
      if (selectedContactId === contact.id) setSelectedContactId(null)
      fetchData()
    } catch (error) {
      console.error("Failed to delete contact:", error)
      alert(error.message || "Failed to delete contact")
    }
  }

  const handleConvertLead = async () => {
    if (!selectedContactId) return
    try {
      await crmApi.convertLead(selectedContactId)
      fetchData()
    } catch (error) {
      console.error("Failed to convert lead:", error)
    }
  }

  // --- Opportunity detail: edit / delete ---
  const openEditOppModal = () => {
    if (!selectedOpportunity) return
    setEditOppData({
      title:    selectedOpportunity.title || "",
      stage_id: selectedOpportunity.stage_id || "",
      source:   selectedOpportunity.source || "",
      value:    selectedOpportunity.value ?? "",
    })
    setIsEditOppModalOpen(true)
  }

  const handleUpdateOpportunity = async () => {
    if (!editOppData.title.trim()) return
    try {
      const payload = {
        title:    editOppData.title.trim(),
        stage_id: editOppData.stage_id || selectedOpportunity.stage_id,
        source:   editOppData.source || null,
        value:    editOppData.value === "" ? null : Number(editOppData.value),
      }
      const updated = await crmApi.updateOpportunity(selectedOpportunity.id, payload)
      setSelectedOpportunity(prev => ({ ...prev, ...updated }))
      setIsEditOppModalOpen(false)
      fetchData()
    } catch (error) {
      console.error("Failed to update opportunity:", error)
    }
  }

  const handleDeleteOpportunity = async () => {
    if (!selectedOpportunity) return
    if (!window.confirm("Delete this opportunity? This cannot be undone.")) return
    try {
      await crmApi.deleteOpportunity(selectedOpportunity.id)
      setSelectedOpportunity(null)
      fetchData()
    } catch (error) {
      console.error("Failed to delete opportunity:", error)
    }
  }

  // --- Pipeline stage: rename / recolor / delete (Kanban column headers) ---
  const startEditStage = (stage) => {
    setEditingStageId(stage.id)
    setEditStageName(stage.name)
    setEditStageColor(stage.color_code || "#E0F2FE")
  }

  const cancelEditStage = () => {
    setEditingStageId(null)
    setEditStageName("")
  }

  const handleSaveStage = async (stageId) => {
    if (!editStageName.trim()) return
    try {
      await crmApi.updatePipelineStage(stageId, { name: editStageName.trim(), color_code: editStageColor })
      setEditingStageId(null)
      fetchData()
    } catch (error) {
      console.error("Failed to update pipeline stage:", error)
    }
  }

  const handleDeleteStage = async (stageId) => {
    if (!window.confirm("Delete this pipeline stage? Opportunities in this stage will be affected.")) return
    try {
      await crmApi.deletePipelineStage(stageId)
      fetchData()
    } catch (error) {
      console.error("Failed to delete pipeline stage:", error)
    }
  }

  // --- Shared Activity tab content (used by both the contact and opportunity detail views) ---
  const renderActivityContent = () => (
    <div style={{ maxWidth: 800 }}>
      <h3 style={{ margin: "0 0 24px 0", fontSize: "0.9rem", color: "#4B5563" }}>Activity</h3>

      {/* Timeline */}
      <div style={{ position: "relative", paddingLeft: 24, borderLeft: "2px solid #E5E7EB", display: "flex", flexDirection: "column", gap: 16, marginBottom: 32 }}>
        {contactTimeline.length === 0 && (
          <div style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>No activity yet</div>
        )}
        {contactTimeline.map(entry => (
          <div key={entry.id} style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: -31, top: 2, background: "#fff", width: 12, height: 12, borderRadius: "50%", border: "2px solid #E5E7EB" }}></span>
            <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
                <div style={{ fontSize: "0.85rem", color: "#4B5563" }}>{entry.description}</div>
                <div style={{ fontSize: "0.75rem", color: "#9CA3AF", whiteSpace: "nowrap" }}>{entry.created_at ? new Date(entry.created_at).toLocaleDateString() : ""}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Notes */}
      <div style={{ marginBottom: 32 }}>
        <h4 style={{ margin: "0 0 12px 0", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Notes</h4>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input
            value={newNoteBody}
            onChange={e => setNewNoteBody(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") handleAddNote() }}
            placeholder="Add a note..."
            style={{ flex: 1, height: 38, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", outline: "none", fontFamily: "inherit" }}
          />
          <button onClick={handleAddNote} style={{ height: 38, padding: "0 16px", background: "#22C55E", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" }}>Add</button>
        </div>
        {contactNotes.length === 0 ? (
          <div style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>No notes yet</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {contactNotes.map(note => (
              <div key={note.id} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, background: "#F9FAFB" }}>
                <div style={{ fontSize: "0.85rem", color: "#4B5563" }}>{note.body}</div>
                <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginTop: 4 }}>{note.created_by}{note.created_at ? ` · ${new Date(note.created_at).toLocaleString()}` : ""}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tasks */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h4 style={{ margin: 0, fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Tasks</h4>
          <button onClick={() => setIsAddTaskOpen(v => !v)} style={{ background: "none", border: "none", color: "#0EA5B7", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}>
            {isAddTaskOpen ? "Cancel" : "+ Add Task"}
          </button>
        </div>
        {isAddTaskOpen && (
          <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, marginBottom: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            <input
              value={newTaskData.title}
              onChange={e => setNewTaskData({ ...newTaskData, title: e.target.value })}
              placeholder="Task title"
              style={{ height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.82rem", outline: "none", fontFamily: "inherit" }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="date"
                value={newTaskData.due_date}
                onChange={e => setNewTaskData({ ...newTaskData, due_date: e.target.value })}
                style={{ flex: 1, height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.82rem", outline: "none", fontFamily: "inherit" }}
              />
              <input
                value={newTaskData.assigned_to}
                onChange={e => setNewTaskData({ ...newTaskData, assigned_to: e.target.value })}
                placeholder="Assigned to"
                style={{ flex: 1, height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.82rem", outline: "none", fontFamily: "inherit" }}
              />
            </div>
            <button onClick={handleAddTask} style={{ height: 36, background: "#22C55E", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" }}>Save Task</button>
          </div>
        )}
        {contactTasks.length === 0 ? (
          <div style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>No tasks yet</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {contactTasks.map(task => (
              <div key={task.id} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "0.85rem", color: task.completed ? "#9CA3AF" : "#4B5563", textDecoration: task.completed ? "line-through" : "none" }}>{task.title}</div>
                  <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginTop: 2 }}>
                    {task.due_date ? `Due ${new Date(task.due_date).toLocaleDateString()}` : "No due date"}{task.assigned_to ? ` · ${task.assigned_to}` : ""}
                  </div>
                </div>
                <span style={{ fontSize: "0.72rem", fontWeight: 600, color: task.completed ? "#16A34A" : "#F59E0B" }}>{task.completed ? "Done" : "Open"}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  const toggleDropdown = (id, e) => {
    e.stopPropagation()
    setActiveDropdown(activeDropdown === id ? null : id)
  }

  const handleCreateField = () => {
    const errors = { name: !newFieldData.name.trim(), type: !newFieldData.type }
    setFieldModalErrors(errors)
    if (!errors.name && !errors.type) {
      const field = { name: newFieldData.name.trim(), type: newFieldData.type, system: false, updated: new Date().toLocaleString() }
      if (fieldsTab === "contacts") setCustomContactFields(prev => [...prev, field])
      else setCustomOppFields(prev => [...prev, field])
      setIsCreateFieldModalOpen(false)
      setNewFieldData({ name: "", type: "" })
      setFieldModalErrors({ name: false, type: false })
    }
  }

  const closeFieldModal = () => {
    setIsCreateFieldModalOpen(false)
    setNewFieldData({ name: "", type: "" })
    setFieldModalErrors({ name: false, type: false })
  }

  // --- RENDERING DETAIL VIEW ---
  if (selectedOpportunity) {
    return (
      <DashboardShell>
        <motion.main 
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}
          style={{ flex: 1, display: "flex", overflow: "hidden", background: "#fff", fontFamily: "inherit" }}
        >
          
          {/* Left Sidebar Profile */}
          <div style={{ width: 340, flexShrink: 0, borderRight: "1px solid #E5E7EB", background: "#F9FAFB", display: "flex", flexDirection: "column", overflowY: "auto" }}>
            
            {/* Header */}
            <div style={{ padding: 24, borderBottom: "1px solid #E5E7EB" }}>
              <button onClick={() => setSelectedOpportunity(null)} style={{ background: "none", border: "none", color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: 0, marginBottom: 24 }}>
                ← Opportunities
              </button>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#4B5563", lineHeight: 1.4 }}>
                    {selectedOpportunity.email} - {selectedOpportunity.title}
                  </h2>
                  <p style={{ margin: "8px 0", fontSize: "0.85rem", color: "#6B7280", display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: "0.8rem" }}>✉</span> {selectedOpportunity.email}
                  </p>
                  <button style={{ background: "none", border: "none", color: "#0EA5B7", fontSize: "0.8rem", cursor: "pointer", padding: 0 }}>View contact</button>
                </div>
                <div style={{ position: "relative" }}>
                  <button onClick={(e) => toggleDropdown('oppActions', e)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#6B7280", cursor: "pointer", padding: 0 }}>⋮</button>
                  <Dropdown isOpen={activeDropdown === 'oppActions'} onClose={() => setActiveDropdown(null)} style={{ width: 180, right: 0, left: 'auto' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                      <button onClick={() => { setActiveDropdown(null); openEditOppModal() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Opportunity</button>
                      <button onClick={() => { setActiveDropdown(null); handleDeleteOpportunity() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#EF4444', cursor: 'pointer', fontFamily: 'inherit' }}>Delete Opportunity</button>
                    </div>
                  </Dropdown>
                </div>
              </div>
            </div>

            {/* Accordions */}
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>

              {/* Overview (Expanded) */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Overview
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "12px 16px", fontSize: "0.85rem" }}>
                  <span style={{ color: "#6B7280" }}>Stage</span>
                  <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 4, background: selectedOpportunity.stage?.color_code || "#E0F2FE", color: "#0EA5B7", fontSize: "0.75rem", fontWeight: 600, width: "fit-content" }}>{selectedOpportunity.stage?.name || "New"}</span>
                  
                  <span style={{ color: "#6B7280" }}>Source</span>
                  <span style={{ color: "#4B5563" }}>Brochure Download (Trip Page)</span>
                  
                  <span style={{ color: "#6B7280" }}>Last Activity</span>
                  <span style={{ color: "#4B5563" }}>{selectedOpportunity.last_activity_at ? new Date(selectedOpportunity.last_activity_at).toLocaleDateString() : "-"}</span>

                  <span style={{ color: "#6B7280" }}>Created Date</span>
                  <span style={{ color: "#4B5563" }}>{selectedOpportunity.created_at ? new Date(selectedOpportunity.created_at).toLocaleDateString() : "-"}</span>
                  
                  <span style={{ color: "#6B7280" }}>Assigned To</span>
                  <span style={{ color: "#4B5563" }}>Unassigned</span>
                  
                  <span style={{ color: "#6B7280" }}>Tags</span>
                  <span style={{ color: "#0EA5B7", cursor: "pointer" }}>+ Add tag</span>
                </div>
              </div>

              {/* Interested Trips */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Interested Trips
                </div>
                <div style={{ fontSize: "0.85rem" }}>
                   <div style={{ color: "#0EA5B7", cursor: "pointer", marginBottom: 4 }}>{selectedOpportunity.title}</div>
                   <div style={{ color: "#6B7280" }}>Brochure Download (Trip Page)</div>
                </div>
              </div>

              {/* Opportunity Details */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Opportunity Details
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: "0.8rem" }}>
                   {[
                     "Additional Information", "Budget", "Interested in Having a Call",
                     "Number of Travellers", "Potential Value", "Preferred Activities",
                     "Preferred Communication Method", "Preferred Destinations",
                     "Preferred Trip Dates", "Preferred Trip Length"
                   ].map(detail => (
                     <div key={detail}>
                        <div style={{ color: "#6B7280", marginBottom: 4 }}>{detail}</div>
                        <div style={{ color: "#9CA3AF" }}>-</div>
                     </div>
                   ))}
                </div>
              </div>

            </div>
          </div>

          {/* Right Main Content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff" }}>
            
            {/* Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #E5E7EB", padding: "0 24px", paddingTop: 16, gap: 24 }}>
              <button onClick={() => setOpportunityDetailsTab('activity')} style={{ background: "none", border: "none", borderBottom: opportunityDetailsTab === 'activity' ? "2px solid #0EA5B7" : "2px solid transparent", color: opportunityDetailsTab === 'activity' ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.85rem", padding: "0 0 16px 0", cursor: "pointer" }}>Activity</button>
              <button onClick={() => setOpportunityDetailsTab('messages')} style={{ background: "none", border: "none", borderBottom: opportunityDetailsTab === 'messages' ? "2px solid #0EA5B7" : "2px solid transparent", color: opportunityDetailsTab === 'messages' ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.85rem", padding: "0 0 16px 0", cursor: "pointer" }}>Messages <span style={{ fontSize: '0.8rem' }}>✨</span></button>
              <button onClick={() => setOpportunityDetailsTab('trips')} style={{ background: "none", border: "none", borderBottom: opportunityDetailsTab === 'trips' ? "2px solid #0EA5B7" : "2px solid transparent", color: opportunityDetailsTab === 'trips' ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.85rem", padding: "0 0 16px 0", cursor: "pointer" }}>Trips</button>
            </div>

            {/* Content Area */}
            <div style={{ flex: 1, overflowY: "auto", padding: 32, background: "#fff" }}>
              {opportunityDetailsTab === 'activity' && renderActivityContent()}
              {opportunityDetailsTab === 'messages' && (
                 <div style={{ maxWidth: 1000 }}>
                    <h3 style={{ margin: "0 0 16px 0", fontSize: "0.9rem", color: "#4B5563" }}>Messages</h3>
                    
                    <div style={{ border: "1px solid #E879F9", borderRadius: 8, padding: 16, background: "#FDF4FF", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                       <div style={{ fontSize: "0.85rem", color: "#4B5563" }}>
                          <span style={{ color: "#C026D3", fontWeight: 600 }}>✨ Suggested response</span> Hello, Thank you for your interest in the "{selectedOpportunity.title}" trip with Artchitectours. This journey, taking place from December ...
                       </div>
                       <button style={{ background: "none", border: "none", color: "#0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Review</button>
                    </div>
                    
                    <div style={{ textAlign: "center", marginTop: 80 }}>
                       <div style={{ width: 80, height: 80, margin: "0 auto 24px", background: "#F3F4F6", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ fontSize: "2rem" }}>✉</span>
                       </div>
                       <div style={{ fontSize: "0.9rem", color: "#6B7280", marginBottom: 16 }}>Connect Gmail or Outlook to send and track emails with your contacts.</div>
                       <button style={{ height: 40, padding: "0 24px", background: "#22C55E", border: "none", color: "#fff", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Connect Email</button>
                    </div>
                 </div>
              )}
              {opportunityDetailsTab === 'trips' && (
                 <div style={{ maxWidth: 1000 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                       <h3 style={{ margin: 0, fontSize: "0.9rem", color: "#4B5563" }}>
                         Interested Trips ({(selectedOpportunity.trips || []).length})
                       </h3>
                       <div style={{ display: "flex", gap: 12 }}>
                          <button onClick={() => setIsAddTripModalOpen(true)} style={{ height: 36, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Add Existing Trip</button>
                       </div>
                    </div>
                    {(selectedOpportunity.trips || []).length === 0 && (
                      <div style={{ textAlign: "center", padding: "40px 0", color: "#9CA3AF", fontSize: "0.9rem" }}>
                        No trips linked yet. Click "Add Existing Trip" to link one.
                      </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {(selectedOpportunity.trips || []).map(trip => (
                       <div key={trip.id} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", gap: 16 }}>
                             <div style={{ width: 72, height: 72, borderRadius: 8, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
                                {trip.cover_image
                                  ? <img src={trip.cover_image} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                  : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>✈</div>
                                }
                             </div>
                             <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                                <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>{trip.title}</div>
                                <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 4 }}>{trip.destination}</div>
                                {(trip.start_date || trip.end_date) && (
                                  <div style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>
                                    {trip.start_date ? new Date(trip.start_date).toLocaleDateString() : ""} {trip.end_date ? `— ${new Date(trip.end_date).toLocaleDateString()}` : ""}
                                  </div>
                                )}
                             </div>
                          </div>
                          <button onClick={async () => {
                            await crmApi.removeOppTrip(selectedOpportunity.id, trip.id)
                            setSelectedOpportunity(prev => ({ ...prev, trips: (prev.trips || []).filter(t => t.id !== trip.id) }))
                            fetchData()
                          }} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 4 }}>
                            <Trash2 size={16} />
                          </button>
                       </div>
                    ))}
                    </div>
                 </div>
              )}
            </div>

          </div>
        </motion.main>

        {/* Edit Opportunity Modal */}
        <AnimatePresence>
          {isEditOppModalOpen && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsEditOppModalOpen(false)}>
              <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Edit Opportunity</h2>
                  <button onClick={() => setIsEditOppModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Opportunity Title <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={editOppData.title} onChange={e => setEditOppData({ ...editOppData, title: e.target.value })} placeholder="Enter opportunity title" style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Stage</label>
                  <select value={editOppData.stage_id} onChange={e => setEditOppData({ ...editOppData, stage_id: e.target.value })} style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                    {pipelineStages.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Source</label>
                  <input value={editOppData.source} onChange={e => setEditOppData({ ...editOppData, source: e.target.value })} placeholder="e.g. Brochure Download" style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Potential Value</label>
                  <input type="number" value={editOppData.value} onChange={e => setEditOppData({ ...editOppData, value: e.target.value })} placeholder="0" style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                  <button onClick={() => setIsEditOppModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                  <button onClick={handleUpdateOpportunity} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Save Changes</button>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </DashboardShell>
    )
  }

  if (selectedContact) {
    return (
      <DashboardShell>
        {/* Contact Details Full Page View */}
        <motion.main 
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}
          style={{ flex: 1, display: "flex", overflow: "hidden", background: "#fff", fontFamily: "inherit" }}
        >
          
          {/* Left Sidebar Profile */}
          <div style={{ width: 340, flexShrink: 0, borderRight: "1px solid #E5E7EB", background: "#F9FAFB", display: "flex", flexDirection: "column", overflowY: "auto" }}>
            
            {/* Header */}
            <div style={{ padding: 24, borderBottom: "1px solid #E5E7EB" }}>
              <button onClick={() => setSelectedContactId(null)} style={{ background: "none", border: "none", color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: 0, marginBottom: 24 }}>
                ← Contacts
              </button>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#fff", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem", fontWeight: 700, color: "#6B7280" }}>
                    {selectedContact.first_name ? (selectedContact.first_name[0] + (selectedContact.last_name?.[0] || "")).toUpperCase() : "NA"}
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827", textTransform: "uppercase" }}>
                      {selectedContact.first_name} {selectedContact.last_name}
                    </h2>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>{selectedContact.email}</p>
                  </div>
                </div>
                <div style={{ position: "relative" }}>
                  <button onClick={(e) => toggleDropdown('contactActions', e)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#6B7280", cursor: "pointer", padding: 0 }}>⋮</button>
                  <Dropdown isOpen={activeDropdown === 'contactActions'} onClose={() => setActiveDropdown(null)} style={{ width: 190, right: 0, left: 'auto' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                      <button onClick={() => { setActiveDropdown(null); openEditContactModal() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Contact</button>
                      {selectedContact.status === 'Lead' && (
                        <button onClick={() => { setActiveDropdown(null); handleConvertLead() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#0EA5B7', cursor: 'pointer', fontFamily: 'inherit' }}>Convert to Customer</button>
                      )}
                      <button onClick={() => { setActiveDropdown(null); handleDeleteContact() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#EF4444', cursor: 'pointer', fontFamily: 'inherit' }}>Delete Contact</button>
                    </div>
                  </Dropdown>
                </div>
              </div>
            </div>

            {/* Accordions */}
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>

              {/* Overview (Expanded) */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Overview
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "12px 16px", fontSize: "0.85rem" }}>
                  <span style={{ color: "#6B7280" }}>Status</span>
                  <span style={{ color: "#111827" }}>{selectedContact.status}</span>

                  <span style={{ color: "#6B7280" }}>Number of Trips</span>
                  <span style={{ color: "#111827" }}>{selectedContact.trips_count ?? "-"}</span>

                  <span style={{ color: "#6B7280" }}>Type</span>
                  <span style={{ color: "#111827" }}>Participant</span>

                  <span style={{ color: "#6B7280" }}>Amount Booked</span>
                  <span style={{ color: "#111827", fontWeight: 600 }}>{selectedContact.total_booked ? `€${selectedContact.total_booked.toLocaleString()}` : "-"}</span>

                  <span style={{ color: "#6B7280" }}>Last Booked at</span>
                  <span style={{ color: "#111827" }}>{selectedContact.last_booked_at ? new Date(selectedContact.last_booked_at).toLocaleDateString() : "-"}</span>

                  <span style={{ color: "#6B7280" }}>Created at</span>
                  <span style={{ color: "#111827" }}>{selectedContact.created_at ? new Date(selectedContact.created_at).toLocaleDateString() : "-"}</span>

                  <span style={{ color: "#6B7280" }}>Source</span>
                  <span style={{ color: "#111827" }}>{selectedContact.source}</span>
                  
                  <span style={{ color: "#6B7280" }}>Tags</span>
                  <span style={{ color: "#0EA5B7", cursor: "pointer" }}>+ Add tag</span>
                </div>
              </div>

              {/* Collapsed sections */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}><span style={{ fontSize: "0.7rem" }}>▶</span> Contact Details</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}><span style={{ fontSize: "0.7rem" }}>▶</span> Interested Trips</div>

              {/* Additional Information (Expanded) */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Additional Information
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: "0.85rem" }}>
                  <div>
                    <div style={{ color: "#6B7280", marginBottom: 4 }}>Preferred Activities</div>
                    <div style={{ color: "#111827" }}>—</div>
                  </div>
                  <div>
                    <div style={{ color: "#6B7280", marginBottom: 4 }}>Preferred Communication Method</div>
                    <div style={{ color: "#111827" }}>—</div>
                  </div>
                  <div>
                    <div style={{ color: "#6B7280", marginBottom: 4 }}>Preferred Destinations</div>
                    <div style={{ color: "#111827" }}>—</div>
                  </div>
                </div>
              </div>
              
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}><span style={{ fontSize: "0.7rem" }}>▶</span> Notes</div>

            </div>
          </div>

          {/* Right Main Content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {/* Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #E5E7EB", padding: "0 24px" }}>
              <button onClick={() => setOpportunityDetailsTab('activity')} style={{ padding: "20px 0", marginRight: 32, background: "none", border: "none", borderBottom: opportunityDetailsTab === 'activity' ? "2px solid #0EA5B7" : "2px solid transparent", color: opportunityDetailsTab === 'activity' ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer" }}>Activity</button>
              <button onClick={() => setOpportunityDetailsTab('messages')} style={{ padding: "20px 0", marginRight: 32, background: "none", border: "none", borderBottom: opportunityDetailsTab === 'messages' ? "2px solid #0EA5B7" : "2px solid transparent", color: opportunityDetailsTab === 'messages' ? "#0EA5B7" : "#6B7280", fontWeight: 500, fontSize: "0.9rem", cursor: "pointer" }}>Messages</button>
              <button onClick={() => setOpportunityDetailsTab('trips')} style={{ padding: "20px 0", background: "none", border: "none", borderBottom: opportunityDetailsTab === 'trips' ? "2px solid #0EA5B7" : "2px solid transparent", color: opportunityDetailsTab === 'trips' ? "#0EA5B7" : "#6B7280", fontWeight: 500, fontSize: "0.9rem", cursor: "pointer" }}>Trips {contactTrips.length > 0 && `(${contactTrips.length})`}</button>
            </div>

            {/* Content Body */}
            <div style={{ padding: 32, flex: 1, overflowY: "auto" }}>
              {opportunityDetailsTab !== 'trips' && renderActivityContent()}
              {opportunityDetailsTab === 'trips' && (
                <div>
                  <h3 style={{ margin: "0 0 16px 0", fontSize: "1rem", fontWeight: 600, color: "#4B5563" }}>
                    Booked Trips ({contactTrips.length})
                  </h3>
                  {contactTrips.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px 0", color: "#9CA3AF", fontSize: "0.9rem" }}>
                      {selectedContact.email ? "No bookings found for this contact's email address." : "No trips data available."}
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {contactTrips.map(trip => (
                        <div key={trip.id} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#fff", display: "flex", gap: 16 }}>
                          <div style={{ width: 72, height: 72, borderRadius: 8, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
                            {trip.cover_image
                              ? <img src={trip.cover_image} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                              : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>✈</div>
                            }
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                            <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>{trip.title}</div>
                            <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 4 }}>{trip.destination}</div>
                            {(trip.start_date || trip.end_date) && (
                              <div style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>
                                {trip.start_date ? new Date(trip.start_date).toLocaleDateString() : ""}{trip.end_date ? ` — ${new Date(trip.end_date).toLocaleDateString()}` : ""}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Help Chat floating button */}
            <div style={{ position: "absolute", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
               💬
               <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
            </div>

          </div>

        </motion.main>

        {/* Edit Contact Modal */}
        <AnimatePresence>
          {isEditContactModalOpen && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsEditContactModalOpen(false)}>
              <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 480, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Edit Contact</h2>
                  <button onClick={() => setIsEditContactModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: editContactErrors.first_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>First Name <span style={{ color: '#F97316' }}>*</span></label>
                    <input autoFocus value={editContactData.first_name} onChange={e => setEditContactData({ ...editContactData, first_name: e.target.value })} placeholder="First name" style={{ width: '100%', height: 40, padding: '0 12px', border: editContactErrors.first_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: editContactErrors.last_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Last Name <span style={{ color: '#F97316' }}>*</span></label>
                    <input value={editContactData.last_name} onChange={e => setEditContactData({ ...editContactData, last_name: e.target.value })} placeholder="Last name" style={{ width: '100%', height: 40, padding: '0 12px', border: editContactErrors.last_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: editContactErrors.email ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Email <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={editContactData.email} onChange={e => setEditContactData({ ...editContactData, email: e.target.value })} placeholder="email@example.com" style={{ width: '100%', height: 40, padding: '0 12px', border: editContactErrors.email ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Phone</label>
                    <input value={editContactData.phone} onChange={e => setEditContactData({ ...editContactData, phone: e.target.value })} placeholder="+1 234 567 890" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Status</label>
                    <select value={editContactData.status} onChange={e => setEditContactData({ ...editContactData, status: e.target.value })} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                      <option value="Lead">Lead</option>
                      <option value="Customer">Customer</option>
                    </select>
                  </div>
                </div>
                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Source</label>
                  <input value={editContactData.source} onChange={e => setEditContactData({ ...editContactData, source: e.target.value })} placeholder="e.g. Brochure Download, Referral" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                  <button onClick={() => setIsEditContactModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                  <button onClick={handleUpdateContact} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Save Changes</button>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </DashboardShell>
    )
  }

  // --- RENDERING MAIN VIEWS ---
  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => navigate(`/crm/${cat.id}`)} style={s.sidebarBtn(active)}>
                  {cat.label}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main Container */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", display: "flex", flexDirection: "column", overflow: "hidden", background: "#F9FAFB" }}>
        
        {activeCategory === "opportunities" ? (
          <div style={{ background: "#fff", padding: 24, borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Opportunities</h1>
              </div>
              <button onClick={() => setIsCreateModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                Create Opportunity
              </button>
            </div>

            {/* Action Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
              <div style={{ position: "relative", width: 320, minWidth: 220, marginRight: "auto" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}><Search size={16} /></span>
                <input 
                  value={oppSearch} 
                  onChange={e => setOppSearch(e.target.value)} 
                  onFocus={e => { e.target.style.borderColor = '#0EA5B7' }}
                  onBlur={e => { e.target.style.borderColor = '#E5E7EB' }}
                  placeholder="Search by name, email, or phone" 
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} 
                />
              </div>
              
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('moreActions', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                  More Actions <ChevronUp size={16} color="#0EA5B7" />
                </button>
                <Dropdown isOpen={activeDropdown === 'moreActions'} onClose={() => setActiveDropdown(null)} style={{ width: 280, right: 0, left: 'auto', padding: "8px 0" }}>
                  <button style={{ width: "100%", padding: "10px 16px", background: "none", border: "none", textAlign: "left", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}>Export Opportunities</button>
                  <button style={{ width: "100%", padding: "10px 16px", background: "none", border: "none", textAlign: "left", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}>Export Leads created before 2026</button>
                </Dropdown>
              </div>

              <button onClick={() => setActiveCategory('opportunities-settings')} style={{ height: 42, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontWeight: 500 }}>
                Settings
              </button>
            </div>

            {/* Action Row 2 (Filters) */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                
                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('sort', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #4B5563", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <ArrowUpDown size={16} color="#0EA5B7" /> {sortLabels[oppSortBy]} <ChevronDown size={16} color="#0EA5B7" />
                  </button>
                  <Dropdown isOpen={activeDropdown === 'sort'} onClose={() => setActiveDropdown(null)} style={{ width: '100%', padding: 0, overflow: 'hidden' }}>
                     {Object.entries(sortLabels).map(([val, label]) => (
                       <button key={val} onClick={() => { setOppSortBy(val); setActiveDropdown(null) }} style={{ width: '100%', padding: '10px 16px', background: oppSortBy === val ? '#1D4ED8' : '#fff', color: oppSortBy === val ? '#fff' : '#4B5563', border: 'none', textAlign: 'left', fontFamily: 'inherit', fontSize: '0.85rem', cursor: 'pointer' }}>{label}</button>
                     ))}
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('trips', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    Trips {selectedTripIds.length > 0 && `(${selectedTripIds.length})`} <ChevronDown size={16} color="#0EA5B7" />
                  </button>
                  <Dropdown isOpen={activeDropdown === 'trips'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Trip</h3>
                      {selectedTripIds.length > 0 && <button onClick={() => setSelectedTripIds([])} style={{ background: 'none', border: 'none', color: '#0EA5B7', fontSize: '0.8rem', cursor: 'pointer' }}>Clear</button>}
                    </div>
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                      <div style={{ position: 'relative', borderBottom: '1px solid #E5E7EB' }}>
                         <span style={{ position: 'absolute', left: 14, top: 10, color: '#0EA5B7' }}><Search size={14} /></span>
                         <input value={tripSearchInput} onChange={e => setTripSearchInput(e.target.value)} placeholder="Search trips" style={{ width: '100%', height: 38, border: 'none', outline: 'none', paddingLeft: 38, fontSize: '0.85rem', fontFamily: 'inherit' }} />
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                         {visibleFilterTrips.length === 0 && <div style={{ padding: '12px', fontSize: '0.85rem', color: '#9CA3AF', textAlign: 'center' }}>No trips found</div>}
                         {visibleFilterTrips.map(trip => (
                           <label key={trip.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                              <input type="checkbox" checked={selectedTripIds.includes(trip.id)} onChange={e => setSelectedTripIds(prev => e.target.checked ? [...prev, trip.id] : prev.filter(id => id !== trip.id))} style={{ width: 16, height: 16, marginTop: 2, accentColor: '#0EA5B7' }} />
                              <span>{trip.title}</span>
                           </label>
                         ))}
                      </div>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('assignedTo', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    Assigned To {selectedAssignees.length > 0 && `(${selectedAssignees.length})`} <ChevronDown size={16} color="#0EA5B7" />
                  </button>
                  <Dropdown isOpen={activeDropdown === 'assignedTo'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Assigned To</h3>
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                      <div style={{ padding: '12px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: '#9CA3AF' }}>
                        Please select assignees <ChevronUp size={14} color="#0EA5B7" />
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                         {["Unassigned", "Artchitectours", "Only View", "Artchitectours Travel", "Mattia - WeTravel"].map((assignee, idx) => (
                           <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                              <input type="checkbox" checked={selectedAssignees.includes(assignee)} onChange={e => setSelectedAssignees(prev => e.target.checked ? [...prev, assignee] : prev.filter(a => a !== assignee))} style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} />
                              <span>{assignee}</span>
                           </label>
                         ))}
                      </div>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('moreFilters', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <SlidersHorizontal size={16} color="#0EA5B7" /> More Filters
                    {activeFilterCount > 0 && <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{activeFilterCount}</span>}
                  </button>
                  <Dropdown isOpen={activeDropdown === 'moreFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 300, padding: 20 }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '0.9rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>More Filters</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                       
                       <div>
                         <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', marginBottom: 8 }}>
                            <input type="checkbox" style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Opportunity status <Info size={14} color="#D1D5DB" />
                         </label>
                         <div style={{ position: 'relative' }}>
                           <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #0EA5B7', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', appearance: 'none' }}>
                              <option>Active only</option>
                           </select>
                           <ChevronDown size={14} color="#0EA5B7" style={{ position: 'absolute', right: 12, top: 13 }} />
                         </div>
                       </div>

                       <div>
                         <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', marginBottom: 8 }}>
                            <input type="checkbox" style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Created at
                         </label>
                         <div style={{ position: 'relative', marginBottom: 8 }}>
                           <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #0EA5B7', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', appearance: 'none' }}>
                              <option>Is Between</option>
                           </select>
                           <ChevronDown size={14} color="#0EA5B7" style={{ position: 'absolute', right: 12, top: 13 }} />
                         </div>
                         <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #E5E7EB', borderRadius: 6, padding: '0 12px', height: 40 }}>
                           <span style={{ fontSize: '0.85rem', color: '#9CA3AF' }}>Start Date</span>
                           <span style={{ color: '#9CA3AF' }}>→</span>
                           <span style={{ fontSize: '0.85rem', color: '#9CA3AF' }}>End Date</span>
                           <CalendarIcon size={16} color="#0EA5B7" />
                         </div>
                       </div>

                       <div>
                         <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', marginBottom: 8 }}>
                            <input type="checkbox" style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Last activity
                         </label>
                         <div style={{ position: 'relative', marginBottom: 8 }}>
                           <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #0EA5B7', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', appearance: 'none' }}>
                              <option>Is Between</option>
                           </select>
                           <ChevronDown size={14} color="#0EA5B7" style={{ position: 'absolute', right: 12, top: 13 }} />
                         </div>
                         <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid #E5E7EB', borderRadius: 6, padding: '0 12px', height: 40 }}>
                           <span style={{ fontSize: '0.85rem', color: '#9CA3AF' }}>Start Date</span>
                           <span style={{ color: '#9CA3AF' }}>→</span>
                           <span style={{ fontSize: '0.85rem', color: '#9CA3AF' }}>End Date</span>
                           <CalendarIcon size={16} color="#0EA5B7" />
                         </div>
                       </div>

                       <div>
                         <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', marginBottom: 8 }}>
                            <input type="checkbox" style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Tags
                         </label>
                         <div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.85rem', color: '#9CA3AF' }}>No results found</span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                               <ChevronUp size={10} color="#9CA3AF" />
                               <ChevronDown size={10} color="#9CA3AF" />
                            </div>
                         </div>
                       </div>

                       <div>
                         <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', marginBottom: 8 }}>
                            <input type="checkbox" style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Sources
                         </label>
                         <div style={{ border: '1px solid #E5E7EB', borderRadius: 6, padding: '8px' }}>
                            <div style={{ position: 'relative', marginBottom: 8 }}>
                              <Search size={14} color="#0EA5B7" style={{ position: 'absolute', left: 8, top: 10 }} />
                              <input placeholder="Search" style={{ width: '100%', height: 34, border: '1px solid #E5E7EB', borderRadius: 4, paddingLeft: 28, fontSize: '0.8rem', outline: 'none' }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 120, overflowY: 'auto' }}>
                               {['Brochure Download (Embed)', 'Brochure Download (Trip Page)', 'Contact Form (Embed)', 'Itinerary Download (Itinerary Page)', 'Itinerary Question (Itinerary Page)'].map(src => (
                                 <label key={src} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: '#6B7280' }}>
                                    <input type="checkbox" /> {src}
                                 </label>
                               ))}
                            </div>
                         </div>
                       </div>

                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                  </Dropdown>
                </div>

                <button onClick={clearFilters} style={{ background: "none", border: "none", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Clear filters</button>
              </div>

              {/* Board / List toggle */}
              <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
                <button onClick={() => setView('board')} style={{ padding: "0 16px", height: 42, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", background: view === "board" ? "#0EA5B7" : "#fff", color: view === "board" ? "#fff" : "#9CA3AF" }}>
                  ⊞ Board
                </button>
                <button onClick={() => setView('list')} style={{ padding: "0 16px", height: 42, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", borderLeft: "1px solid #E5E7EB", cursor: "pointer", background: view === "list" ? "#0EA5B7" : "#fff", color: view === "list" ? "#fff" : "#9CA3AF" }}>
                  ☷ List
                </button>
              </div>
            </div>

            {/* Kanban Board / List Area */}
            {view === 'board' ? (
              <div style={{ flex: 1, overflowX: "auto" }}>
                <div style={{ display: "flex", gap: 16, height: "100%", minWidth: "max-content", alignItems: 'flex-start' }}>
                  {pipelineStages.map((col, idx) => {
                    const colOpps = filteredOpportunities.filter(o => o.stage_id === col.id);
                    const isEditingStage = editingStageId === col.id
                    return (
                      <div key={idx} style={{ width: 340, display: "flex", flexDirection: "column" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, gap: 8 }}>
                           {isEditingStage ? (
                             <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 0 }}>
                               <input type="color" value={editStageColor} onChange={e => setEditStageColor(e.target.value)} style={{ width: 28, height: 28, border: "none", padding: 0, cursor: "pointer", background: "none", flexShrink: 0 }} />
                               <input
                                 autoFocus
                                 value={editStageName}
                                 onChange={e => setEditStageName(e.target.value)}
                                 onKeyDown={e => { if (e.key === "Enter") handleSaveStage(col.id); if (e.key === "Escape") cancelEditStage() }}
                                 style={{ flex: 1, minWidth: 0, height: 28, padding: "0 8px", border: "1px solid #0EA5B7", borderRadius: 4, fontSize: "0.75rem", outline: "none", fontFamily: "inherit" }}
                               />
                               <button onClick={() => handleSaveStage(col.id)} title="Save" style={{ background: "none", border: "none", color: "#22C55E", cursor: "pointer", padding: 2, fontSize: "0.95rem", flexShrink: 0 }}>✓</button>
                               <button onClick={cancelEditStage} title="Cancel" style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", padding: 2, fontSize: "0.95rem", flexShrink: 0 }}>✕</button>
                             </div>
                           ) : (
                             <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                               <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 4, background: col.color_code || "#E0F2FE", color: "#0EA5B7", fontSize: "0.75rem", fontWeight: 600, fontFamily: "inherit" }}>{col.name}</span>
                               <span style={{ fontSize: "0.85rem", color: "#6B7280", fontFamily: "inherit", fontWeight: 600 }}>{colOpps.length}</span>
                             </div>
                           )}
                           {!isEditingStage && (
                             <div style={{ position: "relative" }}>
                               <MoreVertical size={16} color="#9CA3AF" style={{ cursor: "pointer" }} onClick={(e) => toggleDropdown(`col-${col.id}`, e)} />
                               <Dropdown isOpen={activeDropdown === `col-${col.id}`} onClose={() => setActiveDropdown(null)} style={{ width: 170, right: 0, left: 'auto' }}>
                                 <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                                   <button onClick={() => { setActiveDropdown(null); startEditStage(col) }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Rename / Recolor</button>
                                   <button onClick={() => { setActiveDropdown(null); handleDeleteStage(col.id) }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#EF4444', cursor: 'pointer', fontFamily: 'inherit' }}>Delete Stage</button>
                                 </div>
                               </Dropdown>
                             </div>
                           )}
                        </div>

                        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
                           {colOpps.map((card, cIdx) => (
                             <div key={cIdx} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, cursor: "grab", position: "relative" }}>
                                <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span>✉</span> {card.contact?.email || 'No email'}
                                </div>
                                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#111827", marginBottom: 16, lineHeight: 1.4 }}>
                                  {card.title}
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                                   <div style={{ fontSize: '0.75rem', color: '#E5E7EB' }}>
                                     {card.created_at && `Created: ${new Date(card.created_at).toLocaleDateString()}`}
                                   </div>
                                   <div onClick={() => setSelectedOpportunity(card)} style={{ cursor: "pointer", width: 24, height: 24, borderRadius: "50%", background: "#F3F4F6", color: "#9CA3AF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, fontFamily: "inherit", border: '1px solid #E5E7EB' }}>
                                     👁
                                   </div>
                                </div>
                             </div>
                           ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="hide-scrollbar" style={{ flex: 1, overflowX: "auto", overflowY: "auto", borderTop: "1px solid #E5E7EB", margin: "0 -24px", padding: "0 24px" }}>
                 <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 800 }}>
                   <thead>
                     <tr>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>Opportunity title</th>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>Stage</th>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>First Name</th>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>Last Name</th>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>Email</th>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>Last activity</th>
                       <th style={{ padding: '16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB' }}>Created</th>
                       <th style={{ padding: '16px', borderBottom: '1px solid #E5E7EB' }}></th>
                     </tr>
                   </thead>
                   <tbody>
                      {filteredOpportunities.map((row, idx) => (
                        <motion.tr key={idx} 
                           initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
                           whileHover={{ backgroundColor: "#F9FAFB", scale: 1.002, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
                           style={{ borderBottom: "1px solid #E5E7EB", background: "#fff", cursor: "pointer", transition: "all 0.2s ease" }}
                           onClick={() => setSelectedOpportunity(row)}
                        >
                           <td style={{ padding: '16px', color: '#4B5563', fontWeight: 500 }}>{row.title}</td>
                           <td style={{ padding: '16px' }}>
                              <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 4, background: row.stage?.color_code || "#E0F2FE", color: "#0EA5B7", fontSize: '0.75rem', fontWeight: 600 }}>
                                 {row.stage?.name || "-"}
                              </span>
                           </td>
                           <td style={{ padding: '16px', color: '#6B7280' }}>{row.contact?.first_name || "-"}</td>
                           <td style={{ padding: '16px', color: '#6B7280' }}>{row.contact?.last_name || "-"}</td>
                           <td style={{ padding: '16px', color: '#6B7280' }}>{row.contact?.email || row.email || "-"}</td>
                           <td style={{ padding: '16px', color: '#9CA3AF' }}>{row.last_activity_at ? new Date(row.last_activity_at).toLocaleDateString() : "-"}</td>
                           <td style={{ padding: '16px', color: '#9CA3AF' }}>{row.created_at ? new Date(row.created_at).toLocaleDateString() : ""}</td>
                           <td style={{ padding: '16px', textAlign: 'right', position: 'relative' }}>
                              <button onClick={(e) => { e.stopPropagation(); setSelectedOpportunity(row); }} style={{ background: 'none', border: 'none', color: '#0EA5B7', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="View Details">
                                 <Eye size={18} />
                              </button>
                           </td>
                        </motion.tr>
                      ))}
                      {filteredOpportunities.length === 0 && (
                        <tr><td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF', fontSize: '0.9rem' }}>No opportunities found</td></tr>
                      )}
                   </tbody>
                 </table>
              </div>
            )}
          </div>
        ) : activeCategory === "opportunities-settings" ? (
          <div style={{ background: "#fff", padding: "24px 32px", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'auto' }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24, cursor: "pointer", color: "#0EA5B7", fontSize: "0.9rem", fontWeight: 600 }} onClick={() => setActiveCategory('opportunities')}>
               ← Opportunities
            </div>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 24px 0" }}>Settings</h1>
            
            <div style={{ borderBottom: "2px solid #0EA5B7", display: "inline-block", paddingBottom: 8, marginBottom: 32, fontSize: "0.9rem", fontWeight: 600, color: "#0EA5B7" }}>Pipeline</div>
            
            <h3 style={{ margin: "0 0 16px 0", fontSize: "1rem", fontWeight: 600, color: "#4B5563" }}>Stages</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 32, maxWidth: 800 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <Lock size={16} color="#111827" />
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#E0F2FE", border: "1px solid #0EA5B7", flexShrink: 0 }}></div>
                  <div style={{ width: 140, fontSize: "0.9rem", color: "#4B5563" }}>New</div>
                  <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>Created automatically from inquiries or added manually on the board.</div>
                  <Pencil size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
                  <Trash2 size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
               </div>
               <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <span style={{ fontSize: '1rem', color: '#9CA3AF', fontWeight: 600 }}>=</span>
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#FFEDD5", border: "1px solid #F97316", flexShrink: 0 }}></div>
                  <div style={{ width: 140, fontSize: "0.9rem", color: "#4B5563" }}>Itinerary Shared</div>
                  <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>An initial proposal has been shared with the contact.</div>
                  <Pencil size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
                  <Trash2 size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
               </div>
               <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <Lock size={16} color="#111827" />
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#DCFCE7", border: "1px solid #22C55E", flexShrink: 0 }}></div>
                  <div style={{ width: 140, fontSize: "0.9rem", color: "#4B5563" }}>Booked</div>
                  <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>Moved automatically once there's a booking confirmation, or manually on the board.</div>
                  <Pencil size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
                  <Trash2 size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
               </div>
               <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <span style={{ fontSize: '1rem', color: '#9CA3AF', fontWeight: 600 }}>=</span>
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#FEE2E2", border: "1px solid #EF4444", flexShrink: 0 }}></div>
                  <div style={{ width: 140, fontSize: "0.9rem", color: "#4B5563" }}>Lost</div>
                  <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>Not interested at this point in time, or not relevant for your current trips.</div>
                  <Pencil size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
                  <Trash2 size={16} color="#9CA3AF" style={{ cursor: "pointer" }} />
               </div>
               <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
                  <span style={{ fontSize: '1rem', color: '#9CA3AF', fontWeight: 600 }}>=</span>
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#FEF3C7", border: "1px solid #F59E0B", flexShrink: 0 }}></div>
                  <div style={{ position: "relative", width: 140 }}>
                     <input placeholder="Stage name" style={{ width: "100%", height: 38, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", outline: "none", fontSize: "0.85rem" }} />
                     <span style={{ position: "absolute", right: 8, top: 11, fontSize: "0.7rem", color: "#9CA3AF" }}>24</span>
                  </div>
                  <div style={{ position: "relative", flex: 1 }}>
                     <input placeholder="Stage description" style={{ width: "100%", height: 38, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", outline: "none", fontSize: "0.85rem" }} />
                     <span style={{ position: "absolute", right: 8, top: 11, fontSize: "0.7rem", color: "#9CA3AF" }}>200</span>
                  </div>
                  <button style={{ height: 38, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Save</button>
                  <button style={{ height: 38, padding: "0 16px", border: "none", background: "none", color: "#0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Cancel</button>
               </div>
            </div>
            
            <button style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", color: "#0EA5B7", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer", padding: 0 }}>
               <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem" }}>+</span> Add new stage
            </button>

          </div>
        ) : activeCategory === "contacts" ? (
          <div style={{ background: "#fff", padding: "24px 0 0 0", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, padding: "0 24px", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Contacts</h1>
              </div>
              <button onClick={() => setIsCreateContactModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                Create Contact
              </button>
            </div>

            {/* Action Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16, padding: "0 24px" }}>
              <div style={{ position: "relative", width: 320, minWidth: 220, marginRight: "auto" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input 
                  value={contactSearch} 
                  onChange={e => setContactSearch(e.target.value)} 
                  onFocus={e => { e.target.style.borderColor = '#0EA5B7' }}
                  onBlur={e => { e.target.style.borderColor = '#E5E7EB' }}
                  placeholder="Search by name, email, or phone" 
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} 
                />
              </div>
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsActions', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#0EA5B7", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                  More Actions <span style={{ fontSize: '0.7rem' }}>▲</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsActions'} onClose={() => setActiveDropdown(null)} style={{ width: 160, right: 0, left: 'auto' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                    <button style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Columns</button>
                    <button style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Export Contacts</button>
                  </div>
                </Dropdown>
              </div>
            </div>

            {/* Action Row 2 (Filters) */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "0 24px", marginBottom: 20 }}>
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsTrips', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Trips
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsTrips'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Trip</h3>
                    {selectedContactTripIds.length > 0 && <button onClick={() => setSelectedContactTripIds([])} style={{ background: 'none', border: 'none', color: '#0EA5B7', fontSize: '0.8rem', cursor: 'pointer' }}>Clear</button>}
                  </div>
                  <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                    <div style={{ position: 'relative', borderBottom: '1px solid #E5E7EB' }}>
                       <span style={{ position: 'absolute', left: 14, top: 10, color: '#0EA5B7' }}>🔍</span>
                       <input value={contactTripSearch} onChange={e => setContactTripSearch(e.target.value)} placeholder="Search trips" style={{ width: '100%', height: 38, border: 'none', outline: 'none', paddingLeft: 38, fontSize: '0.85rem', fontFamily: 'inherit' }} />
                    </div>
                    <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                       {visibleContactFilterTrips.length === 0 && <div style={{ padding: '12px', fontSize: '0.85rem', color: '#9CA3AF', textAlign: 'center' }}>No trips found</div>}
                       {visibleContactFilterTrips.map(trip => (
                         <label key={trip.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                            <input type="checkbox" checked={selectedContactTripIds.includes(trip.id)} onChange={e => setSelectedContactTripIds(prev => e.target.checked ? [...prev, trip.id] : prev.filter(id => id !== trip.id))} style={{ width: 16, height: 16, marginTop: 2, accentColor: '#0EA5B7' }} />
                            <span>{trip.title}</span>
                         </label>
                       ))}
                    </div>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsAmount', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Amount Booked
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsAmount'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Amount Booked</h3>
                    <button onClick={() => { setContactAmountFilter(""); setActiveDropdown(null) }} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                       <option>Is Greater Than</option>
                    </select>
                    <input type="number" value={contactAmountFilter} onChange={e => setContactAmountFilter(e.target.value)} placeholder="Enter Value" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsStatus', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Status
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsStatus'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Status</h3>
                    <button onClick={() => { setStatusFilter(""); setActiveDropdown(null) }} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                       <option value="">All statuses</option>
                       <option value="Lead">Lead</option>
                       <option value="Customer">Customer</option>
                    </select>
                  </div>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsMore', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: "#0EA5B7" }}>⧖</span> More Filters
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsMore'} onClose={() => setActiveDropdown(null)} style={{ width: 260, padding: 20 }}>
                  <h3 style={{ margin: '0 0 20px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>More Filters</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" checked={contactMoreFilters.createdAt} onChange={e => setContactMoreFilters({...contactMoreFilters, createdAt: e.target.checked})} style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Created at</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" checked={contactMoreFilters.source} onChange={e => setContactMoreFilters({...contactMoreFilters, source: e.target.checked})} style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Source</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" checked={contactMoreFilters.lastBookedAt} onChange={e => setContactMoreFilters({...contactMoreFilters, lastBookedAt: e.target.checked})} style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Last Booked at</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" checked={contactMoreFilters.tags} onChange={e => setContactMoreFilters({...contactMoreFilters, tags: e.target.checked})} style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Tags</label>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <button onClick={clearContactFilters} style={{ background: "none", border: "none", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer" }}>Clear filters</button>
            </div>

            {/* Table Area */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto", borderTop: "1px solid #E5E7EB", paddingBottom: 16 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["First Name", "Last Name", "Email", "Number of Trips", "Amount Booked", "Last Booked at", "Status", "Created at", "Source"].map((h, i) => (
                      <th key={i} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{h}</th>
                    ))}
                    <th style={{ padding: "14px 16px", textAlign: "right" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.length === 0 && (
                    <tr><td colSpan={10} style={{ padding: "40px", textAlign: "center", color: "#9CA3AF", fontSize: "0.9rem" }}>No contacts found</td></tr>
                  )}
                  {filteredContacts.map((row, i) => (
                    <motion.tr key={i} 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
                      whileHover={{ backgroundColor: "#F9FAFB", scale: 1.002, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
                      style={{ borderBottom: "1px solid #E5E7EB", position: "relative", cursor: "pointer", transition: "all 0.2s ease" }}
                      onClick={() => setSelectedContactId(row.id)}
                    >
                      <td style={{ padding: "14px 16px", color: !row.first_name ? "#9CA3AF" : "#4B5563" }}>{row.first_name || "Not added"}</td>
                      <td style={{ padding: "14px 16px", color: !row.last_name ? "#9CA3AF" : "#4B5563" }}>{row.last_name || "Not added"}</td>
                      <td style={{ padding: "14px 16px", color: "#4B5563" }}>{row.email}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>-</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>-</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>-</td>
                      <td style={{ padding: "14px 16px" }}>
                        {row.status === "Customer" ? (
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 4, background: "#DCFCE7", color: "#16A34A", fontSize: "0.75rem", fontWeight: 600 }}>Customer</span>
                        ) : (
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 4, background: "#E0F2FE", color: "#0284C7", fontSize: "0.75rem", fontWeight: 600 }}>Lead</span>
                        )}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.created_at ? new Date(row.created_at).toLocaleDateString() : ""}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.source}</td>
                      <td style={{ padding: "14px 16px", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                         <button onClick={(e) => { e.stopPropagation(); setSelectedContactId(row.id); }} style={{ background: 'none', border: 'none', color: '#0EA5B7', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="View Details">
                            <Eye size={18} />
                         </button>
                         <button onClick={(e) => { e.stopPropagation(); openEditContactForRow(row); }} style={{ background: 'none', border: 'none', color: '#F59E0B', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="Edit Contact">
                            <Pencil size={16} />
                         </button>
                         <button onClick={(e) => { e.stopPropagation(); handleDeleteContactForRow(row); }} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="Delete Contact">
                            <Trash2 size={16} />
                         </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Pagination */}
            <div style={{ borderTop: "1px solid #E5E7EB", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff" }}>
               <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>{filteredContacts.length} of {contacts.length} contacts</div>
               <div style={{ display: "flex", gap: 8 }}>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #0EA5B7", background: "#fff", color: "#0EA5B7", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>1</button>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>2</button>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>3</button>
                 <span style={{ display: "flex", alignItems: "center", padding: "0 4px", color: "#9CA3AF" }}>...</span>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>11</button>
                 <button style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>Next</button>
               </div>
               <button style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                 25 per page <span style={{ color: "#9CA3AF", fontSize: '0.7rem' }}>▼</span>
               </button>
            </div>
          </div>
        ) : activeCategory === "fields" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Fields</h1>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>Create and manage the fields that appear in contacts and opportunities.</p>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", padding: "0 24px", borderBottom: "1px solid #E5E7EB", marginTop: 24, gap: 32 }}>
              <button onClick={() => setFieldsTab("contacts")} style={{ background: "none", border: "none", borderBottom: fieldsTab === "contacts" ? "2px solid #0EA5B7" : "2px solid transparent", color: fieldsTab === "contacts" ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>Contacts</button>
              <button onClick={() => setFieldsTab("opportunities")} style={{ background: "none", border: "none", borderBottom: fieldsTab === "opportunities" ? "2px solid #0EA5B7" : "2px solid transparent", color: fieldsTab === "opportunities" ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>Opportunities</button>
            </div>

            {/* Actions */}
            <div style={{ padding: "24px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search fields" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} />
              </div>
              
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('fieldsFilters', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Filters <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'fieldsFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 260, padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                     <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filters</h3>
                     <button style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear All</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Type</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Created by</label>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ flex: 1 }} />
              <button onClick={() => setIsCreateFieldModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                + Add {fieldsTab === "contacts" ? "Contact" : "Opportunity"} Field
              </button>
            </div>

            {/* Table */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Internal Field Name</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Type</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Created by</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Updated at</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {(fieldsTab === "contacts"
                    ? [...CONTACT_SYSTEM_FIELDS, ...customContactFields]
                    : [...OPP_SYSTEM_FIELDS, ...customOppFields]
                  ).map((f, i) => (
                    <motion.tr key={i} 
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
                        whileHover={{ backgroundColor: "#F9FAFB", scale: 1.002, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
                        style={{ borderBottom: "1px solid #E5E7EB", transition: "all 0.2s ease" }}>
                      <td style={{ padding: "14px 24px", color: "#4B5563", display: "flex", alignItems: "center", gap: 8 }}>
                        {f.system && <Lock size={12} color="#9CA3AF" />}
                        {f.name}
                      </td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{f.type}</td>
                      <td style={{ padding: "14px 24px" }}>
                        <span style={{ fontSize: "0.75rem", color: f.system ? "#9CA3AF" : "#4B5563", background: f.system ? "#F3F4F6" : "#E0F2FE", padding: "2px 8px", borderRadius: 4 }}>{f.system ? "System" : "You"}</span>
                      </td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{f.updated || "—"}</td>
                      <td style={{ padding: "14px 24px", textAlign: "right" }}>
                        {!f.system && (
                          <button onClick={() => {
                            if (fieldsTab === "contacts") setCustomContactFields(prev => prev.filter((_, idx) => idx !== i - CONTACT_SYSTEM_FIELDS.length))
                            else setCustomOppFields(prev => prev.filter((_, idx) => idx !== i - OPP_SYSTEM_FIELDS.length))
                          }} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 0 }}><Trash2 size={14} /></button>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeCategory === "inquiries" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Inquiries</h1>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>Manage booking requests and contact inquiries submitted by customers from the web portal.</p>
            </div>

            {/* Actions */}
            <div style={{ padding: "24px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid #E5E7EB" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input
                  placeholder="Search inquiries (name, email, city, message...)"
                  value={inquirySearch}
                  onChange={e => setInquirySearch(e.target.value)}
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>

              <div>
                <select
                  value={inquiryStatusFilter}
                  onChange={e => setInquiryStatusFilter(e.target.value)}
                  style={{ height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", outline: "none", cursor: "pointer" }}
                >
                  <option value="">ALL STATUSES</option>
                  <option value="received">Received</option>
                  <option value="in_review">In Review</option>
                  <option value="responded">Responded</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Type</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Customer</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>City</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Status</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Created</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {inquiriesLoading ? (
                    <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>Loading inquiries…</td></tr>
                  ) : inquiries.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>No inquiries yet.</td></tr>
                  ) : inquiries
                      .filter(i => {
                        const s = inquirySearch.toLowerCase()
                        const matchSearch =
                          i.name.toLowerCase().includes(s) ||
                          i.email.toLowerCase().includes(s) ||
                          (i.city || "").toLowerCase().includes(s) ||
                          i.message.toLowerCase().includes(s)
                        const matchStatus = !inquiryStatusFilter || i.status === inquiryStatusFilter
                        return matchSearch && matchStatus
                      })
                      .map((i) => {
                        let badgeColor = "gray"
                        if (i.formType === "workshops") badgeColor = "purple"
                        else if (i.formType === "talk") badgeColor = "blue"
                        else if (i.formType === "tour-package") badgeColor = "green"
                        else if (i.formType === "tailor-made") badgeColor = "orange"

                        return (
                          <motion.tr
                            key={i.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            whileHover={{ backgroundColor: "#F9FAFB" }}
                            style={{ borderBottom: "1px solid #E5E7EB", cursor: "pointer" }}
                            onClick={() => handleOpenInquiry(i)}
                          >
                            <td style={{ padding: "14px 24px" }}>
                              <Badge label={i.formType} color={badgeColor} />
                            </td>
                            <td style={{ padding: "14px 24px", color: "#4B5563" }}>
                              <div style={{ fontWeight: 600 }}>{i.name}</div>
                              <div style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{i.email}</div>
                            </td>
                            <td style={{ padding: "14px 24px", color: "#4B5563" }}>{i.city || "—"}</td>
                            <td style={{ padding: "14px 24px" }} onClick={e => e.stopPropagation()}>
                              <select
                                value={i.status}
                                onChange={e => handleUpdateInquiryStatus(i.id, e.target.value)}
                                style={{ padding: "4px 8px", border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontSize: "0.85rem", color: "#4B5563", outline: "none", cursor: "pointer" }}
                              >
                                <option value="received">Received</option>
                                <option value="in_review">In Review</option>
                                <option value="responded">Responded</option>
                                <option value="closed">Closed</option>
                              </select>
                            </td>
                            <td style={{ padding: "14px 24px", color: "#6B7280" }}>{fmtDate(i.createdAt)}</td>
                            <td style={{ padding: "14px 24px", textAlign: "right" }} onClick={e => e.stopPropagation()}>
                              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                                <button onClick={() => handleOpenInquiry(i)} style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", padding: 0 }}><Eye size={16} /></button>
                                <button onClick={() => handleDeleteInquiry(i.id, i.name)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </motion.tr>
                        )
                      })}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeCategory === "website-trips" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Website Trips</h1>
              <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>Trips published on the public trips website (artchitectours-grid-journey), managed via the My Trips builder.</p>
            </div>

            <SiteStatsPanel />

            <div style={{ padding: "24px", borderBottom: "1px solid #E5E7EB" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input
                  placeholder="Search trips (destination, status...)"
                  value={websiteTripSearch}
                  onChange={e => setWebsiteTripSearch(e.target.value)}
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #E5E7EB", position: "sticky", top: 0, background: "#fff" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Title</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Dates</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Duration</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Price</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Status</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {websiteTripsLoading ? (
                    <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>Loading trips…</td></tr>
                  ) : filteredWebsiteTrips.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>No trips yet.</td></tr>
                  ) : paginatedWebsiteTrips
                      .map(t => (
                        <motion.tr
                          key={t.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          whileHover={{ backgroundColor: "#F9FAFB" }}
                          style={{ borderBottom: "1px solid #E5E7EB", cursor: "pointer" }}
                          onClick={() => openWebsiteTrip(t)}
                        >
                          <td style={{ padding: "14px 24px", color: "#4B5563", fontWeight: 600 }}>{t.title}</td>
                          <td style={{ padding: "14px 24px", color: "#4B5563" }}>{t.dates || "—"}</td>
                          <td style={{ padding: "14px 24px", color: "#4B5563" }}>{t.duration || "—"}</td>
                          <td style={{ padding: "14px 24px", color: "#4B5563" }}>{t.price || "—"}</td>
                          <td style={{ padding: "14px 24px" }}><Badge label={t.status === "past" || t.status === "archived" ? "completed" : (t.status || "—")} color={t.status === "upcoming" || t.status === "active" ? "green" : t.status === "draft" ? "yellow" : t.status === "cancelled" ? "red" : (t.status === "past" || t.status === "archived") ? "blue" : "gray"} /></td>
                          <td style={{ padding: "14px 24px", textAlign: "right" }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                              <button onClick={() => openWebsiteTrip(t)} title="View" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", padding: 0 }}><Eye size={16} /></button>
                              <button onClick={() => setCalendarTrip(t)} title="Manage calendar" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", padding: 0 }}><CalendarIcon size={16} /></button>
                              <button
                                onClick={() => handleCompleteWebsiteTrip(t)}
                                title={t.status === "past" || t.status === "archived" ? "Already completed" : "Mark as completed"}
                                disabled={t.status === "past" || t.status === "archived"}
                                style={{ background: "none", border: "none", color: t.status === "past" || t.status === "archived" ? "#9CA3AF" : "#16A34A", cursor: t.status === "past" || t.status === "archived" ? "default" : "pointer", padding: 0 }}
                              ><CheckCircle size={16} /></button>
                              <button onClick={() => navigate(`/edit-trip/${t.id}`)} title="Edit" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", padding: 0 }}><Pencil size={16} /></button>
                              <button onClick={() => handleDeleteWebsiteTrip(t)} title="Delete" style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                </tbody>
              </table>
            </div>

            {filteredWebsiteTrips.length > 0 && (
              <div style={{ borderTop: "1px solid #E5E7EB", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff" }}>
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>
                  Showing {(websiteTripsPage - 1) * websiteTripsPageSize + 1}–{Math.min(websiteTripsPage * websiteTripsPageSize, filteredWebsiteTrips.length)} of {filteredWebsiteTrips.length} trips
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button
                    onClick={() => setWebsiteTripsPage(p => Math.max(1, p - 1))}
                    disabled={websiteTripsPage <= 1}
                    style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: websiteTripsPage <= 1 ? "#D1D5DB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: websiteTripsPage <= 1 ? "default" : "pointer" }}
                  >
                    Prev
                  </button>
                  {Array.from({ length: websiteTripsTotalPages }, (_, i) => i + 1).map(pageNum => (
                    <button
                      key={pageNum}
                      onClick={() => setWebsiteTripsPage(pageNum)}
                      style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: pageNum === websiteTripsPage ? "1px solid #0EA5B7" : "1px solid #E5E7EB", background: "#fff", color: pageNum === websiteTripsPage ? "#0EA5B7" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer", fontWeight: pageNum === websiteTripsPage ? 600 : 400 }}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    onClick={() => setWebsiteTripsPage(p => Math.min(websiteTripsTotalPages, p + 1))}
                    disabled={websiteTripsPage >= websiteTripsTotalPages}
                    style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: websiteTripsPage >= websiteTripsTotalPages ? "#D1D5DB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: websiteTripsPage >= websiteTripsTotalPages ? "default" : "pointer" }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : activeCategory === "calendar" ? (
          <CalendarSection
            trips={websiteTrips}
            tours={allTours}
            loading={websiteTripsLoading || allToursLoading}
            onChange={fetchAllTours}
          />
        ) : activeCategory === "itineraries" || activeCategory === "library" ? (
          <ItinerariesPage embed={true} embeddedTab={activeCategory} />
        ) : activeCategory === "news" ? (
          <NewsPage embed={true} />
        ) : activeCategory === "reviews" ? (
          <ReviewsPage embed={true} />
        ) : activeCategory === "blog-posts" ? (
          <BlogPostsPage embed={true} />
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

      {/* Shared Create Opportunity Modal (Opportunities View) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Create Opportunity</h2>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
                </div>
                <div style={{ marginBottom: 16 }}>
                   <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Contact <span style={{ color: '#F97316' }}>*</span></label>
                   <select value={newOppContactId} onChange={e => setNewOppContactId(e.target.value)} style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                     <option value="">Select a contact</option>
                     {contacts.map(c => (
                       <option key={c.id} value={c.id}>{c.first_name} {c.last_name} ({c.email})</option>
                     ))}
                   </select>
                </div>
                <div style={{ marginBottom: 16 }}>
                   <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Opportunity Title <span style={{ color: '#F97316' }}>*</span></label>
                   <input value={newOppTitle} onChange={(e) => setNewOppTitle(e.target.value)} placeholder="Enter opportunity title" style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ marginBottom: 24 }}>
                   <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Stage</label>
                   {pipelineStages.length > 0 ? (
                     <select value={newOppStageId} onChange={e => setNewOppStageId(e.target.value)} style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                       <option value="">First stage ({pipelineStages[0]?.name})</option>
                       {pipelineStages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                     </select>
                   ) : (
                     <div style={{ height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, display: 'flex', alignItems: 'center', fontSize: '0.85rem', color: '#9CA3AF' }}>
                       No stages yet — a "New" stage will be created automatically
                     </div>
                   )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                   <button onClick={handleCreateOpportunity} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Create Opportunity</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

      {/* Trip Calendar Modal — manage scheduled departure dates (we_travel_service Tours) for a website trip */}
      <AnimatePresence>
        {calendarTrip && (
          <TripCalendarModal trip={calendarTrip} onClose={() => setCalendarTrip(null)} />
        )}
      </AnimatePresence>

      {/* Add Trip to Opportunity Modal */}
      <AnimatePresence>
        {isAddTripModalOpen && selectedOpportunity && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsAddTripModalOpen(false)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 520, maxHeight: "80vh", display: "flex", flexDirection: "column", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Add Trip to Opportunity</h2>
                <button onClick={() => setIsAddTripModalOpen(false)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
              </div>
              <div style={{ position: "relative", marginBottom: 16 }}>
                <span style={{ position: "absolute", left: 12, top: 11, color: "#0EA5B7" }}><Search size={16} /></span>
                <input autoFocus value={addTripSearch} onChange={e => setAddTripSearch(e.target.value)} placeholder="Search trips..." style={{ width: "100%", height: 40, paddingLeft: 36, paddingRight: 12, border: "1px solid #E5E7EB", borderRadius: 8, boxSizing: "border-box", fontFamily: "inherit", fontSize: "0.85rem", outline: "none", color: "#4B5563" }} />
              </div>
              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                {allTrips
                  .filter(t => !addTripSearch || t.title.toLowerCase().includes(addTripSearch.toLowerCase()) || t.destination.toLowerCase().includes(addTripSearch.toLowerCase()))
                  .filter(t => !(selectedOpportunity.trips || []).some(ot => ot.id === t.id))
                  .map(trip => (
                    <button key={trip.id} onClick={async () => {
                      await crmApi.addOppTrip(selectedOpportunity.id, trip.id)
                      setSelectedOpportunity(prev => ({ ...prev, trips: [...(prev.trips || []), trip] }))
                      setIsAddTripModalOpen(false)
                      setAddTripSearch("")
                      fetchData()
                    }} style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}
                      onMouseEnter={e => e.currentTarget.style.background = "#F0FDFE"}
                      onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                    >
                      <div style={{ width: 48, height: 48, borderRadius: 6, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
                        {trip.cover_image
                          ? <img src={trip.cover_image} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem" }}>✈</div>
                        }
                      </div>
                      <div>
                        <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#374151" }}>{trip.title}</div>
                        <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>{trip.destination}</div>
                      </div>
                    </button>
                  ))
                }
                {allTrips.filter(t => !addTripSearch || t.title.toLowerCase().includes(addTripSearch.toLowerCase())).length === 0 && (
                  <div style={{ textAlign: "center", padding: "32px 0", color: "#9CA3AF", fontSize: "0.9rem" }}>No trips found</div>
                )}
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Contact Modal */}
      <AnimatePresence>
        {isCreateContactModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsCreateContactModalOpen(false)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 480, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Create Contact</h2>
                <button onClick={() => setIsCreateContactModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.first_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>First Name <span style={{ color: '#F97316' }}>*</span></label>
                  <input autoFocus value={newContactData.first_name} onChange={e => setNewContactData({...newContactData, first_name: e.target.value})} placeholder="First name" style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.first_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.last_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Last Name <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={newContactData.last_name} onChange={e => setNewContactData({...newContactData, last_name: e.target.value})} placeholder="Last name" style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.last_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.email ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Email <span style={{ color: '#F97316' }}>*</span></label>
                <input value={newContactData.email} onChange={e => setNewContactData({...newContactData, email: e.target.value})} placeholder="email@example.com" style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.email ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Phone</label>
                  <input value={newContactData.phone} onChange={e => setNewContactData({...newContactData, phone: e.target.value})} placeholder="+1 234 567 890" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Status</label>
                  <select value={newContactData.status} onChange={e => setNewContactData({...newContactData, status: e.target.value})} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                    <option value="Lead">Lead</option>
                    <option value="Customer">Customer</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Source</label>
                <input value={newContactData.source} onChange={e => setNewContactData({...newContactData, source: e.target.value})} placeholder="e.g. Brochure Download, Referral" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button onClick={() => setIsCreateContactModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                <button onClick={handleCreateContact} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Create Contact</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Contact Modal */}
      <AnimatePresence>
        {isEditContactModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsEditContactModalOpen(false)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 480, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Edit Contact</h2>
                <button onClick={() => setIsEditContactModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.first_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>First Name <span style={{ color: '#F97316' }}>*</span></label>
                  <input autoFocus value={editingContact.first_name} onChange={e => setEditingContact({...editingContact, first_name: e.target.value})} placeholder="First name" style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.first_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.last_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Last Name <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={editingContact.last_name} onChange={e => setEditingContact({...editingContact, last_name: e.target.value})} placeholder="Last name" style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.last_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.email ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Email <span style={{ color: '#F97316' }}>*</span></label>
                <input value={editingContact.email} onChange={e => setEditingContact({...editingContact, email: e.target.value})} placeholder="email@example.com" style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.email ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Phone</label>
                  <input value={editingContact.phone} onChange={e => setEditingContact({...editingContact, phone: e.target.value})} placeholder="+1 234 567 890" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Status</label>
                  <select value={editingContact.status} onChange={e => setEditingContact({...editingContact, status: e.target.value})} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                    <option value="Lead">Lead</option>
                    <option value="Customer">Customer</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>Source</label>
                <input value={editingContact.source} onChange={e => setEditingContact({...editingContact, source: e.target.value})} placeholder="e.g. Brochure Download, Referral" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button onClick={() => setIsEditContactModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                <button onClick={handleUpdateContact} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Save Changes</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Fields Creation Modal */}
      <AnimatePresence>
        {isCreateFieldModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
                     Create {fieldsTab === "contacts" ? "Contact" : "Opportunity"} Field
                   </h2>
                   <button onClick={closeFieldModal} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: fieldModalErrors.name ? '#F97316' : '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Internal field name <span style={{ color: '#F97316' }}>*</span></label>
                  <div style={{ position: "relative" }}>
                     <input 
                        value={newFieldData.name} 
                        onChange={e => { setNewFieldData({...newFieldData, name: e.target.value}); setFieldModalErrors({...fieldModalErrors, name: false}) }}
                        placeholder="Enter field name" 
                        style={{ width: '100%', height: 42, padding: '0 12px', border: fieldModalErrors.name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                     <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: fieldModalErrors.name ? '#F97316' : "#9CA3AF", fontSize: "0.8rem" }}>40</span>
                  </div>
                  {fieldModalErrors.name && (
                    <div style={{ marginTop: 8, background: "#F97316", color: "#fff", display: "inline-block", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, position: "relative" }}>
                      <div style={{ position: "absolute", top: -4, left: 16, width: 8, height: 8, background: "#F97316", transform: "rotate(45deg)" }} />
                      Please enter an internal field name
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: fieldModalErrors.type ? '#F97316' : '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Type <span style={{ color: '#F97316' }}>*</span></label>
                  <select 
                     value={newFieldData.type}
                     onChange={e => { setNewFieldData({...newFieldData, type: e.target.value}); setFieldModalErrors({...fieldModalErrors, type: false}) }}
                     style={{ width: '100%', height: 42, padding: '0 12px', border: fieldModalErrors.type ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', appearance: 'none' }}>
                     <option value="">Select type</option>
                     <option value="text">Text Answer</option>
                     <option value="paragraph">Paragraph Answer</option>
                     <option value="multiple">Multiple Choice</option>
                     <option value="dropdown">Dropdown</option>
                     <option value="checkboxes">Checkboxes</option>
                     <option value="date">Date</option>
                     <option value="phone">Phone Number</option>
                     <option value="country">Country</option>
                     <option value="file">File Upload</option>
                     <option value="number">Number</option>
                     <option value="email">Email</option>
                  </select>
                  {fieldModalErrors.type && (
                    <div style={{ marginTop: 8, background: "#F97316", color: "#fff", display: "inline-block", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, position: "relative" }}>
                      <div style={{ position: "absolute", top: -4, left: 16, width: 8, height: 8, background: "#F97316", transform: "rotate(45deg)" }} />
                      Please select a type
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                   <button onClick={closeFieldModal} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                   <button onClick={handleCreateField} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Create Field</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

      {/* Inquiry Detail Modal */}
      <AnimatePresence>
        {selectedInquiry && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setSelectedInquiry(null)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxWidth: "90vw", boxSizing: "border-box", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid #E5E7EB", paddingBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Inquiry Details</h2>
                  <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>Submitted on {fmtDate(selectedInquiry.createdAt)}</span>
                </div>
                <button onClick={() => setSelectedInquiry(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
              </div>

              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, fontSize: "0.88rem", color: "#4B5563" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Type</label>
                    <span style={{ textTransform: "capitalize" }}>{selectedInquiry.formType}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Status</label>
                    <select
                      value={selectedInquiry.status}
                      onChange={e => {
                        handleUpdateInquiryStatus(selectedInquiry.id, e.target.value)
                        setSelectedInquiry(prev => ({ ...prev, status: e.target.value }))
                      }}
                      style={{ padding: "4px 8px", border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontSize: "0.8rem", color: "#4B5563", outline: "none", cursor: "pointer", marginTop: 4 }}
                    >
                      <option value="received">Received</option>
                      <option value="in_review">In Review</option>
                      <option value="responded">Responded</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Name</label>
                    <span>{selectedInquiry.name}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Email</label>
                    <a href={`mailto:${selectedInquiry.email}`} style={{ color: "#0EA5B7", textDecoration: "underline" }}>{selectedInquiry.email}</a>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>City / Destination</label>
                    <span>{selectedInquiry.city || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Preferred Date</label>
                    <span>{selectedInquiry.date || "—"}</span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Package / Duration</label>
                    <span>{selectedInquiry.packageType || selectedInquiry.duration || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Group Size</label>
                    <span>{selectedInquiry.groupSize || "—"}</span>
                  </div>
                </div>

                {selectedInquiry.interests && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Interests</label>
                    <span>{selectedInquiry.interests}</span>
                  </div>
                )}

                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Message</label>
                  <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, padding: 12, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                    {selectedInquiry.message}
                  </div>
                </div>

                {/* Send Custom Reply Box */}
                <div style={{ marginTop: 12, borderTop: "1px solid #F3F4F6", paddingTop: 16 }}>
                  <label style={{ fontWeight: 700, display: "block", fontSize: "0.8rem", color: "#111827", textTransform: "uppercase", marginBottom: 10 }}>Send Email Reply</label>
                  
                  {replySuccess ? (
                    <div style={{ background: "#ECFDF5", border: "1px solid #10B981", borderRadius: 8, padding: 12, color: "#065F46", fontSize: "0.85rem", display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontWeight: 600 }}>✓ Reply sent successfully!</span>
                      <span>The inquiry status has been updated to "Responded".</span>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div>
                        <input
                          type="text"
                          placeholder="Subject"
                          value={replySubject}
                          onChange={e => setReplySubject(e.target.value)}
                          disabled={replySending}
                          style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", outline: "none", color: "#374151" }}
                        />
                      </div>
                      <div>
                        <textarea
                          placeholder="Compose your reply here..."
                          rows={4}
                          value={replyBody}
                          onChange={e => setReplyBody(e.target.value)}
                          disabled={replySending}
                          style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", resize: "vertical", minHeight: 80, outline: "none", color: "#374151", fontFamily: "inherit" }}
                        />
                      </div>
                      
                      {replyError && (
                        <div style={{ color: "#EF4444", fontSize: "0.78rem", fontWeight: 600 }}>
                          ⚠ {replyError}
                        </div>
                      )}
                      
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button
                          onClick={handleSendInquiryReply}
                          disabled={replySending}
                          style={{
                            height: 36,
                            padding: "0 16px",
                            background: replySending ? "#9CA3AF" : "#0EA5B7",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            fontWeight: 600,
                            cursor: replySending ? "not-allowed" : "pointer",
                            fontSize: "0.82rem",
                            fontFamily: "inherit",
                            transition: "background 0.2s"
                          }}
                        >
                          {replySending ? "Sending Reply..." : "Send Reply Email"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 20, borderTop: "1px solid #E5E7EB", paddingTop: 16, display: "flex", justifyContent: "flex-end" }}>
                <button onClick={() => setSelectedInquiry(null)} style={{ height: 40, padding: "0 24px", background: "#0EA5B7", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Website Trip Detail Modal */}
      <AnimatePresence>
        {selectedWebsiteTrip && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setSelectedWebsiteTrip(null)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 640, maxWidth: "90vw", boxSizing: "border-box", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid #E5E7EB", paddingBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>{selectedWebsiteTrip.title}</h2>
                  {selectedWebsiteTrip.slug && <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{selectedWebsiteTrip.slug}</span>}
                </div>
                <button onClick={() => setSelectedWebsiteTrip(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
              </div>

              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, fontSize: "0.88rem", color: "#4B5563" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Status</label>
                    <span>{selectedWebsiteTrip.status || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Dates</label>
                    <span>{selectedWebsiteTrip.dates || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Price</label>
                    <span>{selectedWebsiteTrip.price || "—"}</span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Duration</label>
                    <span>{selectedWebsiteTrip.duration || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Participants</label>
                    <span>{selectedWebsiteTrip.participants || "—"}</span>
                  </div>
                </div>

                {selectedWebsiteTrip.intro && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Intro</label>
                    <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, padding: 12, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {selectedWebsiteTrip.intro}
                    </div>
                  </div>
                )}

                {!!selectedWebsiteTrip.highlights?.length && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Highlights</label>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {selectedWebsiteTrip.highlights.map((h, idx) => <li key={idx}>{h}</li>)}
                    </ul>
                  </div>
                )}

                {!!selectedWebsiteTrip.hotels?.length && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Hotels</label>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {selectedWebsiteTrip.hotels.map((h, idx) => <li key={idx}>{h}</li>)}
                    </ul>
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {!!selectedWebsiteTrip.included?.length && (
                    <div>
                      <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Included</label>
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {selectedWebsiteTrip.included.map((h, idx) => <li key={idx}>{h}</li>)}
                      </ul>
                    </div>
                  )}
                  {!!selectedWebsiteTrip.notIncluded?.length && (
                    <div>
                      <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Not Included</label>
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {selectedWebsiteTrip.notIncluded.map((h, idx) => <li key={idx}>{h}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 20, borderTop: "1px solid #E5E7EB", paddingTop: 16, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button onClick={() => setSelectedWebsiteTrip(null)} style={{ height: 40, padding: "0 24px", background: "#fff", color: "#4B5563", border: "1px solid #E5E7EB", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
                <button onClick={() => navigate(`/edit-trip/${selectedWebsiteTrip.id}`)} style={{ height: 40, padding: "0 24px", background: "#0EA5B7", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 }}><Pencil size={14} /> Edit Trip</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

    </DashboardShell>
  )
}
