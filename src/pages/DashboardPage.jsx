import { useState, useEffect, useCallback, useRef } from "react"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import {
  Wallet,
  MapPin,
  Compass,
  Users,
  CreditCard,
  ArrowUpRight,
  Inbox,
  AlertCircle,
  Plus,
  BookOpen,
  FileText,
  UserCheck,
  MessageSquare,
  SlidersHorizontal,
  ChevronUp,
  ChevronDown,
  X,
  RotateCcw,
  RefreshCw,
  Plane,
  Landmark
} from "lucide-react"
import { analyticsApi, authApi, inquiriesApi, itineraryDocsApi, libraryBlocksApi, usersApi } from "../lib/api"
import { brevoContactsApi } from "../lib/brevoApi"
import { TRIP_BADGE_LABEL } from "../features/my-trips/utils/tripUtils"
import { formatDate } from "../utils/dates"

// ── Customisable dashboard (client feedback 26/11) ─────────────────────────
// Every widget is visible by default. Each user can hide/show and reorder
// them; the layout is stored per user under the "dashboard" preferences key
// as { hidden: [...ids], order: [...ids] }.
const KPI_WIDGETS = [
  { id: "kpi_revenue",       labelKey: "dashboard.revenue",       label: "Total Revenue" },
  { id: "kpi_bookings",      labelKey: "dashboard.bookings",      label: "Total Bookings" },
  { id: "kpi_destinations",  labelKey: "nav.destinations",        label: "Destinations" },
  { id: "kpi_active_trips",  labelKey: "dashboard.active_trips",  label: "Active Trips" },
]
const PANEL_WIDGETS = [
  { id: "booking_distribution", labelKey: "dashboard.booking_distribution", label: "Booking Distribution" },
  { id: "scheduled_departures", labelKey: "dashboard.scheduled_departures", label: "Scheduled Departures" },
  { id: "recent_transactions",  labelKey: "dashboard.recent_transactions",  label: "Recent Transactions" },
  { id: "recent_contacts",      labelKey: "dashboard.recent_contacts",      label: "Recent Contacts" },
  { id: "recent_inquiries",     labelKey: "dashboard.recent_inquiries",     label: "Recent Inquiries" },
  { id: "itinerary_documents",  labelKey: "dashboard.itinerary_documents",  label: "Itinerary Documents" },
  { id: "library_content",      labelKey: "dashboard.library_content",      label: "Library Content" },
]
const KPI_IDS = KPI_WIDGETS.map(w => w.id)
const PANEL_IDS = PANEL_WIDGETS.map(w => w.id)
const ALL_WIDGET_IDS = [...KPI_IDS, ...PANEL_IDS]
const DEFAULT_LAYOUT = { hidden: [], order: ALL_WIDGET_IDS }

// Stored layout → a complete, valid layout. Unknown ids are dropped and
// widgets added later are appended, so an old saved layout never hides them.
function normalizeLayout(raw) {
  if (!raw || typeof raw !== "object") return DEFAULT_LAYOUT
  const hiddenRaw = Array.isArray(raw.hidden) ? raw.hidden : (Array.isArray(raw.hiddenWidgets) ? raw.hiddenWidgets : [])
  const orderRaw = Array.isArray(raw.order) ? raw.order : []
  return {
    hidden: hiddenRaw.filter(id => ALL_WIDGET_IDS.includes(id)),
    order: [...new Set([...orderRaw.filter(id => ALL_WIDGET_IDS.includes(id)), ...ALL_WIDGET_IDS])],
  }
}

const PAID_LIKE = new Set(["completed", "paid", "partial", "confirmed"])

