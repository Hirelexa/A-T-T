import { useState, useEffect } from "react"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { 
  DollarSign, 
  MapPin, 
  Compass, 
  Calendar, 
  Users, 
  CreditCard, 
  ArrowUpRight,
  Inbox,
  AlertCircle,
  Plus,
  BookOpen,
  FileText,
  UserCheck,
  MessageSquare
} from "lucide-react"
import { analyticsApi, toursApi, tripsApi, paymentsApi, authApi, crmApi, inquiriesApi, itineraryDocsApi, libraryBlocksApi } from "../lib/api"

export default function DashboardPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    total_bookings: 0,
    confirmed_bookings: 0,
    pending_bookings: 0,
    cancelled_bookings: 0,
    completed_bookings: 0,
    scheduled_bookings: 0,
    total_revenue: 0,
    total_revenue_eur: 0,
    total_contacts: 0,
    total_tours: 0,
    total_trips: 0,
    active_trips: 0,
    total_destinations: 0,
    trip_destinations: 0,
    tour_destinations: 0,
    trip_bookings: 0,
    tour_bookings: 0
  })
  const [revenueStats, setRevenueStats] = useState({
    total_eur: 0,
    daily_eur: 0,
    monthly_eur: 0,
    yearly_eur: 0
  })
  const [tours, setTours] = useState([])
  const [trips, setTrips] = useState([])
  const [payments, setPayments] = useState([])
  const [destinations, setDestinations] = useState([])
  const [contacts, setContacts] = useState([])
  const [inquiries, setInquiries] = useState([])
  const [itineraries, setItineraries] = useState([])
  const [library, setLibrary] = useState([])

  const currentUser = authApi.getUser()
  const displayName = currentUser?.full_name?.trim() || currentUser?.email?.split("@")[0] || "Admin"

  useEffect(() => {
    async function loadDashboardData() {
      setLoading(true)
      try {
        const [statsData, revenueData, toursData, tripsData, paymentsData, destData, contactsData, inquiriesData, itDocsData, libBlocksData] = await Promise.all([
          analyticsApi.dashboard().catch(() => ({})),
          analyticsApi.revenue().catch(() => ({})),
          toursApi.list(0, 5).catch(() => []),
          tripsApi.list(0, 5).catch(() => []),
          paymentsApi.list(0, 100).catch(() => []),
          toursApi.listDestinations().catch(() => []),
          crmApi.listContacts().catch(() => []),
          inquiriesApi.list().catch(() => ({ data: [] })),
          itineraryDocsApi.list().catch(() => []),
          libraryBlocksApi.list().catch(() => [])
        ])

        // Merge defaults in case of empty API returns
        setStats({
          total_bookings: statsData?.total_bookings || 0,
          confirmed_bookings: statsData?.confirmed_bookings || 0,
          pending_bookings: statsData?.pending_bookings || 0,
          cancelled_bookings: statsData?.cancelled_bookings || 0,
          completed_bookings: statsData?.completed_bookings || 0,
          scheduled_bookings: statsData?.scheduled_bookings || 0,
          total_revenue: statsData?.total_revenue || 0,
          total_revenue_eur: statsData?.total_revenue_eur || 0,
          total_contacts: statsData?.total_contacts || 0,
          total_tours: statsData?.total_tours || 0,
          total_trips: statsData?.total_trips || 0,
          active_trips: statsData?.active_trips || 0,
          total_destinations: statsData?.total_destinations || 0,
          trip_destinations: statsData?.trip_destinations || 0,
          tour_destinations: statsData?.tour_destinations || 0,
          trip_bookings: statsData?.trip_bookings || 0,
          tour_bookings: statsData?.tour_bookings || 0
        })
        setRevenueStats({
          total_eur: revenueData?.total_eur || 0,
          daily_eur: revenueData?.daily_eur || 0,
          monthly_eur: revenueData?.monthly_eur || 0,
          yearly_eur: revenueData?.yearly_eur || 0
        })

        setTours(Array.isArray(toursData) ? toursData : [])
        setTrips(Array.isArray(tripsData) ? tripsData : [])
        setPayments(Array.isArray(paymentsData) ? paymentsData : [])
        setDestinations(Array.isArray(destData) ? destData : [])
        setContacts(Array.isArray(contactsData) ? contactsData : [])
        setInquiries(Array.isArray(inquiriesData?.data) ? inquiriesData.data : [])
        setItineraries(Array.isArray(itDocsData) ? itDocsData : [])
        setLibrary(Array.isArray(libBlocksData) ? libBlocksData : [])
      } catch (err) {
        console.error("Failed to load dashboard statistics:", err)
      } finally {
        setLoading(false)
      }
    }
    loadDashboardData()
  }, [])

  // Formatting helpers
  const formatCurrency = (val, currency = "EUR") => {
    return new Intl.NumberFormat("en-IE", {
      style: "currency",
      currency: currency || "EUR",
      maximumFractionDigits: 0
    }).format(val || 0)
  }

  // --- SVG Area Trend Chart configuration ---
  // Group payments by month (last 6 months) dynamically from the database
  const getMonthlyRevenue = () => {
    const monthlySums = { Jan: 0, Feb: 0, Mar: 0, Apr: 0, May: 0, Jun: 0, Jul: 0, Aug: 0, Sep: 0, Oct: 0, Nov: 0, Dec: 0 }
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    
    // Get last 6 months in chronological order
    const last6Months = []
    const today = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
      last6Months.push(monthNames[d.getMonth()])
    }

    payments.forEach(p => {
      if (p.status === "completed" && p.amount && p.created_at) {
        const d = new Date(p.created_at)
        const mName = monthNames[d.getMonth()]
        if (monthlySums[mName] !== undefined) {
          monthlySums[mName] += p.amount
        }
      }
    })

    return {
      labels: last6Months,
      values: last6Months.map(m => monthlySums[m])
    }
  }

  const { labels: chartMonths, values: chartValues } = getMonthlyRevenue()
  
  // Calculate dynamic coordinates for SVG Area
  const chartWidth = 500
  const chartHeight = 150
  const paddingX = 40
  const paddingY = 20
  
  const maxVal = Math.max(...chartValues) * 1.1 || 1000
  const points = chartValues.map((val, index) => {
    const x = paddingX + (index * (chartWidth - paddingX * 2)) / (chartValues.length - 1)
    const y = chartHeight - paddingY - (val * (chartHeight - paddingY * 2)) / maxVal
    return { x, y }
  })
  
  const pathD = points.reduce((acc, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`
  }, "")
  
  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
    : ""

  // --- Donut Chart calculation ---
  // Distribution buckets per backend status: Scheduled (confirmed, departure ahead),
  // Completed (confirmed + departed, or explicitly completed), Pending, Cancelled.
  const bookingTotal = stats.scheduled_bookings + stats.completed_bookings + stats.pending_bookings + stats.cancelled_bookings
  const scheduledPct = bookingTotal > 0 ? (stats.scheduled_bookings / bookingTotal) * 100 : 0
  const completedPct = bookingTotal > 0 ? (stats.completed_bookings / bookingTotal) * 100 : 0
  const pendingPct = bookingTotal > 0 ? (stats.pending_bookings / bookingTotal) * 100 : 0
  const cancelledPct = bookingTotal > 0 ? (stats.cancelled_bookings / bookingTotal) * 100 : 0

  const circumference = 2 * Math.PI * 35 // r = 35 -> circ ~ 219.9
  const stroke1 = bookingTotal > 0 ? circumference * (scheduledPct / 100) : 0
  const stroke2 = bookingTotal > 0 ? circumference * (completedPct / 100) : 0
  const stroke3 = bookingTotal > 0 ? circumference * (pendingPct / 100) : 0
  const stroke4 = bookingTotal > 0 ? circumference * (cancelledPct / 100) : 0

  // Only real, dated departures are shown here — items without a known date are excluded
  // rather than displayed with invented placeholder details.
  const upcomingDepartures = [...tours, ...trips]
    .filter(item => item.departure_date || item.start_date)
    .sort((a, b) => new Date(a.departure_date || a.start_date) - new Date(b.departure_date || b.start_date))
    .slice(0, 4)

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 32px", background: "#F9FAFB", fontFamily: "inherit" }}>
        
        {/* Header Block */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: 700, color: "#1F2937" }}>
              {t("dashboard.title", "We Travel Dashboard")}
            </h1>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.88rem", color: "#6B7280" }}>
              {t("dashboard.subtitle", "Real-time analytics and management console.")}
            </p>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: "#F3F4F6" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/create-trip")}
                style={{
                  height: 36, padding: "0 14px", borderRadius: 8,
                  background: "#fff", border: "1px solid #E5E7EB",
                  color: "#374151", fontSize: "0.8rem", fontWeight: 600,
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)", transition: "all 0.15s"
                }}
              >
                <Plus size={14} /> {t("actions.create", "Create")} {t("nav.trips", "Trip")}
              </motion.button>
              
              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: "#F3F4F6" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/create-tour")}
                style={{
                  height: 36, padding: "0 14px", borderRadius: 8,
                  background: "#fff", border: "1px solid #E5E7EB",
                  color: "#374151", fontSize: "0.8rem", fontWeight: 600,
                  cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)", transition: "all 0.15s"
                }}
              >
                <Plus size={14} /> {t("actions.create", "Create")} {t("nav.tours", "Tour")}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02, backgroundColor: "#0C93A3" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/create-destination")}
                style={{
                  height: 36, padding: "0 14px", borderRadius: 8,
                  background: "#0EA5B7", border: "none",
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

        {loading ? (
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
          // KPI Stats Block
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24, marginBottom: 32 }}>
            
            {/* KPI Card 1: Revenue */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s" }}
            >
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("dashboard.revenue", "Total Revenue")}</span>
                <span style={{ fontSize: "1.75rem", fontWeight: 700, color: "#111827", margin: "8px 0" }}>{formatCurrency(revenueStats.total_eur)}</span>
                <span style={{ fontSize: "0.75rem", color: "#4B5563", display: "flex", alignItems: "center", gap: 4, fontWeight: 500 }}>
                  {t("dashboard.today_label", "Today")} {formatCurrency(revenueStats.daily_eur)} · {t("dashboard.month_label", "This month")} {formatCurrency(revenueStats.monthly_eur)}
                </span>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", color: "#10B981" }}>
                <DollarSign size={22} />
              </div>
            </motion.div>

            {/* KPI Card 2: Bookings */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s" }}
            >
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("dashboard.bookings", "Total Bookings")}</span>
                <span style={{ fontSize: "1.75rem", fontWeight: 700, color: "#111827", margin: "8px 0" }}>{stats.total_bookings}</span>
                <span style={{ fontSize: "0.75rem", color: "#4B5563" }}>
                  {stats.trip_bookings} {t("dashboard.trip_bookings_lower", "trip bookings")} · {stats.tour_bookings} {t("dashboard.tour_bookings_lower", "tour bookings")}
                </span>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#3B82F6" }}>
                <Users size={22} />
              </div>
            </motion.div>

            {/* KPI Card 3: Destinations */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s" }}
            >
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("nav.destinations", "Destinations")}</span>
                <span style={{ fontSize: "1.75rem", fontWeight: 700, color: "#111827", margin: "8px 0" }}>{stats.total_destinations}</span>
                <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>
                  {stats.trip_destinations} {t("dashboard.trip_destinations_lower", "trip destinations")} · {stats.tour_destinations} {t("dashboard.tour_destinations_lower", "tour destinations")}
                </span>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: "#FDF2F8", display: "flex", alignItems: "center", justifyContent: "center", color: "#EC4899" }}>
                <MapPin size={22} />
              </div>
            </motion.div>

            {/* KPI Card 4: Scheduled departures */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s" }}
            >
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("dashboard.active_trips", "Active Trips")}</span>
                <span style={{ fontSize: "1.75rem", fontWeight: 700, color: "#111827", margin: "8px 0" }}>{stats.active_trips}</span>
                <span style={{ fontSize: "0.75rem", color: "#6B7280" }}>
                  {t("dashboard.active_trips_desc", "Trips currently marked active")}
                </span>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#8B5CF6" }}>
                <Compass size={22} />
              </div>
            </motion.div>

          </div>
        )}

        {/* Charts & Graphs Row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 32, alignItems: "stretch" }}>
          
          {/* Revenue Area Chart */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.revenue_analytics", "Revenue Analytics")}</h3>
                <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.revenue_desc", "Gross sales trend (historical targets vs actuals)")}</span>
              </div>
              <span style={{ color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, display: "flex", gap: 6, alignItems: "center" }}>
                {t("dashboard.monthly_projection", "Monthly projection")} <ArrowUpRight size={16} />
              </span>
            </div>

            <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: "100%", height: "auto" }}>
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0EA5B7" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#0EA5B7" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Y-axis gridlines */}
                {[0.25, 0.5, 0.75, 1].map((p, idx) => (
                  <line 
                    key={idx}
                    x1={paddingX}
                    y1={chartHeight - paddingY - p * (chartHeight - paddingY * 2)}
                    x2={chartWidth - paddingX}
                    y2={chartHeight - paddingY - p * (chartHeight - paddingY * 2)}
                    stroke="#F3F4F6"
                    strokeWidth={1}
                    strokeDasharray="4,4"
                  />
                ))}

                {/* Area under the line */}
                {areaD && <path d={areaD} fill="url(#areaGradient)" />}

                {/* Smooth trend line */}
                {pathD && (
                  <path 
                    d={pathD} 
                    fill="none" 
                    stroke="#0EA5B7" 
                    strokeWidth={3} 
                    strokeLinecap="round"
                  />
                )}

                {/* Data points */}
                {points.map((p, idx) => (
                  <g key={idx}>
                    <circle 
                      cx={p.x} 
                      cy={p.y} 
                      r={5} 
                      fill="#fff" 
                      stroke="#0EA5B7" 
                      strokeWidth={2} 
                    />
                    <text 
                      x={p.x} 
                      y={chartHeight - 4} 
                      textAnchor="middle" 
                      fill="#9CA3AF" 
                      fontSize="9px"
                      fontFamily="inherit"
                    >
                      {chartMonths[idx]}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Bookings Donut Chart */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column" }}>
            <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.booking_distribution", "Booking Distribution")}</h3>
            <span style={{ fontSize: "0.78rem", color: "#9CA3AF", marginBottom: 24 }}>{t("dashboard.booking_desc", "Breakdown of client tour confirmations")}</span>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 32, flex: 1 }}>
              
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
                    {stats.total_bookings}
                  </span>
                  <span style={{ fontSize: "0.62rem", color: "#9CA3AF", textTransform: "uppercase", fontWeight: 600 }}>{t("dashboard.bookings_label", "Bookings")}</span>
                </div>
              </div>

              {/* Legends */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#10B981" }} />
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#4B5563" }}>{t("dashboard.scheduled_status", "Scheduled")}</span>
                    <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{stats.scheduled_bookings} {t("dashboard.bookings_status_label", "bookings")} ({scheduledPct.toFixed(0)}%)</span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#3B82F6" }} />
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#4B5563" }}>{t("dashboard.completed_status", "Completed")}</span>
                    <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{stats.completed_bookings} {t("dashboard.bookings_status_label", "bookings")} ({completedPct.toFixed(0)}%)</span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#F59E0B" }} />
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#4B5563" }}>{t("dashboard.pending_status", "Pending")}</span>
                    <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{stats.pending_bookings} {t("dashboard.bookings_status_label", "bookings")} ({pendingPct.toFixed(0)}%)</span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#EF4444" }} />
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#4B5563" }}>{t("dashboard.cancelled_status", "Cancelled")}</span>
                    <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{stats.cancelled_bookings} {t("dashboard.bookings_status_label", "bookings")} ({cancelledPct.toFixed(0)}%)</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Detailed departure / transaction reports */}
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 24 }}>
          
          {/* Section: Departures & trips */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.scheduled_departures", "Scheduled Departures")}</h3>
            <p style={{ margin: "0 0 20px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.scheduled_desc", "Active custom tours and published scheduled trips in rotation")}</p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {upcomingDepartures.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", color: "#9CA3AF" }}>
                  <Inbox size={32} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                  <span style={{ fontSize: "0.85rem" }}>{t("dashboard.no_tours", "No scheduled departures found.")}</span>
                </div>
              ) : (
                upcomingDepartures
                  .map((item, idx) => {
                    const title = item.title || item.trip_title || t("dashboard.untitled_departure", "Untitled Departure")
                    const destination = item.destination || item.trip_destination
                    const departureDate = item.departure_date || item.start_date
                    return (
                      <div
                        key={idx}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", border: "1px solid #E5E7EB", borderRadius: 10, background: "#fff" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 8, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
                            {item.cover_image ? (
                              <img src={item.cover_image} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            ) : (
                              <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", background: "#F3F4F6", color: "#9CA3AF" }}>✈</div>
                            )}
                          </div>
                          <div style={{ display: "flex", flexDirection: "column" }}>
                            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>{title}</span>
                            <span style={{ fontSize: "0.75rem", color: "#6B7280", display: "flex", alignItems: "center", gap: 4 }}>
                              {destination ? `📍 ${destination} · ` : ""}{departureDate ? new Date(departureDate).toLocaleDateString() : t("dashboard.date_tbd", "Date TBD")}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <span style={{ fontSize: "0.7rem", fontWeight: 600, background: item.status === "Published" || item.status === "Active" || item.status === "scheduled" ? "#DCFCE7" : "#F3F4F6", color: item.status === "Published" || item.status === "Active" || item.status === "scheduled" ? "#16A34A" : "#4B5563", padding: "4px 8px", borderRadius: 6 }}>
                            {item.status || t("dashboard.draft_status", "Draft")}
                          </span>
                        </div>
                      </div>
                    )
                  })
              )}
            </div>
          </div>

          {/* Section: Payments & transactions */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.recent_transactions", "Recent Transactions")}</h3>
            <p style={{ margin: "0 0 20px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.payments_processed", "Payments processed from travelers")}</p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {payments.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", color: "#9CA3AF" }}>
                  <CreditCard size={32} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                  <span style={{ fontSize: "0.85rem" }}>{t("dashboard.no_recent_payments", "No recent payments recorded.")}</span>
                </div>
              ) : (
                payments.slice(0, 4).map((p, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === payments.slice(0,4).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 12 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", color: "#4B5563", fontSize: "0.85rem", fontWeight: 600 }}>
                        {p.customer_name ? p.customer_name[0].toUpperCase() : "P"}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{p.customer_name || t("dashboard.traveler_client", "Traveler Client")}</span>
                        <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>{p.created_at ? new Date(p.created_at).toLocaleDateString() : t("dashboard.just_now", "Just now")} · {p.method?.toUpperCase() || "STRIPE"}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#10B981" }}>+{formatCurrency(p.amount, p.currency)}</span>
                      <span style={{ fontSize: "0.62rem", color: p.status === "completed" ? "#16A34A" : "#F59E0B", fontWeight: 600, textTransform: "uppercase" }}>{p.status || t("dashboard.pending_status", "Pending")}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        {/* CRM Quick Access Grid (Contacts, Inquiries, Itineraries, Library) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 24, marginTop: 32 }}>
          
          {/* Card 1: Contacts */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.recent_contacts", "Recent Contacts")}</h3>
              <span onClick={() => navigate("/crm/contacts")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#0EA5B7", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
                {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
              </span>
            </div>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.contacts_desc", "Customer profiles and active lead communication channels")}</p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {contacts.length === 0 ? (
                <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_contacts", "No contacts registered.")}</span>
              ) : (
                contacts.slice(0, 3).map((c, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === contacts.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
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

          {/* Card 2: Inquiries */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.recent_inquiries", "Recent Inquiries")}</h3>
              <span onClick={() => navigate("/crm/inquiries")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#0EA5B7", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
                {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
              </span>
            </div>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.inquiries_desc", "Traveler inquiries from web-portal forms")}</p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {inquiries.length === 0 ? (
                <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_inquiries", "No active inquiries.")}</span>
              ) : (
                inquiries.slice(0, 3).map((i, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === inquiries.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#3B82F6", fontSize: "0.75rem", fontWeight: 600 }}>
                        <MessageSquare size={14} />
                      </div>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{i.name}</span>
                        <span style={{ fontSize: "0.7rem", color: "#6B7280" }}>{i.message?.length > 30 ? i.message.slice(0, 30) + "..." : i.message}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: "0.65rem", fontWeight: 600, padding: "2px 6px", borderRadius: 4, background: i.status === "responded" ? "#DCFCE7" : "#FFF7ED", color: i.status === "responded" ? "#16A34A" : "#D97706" }}>
                      {i.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card 3: Itineraries */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.itinerary_documents", "Itinerary Documents")}</h3>
              <span onClick={() => navigate("/crm/itineraries")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#0EA5B7", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
                {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
              </span>
            </div>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.itineraries_desc", "Custom proposal and itinerary document templates")}</p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {itineraries.length === 0 ? (
                <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_itineraries", "No itinerary documents created.")}</span>
              ) : (
                itineraries.slice(0, 3).map((it, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === itineraries.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#8B5CF6", fontSize: "0.75rem", fontWeight: 600 }}>
                        <FileText size={14} />
                      </div>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{it.title || t("dashboard.untitled_itinerary", "Untitled Itinerary")}</span>
                        <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>{t("dashboard.updated", "Updated")} {new Date(it.updated_at || it.created_at).toLocaleDateString()}</span>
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

          {/* Card 4: Library */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.library_content", "Library Content")}</h3>
              <span onClick={() => navigate("/crm/library")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#0EA5B7", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
                {t("dashboard.view_all", "View All")} <ArrowUpRight size={12} />
              </span>
            </div>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.library_desc", "Modular itinerary day and info blocks database")}</p>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {library.length === 0 ? (
                <span style={{ fontSize: "0.8rem", color: "#9CA3AF", fontStyle: "italic" }}>{t("dashboard.no_library", "No library blocks seeded.")}</span>
              ) : (
                library.slice(0, 3).map((l, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === library.slice(0,3).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 8 }}>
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

        </div>

      </div>
    </DashboardShell>
  )
}
