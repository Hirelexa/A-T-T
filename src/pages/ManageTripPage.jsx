import { useState, useEffect, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { tripsApi, bookingsApi, crmApi } from "../lib/api"
import { brevoTransactionalApi } from "../lib/brevoApi"
import { getEffectiveTripStatus } from "../features/my-trips/utils/tripUtils"
import {
  ArrowLeft,
  Users,
  Calendar,
  Euro,
  Search,
  Mail,
  X,
  Briefcase,
} from "lucide-react"

const C = {
  primary: "#0EA5B7",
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

function fmtDate(d) {
  if (!d) return "—"
  try { return new Date(d).toLocaleDateString() } catch { return "—" }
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
function TripSummaryPanel({ summary }) {
  if (!summary) return null
  const tiles = [
    { label: "Participants", value: summary.participant_count ?? 0, icon: Users },
    { label: "Bookings", value: summary.booking_count ?? 0, icon: Briefcase },
    { label: "Expected Amount", value: fmtMoney(summary.expected_amount), icon: Euro },
    { label: "Amount Paid", value: fmtMoney(summary.amount_paid), icon: Euro },
    { label: "Amount Pending", value: fmtMoney(summary.amount_pending), icon: Euro },
  ]
  return (
    <div style={{ ...s.cardFlat, padding: 20, marginBottom: 24, display: "flex", gap: 20, alignItems: "flex-start" }}>
      {summary.cover_image && (
        <img src={summary.cover_image} alt={summary.title} style={{ width: 160, height: 110, objectFit: "cover", borderRadius: 10, flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
          <h1 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: C.dark }}>{summary.title}</h1>
          <span style={s.badge(getEffectiveTripStatus(summary) === "active" || getEffectiveTripStatus(summary) === "upcoming" ? "green" : getEffectiveTripStatus(summary) === "archived" || getEffectiveTripStatus(summary) === "cancelled" ? "red" : "blue")}>
            {getEffectiveTripStatus(summary) === "archived" ? "deactivated" : getEffectiveTripStatus(summary)}
          </span>
        </div>
        <div style={{ color: C.muted, fontSize: "0.82rem", marginBottom: 16 }}>
          Trip ID: {summary.id} · {summary.destination || "—"} · {fmtDate(summary.start_date)} – {fmtDate(summary.end_date)}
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

function TripBookingsTab({ tripId, showToast }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    tripsApi.getBookings(tripId).then(setBookings).catch(() => setBookings([])).finally(() => setLoading(false))
  }, [tripId])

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
function TripParticipantsTab({ tripId }) {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  useEffect(() => {
    setLoading(true)
    const handle = setTimeout(() => {
      tripsApi.getParticipants(tripId, search).then(setParticipants).catch(() => setParticipants([])).finally(() => setLoading(false))
    }, 250)
    return () => clearTimeout(handle)
  }, [tripId, search])

  const paymentBadge = (status) => {
    if (status === "paid") return s.badge("green")
    if (status === "partial") return s.badge("blue")
    return s.badge("red")
  }

  return (
    <div>
      <div style={{ marginBottom: 16, position: "relative", maxWidth: 320 }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
          <Search size={16} />
        </span>
        <input type="text" placeholder="Search participants…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...s.input, paddingLeft: 36 }} />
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
            <div style={{ flex: 2, fontWeight: 600, color: C.dark }}>{p.first_name} {p.last_name}</div>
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

function TripMessagesTab({ tripId, showToast }) {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [senderName, setSenderName] = useState("")
  const [senderEmail, setSenderEmail] = useState("")
  const [replyToEmail, setReplyToEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)

  useEffect(() => {
    tripsApi.getParticipants(tripId).then(list => {
      setParticipants(list)
      setSelectedIds(list.filter(p => p.email).map(p => p.id))
    }).catch(() => setParticipants([])).finally(() => setLoading(false))
  }, [tripId])

  const withEmail = participants.filter(p => p.email)
  const toggle = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleSend = async () => {
    const to_emails = participants.filter(p => selectedIds.includes(p.id)).map(p => p.email).filter(Boolean)
    if (to_emails.length === 0) { showToast("Select at least one participant with an email", "error"); return }
    if (!subject.trim() || !body.trim()) { showToast("Subject and message are required", "error"); return }
    setSending(true)
    try {
      const attachments = await Promise.all(files.map(async f => ({ filename: f.name, content_base64: await fileToBase64(f) })))
      await brevoTransactionalApi.sendEmail({
        to_emails,
        subject,
        content: body,
        sender_name: senderName || undefined,
        sender_email: senderEmail || undefined,
        reply_to_email: replyToEmail || undefined,
        attachments: attachments.length ? attachments : undefined,
      })
      showToast(`Email sent to ${to_emails.length} participant(s)`)
      setSubject(""); setBody(""); setFiles([])
    } catch (e) {
      showToast(e.message, "error")
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 20 }}>
      <div style={s.cardFlat}>
        <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted }}>
          RECIPIENTS ({selectedIds.length})
        </div>
        <div style={{ maxHeight: 400, overflowY: "auto" }}>
          {loading ? (
            <div style={{ padding: 20, color: C.subtle, fontSize: "0.82rem" }}>Loading…</div>
          ) : withEmail.length === 0 ? (
            <div style={{ padding: 20, color: C.subtle, fontSize: "0.82rem" }}>No participants with an email on file.</div>
          ) : withEmail.map(p => (
            <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", fontSize: "0.82rem", borderBottom: `1px solid ${C.border}`, cursor: "pointer" }}>
              <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggle(p.id)} />
              <span>
                <div style={{ color: C.dark, fontWeight: 600 }}>{p.first_name} {p.last_name}</div>
                <div style={{ color: C.muted, fontSize: "0.74rem" }}>{p.email}</div>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div style={s.cardFlat}>
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input placeholder="Sender name" value={senderName} onChange={e => setSenderName(e.target.value)} style={s.input} />
            <input placeholder="Sender email" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} style={s.input} />
          </div>
          <input placeholder="Reply-to email" value={replyToEmail} onChange={e => setReplyToEmail(e.target.value)} style={s.input} />
          <input placeholder="Subject" value={subject} onChange={e => setSubject(e.target.value)} style={s.input} />
          <textarea placeholder="Message" value={body} onChange={e => setBody(e.target.value)} rows={10} style={{ ...s.input, height: "auto", padding: 12, resize: "vertical" }} />
          <div>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6 }}>Attachments</label>
            <input type="file" multiple onChange={e => setFiles(Array.from(e.target.files || []))} />
            {files.length > 0 && (
              <div style={{ fontSize: "0.76rem", color: C.muted, marginTop: 4 }}>{files.map(f => f.name).join(", ")}</div>
            )}
          </div>
          <div>
            <button onClick={handleSend} disabled={sending} style={{ ...s.btnPrimary, opacity: sending ? 0.6 : 1 }}>
              <Mail size={15} /> {sending ? "Sending…" : "Send Now"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ════════════════════════════════════════
//  OPPORTUNITIES TAB
// ════════════════════════════════════════
function TripOpportunitiesTab({ tripId, showToast }) {
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [allOpportunities, setAllOpportunities] = useState([])
  const [addSearch, setAddSearch] = useState("")

  const load = useCallback(() => {
    setLoading(true)
    crmApi.listTripOpportunities(tripId).then(setOpportunities).catch(() => setOpportunities([])).finally(() => setLoading(false))
  }, [tripId])

  useEffect(() => { load() }, [load])

  const openAddModal = () => {
    crmApi.listOpportunities().then(setAllOpportunities).catch(() => setAllOpportunities([]))
    setShowAdd(true)
  }

  const handleAdd = (oppId) => {
    crmApi.addOppTrip(oppId, tripId)
      .then(() => { showToast("Opportunity linked"); setShowAdd(false); load() })
      .catch(e => showToast(e.message, "error"))
  }

  const handleRemove = (oppId) => {
    crmApi.removeOppTrip(oppId, tripId)
      .then(() => { showToast("Opportunity unlinked"); load() })
      .catch(e => showToast(e.message, "error"))
  }

  const linkedIds = new Set(opportunities.map(o => o.id))
  const filteredAdd = allOpportunities.filter(o => !linkedIds.has(o.id) && o.title.toLowerCase().includes(addSearch.toLowerCase()))

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: "0.9rem", color: C.mid }}>Linked Opportunities ({opportunities.length})</h3>
        <button onClick={openAddModal} style={s.btnSecondary}>Add Opportunity</button>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
      ) : opportunities.length === 0 ? (
        <div style={{ ...s.cardFlat, padding: 40, textAlign: "center", color: C.subtle }}>No opportunities linked yet.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {opportunities.map(opp => (
            <div key={opp.id} style={{ ...s.cardFlat, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "0.9rem", fontWeight: 600, color: C.dark }}>{opp.title}</div>
                <div style={{ fontSize: "0.78rem", color: C.muted }}>{opp.email || "—"} · {opp.stage?.name || ""}</div>
              </div>
              <button onClick={() => handleRemove(opp.id)} style={{ background: "none", border: "none", color: C.red, cursor: "pointer" }}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal show={showAdd} onClose={() => setShowAdd(false)} title="Link an Opportunity">
        <input placeholder="Search opportunities…" value={addSearch} onChange={e => setAddSearch(e.target.value)} style={{ ...s.input, marginBottom: 12 }} />
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          {filteredAdd.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: C.subtle }}>No matching opportunities.</div>
          ) : filteredAdd.map(opp => (
            <div key={opp.id} onClick={() => handleAdd(opp.id)} style={{ padding: "10px 12px", borderBottom: `1px solid ${C.border}`, cursor: "pointer", fontSize: "0.85rem" }}>
              <div style={{ fontWeight: 600, color: C.dark }}>{opp.title}</div>
              <div style={{ color: C.muted, fontSize: "0.76rem" }}>{opp.email || ""}</div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}

// ════════════════════════════════════════
//  PAGE SHELL
// ════════════════════════════════════════
const TABS = [
  { key: "summary", label: "Summary" },
  { key: "bookings", label: "Bookings" },
  { key: "participants", label: "Participants" },
  { key: "messages", label: "Messages" },
  { key: "opportunities", label: "Opportunities" },
]

export default function ManageTripPage() {
  const { id, tab } = useParams()
  const navigate = useNavigate()
  const activeTab = tab || "summary"
  const [summary, setSummary] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const loadSummary = useCallback(() => {
    tripsApi.getSummary(id).then(setSummary).catch(() => setSummary(null))
  }, [id])

  useEffect(() => { loadSummary() }, [loadSummary])

  const renderTab = () => {
    switch (activeTab) {
      case "bookings": return <TripBookingsTab tripId={id} showToast={showToast} />
      case "participants": return <TripParticipantsTab tripId={id} />
      case "messages": return <TripMessagesTab tripId={id} showToast={showToast} />
      case "opportunities": return <TripOpportunitiesTab tripId={id} showToast={showToast} />
      default: return <TripSummaryPanel summary={summary} />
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
          <ArrowLeft size={15} /> Back to Trips
        </button>

        {activeTab !== "summary" && <TripSummaryPanel summary={summary} />}

        <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 20 }}>
          {TABS.map(({ key, label }) => (
            <button key={key} onClick={() => navigate(`/manage-trip/${id}/${key}`)} style={s.tab(activeTab === key)}>{label}</button>
          ))}
        </div>

        {renderTab()}
      </div>
    </DashboardShell>
  )
}