export default function DashboardPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState(null)
  const [contacts, setContacts] = useState([])
  const [inquiries, setInquiries] = useState([])
  const [itineraries, setItineraries] = useState([])
  const [library, setLibrary] = useState([])
  const [listErrors, setListErrors] = useState({})

  const [layout, setLayout] = useState(DEFAULT_LAYOUT)
  const [prefsReady, setPrefsReady] = useState(false)
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [saveState, setSaveState] = useState(null) // null | "saving" | "saved" | "error"
  const saveQueue = useRef(Promise.resolve())

  const currentUser = authApi.getUser()
  const displayName = currentUser?.full_name?.trim() || currentUser?.email?.split("@")[0] || "Admin"

  const loadDashboardData = useCallback(async () => {
    setLoading(true)
    setStatsError(null)
    const settle = (promise) => promise.then(value => ({ ok: true, value }), error => ({ ok: false, error }))
    const [statsRes, contactsRes, inquiriesRes, itDocsRes, libBlocksRes] = await Promise.all([
      settle(analyticsApi.dashboard()),
      // Database -> Contacts (newest first), the same contacts the "View all" link opens.
      settle(brevoContactsApi.list({ limit: 3 }).then(res => res?.items)),
      settle(inquiriesApi.list()),
      settle(itineraryDocsApi.list()),
      settle(libraryBlocksApi.list()),
    ])

    if (statsRes.ok && statsRes.value && typeof statsRes.value === "object") {
      setStats(statsRes.value)
    } else {
      // Never show zeros for figures that failed to load (audit BUG-19).
      console.error("Failed to load dashboard statistics:", statsRes.error)
      setStats(null)
      setStatsError(statsRes.error?.message || t("dashboard.load_error_generic", "The server did not return the dashboard figures."))
    }

    const inquiriesData = inquiriesRes.ok ? inquiriesRes.value : null
    setContacts(contactsRes.ok && Array.isArray(contactsRes.value) ? contactsRes.value : [])
    setInquiries(Array.isArray(inquiriesData?.data) ? inquiriesData.data : (Array.isArray(inquiriesData) ? inquiriesData : []))
    setItineraries(itDocsRes.ok && Array.isArray(itDocsRes.value) ? itDocsRes.value : [])
    setLibrary(libBlocksRes.ok && Array.isArray(libBlocksRes.value) ? libBlocksRes.value : [])
    setListErrors({
      contacts: !contactsRes.ok,
      inquiries: !inquiriesRes.ok,
      itineraries: !itDocsRes.ok,
      library: !libBlocksRes.ok,
    })
    setLoading(false)
  }, [t])

  useEffect(() => {
    loadDashboardData()
    // Load once on mount; "Retry" calls loadDashboardData again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Per-user layout. If it can't be loaded, the default layout is shown.
  useEffect(() => {
    let cancelled = false
    usersApi.getMyPreferences()
      .then(prefs => { if (!cancelled) setLayout(normalizeLayout(prefs?.dashboard)) })
      .catch(err => { console.error("Failed to load dashboard preferences:", err) })
      .finally(() => { if (!cancelled) setPrefsReady(true) })
    return () => { cancelled = true }
  }, [])

  // Saves run one after another so the last change always wins.
  const persistLayout = (next) => {
    setSaveState("saving")
    const patch = { dashboard: next ? { hidden: next.hidden, order: next.order } : null }
    saveQueue.current = saveQueue.current
      .then(() => usersApi.saveMyPreferences(patch))
      .then(
        () => setSaveState("saved"),
        err => { console.error("Failed to save dashboard preferences:", err); setSaveState("error") }
      )
  }

  const updateLayout = (next) => {
    setLayout(next)
    persistLayout(next)
  }

  const toggleWidget = (id) => {
    const hidden = layout.hidden.includes(id) ? layout.hidden.filter(h => h !== id) : [...layout.hidden, id]
    updateLayout({ ...layout, hidden })
  }

  // Moves a widget up/down among the widgets of its own group (KPIs or panels).
  const moveWidget = (id, direction) => {
    const group = KPI_IDS.includes(id) ? KPI_IDS : PANEL_IDS
    const groupOrder = layout.order.filter(w => group.includes(w))
    const index = groupOrder.indexOf(id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= groupOrder.length) return
    ;[groupOrder[index], groupOrder[target]] = [groupOrder[target], groupOrder[index]]
    const kpis = group === KPI_IDS ? groupOrder : layout.order.filter(w => KPI_IDS.includes(w))
    const panels = group === PANEL_IDS ? groupOrder : layout.order.filter(w => PANEL_IDS.includes(w))
    updateLayout({ ...layout, order: [...kpis, ...panels] })
  }

  const resetLayout = () => {
    setLayout(DEFAULT_LAYOUT)
    persistLayout(null)
  }

  const isVisible = (id) => !layout.hidden.includes(id)
  const visibleKpis = layout.order.filter(id => KPI_IDS.includes(id) && isVisible(id))
  const visiblePanels = layout.order.filter(id => PANEL_IDS.includes(id) && isVisible(id))

  // Formatting helpers. The currency always comes from the data.
  const formatCurrency = (val, currency, digits = 0) => {
    const amount = Number(val) || 0
    if (!currency) return new Intl.NumberFormat("en-IE", { maximumFractionDigits: digits }).format(amount)
    try {
      return new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: String(currency).toUpperCase(),
        maximumFractionDigits: digits
      }).format(amount)
    } catch {
      return `${new Intl.NumberFormat("en-IE", { maximumFractionDigits: digits }).format(amount)} ${currency}`
    }
  }
  const NA = "—"

  // --- Revenue (money received, per currency) ---
  const revenueRows = Array.isArray(stats?.revenue_by_currency) ? stats.revenue_by_currency : []
  const primaryRevenue = revenueRows[0] || null
  const otherRevenue = revenueRows.slice(1)

  // --- Donut Chart calculation ---
  // Distribution buckets per backend status: Scheduled (confirmed, departure ahead),
  // Completed (confirmed + departed, or explicitly completed), Pending, Cancelled.
  const scheduledCount = stats?.scheduled_bookings || 0
  const completedCount = stats?.completed_bookings || 0
  const pendingCount = stats?.pending_bookings || 0
  const cancelledCount = stats?.cancelled_bookings || 0
  const bookingTotal = scheduledCount + completedCount + pendingCount + cancelledCount
  const scheduledPct = bookingTotal > 0 ? (scheduledCount / bookingTotal) * 100 : 0
  const completedPct = bookingTotal > 0 ? (completedCount / bookingTotal) * 100 : 0
  const pendingPct = bookingTotal > 0 ? (pendingCount / bookingTotal) * 100 : 0
  const cancelledPct = bookingTotal > 0 ? (cancelledCount / bookingTotal) * 100 : 0

  const circumference = 2 * Math.PI * 35 // r = 35 -> circ ~ 219.9
  const stroke1 = bookingTotal > 0 ? circumference * (scheduledPct / 100) : 0
  const stroke2 = bookingTotal > 0 ? circumference * (completedPct / 100) : 0
  const stroke3 = bookingTotal > 0 ? circumference * (pendingPct / 100) : 0
  const stroke4 = bookingTotal > 0 ? circumference * (cancelledPct / 100) : 0

  // Upcoming departures (today or later, soonest first) and the latest money
  // received come from GET /analytics/dashboard.
  const upcomingDepartures = Array.isArray(stats?.upcoming_departures) ? stats.upcoming_departures : []
  const recentTransactions = Array.isArray(stats?.recent_transactions) ? stats.recent_transactions : []

  const cardStyle = { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }
  const kpiCardStyle = { ...cardStyle, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s", cursor: "pointer" }
  const kpiLabelStyle = { fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }
  const kpiValueStyle = { fontSize: "1.75rem", fontWeight: 700, color: "#111827", margin: "8px 0" }

  const unavailable = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 0", color: "#9CA3AF", textAlign: "center" }}>
      <AlertCircle size={28} strokeWidth={1.5} style={{ marginBottom: 8 }} />
      <span style={{ fontSize: "0.82rem" }}>{t("dashboard.figures_unavailable", "Not available: the dashboard figures could not be loaded.")}</span>
    </div>
  )
  const listError = (
    <span style={{ fontSize: "0.8rem", color: "#B91C1C", fontStyle: "italic" }}>{t("dashboard.list_load_error", "Could not load this list.")}</span>
  )

  const transactionStatusLabel = (status) => {
    const s = String(status || "").toLowerCase()
    if (s === "refunded") return t("dashboard.refunded_status", "Refunded")
    if (s === "partially_refunded") return t("dashboard.partially_refunded_status", "Partially refunded")
    return t("dashboard.paid_status", "Paid")
  }

  const departureLabel = (item) => {
    if (item.trip_status === "draft") return t("dashboard.draft_status", "Draft")
    if (item.kind === "departure") {
      const s = String(item.status || "scheduled")
      return s.replace(/^\w/, c => c.toUpperCase())
    }
    return TRIP_BADGE_LABEL[item.trip_status] || item.trip_status || t("dashboard.draft_status", "Draft")
  }

  // ── KPI widgets ──
  const kpiRenderers = {
    kpi_revenue: () => (
      <motion.div
        key="kpi_revenue"
        whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
        onClick={() => navigate("/payments")}
        style={kpiCardStyle}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
          <span style={kpiLabelStyle}>{t("dashboard.revenue", "Total Revenue")}</span>
          <span style={kpiValueStyle}>
            {!stats ? NA : primaryRevenue ? formatCurrency(primaryRevenue.total, primaryRevenue.currency) : formatCurrency(0)}
          </span>
          {stats && primaryRevenue && (
            <span style={{ fontSize: "0.75rem", color: "#4B5563", display: "flex", alignItems: "center", gap: 4, fontWeight: 500, flexWrap: "wrap" }}>
              {t("dashboard.today_label", "Today")} {formatCurrency(primaryRevenue.today, primaryRevenue.currency)} · {t("dashboard.month_label", "This month")} {formatCurrency(primaryRevenue.this_month, primaryRevenue.currency)}
            </span>
          )}
          {stats && !primaryRevenue && (
            <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>{t("dashboard.no_revenue", "No payments received yet")}</span>
          )}
          {stats && otherRevenue.length > 0 && (
            <span style={{ fontSize: "0.72rem", color: "#6B7280", marginTop: 4 }}>
              {t("dashboard.other_currencies", "Other currencies")}: {otherRevenue.map(r => formatCurrency(r.total, r.currency)).join(" · ")}
            </span>
          )}
        </div>
        <div style={{ width: 48, height: 48, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", color: "#10B981", flexShrink: 0 }}>
          <Wallet size={22} />
        </div>
      </motion.div>
    ),
    kpi_bookings: () => (
      <motion.div
        key="kpi_bookings"
        whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
        onClick={() => navigate("/booking-display")}
        style={kpiCardStyle}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
          <span style={kpiLabelStyle}>{t("dashboard.bookings", "Total Bookings")}</span>
          <span style={kpiValueStyle}>{stats ? (stats.total_bookings ?? 0) : NA}</span>
          {stats && (
            <span style={{ fontSize: "0.75rem", color: "#4B5563" }}>
              {stats.trip_bookings ?? 0} {t("dashboard.trip_bookings_lower", "trip bookings")} · {stats.tour_bookings ?? 0} {t("dashboard.tour_bookings_lower", "tour bookings")} · {stats.mot_bookings ?? 0} {t("dashboard.mot_bookings_lower", "Make Your Own Trip bookings")}
            </span>
          )}
        </div>
        <div style={{ width: 48, height: 48, borderRadius: 10, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#3B82F6", flexShrink: 0 }}>
          <Users size={22} />
        </div>
      </motion.div>
    ),
    kpi_destinations: () => (
      <motion.div
        key="kpi_destinations"
        whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
        onClick={() => navigate("/catalogue/destinations")}
        style={kpiCardStyle}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
          <span style={kpiLabelStyle}>{t("nav.destinations", "Destinations")}</span>
          <span style={kpiValueStyle}>{stats ? (stats.total_destinations ?? 0) : NA}</span>
          {stats && (
            <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>
              {stats.trip_destinations ?? 0} {t("dashboard.trip_destinations_lower", "trip destinations")} · {stats.tour_destinations ?? 0} {t("dashboard.tour_destinations_lower", "tour destinations")}
            </span>
          )}
        </div>
        <div style={{ width: 48, height: 48, borderRadius: 10, background: "#FDF2F8", display: "flex", alignItems: "center", justifyContent: "center", color: "#EC4899", flexShrink: 0 }}>
          <MapPin size={22} />
        </div>
      </motion.div>
    ),
    kpi_active_trips: () => (
      <motion.div
        key="kpi_active_trips"
        whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
        onClick={() => navigate("/catalogue/trips")}
        style={kpiCardStyle}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
          <span style={kpiLabelStyle}>{t("dashboard.active_trips", "Active Trips")}</span>
          <span style={kpiValueStyle}>{stats ? (stats.active_trips ?? 0) : NA}</span>
          <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>
            {t("dashboard.active_trips_desc", "Trips currently marked active")}
          </span>
        </div>
        <div style={{ width: 48, height: 48, borderRadius: 10, background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#8B5CF6", flexShrink: 0 }}>
          <Compass size={22} />
        </div>
      </motion.div>
    ),
  }

  // ── Panel widgets ──
  const panelRenderers = {
    booking_distribution: () => (
      <div
        key="booking_distribution"
        onClick={() => navigate("/booking-display")}
        style={{ ...cardStyle, display: "flex", flexDirection: "column", cursor: "pointer" }}
      >
        <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.booking_distribution", "Booking Distribution")}</h3>
        <span style={{ fontSize: "0.78rem", color: "#9CA3AF", marginBottom: 24 }}>{t("dashboard.booking_desc", "Breakdown of client tour confirmations")}</span>

        {!stats ? unavailable : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 32, flex: 1, flexWrap: "wrap" }}>

            {/* Donut SVG */}
            <div style={{ position: "relative", width: 120, height: 120 }}>
              <svg viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)", width: "100%", height: "100%" }}>
                {bookingTotal === 0 ? (
                  <circle
                    cx="50" cy="50" r="35"
                    fill="none" stroke="#E5E7EB" strokeWidth="12"
                  />
                ) : (
                  <>
                    {/* Scheduled segment */}
                    <circle
                      cx="50" cy="50" r="35"
                      fill="none" stroke="#10B981" strokeWidth="12"
                      strokeDasharray={`${stroke1} ${circumference - stroke1}`}
                      strokeDashoffset="0"
                    />
                    {/* Completed segment */}
                    <circle
                      cx="50" cy="50" r="35"
                      fill="none" stroke="#3B82F6" strokeWidth="12"
                      strokeDasharray={`${stroke2} ${circumference - stroke2}`}
                      strokeDashoffset={-stroke1}
                    />
                    {/* Pending segment */}
                    <circle
                      cx="50" cy="50" r="35"
                      fill="none" stroke="#F59E0B" strokeWidth="12"
                      strokeDasharray={`${stroke3} ${circumference - stroke3}`}
                      strokeDashoffset={-(stroke1 + stroke2)}
                    />
                    {/* Cancelled segment */}
                    <circle
                      cx="50" cy="50" r="35"
                      fill="none" stroke="#EF4444" strokeWidth="12"
                      strokeDasharray={`${stroke4} ${circumference - stroke4}`}
                      strokeDashoffset={-(stroke1 + stroke2 + stroke3)}
                    />
                  </>
                )}
              </svg>
              {/* Center text */}
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "#111827" }}>
                  {bookingTotal}
                </span>
                <span style={{ fontSize: "0.62rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>{t("dashboard.bookings_label", "Bookings")}</span>
              </div>
            </div>

            {/* Legends */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { color: "#10B981", label: t("dashboard.scheduled_status", "Scheduled"), count: scheduledCount, pct: scheduledPct },
                { color: "#3B82F6", label: t("dashboard.completed_status", "Completed"), count: completedCount, pct: completedPct },
                { color: "#F59E0B", label: t("dashboard.pending_status", "Pending"), count: pendingCount, pct: pendingPct },
                { color: "#EF4444", label: t("dashboard.cancelled_status", "Cancelled"), count: cancelledCount, pct: cancelledPct },
              ].map(row => (
                <div key={row.color} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: row.color }} />
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#4B5563" }}>{row.label}</span>
                    <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{row.count} {t("dashboard.bookings_status_label", "bookings")} ({row.pct.toFixed(0)}%)</span>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
      </div>
    ),

    scheduled_departures: () => (
      <div
        key="scheduled_departures"
        onClick={() => navigate("/catalogue/trips")}
        style={{ ...cardStyle, cursor: "pointer" }}
      >
        <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.scheduled_departures", "Scheduled Departures")}</h3>
        <p style={{ margin: "0 0 20px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.scheduled_desc", "Active custom tours and published scheduled trips in rotation")}</p>

        {!stats ? unavailable : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {upcomingDepartures.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", color: "#9CA3AF" }}>
                <Inbox size={32} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                <span style={{ fontSize: "0.85rem" }}>{t("dashboard.no_tours", "No scheduled departures found.")}</span>
              </div>
            ) : (
              upcomingDepartures.map((item, idx) => {
                const title = item.title || t("dashboard.untitled_departure", "Untitled Departure")
                const live = item.trip_status !== "draft" && (item.kind === "departure" || item.trip_status === "active")
                const hasCapacity = item.capacity !== null && item.capacity !== undefined
                return (
                  <div
                    key={item.tour_id || item.trip_id || idx}
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 16px", border: "1px solid #E5E7EB", borderRadius: 10, background: "#fff" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 8, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
                        {item.cover_image ? (
                          <img src={item.cover_image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#F3F4F6", color: "#9CA3AF" }}><Plane size={20} /></div>
                        )}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                        <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>{title}</span>
                        <span style={{ fontSize: "0.75rem", color: "#6B7280", display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                          {item.destination ? <><MapPin size={12} /> {item.destination} · </> : ""}{item.departure_date ? formatDate(item.departure_date) : t("dashboard.date_tbd", "Date TBD")}
                          {hasCapacity ? ` · ${item.booked ?? 0}/${item.capacity} ${t("dashboard.seats_booked", "booked")}` : ""}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
                      <span style={{ fontSize: "0.7rem", fontWeight: 600, background: live ? "#DCFCE7" : "#F3F4F6", color: live ? "#16A34A" : "#4B5563", padding: "4px 8px", borderRadius: 6 }}>
                        {departureLabel(item)}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    ),

    recent_transactions: () => (
      <div
        key="recent_transactions"
        onClick={() => navigate("/reports/transactions")}
        style={{ ...cardStyle, cursor: "pointer" }}
      >
        <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.recent_transactions", "Recent Transactions")}</h3>
        <p style={{ margin: "0 0 20px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.payments_processed", "Payments processed from travelers")}</p>

        {!stats ? unavailable : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {recentTransactions.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", color: "#9CA3AF" }}>
                <CreditCard size={32} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                <span style={{ fontSize: "0.85rem" }}>{t("dashboard.no_recent_payments", "No recent payments recorded.")}</span>
              </div>
            ) : (
              recentTransactions.map((p, idx) => {
                const isTour = p.product_kind === "tour"
                const isMot = p.product_kind === "mot"
                const status = String(p.status || "").toLowerCase()
                const details = [
                  p.product || (isMot ? t("dashboard.mot_product", "Make Your Own Trip") : null),
                  p.paid_at ? formatDate(p.paid_at) : null,
                  p.method ? String(p.method).toUpperCase() : null,
                ].filter(Boolean).join(" · ")
                return (
                  <div key={p.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, borderBottom: idx === recentTransactions.length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 10 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                        background: isTour ? "#EFF6FF" : "#F5F3FF",
                        color: isTour ? "#3B82F6" : "#8B5CF6",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "0.8rem", fontWeight: 700
                      }}>
                        {isTour ? <Landmark size={16} /> : isMot ? <Compass size={16} /> : <Plane size={16} />}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.customer_name || p.customer_email || NA}
                        </span>
                        <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>
                          {details || NA}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#10B981" }}>
                        +{formatCurrency(p.amount, p.currency, 2)}
                      </span>
                      <span style={{
                        fontSize: "0.62rem",
                        color: PAID_LIKE.has(status) ? "#16A34A" : "#F59E0B",
                        fontWeight: 600,
                        textTransform: "uppercase"
                      }}>
                        {transactionStatusLabel(status)}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>
    ),

    recent_contacts: () => (
      <div key="recent_contacts" style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.recent_contacts", "Recent Contacts")}</h3>
          <span onClick={() => navigate("/brevo/contacts")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
            {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
          </span>
        </div>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.contacts_desc", "Customer profiles and active lead communication channels")}</p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {listErrors.contacts ? listError : contacts.length === 0 ? (
            <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_contacts", "No contacts registered.")}</span>
          ) : (
            contacts.slice(0, 3).map((c, idx) => (
              <div key={c.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === contacts.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#F0FDF4", display: "flex", alignItems: "center", justifyContent: "center", color: "#16A34A", fontSize: "0.75rem", fontWeight: 600 }}>
                    <UserCheck size={14} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{[c.first_name, c.last_name].filter(Boolean).join(" ") || c.email}</span>
                    <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>{c.email}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    ),

    recent_inquiries: () => (
      <div key="recent_inquiries" style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.recent_inquiries", "Recent Inquiries")}</h3>
          <span onClick={() => navigate("/brevo/inquiries")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
            {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
          </span>
        </div>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.inquiries_desc", "Traveler inquiries from web-portal forms")}</p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {listErrors.inquiries ? listError : inquiries.length === 0 ? (
            <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_inquiries", "No active inquiries.")}</span>
          ) : (
            inquiries.slice(0, 3).map((i, idx) => (
              <div key={i.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, borderBottom: idx === inquiries.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#3B82F6", fontSize: "0.75rem", fontWeight: 600, flexShrink: 0 }}>
                    <MessageSquare size={14} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{i.name || i.email}</span>
                    <span style={{ fontSize: "0.7rem", color: "#6B7280" }}>{i.message?.length > 30 ? i.message.slice(0, 30) + "..." : i.message}</span>
                  </div>
                </div>
                <span style={{ fontSize: "0.65rem", fontWeight: 600, padding: "2px 6px", borderRadius: 4, flexShrink: 0, background: i.status === "responded" ? "#DCFCE7" : "#FFF7ED", color: i.status === "responded" ? "#16A34A" : "#D97706" }}>
                  {i.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    ),

    itinerary_documents: () => (
      <div key="itinerary_documents" style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.itinerary_documents", "Itinerary Documents")}</h3>
          <span onClick={() => navigate("/itineraries")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
            {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
          </span>
        </div>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.itineraries_desc", "Custom proposal and itinerary document templates")}</p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {listErrors.itineraries ? listError : itineraries.length === 0 ? (
            <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_itineraries", "No itinerary documents created.")}</span>
          ) : (
            itineraries.slice(0, 3).map((it, idx) => (
              <div key={it.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === itineraries.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#8B5CF6", fontSize: "0.75rem", fontWeight: 600 }}>
                    <FileText size={14} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{it.title || t("dashboard.untitled_itinerary", "Untitled Itinerary")}</span>
                    <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>{t("dashboard.updated", "Updated")} {formatDate(it.updated_at || it.created_at, "—")}</span>
                  </div>
                </div>
                <span style={{ fontSize: "0.65rem", fontWeight: 600, padding: "2px 6px", borderRadius: 4, background: it.status === "Confirmed" ? "#DCFCE7" : "#F3F4F6", color: it.status === "Confirmed" ? "#16A34A" : "#4B5563" }}>
                  {it.status || t("dashboard.draft_status", "Draft")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    ),

    library_content: () => (
      <div key="library_content" style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.library_content", "Library Content")}</h3>
          <span onClick={() => navigate("/itineraries/library")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
            {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
          </span>
        </div>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.library_desc", "Modular itinerary day and info blocks database")}</p>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {listErrors.library ? listError : library.length === 0 ? (
            <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_library", "No library blocks seeded.")}</span>
          ) : (
            library.slice(0, 3).map((l, idx) => (
              <div key={l.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === library.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#FFF7ED", display: "flex", alignItems: "center", justifyContent: "center", color: "#D97706", fontSize: "0.75rem", fontWeight: 600 }}>
                    <BookOpen size={14} />
                  </div>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{l.title}</span>
                    <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>{t("dashboard.type", "Type")}: {l.type || t("dashboard.block_label", "block")}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    ),
  }

  const headerButtonStyle = {
    height: 36, padding: "0 14px", borderRadius: 8,
    background: "#fff", border: "1px solid #E5E7EB",
    color: "#374151", fontSize: "0.8rem", fontWeight: 600,
    cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
    boxShadow: "0 1px 2px rgba(0,0,0,0.05)", transition: "all 0.15s"
  }
  const iconButtonStyle = (disabled) => ({
    width: 24, height: 24, borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff",
    color: disabled ? "#D1D5DB" : "#4B5563", cursor: disabled ? "default" : "pointer",
    display: "flex", alignItems: "center", justifyContent: "center", padding: 0
  })

  const renderCustomizeGroup = (title, widgets, groupIds) => {
    const groupOrder = layout.order.filter(id => groupIds.includes(id))
    return (
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>{title}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {groupOrder.map((id, index) => {
            const widget = widgets.find(w => w.id === id)
            const checked = isVisible(id)
            return (
              <div key={id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: checked ? "#374151" : "#9CA3AF", cursor: "pointer", flex: 1, minWidth: 0 }}>
                  <input type="checkbox" checked={checked} onChange={() => toggleWidget(id)} style={{ cursor: "pointer" }} />
                  <span>{t(widget.labelKey, widget.label)}</span>
                </label>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    aria-label={t("dashboard.move_up", "Move up")}
                    title={t("dashboard.move_up", "Move up")}
                    disabled={index === 0}
                    onClick={() => moveWidget(id, -1)}
                    style={iconButtonStyle(index === 0)}
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={t("dashboard.move_down", "Move down")}
                    title={t("dashboard.move_down", "Move down")}
                    disabled={index === groupOrder.length - 1}
                    onClick={() => moveWidget(id, 1)}
                    style={iconButtonStyle(index === groupOrder.length - 1)}
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const showSkeleton = loading || !prefsReady

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 32px", background: "#F9FAFB", fontFamily: "inherit" }}>

        {/* Header Block */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 32 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: 700, color: "#1F2937" }}>
              {t("dashboard.title", "Artchitectours Dashboard")}
            </h1>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.88rem", color: "#6B7280" }}>
              {t("dashboard.subtitle", "Real-time analytics and management console.")}
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {/* Customize: show/hide and reorder widgets (saved per user) */}
              <div style={{ position: "relative" }}>
                <motion.button
                  whileHover={{ scale: 1.02, backgroundColor: "#F3F4F6" }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCustomizeOpen(open => !open)}
                  aria-expanded={customizeOpen}
                  style={headerButtonStyle}
                >
                  <SlidersHorizontal size={14} /> {t("dashboard.customize", "Customize")}
                </motion.button>

                {customizeOpen && (
                  <>
                    <div onClick={() => setCustomizeOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
                    <div
                      role="dialog"
                      aria-label={t("dashboard.customize_title", "Customize dashboard")}
                      style={{ position: "absolute", top: 44, right: 0, zIndex: 50, width: 320, maxWidth: "calc(100vw - 32px)", maxHeight: "70vh", overflowY: "auto", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, boxShadow: "0 12px 32px rgba(0,0,0,0.12)", padding: 16 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: "0.92rem", fontWeight: 700, color: "#1F2937" }}>{t("dashboard.customize_title", "Customize dashboard")}</span>
                        <button type="button" onClick={() => setCustomizeOpen(false)} aria-label={t("actions.close", "Close")} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280", padding: 2, display: "flex" }}>
                          <X size={16} />
                        </button>
                      </div>
                      <p style={{ margin: "0 0 14px 0", fontSize: "0.75rem", color: "#6B7280" }}>
                        {t("dashboard.customize_hint", "Choose which widgets you see and their order. Saved to your account.")}
                      </p>

                      {renderCustomizeGroup(t("dashboard.key_figures", "Key figures"), KPI_WIDGETS, KPI_IDS)}
                      {renderCustomizeGroup(t("dashboard.panels", "Panels"), PANEL_WIDGETS, PANEL_IDS)}

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, borderTop: "1px solid #F3F4F6", paddingTop: 12 }}>
                        <button
                          type="button"
                          onClick={resetLayout}
                          style={{ ...headerButtonStyle, height: 32, padding: "0 10px", fontSize: "0.75rem", boxShadow: "none" }}
                        >
                          <RotateCcw size={12} /> {t("dashboard.reset_layout", "Reset to default")}
                        </button>
                        <span style={{ fontSize: "0.72rem", color: saveState === "error" ? "#B91C1C" : "#9CA3AF", textAlign: "right" }}>
                          {saveState === "saving" && t("dashboard.layout_saving", "Saving…")}
                          {saveState === "saved" && t("dashboard.layout_saved", "Saved")}
                          {saveState === "error" && t("dashboard.layout_save_error", "Could not save your layout.")}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: "#F3F4F6" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/create-trip")}
                style={headerButtonStyle}
              >
                <Plus size={14} /> {t("actions.create", "Create")} {t("nav.trips", "Trip")}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: "#F3F4F6" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/create-tour")}
                style={headerButtonStyle}
              >
                <Plus size={14} /> {t("actions.create", "Create")} {t("nav.tours", "Tour")}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: "#1D4ED8" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/create-destination")}
                style={{
                  height: 36, padding: "0 14px", borderRadius: 8,
                  background: "#2563EB", border: "none",
                  color: "#fff", fontSize: "0.8rem", fontWeight: 600,
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)", transition: "all 0.15s"
                }}
              >
                <Plus size={14} /> {t("actions.create", "Create")} {t("nav.destinations", "Destination")}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Error banner: the main figures failed to load (never shown as zeros) */}
        {!loading && statsError && (
          <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", borderRadius: 10, padding: "12px 16px", marginBottom: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: "0.85rem" }}>
                <strong>{t("dashboard.load_error", "Could not load the dashboard figures.")}</strong> {statsError}
              </span>
            </div>
            <button
              type="button"
              onClick={loadDashboardData}
              style={{ height: 32, padding: "0 12px", borderRadius: 8, background: "#fff", border: "1px solid #FECACA", color: "#991B1B", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
            >
              <RefreshCw size={13} /> {t("dashboard.retry", "Retry")}
            </button>
          </div>
        )}

        {showSkeleton ? (
          // Premium Skeleton Grid
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24, marginBottom: 32 }}>
            {[1, 2, 3, 4].map(idx => (
              <div key={idx} style={{ height: 120, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ width: 40, height: 10, background: "#E5E7EB", borderRadius: 4 }} />
                <div style={{ width: "60%", height: 24, background: "#E5E7EB", borderRadius: 4 }} />
                <div style={{ width: "40%", height: 8, background: "#E5E7EB", borderRadius: 4 }} />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* KPI Stats Block */}
            {visibleKpis.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24, marginBottom: 32 }}>
                {visibleKpis.map(id => kpiRenderers[id]())}
              </div>
            )}

            {/* Panels: booking distribution, departures, transactions, CRM quick access */}
            {visiblePanels.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 24, alignItems: "stretch" }}>
                {visiblePanels.map(id => panelRenderers[id]())}
              </div>
            )}

            {visibleKpis.length === 0 && visiblePanels.length === 0 && (
              <div style={{ ...cardStyle, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 24px", color: "#9CA3AF", textAlign: "center" }}>
                <SlidersHorizontal size={28} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                <span style={{ fontSize: "0.85rem" }}>{t("dashboard.all_hidden", "All widgets are hidden. Use Customize to show them again.")}</span>
              </div>
            )}
          </>
        )}

      </div>
    </DashboardShell>
  )
}
