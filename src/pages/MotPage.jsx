import { ChevronUp, ChevronDown, X, Check } from "lucide-react"
import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { motApi, toursApi, mediaUploadsApi, siteSettingsApi } from "../lib/api"
import { useLanguage } from "../i18n"
import { formatDate } from "../utils/dates"
import FormFieldDetails, { addressFrom, consentText, formatAddress, participantExtras } from "../components/FormFieldDetails"

/* ───────────────────────── constants ───────────────────────── */
const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"]
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const CURRENCIES = ["EUR", "USD", "GBP"]
const ACTIVITY = ["LOW", "MEDIUM", "HIGH"]
const ADDON_UNITS = ["PER_PERSON", "PER_BOOKING", "PER_ROOM", "PER_NIGHT"]
const ADDON_CATS = ["ROOM_UPGRADE", "TRANSFER", "DINNER", "INSURANCE", "ESIM", "OTHER"]
const SCHED_KINDS = ["deposit", "at_reservation", "installment", "final"]
// Fallback only: new trips take Site settings → Booking defaults (#2.15).
const DEFAULT_LEAD_DAYS = 90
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

// Site settings → Booking defaults as MOT values: lead days + the cancellation
// table as text lines ("More than 90 days - 15%") followed by the note.
function bookingDefaultsToMot(value) {
  if (!value || typeof value !== "object") return null
  const lines = (Array.isArray(value.cancellationTerms) ? value.cancellationTerms : [])
    .map(r => [String(r?.period || "").trim(), String(r?.charge || "").trim()].filter(Boolean).join(" - "))
    .filter(Boolean)
  const note = String(value.cancellationNote || "").trim()
  if (note) lines.push(note)
  const lead = Number(value.leadDays)
  return {
    booking_lead_days: Number.isFinite(lead) && lead >= 0 ? lead : DEFAULT_LEAD_DAYS,
    cancellation_terms: lines.length ? lines : [...DEFAULT_CANCELLATION_TERMS],
  }
}

function blankTrip() {
  return {
    title: "", slug: "", destination: "", country: "", summary: "", hero_image: "", gallery: [],
    currency: "EUR", status: "DRAFT", min_days: 3, starting_price: 0,
    season_months: [], start_weekdays: [], booking_lead_days: DEFAULT_LEAD_DAYS,
    min_pax: 2, max_pax: 12, activity_level: "MEDIUM",
    city_nights: [{ city: "", country: "", nights: 1 }],
    deposit_per_person: 0, pre_night_price_per_person: 0,
    duration_flex_days: 0, extra_night_land_price_per_person: 0,
    flight_service_fee: 80, flight_card_fee_percent: 2.5,
    co2_min_amount: 1, co2_max_amount: 10000,
    packages: [],
    hotels: [],
    booking_conditions: [], cancellation_terms: [...DEFAULT_CANCELLATION_TERMS],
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
    // Errors stay longer: they now say why (QA 12/12 #2).
    setToast({ message, type }); setTimeout(() => setToast(null), type === "error" ? 7000 : 3200)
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
  const { t } = useLanguage()
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      {value ? <img src={value} alt="" style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 4, border: `1px solid ${C.border}` }} /> : null}
      {/* QA 12/12 #2: the Admin's main uploader (type/size checked, HEIC
          converted, Cloudinary) and the reason in the toast when it fails. */}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml,.heic,.heif" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return
        setBusy(true)
        try { const { url } = await mediaUploadsApi.uploadImage(f); onChange(url) }
        catch (err) {
          const reason = err?.message || ""
          showToast(`${t("mot.toast_image_upload_failed", "Image upload failed")}${reason ? `: ${reason}` : ""}`, "error")
        }
        finally { setBusy(false); if (ref.current) ref.current.value = "" }
      }} />
      <button type="button" style={ghostBtn} onClick={() => ref.current?.click()} disabled={busy}>
        {busy ? t("mot.uploading", "Uploading…") : value ? t("mot.replace_image", "Replace image") : t("mot.upload_image", "Upload image")}
      </button>
      {value ? <button type="button" style={dangerLink} onClick={() => onChange("")}>{t("mot.remove", "Remove")}</button> : null}
    </div>
  )
}

function StringList({ items, onChange, placeholder }) {
  const { t } = useLanguage()
  return (
    <div>
      {(items || []).map((line, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <input style={input} value={line} placeholder={placeholder}
            onChange={(e) => { const next = [...items]; next[i] = e.target.value; onChange(next) }} />
          <button type="button" style={dangerLink} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><X size={14} /></button>
        </div>
      ))}
      <button type="button" style={linkBtn} onClick={() => onChange([...(items || []), ""])}>{t("mot.add_line", "+ Add line")}</button>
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
          <button type="button" style={dangerLink} onClick={() => onChange(items.filter((_, j) => j !== i))} title="Remove"><X size={14} /></button>
        </div>
      ))}
      <button type="button" style={linkBtn} onClick={() => onChange([...(items || []), ""])}>{addLabel}</button>
    </div>
  )
}

