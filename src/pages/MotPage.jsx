import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { motApi, toursApi, uploadsApi } from "../lib/api"

/* ───────────────────────── constants ───────────────────────── */
const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"]
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const CURRENCIES = ["EUR", "USD", "GBP"]
const ACTIVITY = ["LOW", "MEDIUM", "HIGH"]
const ADDON_UNITS = ["PER_PERSON", "PER_BOOKING", "PER_ROOM", "PER_NIGHT"]
const ADDON_CATS = ["ROOM_UPGRADE", "TRANSFER", "DINNER", "INSURANCE", "ESIM", "OTHER"]
const SCHED_KINDS = ["deposit", "at_reservation", "installment", "final"]
const DEFAULT_CANCELLATION_TERMS = [
  "More than 90 days - 15% of the price",
  "65 to 90 days - 25% of the price",
  "32 to 64 days - 75% of the price",
  "15 to 31 days - 85% of the price",
  "7 to 14 days - 95% of the price",
  "Less than 7 days - 100% of the price",
  "Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full or partial refunds.",
]

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff", green: "#22C55E", red: "#EF4444",
}
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const textarea = { ...input, height: "auto", minHeight: 72, padding: "10px 12px", resize: "vertical" }
const card = { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: 20, marginBottom: 18 }
const sectionTitle = { margin: "0 0 14px", fontSize: "0.95rem", fontWeight: 700, color: "#374151", fontFamily: "inherit" }
const th = { padding: "12px 16px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.76rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "14px 16px", fontFamily: "inherit", fontSize: "0.84rem" }
const btn = (bg, disabled) => ({ height: 40, padding: "0 20px", borderRadius: 6, background: disabled ? "#9CA3AF" : bg, color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })
const ghostBtn = { height: 40, padding: "0 20px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: `1px solid ${C.border}`, cursor: "pointer" }
const linkBtn = { background: "none", border: "none", color: C.primary, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", padding: "4px 8px" }
const dangerLink = { ...linkBtn, color: C.red }
const chip = (on) => ({ padding: "6px 12px", borderRadius: 999, fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", border: `1px solid ${on ? C.primary : C.border}`, background: on ? C.primary : "#fff", color: on ? "#fff" : C.muted })

function money(n, ccy = "EUR") {
  const v = Number(n || 0)
  return `${ccy} ${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function blankTrip() {
  return {
    title: "", slug: "", destination: "", country: "", summary: "", hero_image: "", gallery: [],
    currency: "EUR", status: "DRAFT", min_days: 3, starting_price: 0,
    season_months: [], start_weekdays: [], booking_lead_days: 21,
    min_pax: 2, max_pax: 12, activity_level: "MEDIUM",
    city_nights: [{ city: "", country: "", nights: 1 }],
    deposit_per_person: 0, pre_night_price_per_person: 0,
    duration_flex_days: 0, extra_night_land_price_per_person: 0,
    flight_service_fee: 80, flight_card_fee_percent: 2.5,
    co2_min_amount: 1, co2_max_amount: 10000,
    packages: [],
    hotels: [],
    booking_conditions: [], cancellation_terms: [],
    payment_schedule_template: [
      { name: "Hotels & flights", kind: "at_reservation", offset_days: 0, percent: null, amount: null },
      { name: "Final balance", kind: "final", offset_days: 30, percent: null, amount: null },
    ],
    is_mot_enabled: true,
    addons: [], itinerary: [], highlights: [],
  }
}

/* ───────────────────────── small helpers ───────────────────────── */
function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((message, type = "success") => {
    setToast({ message, type }); setTimeout(() => setToast(null), 3200)
  }, [])
  const node = toast ? (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? C.red : "#111",
      color: "#fff", padding: "12px 18px", borderRadius: 8, fontSize: "0.85rem", fontFamily: "inherit", zIndex: 50, maxWidth: 380 }}>
      {toast.message}
    </div>
  ) : null
  return [show, node]
}

function ImageField({ value, onChange, showToast }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      {value ? <img src={value} alt="" style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 4, border: `1px solid ${C.border}` }} /> : null}
      <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return
        setBusy(true)
        try { const { url } = await uploadsApi.upload(f); onChange(url) }
        catch { showToast("Image upload failed", "error") }
        finally { setBusy(false); if (ref.current) ref.current.value = "" }
      }} />
      <button type="button" style={ghostBtn} onClick={() => ref.current?.click()} disabled={busy}>
        {busy ? "Uploading…" : value ? "Replace image" : "Upload image"}
      </button>
      {value ? <button type="button" style={dangerLink} onClick={() => onChange("")}>Remove</button> : null}
    </div>
  )
}

function StringList({ items, onChange, placeholder }) {
  return (
    <div>
      {(items || []).map((line, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input style={input} value={line} placeholder={placeholder}
            onChange={(e) => { const next = [...items]; next[i] = e.target.value; onChange(next) }} />
          <button type="button" style={dangerLink} onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" style={linkBtn} onClick={() => onChange([...(items || []), ""])}>+ Add line</button>
    </div>
  )
}


function ReorderableStringList({ items, onChange, placeholder, addLabel = "+ Add item" }) {
  const move = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= (items || []).length) return
    const next = [...items]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved)
    onChange(next)
  }
  return (
    <div>
      {(items || []).map((line, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
          <input style={input} value={line} placeholder={placeholder}
            onChange={(e) => { const next = [...items]; next[i] = e.target.value; onChange(next) }} />
          <button type="button" disabled={i === 0}
            style={{ ...ghostBtn, height: 40, padding: "0 10px", opacity: i === 0 ? 0.35 : 1 }}
            onClick={() => move(i, -1)} title="Move up">↑</button>
          <button type="button" disabled={i === (items || []).length - 1}
            style={{ ...ghostBtn, height: 40, padding: "0 10px", opacity: i === (items || []).length - 1 ? 0.35 : 1 }}
            onClick={() => move(i, 1)} title="Move down">↓</button>
          <button type="button" style={dangerLink} onClick={() => onChange(items.filter((_, j) => j !== i))} title="Remove">✕</button>
        </div>
      ))}
      <button type="button" style={linkBtn} onClick={() => onChange([...(items || []), ""])}>{addLabel}</button>
    </div>
  )
}

/* ═══════════════════════════ LIST ═══════════════════════════ */
function MotList({ showToast }) {
  const navigate = useNavigate()
  const [view, setView] = useState("trips")
  const [trips, setTrips] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    // Independent so a failure of one call doesn't blank the other list.
    Promise.allSettled([motApi.list(), motApi.listBookings({ limit: 100 })])
      .then(([t, b]) => {
        if (t.status === "fulfilled") setTrips(t.value || [])
        else showToast(t.reason?.message || "Failed to load MOT trips", "error")
        if (b.status === "fulfilled") setBookings(b.value?.items || [])
        else if (t.status === "fulfilled") showToast(b.reason?.message || "Failed to load bookings", "error")
      })
      .finally(() => setLoading(false))
  }, [showToast])
  useEffect(() => { load() }, [load])

  const [deletingId, setDeletingId] = useState(null)
  const removeTrip = async (e, tripRow) => {
    e.stopPropagation()
    if (!window.confirm(`Delete "${tripRow.title}"? Trips with bookings are archived instead.`)) return
    setDeletingId(tripRow.id)
    try {
      const res = await motApi.remove(tripRow.id)
      showToast(res?.archived ? "Trip archived (it has bookings)" : "Trip deleted")
      load()
    } catch (err) {
      showToast(err.message || "Delete failed", "error")
    } finally {
      setDeletingId(null)
    }
  }

  const openDetail = async (id) => {
    try { setDetail(await motApi.getBooking(id)) }
    catch (e) { showToast(e.message, "error") }
  }
  const markPaid = async (rowId) => {
    try { setDetail(await motApi.markSchedulePaid(detail.id, rowId)); load() }
    catch (e) { showToast(e.message, "error") }
  }
  const chargeRow = async (rowId) => {
    if (!window.confirm("Charge this installment to the customer's saved card now?")) return
    try { setDetail(await motApi.chargeScheduleRow(detail.id, rowId)); showToast("Charged"); load() }
    catch (e) { showToast(e.message || "Charge failed", "error") }
  }
  const runAutoCharges = async () => {
    try {
      const r = await motApi.runAutoCharges()
      showToast(`Auto-charge sweep: ${r.charged} charged, ${r.failed} failed of ${r.candidates}`)
      if (detail) setDetail(await motApi.getBooking(detail.id))
      load()
    } catch (e) { showToast(e.message || "Sweep failed", "error") }
  }
  const [approving, setApproving] = useState(false)
  const decide = async (approve) => {
    const note = window.prompt(approve
      ? "Optional note to the customer (confirmation email):"
      : "Reason for declining (sent to the customer):", "")
    if (note === null) return
    setApproving(true)
    try {
      const fn = approve ? motApi.approveBooking : motApi.declineBooking
      setDetail(await fn(detail.id, note))
      showToast(approve ? "Booking approved" : "Booking declined")
      load()
    } catch (e) { showToast(e.message || "Action failed", "error") }
    finally { setApproving(false) }
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 700, color: "#111", fontFamily: "inherit" }}>Make Your Own Trip</h1>
        <button style={btn(C.green)} onClick={() => navigate("/mot/new")}>+ New MOT trip</button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16, alignItems: "center" }}>
        <button style={chip(view === "trips")} onClick={() => setView("trips")}>Trips ({trips.length})</button>
        <button style={chip(view === "bookings")} onClick={() => setView("bookings")}>Bookings ({bookings.length})</button>
        {view === "bookings" && (
          <button style={{ ...ghostBtn, marginLeft: "auto" }} onClick={runAutoCharges} title="Charge every due installment for auto-charge bookings">
            Run auto-charges
          </button>
        )}
      </div>

      {loading ? <p style={{ color: C.subtle }}>Loading…</p> : view === "trips" ? (
        <div style={{ ...card, padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: C.bg }}>
              <tr><th style={th}>Title</th><th style={th}>Destination</th><th style={th}>Status</th><th style={th}>From</th><th style={th}>Updated</th><th style={{ ...th, textAlign: "right" }}>Actions</th></tr>
            </thead>
            <tbody>
              {trips.length === 0 ? (
                <tr><td style={{ ...td, textAlign: "center", color: C.subtle, padding: 40 }} colSpan={6}>No MOT trips yet.</td></tr>
              ) : trips.map((t) => (
                <tr key={t.id} style={{ borderTop: `1px solid ${C.border}`, cursor: "pointer" }} onClick={() => navigate(`/mot/${t.id}`)}>
                  <td style={{ ...td, fontWeight: 600 }}>{t.title}</td>
                  <td style={td}>{t.destination || "—"}</td>
                  <td style={td}>
                    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: "0.74rem", fontWeight: 700,
                      background: t.status === "PUBLISHED" ? "#DCFCE7" : t.status === "ARCHIVED" ? "#FEE2E2" : "#F3F4F6",
                      color: t.status === "PUBLISHED" ? "#166534" : t.status === "ARCHIVED" ? "#991B1B" : "#6B7280" }}>{t.status}</span>
                  </td>
                  <td style={td}>{money(t.starting_price, t.currency)}</td>
                  <td style={{ ...td, color: C.subtle }}>{t.updated_at ? new Date(t.updated_at).toLocaleDateString() : "—"}</td>
                  <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                    <button style={linkBtn} onClick={(e) => { e.stopPropagation(); navigate(`/mot/${t.id}`) }}>Edit</button>
                    <button style={dangerLink} disabled={deletingId === t.id} onClick={(e) => removeTrip(e, t)}>
                      {deletingId === t.id ? "…" : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ ...card, padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: C.bg }}>
              <tr><th style={th}>Ref</th><th style={th}>Trip</th><th style={th}>Customer</th><th style={th}>Start</th><th style={th}>Pax</th><th style={th}>Total</th><th style={th}>Paid</th><th style={th}>Approval</th><th style={th}>Status</th></tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr><td style={{ ...td, textAlign: "center", color: C.subtle, padding: 40 }} colSpan={9}>No MOT bookings yet.</td></tr>
              ) : bookings.map((b) => {
                const ap = b.approval_status || "pending"
                const apMap = { approved: { bg: "#DCFCE7", c: "#166534" }, declined: { bg: "#FEE2E2", c: "#991B1B" }, pending: { bg: "#FEF9C3", c: "#854D0E" } }
                const am = apMap[ap] || apMap.pending
                return (
                <tr key={b.id} style={{ borderTop: `1px solid ${C.border}`, cursor: "pointer" }} onClick={() => openDetail(b.id)}>
                  <td style={{ ...td, fontWeight: 600 }}>{b.reference || b.id.slice(0, 8)}</td>
                  <td style={td}>{b.trip_title || "—"}</td>
                  <td style={td}>{b.customer_name}<div style={{ color: C.subtle, fontSize: "0.76rem" }}>{b.customer_email}</div></td>
                  <td style={td}>{b.start_date ? new Date(b.start_date).toLocaleDateString() : "—"}</td>
                  <td style={td}>{b.num_pax}</td>
                  <td style={td}>{money(b.grand_total, b.currency)}</td>
                  <td style={td}>{money(b.paid_amount, b.currency)}</td>
                  <td style={td}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: "0.72rem", fontWeight: 700, background: am.bg, color: am.c }}>{ap}</span></td>
                  <td style={td}>{b.payment_status}</td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      )}

      {detail ? (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", justifyContent: "flex-end", zIndex: 60 }} onClick={() => setDetail(null)}>
          <div style={{ width: 520, maxWidth: "92vw", height: "100%", background: "#fff", overflowY: "auto", padding: 24 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: "1.05rem", fontFamily: "inherit" }}>{detail.reference}</h2>
              <button style={linkBtn} onClick={() => setDetail(null)}>Close</button>
            </div>
            <p style={{ color: C.muted, fontSize: "0.85rem", margin: "0 0 4px" }}>{detail.trip_title}</p>
            <p style={{ color: C.subtle, fontSize: "0.8rem", margin: "0 0 12px" }}>{detail.customer_name} · {detail.customer_email} · {detail.customer_phone || "no phone"}</p>

            {(() => {
              const ap = detail.approval_status || "pending"
              const map = { approved: { bg: "#DCFCE7", c: "#166534", t: "Approved" }, declined: { bg: "#FEE2E2", c: "#991B1B", t: "Declined" }, pending: { bg: "#FEF9C3", c: "#854D0E", t: "Awaiting confirmation" } }
              const m = map[ap] || map.pending
              return (
                <div style={{ ...card, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: "0.74rem", fontWeight: 700, background: m.bg, color: m.c }}>{m.t}</span>
                    {detail.admin_note ? <div style={{ fontSize: "0.76rem", color: C.subtle, marginTop: 6 }}>Note: {detail.admin_note}</div> : null}
                  </div>
                  {ap !== "approved" && (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button style={btn(C.green, approving)} disabled={approving} onClick={() => decide(true)}>Approve</button>
                      {ap !== "declined" && <button style={ghostBtn} disabled={approving} onClick={() => decide(false)}>Decline</button>}
                    </div>
                  )}
                </div>
              )
            })()}

            {detail.selected_package ? (
              <div style={{ ...card, fontSize: "0.82rem" }}>
                <h3 style={sectionTitle}>Package</h3>
                <div><strong>{detail.selected_package.name}</strong> — {money(detail.selected_package.price, detail.currency)}/pp</div>
                {detail.selected_package.description ? <div style={{ color: C.subtle, marginTop: 4 }}>{detail.selected_package.description}</div> : null}
              </div>
            ) : null}

            <div style={card}>
              <h3 style={sectionTitle}>Price breakdown</h3>
              {[["Land", detail.land_price], ["Duration change", detail.duration_adjust_amount],
                ["Hotels", detail.hotels_price], ["Flights", detail.flights_price],
                ["Flight fees", detail.flight_fees_amount],
                ["Add-ons", detail.addons_price], ["Extra night", detail.pre_night_price],
                ["Save Carbon CO₂ (voluntary)", detail.co2_offset_amount], ["Discount", -(detail.discount_amount || 0)]]
                .filter(([k, v]) => k !== "Duration change" && k !== "Flight fees" && k !== "Save Carbon CO₂ (voluntary)" ? true : Number(v || 0) !== 0)
                .map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", padding: "3px 0" }}>
                    <span style={{ color: C.muted }}>{k}</span><span>{money(v, detail.currency)}</span>
                  </div>
                ))}
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, borderTop: `1px solid ${C.border}`, marginTop: 6, paddingTop: 6 }}>
                <span>Grand total</span><span>{money(detail.grand_total, detail.currency)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", color: C.muted }}>
                <span>Paid</span><span>{money(detail.paid_amount, detail.currency)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", color: C.muted }}>
                <span>Pending</span><span>{money(detail.pending_balance, detail.currency)}</span>
              </div>
            </div>

            <div style={card}>
              <h3 style={sectionTitle}>Payment schedule</h3>
              <div style={{ fontSize: "0.78rem", color: C.subtle, marginBottom: 8 }}>
                Plan: <strong style={{ color: C.dark }}>{detail.payment_plan === "full" ? "Full payment" : "Deposit per person"}</strong>
                {" · "}
                Auto-charge: <strong style={{ color: detail.auto_charge_enabled && detail.has_saved_card ? C.green : C.dark }}>
                  {detail.auto_charge_enabled ? (detail.has_saved_card ? "on (card saved)" : "on (no card saved)") : "off"}
                </strong>
              </div>
              {(detail.schedule || []).map((s) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderTop: `1px solid ${C.border}` }}>
                  <div>
                    <div style={{ fontSize: "0.84rem", fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: "0.76rem", color: C.subtle }}>{s.kind} · due {s.due_date || "—"} · {s.status}</div>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: "0.84rem" }}>{money(s.amount, s.currency)}</span>
                    {s.status !== "PAID" ? (
                      <>
                        {detail.has_saved_card && (
                          <button style={linkBtn} onClick={() => chargeRow(s.id)}>Charge now</button>
                        )}
                        <button style={linkBtn} onClick={() => markPaid(s.id)}>Mark paid</button>
                      </>
                    ) : <span style={{ color: C.green, fontSize: "0.76rem" }}>✓</span>}
                  </div>
                </div>
              ))}
            </div>

            <div style={card}>
              <h3 style={sectionTitle}>Hotels & flights</h3>
              {(detail.selected_hotels || []).map((h, i) => (
                <div key={i} style={{ fontSize: "0.82rem", padding: "3px 0" }}>{h.city}: {h.name || h.hotel_id} — {h.nights}n × {money(h.price_per_night, detail.currency)}</div>
              ))}
              {detail.selected_flights ? <div style={{ fontSize: "0.82rem", padding: "3px 0" }}>Flight ({detail.flight_mode || "recommended"}): {detail.selected_flights.summary || detail.selected_flights.provider} — {money(detail.selected_flights.total_price, detail.currency)}{detail.flight_fees_amount ? ` (+ ${money(detail.flight_fees_amount, detail.currency)} fees)` : ""}</div> : null}
              {detail.flight_needed && !detail.selected_flights ? (
                <div style={{ fontSize: "0.82rem", color: C.dark, marginTop: 4 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>
                    {detail.flight_mode === "arrange" ? "Flight: arrange for customer (manual)" : "Flight: customer will decide"}
                  </div>
                  <pre style={{ margin: 0, fontFamily: "inherit", fontSize: "0.8rem", color: C.muted, whiteSpace: "pre-wrap" }}>{detail.flight_notes || "—"}</pre>
                </div>
              ) : null}
            </div>

            <div style={card}>
              <h3 style={sectionTitle}>Travellers</h3>
              {(detail.passengers || []).map((p, i) => (
                <div key={i} style={{ fontSize: "0.82rem", padding: "3px 0" }}>{p.first_name} {p.last_name} {p.email ? `· ${p.email}` : ""}</div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* ═══════════════════════════ BUILDER ═══════════════════════════ */
function MotBuilder({ showToast }) {
  const navigate = useNavigate()
  const { id } = useParams()
  const isNew = !id || id === "new"
  const [t, setT] = useState(blankTrip())
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const set = (patch) => setT((prev) => ({ ...prev, ...patch }))

  useEffect(() => {
    if (isNew) return
    motApi.get(id)
      .then((data) => {
        const base = blankTrip()
        setT({
          ...base,
          ...data,
          booking_lead_days: data.booking_lead_days ?? 90,
          transportation: data.transportation || "",
          included: data.included || [],
          not_included: data.not_included || [],
          cancellation_terms: (data.cancellation_terms && data.cancellation_terms.length > 0)
            ? data.cancellation_terms
            : [...DEFAULT_CANCELLATION_TERMS],
        })
      })
      .catch((e) => showToast(e.message || "Failed to load", "error"))
      .finally(() => setLoading(false))
  }, [id, isNew, showToast])

  const [destinations, setDestinations] = useState([])
  useEffect(() => {
    toursApi.listDestinations()
      .then((rows) => setDestinations(
        (rows || []).filter((d) => !d.destination_type || ["trips", "both"].includes(d.destination_type)),
      ))
      .catch(() => setDestinations([]))
  }, [])

  const moveHighlight = (index, dir) => {
    const target = index + dir
    if (target < 0 || target >= (t.highlights || []).length) return
    const copy = [...t.highlights]
    const [moved] = copy.splice(index, 1)
    copy.splice(target, 0, moved)
    set({ highlights: copy })
  }

  const toggle = (key, val) => {
    const arr = new Set(t[key] || [])
    arr.has(val) ? arr.delete(val) : arr.add(val)
    set({ [key]: [...arr] })
  }

  const validate = () => {
    if (!t.title.trim()) return "Title is required"
    if (!t.season_months.length) return "Pick at least one season month"
    if (!t.start_weekdays.length) return "Pick at least one start weekday"
    if (Number(t.min_pax) > Number(t.max_pax)) return "Min pax cannot exceed max pax"
    return null
  }

  const tripPayload = () => ({
    title: t.title, slug: t.slug || undefined, destination: t.destination, country: t.country,
    summary: t.summary, hero_image: t.hero_image, gallery: t.gallery || [],
    currency: t.currency, status: t.status,
    min_days: Number(t.min_days) || 1, starting_price: Number(t.starting_price) || 0,
    season_months: t.season_months, start_weekdays: t.start_weekdays,
    booking_lead_days: t.booking_lead_days === "" || t.booking_lead_days == null ? 90 : Number(t.booking_lead_days),
    transportation: (t.transportation || "").trim() || null,
    included: (t.included || []).filter(Boolean),
    not_included: (t.not_included || []).filter(Boolean),
    min_pax: Number(t.min_pax) || 1, max_pax: Number(t.max_pax) || 1,
    activity_level: t.activity_level,
    city_nights: (t.city_nights || []).filter((c) => c.city).map((c) => ({ city: c.city, country: c.country || null, nights: Number(c.nights) || 1 })),
    deposit_per_person: Number(t.deposit_per_person) || 0,
    pre_night_price_per_person: Number(t.pre_night_price_per_person) || 0,
    duration_flex_days: Number(t.duration_flex_days) || 0,
    extra_night_land_price_per_person: Number(t.extra_night_land_price_per_person) || 0,
    flight_service_fee: Number(t.flight_service_fee) || 0,
    flight_card_fee_percent: Number(t.flight_card_fee_percent) || 0,
    co2_min_amount: t.co2_min_amount === "" || t.co2_min_amount == null ? 1 : Number(t.co2_min_amount),
    co2_max_amount: t.co2_max_amount === "" || t.co2_max_amount == null ? 10000 : Number(t.co2_max_amount),
    packages: (t.packages || []).filter((p) => (p.name || "").trim()).map((p, i) => ({
      id: p.id || `pkg${i}`,
      name: p.name,
      price: Number(p.price) || 0,
      description: p.description || null,
      deposit_amount: p.deposit_amount === "" || p.deposit_amount == null ? null : Number(p.deposit_amount),
      currency: p.currency || t.currency,
      min_pax: p.min_pax === "" || p.min_pax == null ? null : Number(p.min_pax),
      max_pax: p.max_pax === "" || p.max_pax == null ? null : Number(p.max_pax),
    })),
    hotels: (t.hotels || []).filter((h) => (h.name || "").trim() && (h.city || "").trim()).map((h, i) => ({
      id: h.id || `hotel${i}`,
      city: h.city,
      name: h.name,
      location: h.location || null,
      price_per_night: Number(h.price_per_night) || 0,
      currency: h.currency || t.currency,
      rating: h.rating === "" || h.rating == null ? 4.5 : Number(h.rating),
      image_url: h.image_url || null,
      bed_type: h.bed_type || null,
    })),
    booking_conditions: (t.booking_conditions || []).filter(Boolean),
    cancellation_terms: ((t.cancellation_terms && t.cancellation_terms.length > 0) ? t.cancellation_terms : DEFAULT_CANCELLATION_TERMS).filter(Boolean),
    payment_schedule_template: (t.payment_schedule_template || []).map((r) => ({
      name: r.name || "Payment", kind: r.kind || "installment", offset_days: Number(r.offset_days) || 0,
      percent: r.percent === "" || r.percent == null ? null : Number(r.percent),
      amount: r.amount === "" || r.amount == null ? null : Number(r.amount),
    })),
    is_mot_enabled: !!t.is_mot_enabled,
  })

  const saveChildren = async (tripId) => {
    await motApi.putAddons(tripId, (t.addons || []).map((a, i) => ({
      id: a.id, title: a.title || "Add-on", description: a.description || null, image_url: a.image_url || null,
      price: Number(a.price) || 0, currency: a.currency || t.currency, pricing_type: a.pricing_type || "PER_PERSON",
      category: a.category || "OTHER", is_default: !!a.is_default, max_quantity: Number(a.max_quantity) || 10,
      sort_order: i, is_active: a.is_active !== false,
    })))
    await motApi.putItinerary(tripId, (t.itinerary || []).map((d, i) => ({
      id: d.id, day_number: Number(d.day_number) || i + 1, title: d.title || null, body: d.body || null, image_url: d.image_url || null,
    })))
    await motApi.putHighlights(tripId, (t.highlights || []).map((h, i) => ({
      id: h.id, sort_order: i, title: h.title || null, description: h.description || null, image_url: h.image_url || null,
    })))
  }

  const save = async ({ publish = false } = {}) => {
    const err = validate()
    if (err) { showToast(err, "error"); return }
    setSaving(true)
    try {
      let saved
      if (isNew) saved = await motApi.create(tripPayload())
      else saved = await motApi.update(id, tripPayload())
      await saveChildren(saved.id)
      if (publish) saved = await motApi.publish(saved.id, true)
      showToast(publish ? "Published" : "Saved")
      if (publish) {
        navigate("/mot")            // back to the list after publishing
        return
      }
      if (isNew) {
        navigate(`/mot/${saved.id}`, { replace: true })
      } else {
        const fresh = await motApi.get(saved.id)
        setT({ ...blankTrip(), ...fresh })
      }
    } catch (e) {
      showToast(e.message || "Save failed", "error")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div style={{ padding: 40, color: C.subtle }}>Loading…</div>

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 24px 80px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <button style={linkBtn} onClick={() => navigate("/mot")}>← All MOT trips</button>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ fontSize: "0.78rem", color: C.subtle }}>{t.status}</span>
          <button style={ghostBtn} disabled={saving} onClick={() => save()}>Save draft</button>
          <button style={btn(C.green, saving)} disabled={saving} onClick={() => save({ publish: true })}>Save & publish</button>
        </div>
      </div>

      {/* Basics */}
      <div style={card}>
        <h3 style={sectionTitle}>Basics</h3>
        <div style={{ marginBottom: 14 }}><label style={label}>Title *</label>
          <input style={input} value={t.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={label}>Destination</label>
            <select
              style={input}
              value={t.destination}
              onChange={(e) => {
                const d = destinations.find((x) => x.name === e.target.value)
                set({ destination: e.target.value, country: d?.country || t.country })
              }}
            >
              <option value="">Select a destination…</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.name}>{d.name}{d.country ? ` (${d.country})` : ""}</option>
              ))}
              {t.destination && !destinations.some((d) => d.name === t.destination) && (
                <option value={t.destination}>{t.destination}</option>
              )}
            </select>
          </div>
          <div><label style={label}>Country</label><input style={input} value={t.country} onChange={(e) => set({ country: e.target.value })} /></div>
        </div>
        <div style={{ marginBottom: 14 }}><label style={label}>Short description</label>
          <textarea style={textarea} value={t.summary} onChange={(e) => set({ summary: e.target.value })} /></div>
        <div style={{ marginBottom: 14 }}><label style={label}>Hero image</label>
          <ImageField value={t.hero_image} onChange={(url) => set({ hero_image: url })} showToast={showToast} /></div>
        <div><label style={label}>Slideshow gallery</label>
          {(t.gallery || []).map((g, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <img src={g} alt="" style={{ width: 56, height: 40, objectFit: "cover", borderRadius: 4 }} />
              <span style={{ flex: 1, fontSize: "0.78rem", color: C.subtle, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g}</span>
              <button type="button" style={dangerLink} onClick={() => set({ gallery: t.gallery.filter((_, j) => j !== i) })}>Remove</button>
            </div>
          ))}
          <ImageField value="" onChange={(url) => url && set({ gallery: [...(t.gallery || []), url] })} showToast={showToast} />
        </div>
      </div>

      {/* Characteristics */}
      <div style={card}>
        <h3 style={sectionTitle}>Trip characteristics</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 14 }}>
          <div><label style={label}>Min days</label><input type="number" min={1} style={input} value={t.min_days} onChange={(e) => set({ min_days: e.target.value })} /></div>
          <div><label style={label}>Starting price /pp</label><input type="number" min={0} style={input} value={t.starting_price} onChange={(e) => set({ starting_price: e.target.value })} /></div>
          <div><label style={label}>Currency</label><select style={input} value={t.currency} onChange={(e) => set({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label style={label}>Booking lead days</label><input type="number" min={0} style={input} value={t.booking_lead_days} onChange={(e) => set({ booking_lead_days: e.target.value })} /></div>
          <div><label style={label}>Min pax</label><input type="number" min={1} style={input} value={t.min_pax} onChange={(e) => set({ min_pax: e.target.value })} /></div>
          <div><label style={label}>Max pax</label><input type="number" min={1} style={input} value={t.max_pax} onChange={(e) => set({ max_pax: e.target.value })} /></div>
          <div><label style={label}>Activity level</label><select style={input} value={t.activity_level} onChange={(e) => set({ activity_level: e.target.value })}>{ACTIVITY.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div><label style={label}>Transportation method</label><input style={input} placeholder="e.g. Private coach, Train, Flight" value={t.transportation || ""} onChange={(e) => set({ transportation: e.target.value })} /></div>
          <div><label style={label}>Deposit /pp</label><input type="number" min={0} style={input} value={t.deposit_per_person} onChange={(e) => set({ deposit_per_person: e.target.value })} /></div>
          <div><label style={label}>Extra night /pp</label><input type="number" min={0} style={input} value={t.pre_night_price_per_person} onChange={(e) => set({ pre_night_price_per_person: e.target.value })} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 14 }}>
          <div><label style={label}>Duration flex (± nights)</label><input type="number" min={0} style={input} value={t.duration_flex_days} onChange={(e) => set({ duration_flex_days: e.target.value })} /></div>
          <div><label style={label}>Extend/reduce €/night /pp</label><input type="number" min={0} style={input} value={t.extra_night_land_price_per_person} onChange={(e) => set({ extra_night_land_price_per_person: e.target.value })} /></div>
          <div><label style={label}>Flight processing fee</label><input type="number" min={0} style={input} value={t.flight_service_fee} onChange={(e) => set({ flight_service_fee: e.target.value })} /></div>
          <div><label style={label}>Flight card fee %</label><input type="number" min={0} step="0.1" style={input} value={t.flight_card_fee_percent} onChange={(e) => set({ flight_card_fee_percent: e.target.value })} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={label}>CO₂ voluntary contribution min ({t.currency})</label>
            <input type="number" min={0} step="0.5" style={input} value={t.co2_min_amount ?? 1} onChange={(e) => set({ co2_min_amount: e.target.value })} />
          </div>
          <div>
            <label style={label}>CO₂ voluntary contribution max ({t.currency})</label>
            <input type="number" min={1} step="1" style={input} value={t.co2_max_amount ?? 10000} onChange={(e) => set({ co2_max_amount: e.target.value })} />
          </div>
        </div>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 14px" }}>
          "Duration flex" lets the customer extend or reduce the trip by up to N nights; the €/night rate is the land-price change per night per person. Flight fees apply only when a customer picks a recommended flight to book through us. CO₂ bounds set the voluntary contribution range accepted in the Add-ons step.
        </p>
        <label style={label}>Season months</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {MONTHS.map((m) => <button key={m} type="button" style={chip(t.season_months.includes(m))} onClick={() => toggle("season_months", m)}>{m.slice(0, 3)}</button>)}
        </div>
        <label style={label}>Allowed start weekdays</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {WEEKDAYS.map((w) => <button key={w} type="button" style={chip(t.start_weekdays.includes(w))} onClick={() => toggle("start_weekdays", w)}>{w.slice(0, 3)}</button>)}
        </div>
      </div>

      {/* Cities & nights */}
      <div style={card}>
        <h3 style={sectionTitle}>Cities & nights</h3>
        {(t.city_nights || []).map((c, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 80px 40px", gap: 10, marginBottom: 8 }}>
            <input style={input} placeholder="City" value={c.city} onChange={(e) => { const n = [...t.city_nights]; n[i] = { ...c, city: e.target.value }; set({ city_nights: n }) }} />
            <input style={input} placeholder="Country" value={c.country || ""} onChange={(e) => { const n = [...t.city_nights]; n[i] = { ...c, country: e.target.value }; set({ city_nights: n }) }} />
            <input type="number" min={1} style={input} value={c.nights} onChange={(e) => { const n = [...t.city_nights]; n[i] = { ...c, nights: e.target.value }; set({ city_nights: n }) }} />
            <button type="button" style={dangerLink} onClick={() => set({ city_nights: t.city_nights.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" style={linkBtn} onClick={() => set({ city_nights: [...(t.city_nights || []), { city: "", country: "", nights: 1 }] })}>+ Add city</button>
      </div>

      {/* Hotels */}
      <div style={card}>
        <h3 style={sectionTitle}>Hotels</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          The customer picks one of these on the wizard's Hotels step, per city above. Add as many options as you want for each city.
        </p>
        {(t.hotels || []).map((h, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1.2fr 1.6fr 1.4fr 130px 100px 90px 40px", gap: 10, marginBottom: 8, alignItems: "center" }}>
            <select style={input} value={h.city || ""} onChange={(e) => { const n = [...t.hotels]; n[i] = { ...h, city: e.target.value }; set({ hotels: n }) }}>
              <option value="">City…</option>
              {(t.city_nights || []).filter((c) => c.city).map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
            </select>
            <input style={input} placeholder="Hotel name" value={h.name || ""} onChange={(e) => { const n = [...t.hotels]; n[i] = { ...h, name: e.target.value }; set({ hotels: n }) }} />
            <input style={input} placeholder="Location" value={h.location || ""} onChange={(e) => { const n = [...t.hotels]; n[i] = { ...h, location: e.target.value }; set({ hotels: n }) }} />
            {/* Bed configuration shown to customers in the wizard — leave unset if unknown */}
            <select style={input} title="Bed type" value={h.bed_type || ""} onChange={(e) => { const n = [...t.hotels]; n[i] = { ...h, bed_type: e.target.value || null }; set({ hotels: n }) }}>
              <option value="">Bed type…</option>
              <option value="SINGLE">Single bed</option>
              <option value="DOUBLE">Double bed</option>
              <option value="TWIN">Twin beds</option>
              <option value="TRIPLE">Triple</option>
            </select>
            <input type="number" min={0} style={input} placeholder="Price/night" value={h.price_per_night ?? ""} onChange={(e) => { const n = [...t.hotels]; n[i] = { ...h, price_per_night: e.target.value }; set({ hotels: n }) }} />
            <input type="number" min={0} max={10} step={0.1} style={input} placeholder="Rating" value={h.rating ?? ""} onChange={(e) => { const n = [...t.hotels]; n[i] = { ...h, rating: e.target.value }; set({ hotels: n }) }} />
            <button type="button" style={dangerLink} onClick={() => set({ hotels: t.hotels.filter((_, j) => j !== i) })}>✕</button>
            {/* Hotel photo — shown on the wizard's Hotels step (trip sites EN / FR / ES) */}
            <div style={{ gridColumn: "1 / -1", marginTop: -2, marginBottom: 6 }}>
              <ImageField value={h.image_url} onChange={(url) => { const n = [...t.hotels]; n[i] = { ...h, image_url: url || null }; set({ hotels: n }) }} showToast={showToast} />
            </div>
          </div>
        ))}
        <button type="button" style={linkBtn} onClick={() => set({ hotels: [...(t.hotels || []), { city: t.city_nights?.[0]?.city || "", name: "", location: "", price_per_night: "", currency: t.currency, rating: 4.5 }] })}>+ Add hotel</button>
      </div>

      {/* Packages */}
      <div style={card}>
        <h3 style={sectionTitle}>Packages</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          Optional. When set, the customer picks one package on the wizard and its price becomes the per-person land base (instead of "Starting price /pp").
        </p>
        {(t.packages || []).map((p, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 100px 110px 40px", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder="Package name" value={p.name || ""} onChange={(e) => { const n = [...t.packages]; n[i] = { ...p, name: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={0} style={input} placeholder="Price /pp" value={p.price ?? ""} onChange={(e) => { const n = [...t.packages]; n[i] = { ...p, price: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={0} style={input} placeholder="Deposit /pp" value={p.deposit_amount ?? ""} onChange={(e) => { const n = [...t.packages]; n[i] = { ...p, deposit_amount: e.target.value }; set({ packages: n }) }} />
              <button type="button" style={dangerLink} onClick={() => set({ packages: t.packages.filter((_, j) => j !== i) })}>✕</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 90px", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder="Short description" value={p.description || ""} onChange={(e) => { const n = [...t.packages]; n[i] = { ...p, description: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={1} style={input} placeholder="min pax" value={p.min_pax ?? ""} onChange={(e) => { const n = [...t.packages]; n[i] = { ...p, min_pax: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={1} style={input} placeholder="max pax" value={p.max_pax ?? ""} onChange={(e) => { const n = [...t.packages]; n[i] = { ...p, max_pax: e.target.value }; set({ packages: n }) }} />
            </div>
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ packages: [...(t.packages || []), { id: `pkg${Date.now()}`, name: "", price: 0, description: "", deposit_amount: "", currency: t.currency, min_pax: "", max_pax: "" }] })}>+ Add package</button>
      </div>

      {/* Itinerary */}
      <div style={card}>
        <h3 style={sectionTitle}>Day-by-day itinerary</h3>
        {(t.itinerary || []).map((d, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
              <input type="number" min={1} style={{ ...input, width: 80 }} value={d.day_number} onChange={(e) => { const n = [...t.itinerary]; n[i] = { ...d, day_number: e.target.value }; set({ itinerary: n }) }} />
              <input style={input} placeholder="Title" value={d.title || ""} onChange={(e) => { const n = [...t.itinerary]; n[i] = { ...d, title: e.target.value }; set({ itinerary: n }) }} />
              <button type="button" style={dangerLink} onClick={() => set({ itinerary: t.itinerary.filter((_, j) => j !== i) })}>✕</button>
            </div>
            <textarea style={{ ...textarea, marginBottom: 8 }} placeholder="Paragraph" value={d.body || ""} onChange={(e) => { const n = [...t.itinerary]; n[i] = { ...d, body: e.target.value }; set({ itinerary: n }) }} />
            <ImageField value={d.image_url} onChange={(url) => { const n = [...t.itinerary]; n[i] = { ...d, image_url: url }; set({ itinerary: n }) }} showToast={showToast} />
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ itinerary: [...(t.itinerary || []), { day_number: (t.itinerary?.length || 0) + 1, title: "", body: "", image_url: "" }] })}>+ Add day</button>
      </div>

      {/* Highlights */}
      <div style={card}>
        <h3 style={sectionTitle}>Highlights</h3>
        {(t.highlights || []).map((h, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder="Title" value={h.title || ""} onChange={(e) => { const n = [...t.highlights]; n[i] = { ...h, title: e.target.value }; set({ highlights: n }) }} />
              <button type="button" style={dangerLink} onClick={() => set({ highlights: t.highlights.filter((_, j) => j !== i) })}>✕</button>
            </div>
            <textarea style={{ ...textarea, marginBottom: 8 }} placeholder="Description" value={h.description || ""} onChange={(e) => { const n = [...t.highlights]; n[i] = { ...h, description: e.target.value }; set({ highlights: n }) }} />
            <ImageField value={h.image_url} onChange={(url) => { const n = [...t.highlights]; n[i] = { ...h, image_url: url }; set({ highlights: n }) }} showToast={showToast} />
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ highlights: [...(t.highlights || []), { title: "", description: "", image_url: "" }] })}>+ Add highlight</button>
      </div>


      {/* What's Included */}
      <div style={card}>
        <h3 style={sectionTitle}>What's Included</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          Items included in the trip price (e.g. hotel accommodation, expert architectural guides, museum entrances).
        </p>
        <ReorderableStringList
          items={t.included}
          onChange={(v) => set({ included: v })}
          placeholder="e.g. Expert architect guide for all visits"
          addLabel="+ Add included item"
        />
      </div>

      {/* What's Not Included */}
      <div style={card}>
        <h3 style={sectionTitle}>What's Not Included (Excluded)</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          Items not covered in the trip price (e.g. international flights, optional excursions, personal expenses).
        </p>
        <ReorderableStringList
          items={t.not_included}
          onChange={(v) => set({ not_included: v })}
          placeholder="e.g. International flights and airport taxes"
          addLabel="+ Add excluded item"
        />
      </div>

      {/* Add-ons */}
      <div style={card}>
        <h3 style={sectionTitle}>Add-ons</h3>
        {(t.addons || []).map((a, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 90px 110px 40px", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder="Title" value={a.title || ""} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, title: e.target.value }; set({ addons: n }) }} />
              <input type="number" min={0} style={input} placeholder="Price" value={a.price ?? ""} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, price: e.target.value }; set({ addons: n }) }} />
              <select style={input} value={a.pricing_type || "PER_PERSON"} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, pricing_type: e.target.value }; set({ addons: n }) }}>{ADDON_UNITS.map((u) => <option key={u}>{u}</option>)}</select>
              <button type="button" style={dangerLink} onClick={() => set({ addons: t.addons.filter((_, j) => j !== i) })}>✕</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 90px", gap: 10, marginBottom: 8 }}>
              <select style={input} value={a.category || "OTHER"} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, category: e.target.value }; set({ addons: n }) }}>{ADDON_CATS.map((c) => <option key={c}>{c}</option>)}</select>
              <label style={{ fontSize: "0.78rem", display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={!!a.is_default} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, is_default: e.target.checked }; set({ addons: n }) }} /> default</label>
              <input type="number" min={1} style={input} placeholder="max qty" value={a.max_quantity ?? 10} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, max_quantity: e.target.value }; set({ addons: n }) }} />
            </div>
            <textarea style={{ ...textarea, marginBottom: 8 }} placeholder="Description" value={a.description || ""} onChange={(e) => { const n = [...t.addons]; n[i] = { ...a, description: e.target.value }; set({ addons: n }) }} />
            <ImageField value={a.image_url} onChange={(url) => { const n = [...t.addons]; n[i] = { ...a, image_url: url }; set({ addons: n }) }} showToast={showToast} />
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ addons: [...(t.addons || []), { title: "", description: "", image_url: "", price: 0, currency: t.currency, pricing_type: "PER_PERSON", category: "OTHER", is_default: false, max_quantity: 10, is_active: true }] })}>+ Add add-on</button>
      </div>

      {/* Conditions & payment terms */}
      <div style={card}>
        <h3 style={sectionTitle}>Booking conditions</h3>
        <StringList items={t.booking_conditions} onChange={(v) => set({ booking_conditions: v })} placeholder="e.g. Deposit due at reservation" />
        <h3 style={{ ...sectionTitle, marginTop: 18 }}>Cancellation conditions</h3>
        <StringList items={t.cancellation_terms} onChange={(v) => set({ cancellation_terms: v })} placeholder="e.g. Deposit is non-refundable" />
        <h3 style={{ ...sectionTitle, marginTop: 18 }}>Payment schedule template</h3>
        <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 0 }}>A "Deposit" row is always added automatically. Rows below split the remaining balance. "at_reservation" is due immediately; others are due <em>offset days</em> before the start date.</p>
        {(t.payment_schedule_template || []).map((r, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1.4fr 120px 90px 90px 90px 40px", gap: 8, marginBottom: 8 }}>
            <input style={input} placeholder="Name" value={r.name} onChange={(e) => { const n = [...t.payment_schedule_template]; n[i] = { ...r, name: e.target.value }; set({ payment_schedule_template: n }) }} />
            <select style={input} value={r.kind} onChange={(e) => { const n = [...t.payment_schedule_template]; n[i] = { ...r, kind: e.target.value }; set({ payment_schedule_template: n }) }}>{SCHED_KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            <input type="number" min={0} style={input} placeholder="days" value={r.offset_days} onChange={(e) => { const n = [...t.payment_schedule_template]; n[i] = { ...r, offset_days: e.target.value }; set({ payment_schedule_template: n }) }} />
            <input type="number" min={0} style={input} placeholder="%" value={r.percent ?? ""} onChange={(e) => { const n = [...t.payment_schedule_template]; n[i] = { ...r, percent: e.target.value }; set({ payment_schedule_template: n }) }} />
            <input type="number" min={0} style={input} placeholder="amount" value={r.amount ?? ""} onChange={(e) => { const n = [...t.payment_schedule_template]; n[i] = { ...r, amount: e.target.value }; set({ payment_schedule_template: n }) }} />
            <button type="button" style={dangerLink} onClick={() => set({ payment_schedule_template: t.payment_schedule_template.filter((_, j) => j !== i) })}>✕</button>
          </div>
        ))}
        <button type="button" style={linkBtn} onClick={() => set({ payment_schedule_template: [...(t.payment_schedule_template || []), { name: "", kind: "installment", offset_days: 0, percent: null, amount: null }] })}>+ Add row</button>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button style={ghostBtn} disabled={saving} onClick={() => save()}>Save draft</button>
        <button style={btn(C.green, saving)} disabled={saving} onClick={() => save({ publish: true })}>Save & publish</button>
      </div>
    </div>
  )
}

/* ═══════════════════════════ PAGE SHELL ═══════════════════════════ */
export default function MotPage({ mode }) {
  const [showToast, toastNode] = useToast()
  return (
    <DashboardShell>
      {/* DashboardShell puts children inside a `flex:1; overflow:hidden` row,
          so the page has to own its own vertical scroll. */}
      <div style={{ flex: 1, width: "100%", overflowY: "auto", background: C.bg }}>
        {mode === "builder" ? <MotBuilder showToast={showToast} /> : <MotList showToast={showToast} />}
        {toastNode}
      </div>
    </DashboardShell>
  )
}
