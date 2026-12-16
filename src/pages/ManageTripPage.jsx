import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { useLanguage } from "../i18n"
import { tripsApi, bookingsApi, crmApi, toursApi } from "../lib/api"
import { brevoTransactionalApi } from "../lib/brevoApi"
import TripTaskResponsesTab from "../components/TripTaskResponsesTab"
import { BookingFormDetails, participantExtras } from "../components/FormFieldDetails"
import { getEffectiveTripStatus, TRIP_BADGE_LABEL, isCatalogueTrip, getPublishedTripUrl } from "../features/my-trips/utils/tripUtils"
import { formatDate, formatDateTime } from "../utils/dates"
import * as XLSX from "xlsx"
import {
  ArrowLeft,
  Users,
  Calendar,
  Euro,
  Search,
  Mail,
  X,
  Briefcase,
  ExternalLink,
  Link as LinkIcon,
  ChevronUp,
  ChevronDown,
  Zap,
  Clock,
  Target,
  Hourglass,
} from "lucide-react"

function downloadXLSX(rows, headers, filename) {
  const data = [headers, ...rows]
  const worksheet = XLSX.utils.aoa_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1")
  const xlsxFilename = filename.endsWith(".xlsx") ? filename : filename.replace(/\.[^/.]+$/, "") + ".xlsx"
  XLSX.writeFile(workbook, xlsxFilename)
}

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
  cardFlat: { background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,0.02)" },
  btnPrimary: { display: "inline-flex", alignItems: "center", gap: 6, height: 40, padding: "0 18px", borderRadius: 8, background: C.primary, color: "#fff", border: "none", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" },
  btnSecondary: { display: "inline-flex", alignItems: "center", gap: 6, height: 36, padding: "0 14px", borderRadius: 8, background: "#fff", color: C.mid, border: `1px solid ${C.border}`, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" },
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", background: "#fff" },
  badge: (color) => {
    const map = {
      green: { bg: "#DEF7EC", text: "#03543F" },
      red: { bg: "#FDE8E8", text: "#9B1C1C" },
      blue: { bg: "#E1EFFE", text: "#1E429F" },
      gray: { bg: "#F3F4F6", text: "#374151" },
      purple: { bg: "#EEF2FF", text: "#3730A3" },
    }
    const c = map[color] || map.gray
    return { display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600, background: c.bg, color: c.text }
  },
  tab: (active) => ({
    padding: "10px 16px",
    border: "none",
    borderBottom: active ? `2px solid ${C.primary}` : "2px solid transparent",
    background: "none",
    color: active ? C.primary : C.muted,
    fontWeight: 600,
    fontSize: "0.85rem",
    fontFamily: "inherit",
    cursor: "pointer",
  }),
}

const BOOKING_STATUS_COLOR = { pending: "gray", confirmed: "blue", completed: "green", cancelled: "red" }

function fmtMoney(n) {
  const v = Number(n || 0)
  return `€${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// DD/MM/YYYY everywhere (client request), timezone-safe for date-only values.
function fmtDate(d) {
  return formatDate(d, "—")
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

// ════════════════════════════════════════
//  SUMMARY PANEL
// ════════════════════════════════════════
function TripSummaryPanel({ summary, trip }) {
  const { t } = useLanguage()
  if (!summary) return null
  // Header badge = the client's trip type (Catalogue / Open / Past) or
  // Draft / Deactivated — never the raw stored status "upcoming" (#1.1).
  const full = { ...summary, ...(trip || {}) }
  const effective = getEffectiveTripStatus(full)
  const badgeColor = effective === "active" ? "green" : effective === "upcoming" ? "purple" : effective === "archived" ? "red" : effective === "draft" ? "gray" : "blue"
  const catalogue = effective === "upcoming" || isCatalogueTrip(full)
  const isPublic = trip && !["draft", "daft", "archived", "cancelled", "deactivated"].includes(String(trip.status || "").toLowerCase())
  const tiles = [
    { label: t("manage.tab_participants", "Participants"), value: summary.participant_count ?? 0, icon: Users },
    { label: t("manage.tab_bookings", "Bookings"), value: summary.booking_count ?? 0, icon: Briefcase },
    { label: t("manage.expected_amount", "Expected Amount"), value: fmtMoney(summary.expected_amount), icon: Euro },
    { label: t("manage.amount_paid", "Amount Paid"), value: fmtMoney(summary.amount_paid), icon: Euro },
    { label: t("manage.amount_pending", "Amount Pending"), value: fmtMoney(summary.amount_pending), icon: Euro },
  ]
  return (
    <div style={{ ...s.cardFlat, padding: 20, marginBottom: 24, display: "flex", gap: 20, alignItems: "flex-start" }}>
      {summary.cover_image && (
        <img src={summary.cover_image} alt={summary.title} style={{ width: 160, height: 110, objectFit: "cover", borderRadius: 10, flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <h1 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: C.dark }}>{summary.title}</h1>
          <span data-testid="manage-trip-status" style={s.badge(badgeColor)}>
            {TRIP_BADGE_LABEL[effective] || effective}
          </span>
          {isPublic && trip?.slug && (
            <a href={getPublishedTripUrl(trip)} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.78rem", fontWeight: 600, color: C.primary, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
              Open page <ExternalLink size={12} />
            </a>
          )}
        </div>
        <div style={{ color: C.muted, fontSize: "0.82rem", marginBottom: 16 }}>
          <span data-testid="manage-trip-ref">Trip ID: {trip?.trip_ref || "—"}</span> · {summary.destination || "—"}
          {catalogue ? " · Catalogue — no dates" : ` · ${fmtDate(summary.start_date)} – ${fmtDate(summary.end_date)}`}
        </div>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {tiles.map(({ label, value, icon: Icon }) => (
            <div key={label} style={{ minWidth: 140, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.muted, fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                <Icon size={13} /> {label}
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>{value}</div>
            </div>
          ))}
        </div>
        {summary.bookings_by_status && Object.keys(summary.bookings_by_status).length > 0 && (
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            {Object.entries(summary.bookings_by_status).map(([status, count]) => (
              <span key={status} style={s.badge(BOOKING_STATUS_COLOR[status] || "gray")}>{status}: {count}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  BOOKINGS TAB
// ════════════════════════════════════════
function BookingDetailDrawer({ booking, onClose, onStatusChange }) {
  if (!booking) return null
  return (
    <Modal show={!!booking} onClose={onClose} title="Booking Details">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Booking ID</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.id}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Booking Date</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtDate(booking.created_at)}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Package</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.package_name || "—"}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Total Price</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtMoney(booking.total_price)}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Deposit Paid</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtMoney(booking.deposit_paid)}</div>
        </div>
        <div>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>Balance Due</div>
          <div style={{ fontSize: "0.85rem", color: C.dark }}>{fmtMoney(booking.balance_due)}</div>
        </div>
      </div>

      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, marginBottom: 20 }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8 }}>Customer</div>
        {booking.customer ? (
          <div style={{ fontSize: "0.85rem", color: C.dark }}>
            {booking.customer.full_name || "—"} · {booking.customer.email || "—"}
          </div>
        ) : (
          <div style={{ fontSize: "0.85rem", color: C.subtle }}>No customer details available</div>
        )}
      </div>

      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
        <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8 }}>Booking Status</div>
        <select
          value={booking.status}
          onChange={e => onStatusChange(booking.id, e.target.value)}
          style={{ ...s.input, width: 220 }}
        >
          {Object.keys(BOOKING_STATUS_COLOR).map(st => <option key={st} value={st}>{st}</option>)}
        </select>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button
            style={{ ...s.btnPrimary, background: C.green, opacity: booking.status === "confirmed" ? 0.5 : 1 }}
            disabled={booking.status === "confirmed"}
            onClick={() => onStatusChange(booking.id, "confirmed")}
          >
            Approve / Confirm
          </button>
          <button
            style={{ ...s.btnSecondary, color: C.red, borderColor: C.red, opacity: booking.status === "cancelled" ? 0.5 : 1 }}
            disabled={booking.status === "cancelled"}
            onClick={() => { if (window.confirm("Reject and cancel this booking?")) onStatusChange(booking.id, "cancelled") }}
          >
            Reject / Cancel
          </button>
        </div>
      </div>

      {/* Form fields 01/12: everything the customer entered on the booking form */}
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, marginTop: 16 }}>
        <BookingFormDetails booking={booking} />
      </div>

      {booking.notes && (
        <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, marginTop: 16 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 8 }}>Notes</div>
          <div style={{ fontSize: "0.85rem", color: C.dark, whiteSpace: "pre-wrap" }}>{booking.notes}</div>
        </div>
      )}
    </Modal>
  )
}

function TripBookingsTab({ tripId, tourId, showToast }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    tripsApi.getBookings(tripId, undefined, tourId).then(setBookings).catch(() => setBookings([])).finally(() => setLoading(false))
  }, [tripId, tourId])

  useEffect(() => { load() }, [load])

  const handleStatusChange = (bookingId, status) => {
    bookingsApi.updateStatus(bookingId, status)
      .then(() => {
        showToast("Booking status updated")
        load()
        setSelected(prev => prev ? { ...prev, status } : prev)
      })
      .catch(e => showToast(e.message, "error"))
  }

  return (
    <div>
      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
          <div style={{ flex: 2.5 }}>CUSTOMER</div>
          <div style={{ flex: 1.5 }}>PACKAGE</div>
          <div style={{ flex: 1.5 }}>AMOUNT</div>
          <div style={{ flex: 1.5 }}>STATUS</div>
          <div style={{ flex: 1.5 }}>BOOKED ON</div>
          <div style={{ flex: 1.6 }}>ACTIONS</div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading bookings…</div>
        ) : bookings.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>No bookings for this trip yet.</div>
        ) : bookings.map(b => (
          <div key={b.id} onClick={() => setSelected(b)} style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem", cursor: "pointer" }}>
            <div style={{ flex: 2.5 }}>
              <div style={{ fontWeight: 600, color: C.dark }}>{b.customer?.full_name || b.customer?.email || b.customer_id}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{b.customer?.email || ""}</div>
            </div>
            <div style={{ flex: 1.5, color: C.mid }}>{b.package_name || "—"}</div>
            <div style={{ flex: 1.5, color: C.mid }}>{fmtMoney(b.total_price)}</div>
            <div style={{ flex: 1.5 }}><span style={s.badge(BOOKING_STATUS_COLOR[b.status] || "gray")}>{b.status}</span></div>
            <div style={{ flex: 1.5, color: C.muted }}>{fmtDate(b.created_at)}</div>
            <div style={{ flex: 1.6, display: "flex", gap: 6 }} onClick={e => e.stopPropagation()}>
              {b.status !== "confirmed" && b.status !== "cancelled" && (
                <button
                  style={{ ...s.btnSecondary, height: 30, padding: "0 10px", color: C.green, borderColor: C.green }}
                  onClick={() => handleStatusChange(b.id, "confirmed")}
                >
                  Approve
                </button>
              )}
              {b.status !== "cancelled" && (
                <button
                  style={{ ...s.btnSecondary, height: 30, padding: "0 10px", color: C.red, borderColor: C.red }}
                  onClick={() => { if (window.confirm("Reject and cancel this booking?")) handleStatusChange(b.id, "cancelled") }}
                >
                  Reject
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <BookingDetailDrawer booking={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} />
    </div>
  )
}

// ════════════════════════════════════════
//  PARTICIPANTS TAB
// ════════════════════════════════════════
function TripParticipantsTab({ tripId, tourId, tripTitle }) {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [title, setTitle] = useState(tripTitle || "")

  useEffect(() => {
    if (tripTitle) {
      setTitle(tripTitle)
    } else {
      tripsApi.get(tripId).then(t => setTitle(t?.title || t?.destination || "")).catch(() => {})
    }
  }, [tripId, tripTitle])

  useEffect(() => {
    setLoading(true)
    const handle = setTimeout(() => {
      tripsApi.getParticipants(tripId, search, tourId).then(setParticipants).catch(() => setParticipants([])).finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(handle)
  }, [tripId, tourId, search])

  const paymentBadge = (status) => {
    if (status === "paid") return s.badge("green")
    if (status === "partial") return s.badge("blue")
    return s.badge("red")
  }

  const handleExport = () => {
    const rows = participants.map(p => [
      `${p.first_name || ""} ${p.last_name || ""}`.trim() || "—",
      [p.email, p.phone].filter(Boolean).join(" / ") || "—",
      p.package_name || "—",
      [p.passport_number, p.nationality].filter(Boolean).join(" / ") || "—",
      // Form fields 01/12
      participantExtras(p).dob || "—",
      participantExtras(p).address || "—",
      p.vat_number || "—",
      p.preferred_language || "—",
      p.notes || "—",
      [
        (p.addons && p.addons.length > 0 ? p.addons.join(", ") : ""),
        (p.insurance ? "Insurance: yes" : ""),
        (p.esim ? "eSIM: yes" : ""),
        (p.dietary ? `Dietary: ${p.dietary}` : "")
      ].filter(Boolean).join(" | ") || "—",
      p.booking_status || "—",
      p.payment_status_summary || "—"
    ])

    const nameToUse = title || tripTitle || ""
    const slug = nameToUse.trim()
      ? nameToUse.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      : tripId

    downloadXLSX(rows, ["Name", "Contact", "Package", "Passport / Nationality", "Date of birth (age)", "Address", "VAT / Tax ID", "Preferred language", "Notes", "Add-ons", "Booking Status", "Payment"], `participants-${slug}.xlsx`)
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ position: "relative", width: 320 }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
            <Search size={16} />
          </span>
          <input type="text" placeholder="Search participants…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...s.input, paddingLeft: 36 }} />
        </div>
        <button onClick={handleExport} style={{ ...s.btnSecondary, background: "#10B981", color: "#fff", borderColor: "#10B981" }}>
          Export (.xlsx) <ExternalLink size={13} />
        </button>
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "12px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em" }}>
          <div style={{ flex: 2 }}>NAME</div>
          <div style={{ flex: 2 }}>CONTACT</div>
          <div style={{ flex: 1.5 }}>PACKAGE</div>
          <div style={{ flex: 1.5 }}>PASSPORT</div>
          <div style={{ flex: 2 }}>ADD-ONS</div>
          <div style={{ flex: 1.5 }}>BOOKING STATUS</div>
          <div style={{ flex: 1.3 }}>PAYMENT</div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading participants…</div>
        ) : participants.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>{search ? "No participants match your search." : "No participants for this trip yet."}</div>
        ) : participants.map(p => (
          <div key={p.id} style={{ display: "flex", alignItems: "flex-start", padding: "14px 20px", borderBottom: `1px solid ${C.border}`, fontSize: "0.85rem" }}>
            <div style={{ flex: 2, fontWeight: 600, color: C.dark }}>
              {p.first_name} {p.last_name}
              {p.is_lead && <span style={{ marginLeft: 6, fontSize: "0.7rem", color: C.primary, fontWeight: 700 }}>LEAD</span>}
              {/* Form fields 01/12 */}
              {(() => {
                const x = participantExtras(p)
                const bits = [x.dob && `Born ${x.dob}`, x.address, p.vat_number && `VAT ${p.vat_number}`, p.preferred_language, p.notes && `Notes: ${p.notes}`].filter(Boolean)
                return bits.length ? (
                  <div style={{ fontWeight: 400, color: C.muted, fontSize: "0.74rem", marginTop: 3, lineHeight: 1.35 }}>{bits.join(" · ")}</div>
                ) : null
              })()}
            </div>
            <div style={{ flex: 2, color: C.mid }}>
              <div>{p.email || "—"}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{p.phone || ""}</div>
            </div>
            <div style={{ flex: 1.5, color: C.mid }}>{p.package_name || "—"}</div>
            <div style={{ flex: 1.5, color: C.mid }}>
              <div>{p.passport_number || "—"}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{p.nationality || ""}</div>
            </div>
            <div style={{ flex: 2, color: C.mid, fontSize: "0.78rem" }}>
              {(p.addons && p.addons.length > 0) ? p.addons.join(", ") : "—"}
              {p.insurance && <div style={{ color: C.muted }}>Insurance: yes</div>}
              {p.esim && <div style={{ color: C.muted }}>eSIM: yes</div>}
              {p.dietary && <div style={{ color: C.muted }}>Dietary: {p.dietary}</div>}
            </div>
            <div style={{ flex: 1.5 }}>
              {p.booking_status ? <span style={s.badge(BOOKING_STATUS_COLOR[p.booking_status] || "gray")}>{p.booking_status}</span> : "—"}
            </div>
            <div style={{ flex: 1.3 }}>
              {p.payment_status_summary ? <span style={paymentBadge(p.payment_status_summary)}>{p.payment_status_summary}</span> : "—"}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  MESSAGES TAB
// ════════════════════════════════════════

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",").pop())
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// ── Rich text editor ─────────────────────
function MessageEditor({ value, onChange }) {
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || ""
    }
  }, [])

  const exec = (cmd, val = null) => {
    ref.current?.focus()
    document.execCommand(cmd, false, val)
    onChange(ref.current?.innerHTML || "")
  }

  const toolbarBtn = (label, cmd, val) => (
    <button
      key={label}
      type="button"
      onMouseDown={e => { e.preventDefault(); exec(cmd, val) }}
      title={label}
      style={{
        background: "#fff", border: `1px solid ${C.border}`, borderRadius: 4,
        padding: "2px 7px", fontSize: "0.78rem", fontWeight: "bold",
        cursor: "pointer", height: 26, minWidth: 26,
        display: "inline-flex", alignItems: "center", justifyContent: "center",
        color: C.mid, fontFamily: "inherit",
      }}
    >{label}</button>
  )

  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 6, overflow: "hidden" }}>
      {/* Toolbar row 1 */}
      <div style={{ display: "flex", gap: 3, flexWrap: "wrap", padding: "6px 8px", background: "#f9fafb", borderBottom: `1px solid ${C.border}` }}>
        <select
          onChange={e => exec("formatBlock", e.target.value)}
          style={{ height: 26, border: `1px solid ${C.border}`, borderRadius: 4, fontSize: "0.75rem", fontFamily: "inherit", cursor: "pointer", padding: "0 4px", color: C.mid, background: "#fff" }}
        >
          <option value="p">Formato</option>
          <option value="h1">H1</option>
          <option value="h2">H2</option>
          <option value="h3">H3</option>
          <option value="blockquote">Quote</option>
        </select>
        {toolbarBtn("B", "bold")}
        {toolbarBtn("I", "italic")}
        {toolbarBtn("U", "underline")}
        {toolbarBtn("S", "strikeThrough")}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
          <span style={{ fontSize: "0.75rem", color: C.muted, padding: "0 2px" }}>A</span>
          <input type="color" defaultValue="#000000" onChange={e => exec("foreColor", e.target.value)}
            title="Text color" style={{ width: 22, height: 22, border: "none", cursor: "pointer", padding: 0, background: "none" }} />
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
          <span style={{ fontSize: "0.75rem", color: C.muted, padding: "0 2px" }}>A</span>
          <input type="color" defaultValue="#ffff00" onChange={e => exec("hiliteColor", e.target.value)}
            title="Highlight" style={{ width: 22, height: 22, border: "none", cursor: "pointer", padding: 0, background: "none" }} />
        </span>
      </div>
      {/* Toolbar row 2 */}
      <div style={{ display: "flex", gap: 3, flexWrap: "wrap", padding: "4px 8px", background: "#f9fafb", borderBottom: `1px solid ${C.border}` }}>
        {toolbarBtn("≪", "outdent")}
        {toolbarBtn("≫", "indent")}
        <button type="button" onMouseDown={e => { e.preventDefault(); const url = prompt("Link URL:"); if (url) exec("createLink", url) }}
          style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 4, padding: "2px 7px", fontSize: "0.75rem", cursor: "pointer", height: 26, color: C.mid, fontFamily: "inherit", display: "inline-flex", alignItems: "center" }}
          title="Insert link" aria-label="Insert link">
          <LinkIcon size={13} />
        </button>
        {toolbarBtn("—", "insertHorizontalRule")}
        {toolbarBtn("• List", "insertUnorderedList")}
        {toolbarBtn("1. List", "insertOrderedList")}
      </div>
      {/* Editable area */}
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={() => onChange(ref.current?.innerHTML || "")}
        style={{
          minHeight: 200, padding: "12px 14px", outline: "none",
          fontSize: "0.88rem", fontFamily: "inherit", color: C.dark,
          lineHeight: 1.6, background: "#fff",
        }}
        data-placeholder="Enter your message"
      />
      <style>{`[contenteditable]:empty:before{content:attr(data-placeholder);color:#9CA3AF;pointer-events:none}`}</style>
    </div>
  )
}

// ── Send-To multi-select dropdown ─────────
function SendToDropdown({ participants, selectedIds, onChange }) {
  const [open, setOpen] = useState(false)
  const dropRef = useRef(null)

  useEffect(() => {
    const handler = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const toggle = (id) => onChange(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  const toggleAll = () => onChange(selectedIds.length === participants.length ? [] : participants.map(p => p.id))
  const label = selectedIds.length === 0 ? "Select recipients…"
    : selectedIds.length === participants.length ? "All participants"
    : `${selectedIds.length} recipient${selectedIds.length > 1 ? "s" : ""} selected`

  return (
    <div ref={dropRef} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        style={{
          ...s.input, textAlign: "left", cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "space-between", height: 40,
        }}
      >
        <span style={{ color: selectedIds.length ? C.dark : C.subtle }}>{label}</span>
        <span style={{ color: C.muted, display: "flex" }}>{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", zIndex: 50, top: "calc(100% + 4px)", left: 0, right: 0,
          background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8,
          boxShadow: "0 8px 24px rgba(0,0,0,0.1)", maxHeight: 260, overflowY: "auto",
        }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, color: C.mid }}>
            <input type="checkbox" checked={selectedIds.length === participants.length} onChange={toggleAll} />
            All participants
          </label>
          {participants.map(p => (
            <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", fontSize: "0.82rem" }}>
              <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggle(p.id)} />
              <span>
                <div style={{ color: C.dark, fontWeight: 600 }}>{p.first_name} {p.last_name}</div>
                <div style={{ color: C.muted, fontSize: "0.73rem" }}>{p.email}</div>
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

function TripMessagesTab({ tripId, tourId, showToast }) {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [senderName, setSenderName] = useState("")
  const [replyToEmail, setReplyToEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  // Schedule
  const [sendMode, setSendMode] = useState("now") // "now" | "schedule"
  const [scheduleAt, setScheduleAt] = useState("")

  useEffect(() => {
    tripsApi.getParticipants(tripId, undefined, tourId).then(list => {
      const withEmail = list.filter(p => p.email)
      setParticipants(withEmail)
      setSelectedIds(withEmail.map(p => p.id))
    }).catch(() => setParticipants([])).finally(() => setLoading(false))
  }, [tripId, tourId])

  const handleSend = async () => {
    const to_emails = participants.filter(p => selectedIds.includes(p.id)).map(p => p.email).filter(Boolean)
    if (to_emails.length === 0) { showToast("Select at least one recipient", "error"); return }
    if (!subject.trim()) { showToast("Subject is required", "error"); return }
    const plainBody = body.replace(/<[^>]*>/g, "").trim()
    if (!plainBody) { showToast("Message body is required", "error"); return }
    
    let scheduledIso = undefined
    if (sendMode === "schedule") {
      if (!scheduleAt) { showToast("Please pick a date/time to schedule", "error"); return }
      const schedDate = new Date(scheduleAt)
      if (isNaN(schedDate.getTime()) || schedDate.getTime() <= Date.now()) {
        showToast("Scheduled date/time must be in the future", "error")
        return
      }
      scheduledIso = schedDate.toISOString()
    }

    setSending(true)
    try {
      const attachments = await Promise.all(files.map(async f => ({ filename: f.name, content_base64: await fileToBase64(f) })))
      await brevoTransactionalApi.sendEmail({
        to_emails,
        subject,
        content: body,
        sender_name: senderName || undefined,
        reply_to_email: replyToEmail || undefined,
        attachments: attachments.length ? attachments : undefined,
        scheduled_at: scheduledIso,
      })
      const msg = sendMode === "schedule"
        ? `Email scheduled for ${formatDateTime(new Date(scheduleAt))} to ${to_emails.length} recipient(s)`
        : `Email sent to ${to_emails.length} recipient(s)`
      showToast(msg)
      setSubject(""); setBody(""); setFiles([]); setScheduleAt("")
    } catch (e) {
      showToast(e.message, "error")
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ ...s.cardFlat, padding: 24 }}>
        {/* Header */}
        <div style={{ fontSize: "0.9rem", fontWeight: 700, color: C.dark, marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
          <Mail size={16} style={{ color: C.primary }} />
          Compose Message
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

          {/* Send To dropdown */}
          <div>
            <label style={{ ...s.label }}>Send To</label>
            {loading ? (
              <div style={{ ...s.input, height: 40, display: "flex", alignItems: "center", color: C.subtle, fontSize: "0.82rem" }}>Loading participants…</div>
            ) : participants.length === 0 ? (
              <div style={{ ...s.input, height: 40, display: "flex", alignItems: "center", color: C.red, fontSize: "0.82rem" }}>No participants with an email address.</div>
            ) : (
              <SendToDropdown participants={participants} selectedIds={selectedIds} onChange={setSelectedIds} />
            )}
          </div>

          {/* Sender name + Reply-To */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={s.label}>Sender Name</label>
              <input placeholder="e.g. Artchitectours" value={senderName} onChange={e => setSenderName(e.target.value)} style={s.input} />
            </div>
            <div>
              <label style={s.label}>Reply-To Email</label>
              <input placeholder="e.g. info@artchitectours.com" value={replyToEmail} onChange={e => setReplyToEmail(e.target.value)} style={s.input} />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label style={s.label}>Subject</label>
            <input placeholder="Email subject…" value={subject} onChange={e => setSubject(e.target.value)} style={s.input} />
          </div>

          {/* Rich text message */}
          <div>
            <label style={s.label}>Message</label>
            <MessageEditor value={body} onChange={setBody} />
          </div>

          {/* Attachments */}
          <div>
            <label style={s.label}>Attachments</label>
            <input type="file" multiple onChange={e => setFiles(Array.from(e.target.files || []))} />
            {files.length > 0 && (
              <div style={{ fontSize: "0.76rem", color: C.muted, marginTop: 4 }}>{files.map(f => f.name).join(", ")}</div>
            )}
          </div>

          {/* Send Mode toggle */}
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
            <label style={{ ...s.label, marginBottom: 10 }}>Send</label>
            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => setSendMode("now")}
                style={{
                  padding: "8px 20px", borderRadius: 8, border: `2px solid ${sendMode === "now" ? C.primary : C.border}`,
                  background: sendMode === "now" ? "#EFF9FB" : "#fff", color: sendMode === "now" ? C.primary : C.mid,
                  fontWeight: 700, fontSize: "0.82rem", cursor: "pointer", fontFamily: "inherit",
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >
                <Zap size={14} /> Send Now
              </button>
              <button
                type="button"
                onClick={() => setSendMode("schedule")}
                style={{
                  padding: "8px 20px", borderRadius: 8, border: `2px solid ${sendMode === "schedule" ? C.primary : C.border}`,
                  background: sendMode === "schedule" ? "#EFF9FB" : "#fff", color: sendMode === "schedule" ? C.primary : C.mid,
                  fontWeight: 700, fontSize: "0.82rem", cursor: "pointer", fontFamily: "inherit",
                  display: "flex", alignItems: "center", gap: 6,
                }}
              >
                <Clock size={14} /> Schedule
              </button>
            </div>

            {sendMode === "schedule" && (
              <div style={{ marginBottom: 14 }}>
                <label style={s.label}>Schedule Date & Time</label>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  min={(() => { const n = new Date(); n.setMinutes(n.getMinutes() - n.getTimezoneOffset()); return n.toISOString().slice(0, 16) })()}
                  onChange={e => setScheduleAt(e.target.value)}
                  style={{ ...s.input, width: "auto", minWidth: 260 }}
                />
              </div>
            )}

            <button
              onClick={handleSend}
              disabled={sending || loading}
              style={{
                ...s.btnPrimary,
                opacity: (sending || loading) ? 0.6 : 1,
                padding: "0 28px", height: 44, fontSize: "0.88rem",
              }}
            >
              <Mail size={16} />
              {sending ? "Sending…" : sendMode === "schedule" ? "Schedule Email" : "Send Now"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  OPPORTUNITIES TAB (platform tests 25/11 §3.4)
//  Everything is saved in the CRM — no browser-only copies. A new lead /
//  waitlist entry needs a real contact (existing, or new with an email); the
//  "Notes / Details" are stored as a CRM note on the opportunity.
// ════════════════════════════════════════
const OPP_EMPTY_CONTACT = { first_name: "", last_name: "", email: "", phone: "" }

function TripOpportunitiesTab({ tripId, showToast }) {
  const navigate = useNavigate()
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [filterType, setFilterType] = useState("all") // "all" | "lead" | "waitlist"
  const [tripTitle, setTripTitle] = useState("")

  // Modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [modalTab, setModalTab] = useState("create") // "create" | "link"

  // Create New Opp form
  const [oppType, setOppType] = useState("Lead") // "Lead" | "Waitlist"
  const [contactMode, setContactMode] = useState("new") // "new" | "existing"
  const [contacts, setContacts] = useState([])
  const [contactSearch, setContactSearch] = useState("")
  const [contactId, setContactId] = useState("")
  const [newContact, setNewContact] = useState(OPP_EMPTY_CONTACT)
  const [newTitle, setNewTitle] = useState("")
  const [newNotes, setNewNotes] = useState("")
  const [formErrors, setFormErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  // Link Existing Opp list
  const [allOpportunities, setAllOpportunities] = useState([])
  const [linkSearch, setLinkSearch] = useState("")
  const [linkingId, setLinkingId] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    setLoadError("")
    crmApi.listTripOpportunities(tripId)
      .then(rows => setOpportunities(Array.isArray(rows) ? rows : []))
      .catch(e => { setOpportunities([]); setLoadError(e.message || "Could not load the opportunities") })
      .finally(() => setLoading(false))
  }, [tripId])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    tripsApi.get(tripId).then(t => setTripTitle(t?.title || "")).catch(() => {})
  }, [tripId])

  const openAddModal = () => {
    setNewTitle("")
    setNewNotes("")
    setNewContact(OPP_EMPTY_CONTACT)
    setContactId("")
    setContactSearch("")
    setContactMode("new")
    setFormErrors({})
    setOppType("Lead")
    setModalTab("create")
    setLinkSearch("")
    crmApi.listOpportunities().then(rows => setAllOpportunities(Array.isArray(rows) ? rows : [])).catch(e => showToast(e.message || "Could not load the CRM opportunities", "error"))
    crmApi.listContacts().then(rows => setContacts(Array.isArray(rows) ? rows : [])).catch(() => setContacts([]))
    setShowAddModal(true)
  }

  const personName = () => {
    if (contactMode === "existing") {
      const c = contacts.find(x => x.id === contactId)
      return c ? `${c.first_name || ""} ${c.last_name || ""}`.trim() || c.email : ""
    }
    return `${newContact.first_name} ${newContact.last_name}`.trim()
  }

  const handleCreateAndLink = async () => {
    const errors = {}
    if (contactMode === "existing" && !contactId) errors.contact = "Choose a contact"
    if (contactMode === "new") {
      if (!newContact.first_name.trim()) errors.first_name = "Required"
      if (!newContact.last_name.trim()) errors.last_name = "Required"
      if (!/^\S+@\S+\.\S+$/.test(newContact.email.trim())) errors.email = "Enter a valid email — it is how the CRM finds this person again"
    }
    setFormErrors(errors)
    if (Object.keys(errors).length) return
    setSubmitting(true)
    try {
      let cid = contactId
      if (contactMode === "new") {
        const email = newContact.email.trim().toLowerCase()
        const existing = contacts.find(c => (c.email || "").toLowerCase() === email)
        if (existing) {
          cid = existing.id
        } else {
          const created = await crmApi.createContact({
            first_name: newContact.first_name.trim(),
            last_name: newContact.last_name.trim(),
            email,
            phone: newContact.phone.trim() || undefined,
            status: "Lead",
            source: oppType === "Waitlist" ? "Trip waitlist" : "Trip enquiry",
          })
          cid = created.id
        }
      }
      const stages = await crmApi.listPipelineStages()
      const waitlistStage = oppType === "Waitlist" ? (stages || []).find(st => (st.name || "").toLowerCase().includes("waitlist")) : null
      const name = personName()
      const base = newTitle.trim() || `${tripTitle || "Trip"} – ${name}`
      const title = oppType === "Waitlist" && !base.toLowerCase().includes("waitlist") ? `${base} (Waitlist)` : base
      await crmApi.createOpportunity({
        title,
        contact_id: cid,
        stage_id: waitlistStage?.id || undefined,
        source: oppType === "Waitlist" ? "Trip waitlist" : "Trip enquiry",
        trip_id: tripId,
        note: newNotes.trim() || undefined,
      })
      showToast(`${oppType === "Waitlist" ? "Waitlist entry" : "Lead"} “${title}” created and linked to this trip`)
      setShowAddModal(false)
      load()
    } catch (err) {
      showToast(err.message || "Could not create the opportunity", "error")
    } finally {
      setSubmitting(false)
    }
  }

  const handleLinkExisting = async (opp) => {
    setLinkingId(opp.id)
    try {
      await crmApi.addOppTrip(opp.id, tripId)
      showToast(`“${opp.title}” linked to this trip`)
      setShowAddModal(false)
      load()
    } catch (err) {
      showToast(err.message || "Could not link the opportunity", "error")
    } finally {
      setLinkingId(null)
    }
  }

  const handleRemove = async (opp) => {
    if (!window.confirm(`Remove “${opp.title}” from this trip? The opportunity stays in the CRM.`)) return
    try {
      await crmApi.removeOppTrip(opp.id, tripId)
      setOpportunities(prev => prev.filter(o => o.id !== opp.id))
      showToast("Opportunity unlinked from this trip")
    } catch (err) {
      showToast(err.message || "Could not unlink the opportunity", "error")
    }
  }

  const getOppCategory = (opp) => {
    const title = (opp.title || "").toLowerCase()
    const stage = (opp.stage?.name || "").toLowerCase()
    const source = (opp.source || "").toLowerCase()
    if (title.includes("waitlist") || stage.includes("waitlist") || source.includes("waitlist")) return "Waitlist"
    return "Lead"
  }

  const filteredOpportunities = opportunities.filter(o => {
    if (filterType === "all") return true
    return getOppCategory(o).toLowerCase() === filterType
  })

  const leadsCount = opportunities.filter(o => getOppCategory(o) === "Lead").length
  const waitlistCount = opportunities.filter(o => getOppCategory(o) === "Waitlist").length

  const linkedIds = new Set(opportunities.map(o => o.id))
  const q = linkSearch.trim().toLowerCase()
  const filteredUnlinked = allOpportunities.filter(o => !linkedIds.has(o.id) && (!q || `${o.title} ${o.email || ""} ${o.contact_name || ""}`.toLowerCase().includes(q)))
  const contactChoices = contacts.filter(c => {
    const cq = contactSearch.trim().toLowerCase()
    return !cq || `${c.first_name || ""} ${c.last_name || ""} ${c.email || ""}`.toLowerCase().includes(cq)
  }).slice(0, 200)
  const lbl = { display: "block", fontSize: "0.78rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }
  const errBorder = (k) => (formErrors[k] ? { borderColor: C.red } : null)

  return (
    <div>
      {/* Top Header & Filter Tabs */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {[
            { key: "all", label: `All (${opportunities.length})` },
            { key: "lead", label: `Leads (${leadsCount})` },
            { key: "waitlist", label: `Waitlist (${waitlistCount})` },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilterType(f.key)}
              style={{
                height: 34,
                padding: "0 14px",
                borderRadius: 6,
                border: filterType === f.key ? `2px solid ${C.primary}` : `1px solid ${C.border}`,
                background: filterType === f.key ? "#EFF6FF" : "#fff",
                color: filterType === f.key ? C.primary : C.mid,
                fontWeight: 600,
                fontSize: "0.8rem",
                cursor: "pointer",
                fontFamily: "inherit"
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button onClick={openAddModal} style={s.btnPrimary}>
          + Add Opportunity
        </button>
      </div>

      {loadError && (
        <div style={{ ...s.cardFlat, padding: 14, marginBottom: 12, color: C.red, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <span>Could not load the opportunities: {loadError}</span>
          <button type="button" onClick={load} style={s.btnSecondary}>Retry</button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading opportunities…</div>
      ) : filteredOpportunities.length === 0 ? (
        <div style={{ ...s.cardFlat, padding: 40, textAlign: "center", color: C.subtle }}>
          {filterType === "all" ? "No opportunities linked to this trip yet." : `No ${filterType} entries found for this trip.`}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredOpportunities.map(opp => {
            const category = getOppCategory(opp)
            const isWaitlist = category === "Waitlist"
            return (
              <div key={opp.id} data-testid={`trip-opp-${opp.id}`} style={{ ...s.cardFlat, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 600, color: C.dark }}>{opp.title}</span>
                    <span style={s.badge(isWaitlist ? "red" : "blue")}>{category}</span>
                    <span style={{ fontSize: "0.72rem", fontWeight: 600, padding: "2px 8px", borderRadius: 4, background: opp.stage?.color_code || "#E0F2FE", color: "#1F2937" }}>{opp.stage?.name || "—"}</span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: C.muted }}>
                    {opp.contact_name || "—"} · {opp.email || "No email"}{opp.assigned_to_name ? ` · Owner: ${opp.assigned_to_name}` : ""}{opp.created_at ? ` · Created ${formatDate(opp.created_at)}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                  <button type="button" onClick={() => navigate(`/itineraries/opportunities?opp=${opp.id}`)} style={s.btnSecondary} title="Open the opportunity in the CRM">
                    Open in CRM
                  </button>
                  <button
                    onClick={() => handleRemove(opp)}
                    title="Remove from trip"
                    aria-label={`Remove ${opp.title} from this trip`}
                    style={{ background: "none", border: "none", color: C.red, cursor: "pointer", padding: 6 }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Opportunity Modal */}
      <Modal show={showAddModal} onClose={() => setShowAddModal(false)} title="Add Opportunity to Trip" width={600}>
        <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
          <button type="button" onClick={() => setModalTab("create")} style={s.tab(modalTab === "create")}>
            Create New Lead / Waitlist
          </button>
          <button type="button" onClick={() => setModalTab("link")} style={s.tab(modalTab === "link")}>
            Link Existing CRM Opportunity
          </button>
        </div>

        {modalTab === "create" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={lbl}>Opportunity Type</label>
              <div style={{ display: "flex", gap: 10 }}>
                {[["Lead", "Lead (Inquiry)", C.primary, "#EFF6FF", Target], ["Waitlist", "Waitlist", "#F59E0B", "#FEF3C7", Hourglass]].map(([key, label, col, bg, OppIcon]) => (
                  <button key={key} type="button" onClick={() => setOppType(key)} style={{ flex: 1, height: 38, borderRadius: 6, border: `2px solid ${oppType === key ? col : C.border}`, background: oppType === key ? bg : "#fff", color: oppType === key ? (key === "Waitlist" ? "#B45309" : C.primary) : C.mid, fontWeight: 700, fontSize: "0.82rem", cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <OppIcon size={14} />{label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label style={lbl}>Contact <span style={{ color: C.red }}>*</span></label>
                <button type="button" onClick={() => { setContactMode(m => (m === "new" ? "existing" : "new")); setFormErrors({}) }} style={{ background: "none", border: "none", color: C.primary, fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", marginBottom: 6 }}>
                  {contactMode === "new" ? "Choose an existing contact" : "+ New contact"}
                </button>
              </div>
              {contactMode === "existing" ? (
                <>
                  <input placeholder="Search contacts…" value={contactSearch} onChange={e => setContactSearch(e.target.value)} style={{ ...s.input, marginBottom: 6 }} aria-label="Search contacts" />
                  <select value={contactId} onChange={e => setContactId(e.target.value)} size={5} aria-label="Contact" style={{ ...s.input, height: "auto", padding: 4, ...errBorder("contact") }}>
                    {contactChoices.map(c => <option key={c.id} value={c.id}>{`${c.first_name || ""} ${c.last_name || ""}`.trim()} ({c.email})</option>)}
                  </select>
                  {formErrors.contact && <div style={{ color: C.red, fontSize: "0.75rem", marginTop: 4 }}>{formErrors.contact}</div>}
                </>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <input placeholder="First name *" value={newContact.first_name} onChange={e => setNewContact({ ...newContact, first_name: e.target.value })} aria-label="First name" style={{ ...s.input, ...errBorder("first_name") }} />
                  <input placeholder="Last name *" value={newContact.last_name} onChange={e => setNewContact({ ...newContact, last_name: e.target.value })} aria-label="Last name" style={{ ...s.input, ...errBorder("last_name") }} />
                  <input type="email" placeholder="Email *" value={newContact.email} onChange={e => setNewContact({ ...newContact, email: e.target.value })} aria-label="Email" style={{ ...s.input, ...errBorder("email") }} />
                  <input placeholder="Phone" value={newContact.phone} onChange={e => setNewContact({ ...newContact, phone: e.target.value })} aria-label="Phone" style={s.input} />
                  {formErrors.email && <div style={{ gridColumn: "1 / -1", color: C.red, fontSize: "0.75rem" }}>{formErrors.email}</div>}
                </div>
              )}
            </div>

            <div>
              <label style={lbl}>Opportunity title</label>
              <input type="text" placeholder={`${tripTitle || "Trip"} – ${personName() || "contact name"}`} value={newTitle} onChange={e => setNewTitle(e.target.value)} style={s.input} />
            </div>

            <div>
              <label style={lbl}>Notes / Details</label>
              <textarea rows={3} placeholder="Additional details or waitlist notes… (saved as a CRM note)" value={newNotes} onChange={e => setNewNotes(e.target.value)} style={{ ...s.input, height: "auto", padding: "10px 12px" }} />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
              <button type="button" onClick={() => setShowAddModal(false)} style={s.btnSecondary}>Cancel</button>
              <button type="button" onClick={handleCreateAndLink} disabled={submitting} style={{ ...s.btnPrimary, opacity: submitting ? 0.6 : 1 }}>
                {submitting ? "Creating…" : `Create & Link ${oppType}`}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <input placeholder="Search existing CRM opportunities…" value={linkSearch} onChange={e => setLinkSearch(e.target.value)} style={{ ...s.input, marginBottom: 12 }} />
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              {filteredUnlinked.length === 0 ? (
                <div style={{ padding: 20, textAlign: "center", color: C.subtle }}>No matching unlinked opportunities found.</div>
              ) : (
                filteredUnlinked.map(opp => (
                  <button
                    key={opp.id}
                    type="button"
                    disabled={linkingId === opp.id}
                    onClick={() => handleLinkExisting(opp)}
                    style={{ width: "100%", padding: "10px 12px", border: "none", borderBottom: `1px solid ${C.border}`, background: "#fff", cursor: "pointer", fontSize: "0.85rem", display: "flex", alignItems: "center", justifyContent: "space-between", textAlign: "left", fontFamily: "inherit" }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: C.dark }}>{opp.title}</div>
                      <div style={{ color: C.muted, fontSize: "0.76rem" }}>{opp.contact_name || ""} · {opp.email || "No email"} · {opp.stage?.name || ""}</div>
                    </div>
                    <span style={{ fontSize: "0.78rem", color: C.primary, fontWeight: 600 }}>{linkingId === opp.id ? "Linking…" : "+ Link"}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  PAGE SHELL
// ════════════════════════════════════════
// ── Departures ──────────────────────────────────────────────────────────
// A trip has many departures (editions); every booking belongs to ONE of them.
// The tabs below list a single departure at a time so an upcoming edition never
// shows the travellers of a past one — those stay under their own (past)
// departure. "" = all departures together (the trip-wide totals).
const DEP_ALL = ""

function depIsOver(d, todayIso) {
  const st = String(d.status || "").toLowerCase()
  if (st === "completed" || st === "cancelled") return true
  const end = (d.return_date || d.departure_date || "").slice(0, 10)
  return Boolean(end) && end < todayIso
}

function depLabel(d, todayIso) {
  const from = (d.departure_date || "").slice(0, 10)
  const to = (d.return_date || "").slice(0, 10)
  const range = from ? (to && to !== from ? `${formatDate(from)} – ${formatDate(to)}` : formatDate(from)) : "Earlier edition (no dates)"
  const st = String(d.status || "").toLowerCase()
  const tag = st === "cancelled" ? "Cancelled" : depIsOver(d, todayIso) ? "Past" : "Upcoming"
  return `${range} · ${tag}`
}

// The departure to open by default: the next one that has not happened yet,
// otherwise the most recent past one.
function defaultDeparture(deps) {
  if (!deps.length) return DEP_ALL
  const today = new Date().toISOString().slice(0, 10)
  const key = (d) => (d.departure_date || "").slice(0, 10)
  const upcoming = deps.filter((d) => !depIsOver(d, today) && key(d)).sort((a, b) => key(a).localeCompare(key(b)))
  if (upcoming.length) return upcoming[0].id
  return [...deps].sort((a, b) => key(b).localeCompare(key(a)))[0].id
}

const TABS = [
  { key: "summary", labelKey: "manage.tab_summary", label: "Summary" },
  { key: "bookings", labelKey: "manage.tab_bookings", label: "Bookings" },
  { key: "participants", labelKey: "manage.tab_participants", label: "Participants" },
  { key: "tasks", labelKey: "manage.tab_participant_tasks", label: "Participant tasks" },
  { key: "messages", labelKey: "manage.tab_messages", label: "Messages" },
  { key: "opportunities", labelKey: "manage.tab_opportunities", label: "Opportunities" },
]

export default function ManageTripPage() {
  const { t } = useLanguage()
  const { id, tab } = useParams()
  const navigate = useNavigate()
  const activeTab = tab || "summary"
  const [summary, setSummary] = useState(null)
  // The trip itself: Trip ID (trip_ref) and trip type for the header (#1.1, #1.4).
  const [tripRow, setTripRow] = useState(null)
  const [toast, setToast] = useState(null)
  // Departures of this trip + the one the tabs are showing (DEP_ALL = every departure).
  const [departures, setDepartures] = useState([])
  const [tourId, setTourId] = useState(DEP_ALL)
  const [depReady, setDepReady] = useState(false)

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  // A different trip: forget the previous trip's departure, then pick its default.
  useEffect(() => {
    let cancelled = false
    setDepReady(false)
    setTourId(DEP_ALL)
    toursApi.list(0, 200, id)
      .then((rows) => {
        if (cancelled) return
        const list = (Array.isArray(rows) ? rows : rows?.items || []).filter((r) => r.trip_id === id)
        setDepartures(list)
        // Only one departure (or none): nothing to choose, show everything.
        setTourId(list.length > 1 ? defaultDeparture(list) : DEP_ALL)
      })
      .catch(() => { if (!cancelled) { setDepartures([]); setTourId(DEP_ALL) } })
      .finally(() => { if (!cancelled) setDepReady(true) })
    return () => { cancelled = true }
  }, [id])

  const loadSummary = useCallback(() => {
    tripsApi.getSummary(id, tourId || undefined).then(setSummary).catch(() => setSummary(null))
    tripsApi.get(id).then(setTripRow).catch(() => setTripRow(null))
  }, [id, tourId])

  // Wait for the default departure so the first paint is never the all-editions list.
  useEffect(() => { if (depReady) loadSummary() }, [loadSummary, depReady])

  const renderTab = () => {
    switch (activeTab) {
      case "bookings": return <TripBookingsTab tripId={id} tourId={tourId || undefined} showToast={showToast} />
      case "participants": return <TripParticipantsTab tripId={id} tourId={tourId || undefined} tripTitle={summary?.title || summary?.destination} />
      case "tasks": return <TripTaskResponsesTab tripId={id} tourId={tourId || undefined} tripTitle={summary?.title || summary?.destination} showToast={showToast} />
      case "messages": return <TripMessagesTab tripId={id} tourId={tourId || undefined} showToast={showToast} />
      case "opportunities": return <TripOpportunitiesTab tripId={id} showToast={showToast} />
      default: return <TripSummaryPanel summary={summary} trip={tripRow} />
    }
  }

  return (
    <DashboardShell>
      <div style={{ padding: "24px 32px", overflowY: "auto", flex: 1, minHeight: 0 }}>
        {toast && (
          <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? "#FDE8E8" : "#EAFDF4", border: `1px solid ${toast.type === "error" ? C.red : C.green}`, borderRadius: 8, padding: "12px 18px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)", zIndex: 300 }}>
            <span style={{ fontSize: "0.82rem", fontWeight: 600, color: toast.type === "error" ? "#9B1C1C" : "#03543F" }}>{toast.message}</span>
          </div>
        )}

        <button onClick={() => navigate("/catalogue/trips")} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: "0.82rem", fontWeight: 600, marginBottom: 16, padding: 0 }}>
          <ArrowLeft size={15} /> {t("manage.back_to_trips", "Back to Trips")}
        </button>

        {activeTab !== "summary" && <TripSummaryPanel summary={summary} trip={tripRow} />}

        {departures.length > 1 && activeTab !== "opportunities" && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 14px", flexWrap: "wrap" }}>
            <label htmlFor="departure-select" style={{ fontSize: "0.78rem", fontWeight: 700, color: C.mid }}>
              {t("manage.departure", "Departure")}
            </label>
            <select
              id="departure-select"
              value={tourId}
              onChange={(e) => setTourId(e.target.value)}
              style={{ height: 36, borderRadius: 8, border: `1px solid ${C.border}`, padding: "0 10px", fontFamily: "inherit", fontSize: "0.82rem", background: "#fff", color: C.mid, minWidth: 280 }}
            >
              {[...departures]
                .sort((a, b) => (b.departure_date || "").localeCompare(a.departure_date || ""))
                .map((d) => (
                  <option key={d.id} value={d.id}>{depLabel(d, new Date().toISOString().slice(0, 10))}</option>
                ))}
              <option value={DEP_ALL}>{t("manage.all_departures", "All departures (every edition)")}</option>
            </select>
            <span style={{ fontSize: "0.74rem", color: C.muted }}>
              {tourId
                ? t("manage.departure_hint", "Bookings, participants and tasks of this departure only.")
                : t("manage.departure_hint_all", "Showing every edition of this trip together.")}
            </span>
          </div>
        )}

        <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
          {TABS.map(({ key, labelKey, label }) => (
            <button key={key} onClick={() => navigate(`/manage-trip/${id}/${key}`)} style={s.tab(activeTab === key)}>{t(labelKey, label)}</button>
          ))}
        </div>

        {renderTab()}
      </div>
    </DashboardShell>
  )
}