/* ═══════════════════════════ LIST ═══════════════════════════ */
function MotList({ showToast }) {
  const navigate = useNavigate()
  const { t, language } = useLanguage()
  const [view, setView] = useState("trips")
  const [trips, setTrips] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    // Independent so a failure of one call doesn't blank the other list.
    Promise.allSettled([motApi.list(), motApi.listBookings({ limit: 100 })])
      .then(([tRes, bRes]) => {
        if (tRes.status === "fulfilled") setTrips(tRes.value || [])
        else showToast(tRes.reason?.message || t("mot.toast_load_failed", "Failed to load MOT trips"), "error")
        if (bRes.status === "fulfilled") setBookings(bRes.value?.items || [])
        else if (tRes.status === "fulfilled") showToast(bRes.reason?.message || t("mot.toast_load_failed", "Failed to load bookings"), "error")
      })
      .finally(() => setLoading(false))
  }, [showToast, t, language])

  useEffect(() => { load() }, [load])

  const [deletingId, setDeletingId] = useState(null)
  const removeTrip = async (e, tripRow) => {
    e.stopPropagation()
    const msg = `${t("actions.delete", "Delete")} "${tripRow.title}"? ${t("mot.toast_trip_archived", "Trips with bookings are archived instead.")}`
    if (!window.confirm(msg)) return
    setDeletingId(tripRow.id)
    try {
      const res = await motApi.remove(tripRow.id)
      showToast(res?.archived ? t("mot.toast_trip_archived", "Trip archived (it has bookings)") : t("mot.toast_trip_deleted", "Trip deleted"))
      load()
    } catch (err) {
      showToast(err.message || t("mot.toast_delete_failed", "Delete failed"), "error")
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
    try { setDetail(await motApi.chargeScheduleRow(detail.id, rowId)); showToast(t("mot.toast_charged", "Charged")); load() }
    catch (e) { showToast(e.message || t("mot.toast_charge_failed", "Charge failed"), "error") }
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
      showToast(approve ? t("mot.toast_booking_approved", "Booking approved") : t("mot.toast_booking_declined", "Booking declined"))
      load()
    } catch (e) { showToast(e.message || "Action failed", "error") }
    finally { setApproving(false) }
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 700, color: "#111", fontFamily: "inherit" }}>{t("mot.title", "Make Your Own Trip")}</h1>
        <button style={btn(C.green)} onClick={() => navigate("/mot/new")}>{t("mot.new_trip", "+ New MOT trip")}</button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16, alignItems: "center" }}>
        <button style={chip(view === "trips")} onClick={() => setView("trips")}>{t("mot.tab_trips", "Trips")} ({trips.length})</button>
        <button style={chip(view === "bookings")} onClick={() => setView("bookings")}>{t("mot.tab_bookings", "Bookings")} ({bookings.length})</button>
        {view === "bookings" && (
          <button style={{ ...ghostBtn, marginLeft: "auto" }} onClick={runAutoCharges} title="Charge every due installment for auto-charge bookings">
            {t("mot.run_auto_charges", "Run auto-charges")}
          </button>
        )}
      </div>

      {loading ? <p style={{ color: C.subtle }}>{t("mot.loading", "Loading…")}</p> : view === "trips" ? (
        <div style={{ ...card, padding: 0, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: C.bg }}>
              <tr>
                <th style={th}>{t("mot.col_title", "Title")}</th>
                <th style={th}>{t("mot.col_destination", "Destination")}</th>
                <th style={th}>{t("mot.col_status", "Status")}</th>
                <th style={th}>{t("mot.col_from", "From")}</th>
                <th style={th}>{t("mot.col_updated", "Updated")}</th>
                <th style={{ ...th, textAlign: "right" }}>{t("mot.col_actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {trips.length === 0 ? (
                <tr><td style={{ ...td, textAlign: "center", color: C.subtle, padding: 40 }} colSpan={6}>{t("mot.no_trips", "No MOT trips yet.")}</td></tr>
              ) : trips.map((tr) => (
                <tr key={tr.id} style={{ borderTop: `1px solid ${C.border}`, cursor: "pointer" }} onClick={() => navigate(`/mot/${tr.id}`)}>
                  <td style={{ ...td, fontWeight: 600 }}>{tr.title}</td>
                  <td style={td}>{tr.destination || "—"}</td>
                  <td style={td}>
                    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: "0.74rem", fontWeight: 700,
                      background: tr.status === "PUBLISHED" ? "#DCFCE7" : tr.status === "ARCHIVED" ? "#FEE2E2" : "#F3F4F6",
                      color: tr.status === "PUBLISHED" ? "#166534" : tr.status === "ARCHIVED" ? "#991B1B" : "#6B7280" }}>{tr.status}</span>
                  </td>
                  <td style={td}>{money(tr.starting_price, tr.currency)}</td>
                  <td style={{ ...td, color: C.subtle }}>{formatDate(tr.updated_at, "—")}</td>
                  <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                    <button style={linkBtn} onClick={(e) => { e.stopPropagation(); navigate(`/mot/${tr.id}`) }}>{t("mot.edit", "Edit")}</button>
                    <button style={dangerLink} disabled={deletingId === tr.id} onClick={(e) => removeTrip(e, tr)}>
                      {deletingId === tr.id ? "…" : t("mot.delete", "Delete")}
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
              <tr>
                <th style={th}>{t("mot.col_ref", "Ref")}</th>
                <th style={th}>{t("mot.col_trip", "Trip")}</th>
                <th style={th}>{t("mot.col_customer", "Customer")}</th>
                <th style={th}>{t("mot.col_start", "Start")}</th>
                <th style={th}>{t("mot.col_pax", "Pax")}</th>
                <th style={th}>{t("mot.col_total", "Total")}</th>
                <th style={th}>{t("mot.col_paid", "Paid")}</th>
                <th style={th}>{t("mot.col_approval", "Approval")}</th>
                <th style={th}>{t("mot.col_payment_status", "Status")}</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr><td style={{ ...td, textAlign: "center", color: C.subtle, padding: 40 }} colSpan={9}>{t("mot.no_bookings", "No MOT bookings yet.")}</td></tr>
              ) : bookings.map((b) => {
                const ap = b.approval_status || "pending"
                const apMap = {
                  approved: { bg: "#DCFCE7", c: "#166534", label: t("mot.status_approved", "Approved") },
                  declined: { bg: "#FEE2E2", c: "#991B1B", label: t("mot.status_declined", "Declined") },
                  pending: { bg: "#FEF9C3", c: "#854D0E", label: t("mot.status_pending", "Awaiting confirmation") }
                }
                const am = apMap[ap] || apMap.pending
                return (
                <tr key={b.id} style={{ borderTop: `1px solid ${C.border}`, cursor: "pointer" }} onClick={() => openDetail(b.id)}>
                  <td style={{ ...td, fontWeight: 600 }}>{b.reference || b.id.slice(0, 8)}</td>
                  <td style={td}>{b.trip_title || "—"}</td>
                  <td style={td}>{b.customer_name}<div style={{ color: C.subtle, fontSize: "0.76rem" }}>{b.customer_email}</div></td>
                  <td style={td}>{formatDate(b.start_date, "—")}</td>
                  <td style={td}>{b.num_pax}</td>
                  <td style={td}>{money(b.grand_total, b.currency)}</td>
                  <td style={td}>{money(b.paid_amount, b.currency)}</td>
                  <td style={td}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: "0.72rem", fontWeight: 700, background: am.bg, color: am.c }}>{am.label}</span></td>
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
              <button style={linkBtn} onClick={() => setDetail(null)}>{t("mot.close", "Close")}</button>
            </div>
            <p style={{ color: C.muted, fontSize: "0.85rem", margin: "0 0 4px" }}>{detail.trip_title}</p>
            <p style={{ color: C.subtle, fontSize: "0.8rem", margin: "0 0 12px" }}>{detail.customer_name} · {detail.customer_email} · {detail.customer_phone || "no phone"}</p>

            {(() => {
              const ap = detail.approval_status || "pending"
              const map = {
                approved: { bg: "#DCFCE7", c: "#166534", t: t("mot.status_approved", "Approved") },
                declined: { bg: "#FEE2E2", c: "#991B1B", t: t("mot.status_declined", "Declined") },
                pending: { bg: "#FEF9C3", c: "#854D0E", t: t("mot.status_pending", "Awaiting confirmation") }
              }
              const m = map[ap] || map.pending
              return (
                <div style={{ ...card, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: "0.74rem", fontWeight: 700, background: m.bg, color: m.c }}>{m.t}</span>
                    {detail.admin_note ? <div style={{ fontSize: "0.76rem", color: C.subtle, marginTop: 6 }}>{t("mot.note", "Note")}: {detail.admin_note}</div> : null}
                  </div>
                  {ap !== "approved" && (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button style={btn(C.green, approving)} disabled={approving} onClick={() => decide(true)}>{t("mot.approve", "Approve")}</button>
                      {ap !== "declined" && <button style={ghostBtn} disabled={approving} onClick={() => decide(false)}>{t("mot.decline", "Decline")}</button>}
                    </div>
                  )}
                </div>
              )
            })()}

            {detail.selected_package ? (
              <div style={{ ...card, fontSize: "0.82rem" }}>
                <h3 style={sectionTitle}>{t("mot.package", "Package")}</h3>
                <div><strong>{detail.selected_package.name}</strong> — {money(detail.selected_package.price, detail.currency)}/pp</div>
                {detail.selected_package.description ? <div style={{ color: C.subtle, marginTop: 4 }}>{detail.selected_package.description}</div> : null}
              </div>
            ) : null}

            <div style={card}>
              <h3 style={sectionTitle}>{t("mot.price_breakdown", "Price breakdown")}</h3>
              {[
                [t("mot.price_land", "Land"), detail.land_price],
                [t("mot.price_duration_change", "Duration change"), detail.duration_adjust_amount],
                [t("mot.price_hotels", "Hotels"), detail.hotels_price],
                [t("mot.price_flights", "Flights"), detail.flights_price],
                [t("mot.price_flight_fees", "Flight fees"), detail.flight_fees_amount],
                [t("mot.price_addons", "Add-ons"), detail.addons_price],
                [t("mot.price_extra_night", "Extra night"), detail.pre_night_price],
                [t("mot.price_co2", "Save Carbon CO₂ (voluntary)"), detail.co2_offset_amount],
                [t("mot.price_discount", "Discount"), -(detail.discount_amount || 0)]
              ]
                .filter(([k, v]) => !k.includes("Duration") && !k.includes("Flight fees") && !k.includes("CO₂") ? true : Number(v || 0) !== 0)
                .map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", padding: "3px 0" }}>
                    <span style={{ color: C.muted }}>{k}</span><span>{money(v, detail.currency)}</span>
                  </div>
                ))}
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, borderTop: `1px solid ${C.border}`, marginTop: 6, paddingTop: 6 }}>
                <span>{t("mot.grand_total", "Grand total")}</span><span>{money(detail.grand_total, detail.currency)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", color: C.muted }}>
                <span>{t("mot.paid", "Paid")}</span><span>{money(detail.paid_amount, detail.currency)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.84rem", color: C.muted }}>
                <span>{t("mot.pending", "Pending")}</span><span>{money(detail.pending_balance, detail.currency)}</span>
              </div>
            </div>

            <div style={card}>
              <h3 style={sectionTitle}>{t("mot.payment_schedule", "Payment schedule")}</h3>
              <div style={{ fontSize: "0.78rem", color: C.subtle, marginBottom: 8 }}>
                {t("mot.plan", "Plan")}: <strong style={{ color: C.dark }}>{detail.payment_plan === "full" ? t("mot.full_payment", "Full payment") : t("mot.deposit_per_person_plan", "Deposit per person")}</strong>
                {" · "}
                {t("mot.auto_charge", "Auto-charge")}: <strong style={{ color: detail.auto_charge_enabled && detail.has_saved_card ? C.green : C.dark }}>
                  {detail.auto_charge_enabled ? (detail.has_saved_card ? t("mot.auto_charge_on_card", "on (card saved)") : t("mot.auto_charge_on_no_card", "on (no card saved)")) : t("mot.auto_charge_off", "off")}
                </strong>
              </div>
              {(detail.schedule || []).map((s) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderTop: `1px solid ${C.border}` }}>
                  <div>
                    <div style={{ fontSize: "0.84rem", fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: "0.76rem", color: C.subtle }}>{t("mot.sched_" + s.kind, s.kind)} · {t("mot.due", "due")} {s.due_date || "—"} · {s.status}</div>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: "0.84rem" }}>{money(s.amount, s.currency)}</span>
                    {s.status !== "PAID" ? (
                      <>
                        {detail.has_saved_card && (
                          <button style={linkBtn} onClick={() => chargeRow(s.id)}>{t("mot.charge_now", "Charge now")}</button>
                        )}
                        <button style={linkBtn} onClick={() => markPaid(s.id)}>{t("mot.mark_paid", "Mark paid")}</button>
                      </>
                    ) : <span style={{ color: C.green, display: "inline-flex" }}><Check size={15} /></span>}
                  </div>
                </div>
              ))}
            </div>

            <div style={card}>
              <h3 style={sectionTitle}>{t("mot.hotels_and_flights", "Hotels & flights")}</h3>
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
              <h3 style={sectionTitle}>{t("mot.travellers", "Travellers")}</h3>
              {/* Form fields 01/12: every checkout field of each traveller */}
              {(detail.passengers || []).map((p, i) => {
                const x = participantExtras(p, detail.start_date)
                const bits = [
                  p.email, p.phone,
                  p.passport_number && `${t("form.passport", "Passport / ID")} ${p.passport_number}`,
                  x.dob && `${t("form.born", "Born")} ${x.dob}`,
                  p.nationality, x.address,
                ].filter(Boolean)
                return (
                  <div key={i} style={{ fontSize: "0.82rem", padding: "4px 0", borderBottom: "1px solid #f1f1f1" }}>
                    <div style={{ fontWeight: 600 }}>
                      {p.first_name} {p.last_name}
                      {p.is_lead ? <span style={{ marginLeft: 6, fontSize: "0.7rem", color: C.primary }}>LEAD</span> : null}
                    </div>
                    {bits.length > 0 && <div style={{ color: C.muted, fontSize: "0.76rem" }}>{bits.join(" · ")}</div>}
                  </div>
                )
              })}
            </div>

            <div style={card}>
              <FormFieldDetails
                title={t("booking.invoice_details", "Invoice details")}
                rows={[
                  [t("booking.billing_name", "Name / company"), detail.billing?.billing_name],
                  [t("form.vat_number", "VAT / Tax ID"), detail.billing?.billing_vat_number],
                  [t("form.address", "Address"), formatAddress(addressFrom(detail.billing, "billing"))],
                ]}
              />
              <FormFieldDetails
                className="mt-3"
                title={t("booking.checkout", "Checkout")}
                rows={[
                  [t("booking.payment_method", "Payment method"), detail.payment_method],
                  [t("mot.discount_code", "Discount code"), detail.discount_code],
                  [t("form.language", "Language"), detail.source_language],
                  [t("booking.terms_accepted", "Booking conditions"), consentText(null, detail.terms_accepted_at, t)],
                  [t("form.privacy_consent", "Privacy policy"), consentText(null, detail.privacy_consent_at, t)],
                  [t("form.newsletter", "Newsletter"), detail.newsletter_opt_in === null || detail.newsletter_opt_in === undefined ? "" : detail.newsletter_opt_in],
                ]}
              />
              {(detail.addon_lines || []).length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1.5">{t("booking.addons", "Add-ons")}</span>
                  {detail.addon_lines.map((a, i) => (
                    <div key={i} style={{ fontSize: "0.82rem", padding: "2px 0" }}>
                      {a.title} × {a.quantity} — {money(a.line_total, detail.currency)}
                    </div>
                  ))}
                </div>
              )}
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
  const { t, language } = useLanguage()
  const { id } = useParams()
  const isNew = !id || id === "new"
  const [tData, setTData] = useState(blankTrip())
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const set = (patch) => setTData((prev) => ({ ...prev, ...patch }))

  // New trip: prefill lead time + cancellation table from Site settings →
  // Booking defaults (90 days / Booking-conditions table when unavailable).
  useEffect(() => {
    if (!isNew) return
    let cancelled = false
    siteSettingsApi.get("booking")
      .then(res => {
        const defaults = bookingDefaultsToMot(res?.value)
        if (!cancelled && defaults) setTData(prev => ({ ...prev, ...defaults }))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [isNew])

  useEffect(() => {
    if (isNew) return
    motApi.get(id)
      .then((data) => {
        const base = blankTrip()
        setTData({
          ...base,
          ...data,
          booking_lead_days: data.booking_lead_days ?? DEFAULT_LEAD_DAYS,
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
  }, [id, isNew, showToast, t, language])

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
    const list = tData.highlights || []
    if (target < 0 || target >= list.length) return
    const copy = [...list]
    const [moved] = copy.splice(index, 1)
    copy.splice(target, 0, moved)
    set({ highlights: copy })
  }

  const toggle = (key, val) => {
    const arr = new Set(tData[key] || [])
    arr.has(val) ? arr.delete(val) : arr.add(val)
    set({ [key]: [...arr] })
  }

  const validate = () => {
    if (!tData.title.trim()) return "Title is required"
    if (!tData.season_months.length) return "Pick at least one season month"
    if (!tData.start_weekdays.length) return "Pick at least one start weekday"
    if (Number(tData.min_pax) > Number(tData.max_pax)) return "Min pax cannot exceed max pax"
    return null
  }

  const tripPayload = () => ({
    title: tData.title, slug: tData.slug || undefined, destination: tData.destination, country: tData.country,
    summary: tData.summary, hero_image: tData.hero_image, gallery: tData.gallery || [],
    currency: tData.currency, status: tData.status,
    min_days: Number(tData.min_days) || 1, starting_price: Number(tData.starting_price) || 0,
    season_months: tData.season_months, start_weekdays: tData.start_weekdays,
    booking_lead_days: tData.booking_lead_days === "" || tData.booking_lead_days == null ? DEFAULT_LEAD_DAYS : Number(tData.booking_lead_days),
    transportation: (tData.transportation || "").trim() || null,
    included: (tData.included || []).filter(Boolean),
    not_included: (tData.not_included || []).filter(Boolean),
    min_pax: Number(tData.min_pax) || 1, max_pax: Number(tData.max_pax) || 1,
    activity_level: tData.activity_level,
    city_nights: (tData.city_nights || []).filter((c) => c.city).map((c) => ({ city: c.city, country: c.country || null, nights: Number(c.nights) || 1 })),
    deposit_per_person: Number(tData.deposit_per_person) || 0,
    pre_night_price_per_person: Number(tData.pre_night_price_per_person) || 0,
    duration_flex_days: Number(tData.duration_flex_days) || 0,
    extra_night_land_price_per_person: Number(tData.extra_night_land_price_per_person) || 0,
    flight_service_fee: Number(tData.flight_service_fee) || 0,
    flight_card_fee_percent: Number(tData.flight_card_fee_percent) || 0,
    co2_min_amount: tData.co2_min_amount === "" || tData.co2_min_amount == null ? 1 : Number(tData.co2_min_amount),
    co2_max_amount: tData.co2_max_amount === "" || tData.co2_max_amount == null ? 10000 : Number(tData.co2_max_amount),
    packages: (tData.packages || []).filter((p) => (p.name || "").trim()).map((p, i) => ({
      id: p.id || `pkg${i}`,
      name: p.name,
      price: Number(p.price) || 0,
      description: p.description || null,
      deposit_amount: p.deposit_amount === "" || p.deposit_amount == null ? null : Number(p.deposit_amount),
      currency: p.currency || tData.currency,
      min_pax: p.min_pax === "" || p.min_pax == null ? null : Number(p.min_pax),
      max_pax: p.max_pax === "" || p.max_pax == null ? null : Number(p.max_pax),
    })),
    hotels: (tData.hotels || []).filter((h) => (h.name || "").trim() && (h.city || "").trim()).map((h, i) => ({
      id: h.id || `hotel${i}`,
      city: h.city,
      name: h.name,
      location: h.location || null,
      price_per_night: Number(h.price_per_night) || 0,
      currency: h.currency || tData.currency,
      rating: h.rating === "" || h.rating == null ? 4.5 : Number(h.rating),
      image_url: h.image_url || null,
      bed_type: h.bed_type || null,
    })),
    booking_conditions: (tData.booking_conditions || []).filter(Boolean),
    cancellation_terms: ((tData.cancellation_terms && tData.cancellation_terms.length > 0) ? tData.cancellation_terms : DEFAULT_CANCELLATION_TERMS).filter(Boolean),
    payment_schedule_template: (tData.payment_schedule_template || []).map((r) => ({
      name: r.name || "Payment", kind: r.kind || "installment", offset_days: Number(r.offset_days) || 0,
      percent: r.percent === "" || r.percent == null ? null : Number(r.percent),
      amount: r.amount === "" || r.amount == null ? null : Number(r.amount),
    })),
    is_mot_enabled: !!tData.is_mot_enabled,
  })

  const saveChildren = async (tripId) => {
    await motApi.putAddons(tripId, (tData.addons || []).map((a, i) => ({
      id: a.id, title: a.title || "Add-on", description: a.description || null, image_url: a.image_url || null,
      price: Number(a.price) || 0, currency: a.currency || tData.currency, pricing_type: a.pricing_type || "PER_PERSON",
      category: a.category || "OTHER", is_default: !!a.is_default, max_quantity: Number(a.max_quantity) || 10,
      sort_order: i, is_active: a.is_active !== false,
    })))
    await motApi.putItinerary(tripId, (tData.itinerary || []).map((d, i) => ({
      id: d.id, day_number: Number(d.day_number) || i + 1, title: d.title || null, body: d.body || null, image_url: d.image_url || null,
    })))
    await motApi.putHighlights(tripId, (tData.highlights || []).map((h, i) => ({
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
      showToast(publish ? t("mot.toast_published", "Published") : t("mot.toast_saved", "Saved"))
      if (publish) {
        navigate("/mot")            // back to the list after publishing
        return
      }
      if (isNew) {
        navigate(`/mot/${saved.id}`, { replace: true })
      } else {
        const fresh = await motApi.get(saved.id)
        setTData({ ...blankTrip(), ...fresh })
      }
    } catch (e) {
      showToast(e.message || t("mot.toast_save_failed", "Save failed"), "error")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div style={{ padding: 40, color: C.subtle }}>{t("mot.loading", "Loading…")}</div>

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 24px 80px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <button style={linkBtn} onClick={() => navigate("/mot")}>{t("mot.all_trips", "← All MOT trips")}</button>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={{ fontSize: "0.78rem", color: C.subtle }}>{tData.status}</span>
          <button style={ghostBtn} disabled={saving} onClick={() => save()}>{t("mot.save_draft", "Save draft")}</button>
          <button style={btn(C.green, saving)} disabled={saving} onClick={() => save({ publish: true })}>{t("mot.save_publish", "Save & publish")}</button>
        </div>
      </div>

      {/* Basics */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_basics", "Basics")}</h3>
        <div style={{ marginBottom: 14 }}>
          <label style={label}>{t("mot.field_title", "Title *")}</label>
          <input style={input} value={tData.title} onChange={(e) => set({ title: e.target.value })} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={label}>{t("mot.field_destination", "Destination")}</label>
            <select
              style={input}
              value={tData.destination}
              onChange={(e) => {
                const d = destinations.find((x) => x.name === e.target.value)
                set({ destination: e.target.value, country: d?.country || tData.country })
              }}
            >
              <option value="">{t("mot.select_destination", "Select a destination…")}</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.name}>{d.name}{d.country ? ` (${d.country})` : ""}</option>
              ))}
              {tData.destination && !destinations.some((d) => d.name === tData.destination) && (
                <option value={tData.destination}>{tData.destination}</option>
              )}
            </select>
          </div>
          <div>
            <label style={label}>{t("mot.field_country", "Country")}</label>
            <input style={input} value={tData.country} onChange={(e) => set({ country: e.target.value })} />
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={label}>{t("mot.field_summary", "Short description")}</label>
          <textarea style={textarea} value={tData.summary} onChange={(e) => set({ summary: e.target.value })} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={label}>{t("mot.field_hero_image", "Hero image")}</label>
          <ImageField value={tData.hero_image} onChange={(url) => set({ hero_image: url })} showToast={showToast} />
        </div>
        <div>
          <label style={label}>{t("mot.field_gallery", "Slideshow gallery")}</label>
          {(tData.gallery || []).map((g, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <img src={g} alt="" style={{ width: 56, height: 40, objectFit: "cover", borderRadius: 4 }} />
              <span style={{ flex: 1, fontSize: "0.78rem", color: C.subtle, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g}</span>
              <button type="button" style={dangerLink} onClick={() => set({ gallery: tData.gallery.filter((_, j) => j !== i) })}>{t("mot.remove", "Remove")}</button>
            </div>
          ))}
          <ImageField value="" onChange={(url) => url && set({ gallery: [...(tData.gallery || []), url] })} showToast={showToast} />
        </div>
      </div>

      {/* Characteristics */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_characteristics", "Trip characteristics")}</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 14 }}>
          <div><label style={label}>Min days</label><input type="number" min={1} style={input} value={tData.min_days} onChange={(e) => set({ min_days: e.target.value })} /></div>
          <div><label style={label}>Starting price /pp</label><input type="number" min={0} style={input} value={tData.starting_price} onChange={(e) => set({ starting_price: e.target.value })} /></div>
          <div><label style={label}>Currency</label><select style={input} value={tData.currency} onChange={(e) => set({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label style={label}>Booking lead days</label><input type="number" min={0} style={input} value={tData.booking_lead_days} onChange={(e) => set({ booking_lead_days: e.target.value })} /></div>
          <div><label style={label}>Min pax</label><input type="number" min={1} style={input} value={tData.min_pax} onChange={(e) => set({ min_pax: e.target.value })} /></div>
          <div><label style={label}>Max pax</label><input type="number" min={1} style={input} value={tData.max_pax} onChange={(e) => set({ max_pax: e.target.value })} /></div>
          <div><label style={label}>Activity level</label><select style={input} value={tData.activity_level} onChange={(e) => set({ activity_level: e.target.value })}>{ACTIVITY.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div><label style={label}>Transportation method</label><input style={input} placeholder="e.g. Private coach, Train, Flight" value={tData.transportation || ""} onChange={(e) => set({ transportation: e.target.value })} /></div>
          <div><label style={label}>Deposit /pp</label><input type="number" min={0} style={input} value={tData.deposit_per_person} onChange={(e) => set({ deposit_per_person: e.target.value })} /></div>
          <div><label style={label}>Extra night /pp</label><input type="number" min={0} style={input} value={tData.pre_night_price_per_person} onChange={(e) => set({ pre_night_price_per_person: e.target.value })} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 14 }}>
          <div><label style={label}>{t("mot.field_duration_flex", "Duration flex (± nights)")}</label><input type="number" min={0} style={input} value={tData.duration_flex_days} onChange={(e) => set({ duration_flex_days: e.target.value })} /></div>
          <div><label style={label}>{t("mot.field_duration_rate", "Extend/reduce €/night /pp")}</label><input type="number" min={0} style={input} value={tData.extra_night_land_price_per_person} onChange={(e) => set({ extra_night_land_price_per_person: e.target.value })} /></div>
          <div><label style={label}>{t("mot.field_flight_service_fee", "Flight processing fee")}</label><input type="number" min={0} style={input} value={tData.flight_service_fee} onChange={(e) => set({ flight_service_fee: e.target.value })} /></div>
          <div><label style={label}>{t("mot.field_flight_card_fee", "Flight card fee %")}</label><input type="number" min={0} step="0.1" style={input} value={tData.flight_card_fee_percent} onChange={(e) => set({ flight_card_fee_percent: e.target.value })} /></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12, marginBottom: 14 }}>
          <div>
            <label style={label}>{t("mot.field_co2_min", "CO₂ voluntary contribution min")} ({tData.currency})</label>
            <input type="number" min={0} step="0.5" style={input} value={tData.co2_min_amount ?? 1} onChange={(e) => set({ co2_min_amount: e.target.value })} />
          </div>
          <div>
            <label style={label}>{t("mot.field_co2_max", "CO₂ voluntary contribution max")} ({tData.currency})</label>
            <input type="number" min={1} step="1" style={input} value={tData.co2_max_amount ?? 10000} onChange={(e) => set({ co2_max_amount: e.target.value })} />
          </div>
        </div>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 14px" }}>
          {t("mot.characteristics_help", '"Duration flex" lets the customer extend or reduce the trip by up to N nights; the rate is the land-price change per night per person. Flight fees apply only when a customer picks a recommended flight to book through us. CO₂ bounds set the voluntary contribution range accepted in the Add-ons step.')}
        </p>
        <label style={label}>{t("mot.field_season_months", "Season months")}</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {MONTHS.map((m) => (
            <button key={m} type="button" style={chip(tData.season_months.includes(m))} onClick={() => toggle("season_months", m)}>
              {t("months." + m.toLowerCase(), m).slice(0, 3)}
            </button>
          ))}
        </div>
        <label style={label}>{t("mot.field_start_weekdays", "Allowed start weekdays")}</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {WEEKDAYS.map((w) => (
            <button key={w} type="button" style={chip(tData.start_weekdays.includes(w))} onClick={() => toggle("start_weekdays", w)}>
              {t("weekdays." + w.toLowerCase(), w).slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      {/* Cities & nights */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_city_nights", "Cities & nights")}</h3>
        {(tData.city_nights || []).map((c, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 80px 40px", gap: 10, marginBottom: 8 }}>
            <input style={input} placeholder="City" value={c.city} onChange={(e) => { const n = [...tData.city_nights]; n[i] = { ...c, city: e.target.value }; set({ city_nights: n }) }} />
            <input style={input} placeholder="Country" value={c.country || ""} onChange={(e) => { const n = [...tData.city_nights]; n[i] = { ...c, country: e.target.value }; set({ city_nights: n }) }} />
            <input type="number" min={1} style={input} value={c.nights} onChange={(e) => { const n = [...tData.city_nights]; n[i] = { ...c, nights: e.target.value }; set({ city_nights: n }) }} />
            <button type="button" style={dangerLink} onClick={() => set({ city_nights: tData.city_nights.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
          </div>
        ))}
        <button type="button" style={linkBtn} onClick={() => set({ city_nights: [...(tData.city_nights || []), { city: "", country: "", nights: 1 }] })}>{t("mot.add_city", "+ Add city")}</button>
      </div>

      {/* Hotels */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_hotels", "Hotels")}</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          {t("mot.hotels_help", "The customer picks one of these on the wizard's Hotels step, per city above. Add as many options as you want for each city.")}
        </p>
        {(tData.hotels || []).map((h, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1.2fr 1.6fr 1.4fr 130px 100px 90px 40px", gap: 10, marginBottom: 8, alignItems: "center" }}>
            <select style={input} value={h.city || ""} onChange={(e) => { const n = [...tData.hotels]; n[i] = { ...h, city: e.target.value }; set({ hotels: n }) }}>
              <option value="">City…</option>
              {(tData.city_nights || []).filter((c) => c.city).map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
            </select>
            <input style={input} placeholder={t("mot.field_hotel_name", "Hotel name")} value={h.name || ""} onChange={(e) => { const n = [...tData.hotels]; n[i] = { ...h, name: e.target.value }; set({ hotels: n }) }} />
            <input style={input} placeholder={t("mot.field_hotel_location", "Location")} value={h.location || ""} onChange={(e) => { const n = [...tData.hotels]; n[i] = { ...h, location: e.target.value }; set({ hotels: n }) }} />
            {/* Bed configuration shown to customers in the wizard */}
            <select style={input} title="Bed type" value={h.bed_type || ""} onChange={(e) => { const n = [...tData.hotels]; n[i] = { ...h, bed_type: e.target.value || null }; set({ hotels: n }) }}>
              <option value="">{t("mot.field_bed_type", "Bed type…")}</option>
              <option value="SINGLE">{t("mot.bed_single", "Single bed")}</option>
              <option value="DOUBLE">{t("mot.bed_double", "Double bed")}</option>
              <option value="TWIN">{t("mot.bed_twin", "Twin beds")}</option>
              <option value="TRIPLE">{t("mot.bed_triple", "Triple")}</option>
            </select>
            <input type="number" min={0} style={input} placeholder={t("mot.field_hotel_price", "Price/night")} value={h.price_per_night ?? ""} onChange={(e) => { const n = [...tData.hotels]; n[i] = { ...h, price_per_night: e.target.value }; set({ hotels: n }) }} />
            <input type="number" min={0} max={10} step={0.1} style={input} placeholder={t("mot.field_hotel_rating", "Rating")} value={h.rating ?? ""} onChange={(e) => { const n = [...tData.hotels]; n[i] = { ...h, rating: e.target.value }; set({ hotels: n }) }} />
            <button type="button" style={dangerLink} onClick={() => set({ hotels: tData.hotels.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
            <div style={{ gridColumn: "1 / -1", marginTop: -2, marginBottom: 6 }}>
              <ImageField value={h.image_url} onChange={(url) => { const n = [...tData.hotels]; n[i] = { ...h, image_url: url || null }; set({ hotels: n }) }} showToast={showToast} />
            </div>
          </div>
        ))}
        <button type="button" style={linkBtn} onClick={() => set({ hotels: [...(tData.hotels || []), { city: tData.city_nights?.[0]?.city || "", name: "", location: "", price_per_night: "", currency: tData.currency, rating: 4.5 }] })}>{t("mot.add_hotel", "+ Add hotel")}</button>
      </div>

      {/* Packages */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_packages", "Packages")}</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          {t("mot.packages_help", "Optional. When set, the customer picks one package on the wizard and its price becomes the per-person land base (instead of 'Starting price /pp').")}
        </p>
        {(tData.packages || []).map((p, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 100px 110px 40px", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder={t("mot.field_package_name", "Package name")} value={p.name || ""} onChange={(e) => { const n = [...tData.packages]; n[i] = { ...p, name: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={0} style={input} placeholder={t("mot.field_package_price", "Price /pp")} value={p.price ?? ""} onChange={(e) => { const n = [...tData.packages]; n[i] = { ...p, price: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={0} style={input} placeholder={t("mot.field_package_deposit", "Deposit /pp")} value={p.deposit_amount ?? ""} onChange={(e) => { const n = [...tData.packages]; n[i] = { ...p, deposit_amount: e.target.value }; set({ packages: n }) }} />
              <button type="button" style={dangerLink} onClick={() => set({ packages: tData.packages.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 90px 90px", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder="Short description" value={p.description || ""} onChange={(e) => { const n = [...tData.packages]; n[i] = { ...p, description: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={1} style={input} placeholder="min pax" value={p.min_pax ?? ""} onChange={(e) => { const n = [...tData.packages]; n[i] = { ...p, min_pax: e.target.value }; set({ packages: n }) }} />
              <input type="number" min={1} style={input} placeholder="max pax" value={p.max_pax ?? ""} onChange={(e) => { const n = [...tData.packages]; n[i] = { ...p, max_pax: e.target.value }; set({ packages: n }) }} />
            </div>
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ packages: [...(tData.packages || []), { id: `pkg${Date.now()}`, name: "", price: 0, description: "", deposit_amount: "", currency: tData.currency, min_pax: "", max_pax: "" }] })}>{t("mot.add_package", "+ Add package")}</button>
      </div>

      {/* Itinerary */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_itinerary", "Day-by-day itinerary")}</h3>
        {(tData.itinerary || []).map((d, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 8 }}>
              <input type="number" min={1} style={{ ...input, width: 80 }} value={d.day_number} onChange={(e) => { const n = [...tData.itinerary]; n[i] = { ...d, day_number: e.target.value }; set({ itinerary: n }) }} />
              <input style={input} placeholder="Title" value={d.title || ""} onChange={(e) => { const n = [...tData.itinerary]; n[i] = { ...d, title: e.target.value }; set({ itinerary: n }) }} />
              <button type="button" style={dangerLink} onClick={() => set({ itinerary: tData.itinerary.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
            </div>
            <textarea style={{ ...textarea, marginBottom: 8 }} placeholder="Paragraph" value={d.body || ""} onChange={(e) => { const n = [...tData.itinerary]; n[i] = { ...d, body: e.target.value }; set({ itinerary: n }) }} />
            <ImageField value={d.image_url} onChange={(url) => { const n = [...tData.itinerary]; n[i] = { ...d, image_url: url }; set({ itinerary: n }) }} showToast={showToast} />
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ itinerary: [...(tData.itinerary || []), { day_number: (tData.itinerary?.length || 0) + 1, title: "", body: "", image_url: "" }] })}>{t("mot.add_day", "+ Add day")}</button>
      </div>

      {/* Highlights */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_highlights", "Highlights")}</h3>
        {(tData.highlights || []).map((h, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <button
                  type="button"
                  title="Move up"
                  disabled={i === 0}
                  onClick={() => moveHighlight(i, -1)}
                  style={{
                    border: `1px solid ${C.border}`,
                    background: i === 0 ? "#F1F5F9" : "#fff",
                    color: i === 0 ? "#CBD5E1" : C.dark,
                    cursor: i === 0 ? "not-allowed" : "pointer",
                    borderRadius: 4,
                    padding: "3px 6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    lineHeight: 1,
                  }}
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  type="button"
                  title="Move down"
                  disabled={i === (tData.highlights || []).length - 1}
                  onClick={() => moveHighlight(i, 1)}
                  style={{
                    border: `1px solid ${C.border}`,
                    background: i === (tData.highlights || []).length - 1 ? "#F1F5F9" : "#fff",
                    color: i === (tData.highlights || []).length - 1 ? "#CBD5E1" : C.dark,
                    cursor: i === (tData.highlights || []).length - 1 ? "not-allowed" : "pointer",
                    borderRadius: 4,
                    padding: "3px 6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    lineHeight: 1,
                  }}
                >
                  <ChevronDown size={13} />
                </button>
              </div>
              <input style={input} placeholder="Title" value={h.title || ""} onChange={(e) => { const n = [...tData.highlights]; n[i] = { ...h, title: e.target.value }; set({ highlights: n }) }} />
              <button type="button" style={dangerLink} onClick={() => set({ highlights: tData.highlights.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
            </div>
            <textarea style={{ ...textarea, marginBottom: 8 }} placeholder="Description" value={h.description || ""} onChange={(e) => { const n = [...tData.highlights]; n[i] = { ...h, description: e.target.value }; set({ highlights: n }) }} />
            <ImageField value={h.image_url} onChange={(url) => { const n = [...tData.highlights]; n[i] = { ...h, image_url: url }; set({ highlights: n }) }} showToast={showToast} />
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ highlights: [...(tData.highlights || []), { title: "", description: "", image_url: "" }] })}>{t("mot.add_highlight", "+ Add highlight")}</button>
      </div>


      {/* What's Included */}
      <div style={card}>
        <h3 style={sectionTitle}>What's Included</h3>
        <p style={{ fontSize: "0.76rem", color: C.subtle, margin: "0 0 12px" }}>
          Items included in the trip price (e.g. hotel accommodation, expert architectural guides, museum entrances).
        </p>
        <ReorderableStringList
          items={tData.included}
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
          items={tData.not_included}
          onChange={(v) => set({ not_included: v })}
          placeholder="e.g. International flights and airport taxes"
          addLabel="+ Add excluded item"
        />
      </div>

      {/* Add-ons */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_addons", "Add-ons")}</h3>
        {(tData.addons || []).map((a, i) => (
          <div key={i} style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, marginTop: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 90px 110px 40px", gap: 10, marginBottom: 8 }}>
              <input style={input} placeholder="Title" value={a.title || ""} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, title: e.target.value }; set({ addons: n }) }} />
              <input type="number" min={0} style={input} placeholder="Price" value={a.price ?? ""} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, price: e.target.value }; set({ addons: n }) }} />
              <select style={input} value={a.pricing_type || "PER_PERSON"} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, pricing_type: e.target.value }; set({ addons: n }) }}>
                {ADDON_UNITS.map((u) => <option key={u} value={u}>{t("mot.unit_" + u.toLowerCase(), u)}</option>)}
              </select>
              <button type="button" style={dangerLink} onClick={() => set({ addons: tData.addons.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 90px", gap: 10, marginBottom: 8 }}>
              <select style={input} value={a.category || "OTHER"} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, category: e.target.value }; set({ addons: n }) }}>
                {ADDON_CATS.map((c) => <option key={c} value={c}>{t("mot.cat_" + c.toLowerCase(), c)}</option>)}
              </select>
              <label style={{ fontSize: "0.78rem", display: "flex", alignItems: "center", gap: 6 }}>
                <input type="checkbox" checked={!!a.is_default} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, is_default: e.target.checked }; set({ addons: n }) }} /> {t("mot.addon_default", "default")}
              </label>
              <input type="number" min={1} style={input} placeholder="max qty" value={a.max_quantity ?? 10} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, max_quantity: e.target.value }; set({ addons: n }) }} />
            </div>
            <textarea style={{ ...textarea, marginBottom: 8 }} placeholder="Description" value={a.description || ""} onChange={(e) => { const n = [...tData.addons]; n[i] = { ...a, description: e.target.value }; set({ addons: n }) }} />
            <ImageField value={a.image_url} onChange={(url) => { const n = [...tData.addons]; n[i] = { ...a, image_url: url }; set({ addons: n }) }} showToast={showToast} />
          </div>
        ))}
        <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={() => set({ addons: [...(tData.addons || []), { title: "", description: "", image_url: "", price: 0, currency: tData.currency, pricing_type: "PER_PERSON", category: "OTHER", is_default: false, max_quantity: 10, is_active: true }] })}>{t("mot.add_addon", "+ Add add-on")}</button>
      </div>

      {/* Conditions & payment terms */}
      <div style={card}>
        <h3 style={sectionTitle}>{t("mot.sec_booking_conditions", "Booking conditions")}</h3>
        <StringList items={tData.booking_conditions} onChange={(v) => set({ booking_conditions: v })} placeholder="e.g. Deposit due at reservation" />
        <h3 style={{ ...sectionTitle, marginTop: 18 }}>{t("mot.sec_cancellation_conditions", "Cancellation conditions")}</h3>
        <StringList items={tData.cancellation_terms} onChange={(v) => set({ cancellation_terms: v })} placeholder="e.g. Deposit is non-refundable" />
        <h3 style={{ ...sectionTitle, marginTop: 18 }}>{t("mot.sec_payment_schedule_template", "Payment schedule template")}</h3>
        <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 0 }}>{t("mot.schedule_template_help", 'A "Deposit" row is always added automatically. Rows below split the remaining balance. "at_reservation" is due immediately; others are due offset days before the start date.')}</p>
        {(tData.payment_schedule_template || []).map((r, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1.4fr 120px 90px 90px 90px 40px", gap: 8, marginBottom: 8 }}>
            <input style={input} placeholder="Name" value={r.name} onChange={(e) => { const n = [...tData.payment_schedule_template]; n[i] = { ...r, name: e.target.value }; set({ payment_schedule_template: n }) }} />
            <select style={input} value={r.kind} onChange={(e) => { const n = [...tData.payment_schedule_template]; n[i] = { ...r, kind: e.target.value }; set({ payment_schedule_template: n }) }}>
              {SCHED_KINDS.map((k) => <option key={k} value={k}>{t("mot.sched_" + k, k)}</option>)}
            </select>
            <input type="number" min={0} style={input} placeholder="days" value={r.offset_days} onChange={(e) => { const n = [...tData.payment_schedule_template]; n[i] = { ...r, offset_days: e.target.value }; set({ payment_schedule_template: n }) }} />
            <input type="number" min={0} style={input} placeholder="%" value={r.percent ?? ""} onChange={(e) => { const n = [...tData.payment_schedule_template]; n[i] = { ...r, percent: e.target.value }; set({ payment_schedule_template: n }) }} />
            <input type="number" min={0} style={input} placeholder="amount" value={r.amount ?? ""} onChange={(e) => { const n = [...tData.payment_schedule_template]; n[i] = { ...r, amount: e.target.value }; set({ payment_schedule_template: n }) }} />
            <button type="button" style={dangerLink} onClick={() => set({ payment_schedule_template: tData.payment_schedule_template.filter((_, j) => j !== i) })} aria-label="Remove"><X size={14} /></button>
          </div>
        ))}
        <button type="button" style={linkBtn} onClick={() => set({ payment_schedule_template: [...(tData.payment_schedule_template || []), { name: "", kind: "installment", offset_days: 0, percent: null, amount: null }] })}>{t("mot.add_row", "+ Add row")}</button>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
        <button style={ghostBtn} disabled={saving} onClick={() => save()}>{t("mot.save_draft", "Save draft")}</button>
        <button style={btn(C.green, saving)} disabled={saving} onClick={() => save({ publish: true })}>{t("mot.save_publish", "Save & publish")}</button>
      </div>
    </div>
  )
}

/* ═══════════════════════════ PAGE SHELL ═══════════════════════════ */
export default function MotPage({ mode }) {
  const [showToast, toastNode] = useToast()
  return (
    <DashboardShell>
      <div style={{ flex: 1, width: "100%", overflowY: "auto", background: C.bg }}>
        {mode === "builder" ? <MotBuilder showToast={showToast} /> : <MotList showToast={showToast} />}
        {toastNode}
      </div>
    </DashboardShell>
  )
}
