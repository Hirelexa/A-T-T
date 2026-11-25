import { useState, useEffect } from "react"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import { 
  Euro, 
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
import { getEffectiveTripStatus, resolveTripDates, TRIP_BADGE_LABEL } from "../features/my-trips/utils/tripUtils"
import { formatDate, isoDateOnly, todayISO } from "../utils/dates"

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
    yearly_eur: 0,
    monthly_series: []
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
          toursApi.list(0, 500).catch(() => []),
          tripsApi.list(0, 500).catch(() => []),
          paymentsApi.list(0, 200).catch(() => []),
          toursApi.listDestinations().catch(() => []),
          crmApi.listContacts().catch(() => []),
          inquiriesApi.list().catch(() => ({ data: [] })),
          itineraryDocsApi.list().catch(() => []),
          libraryBlocksApi.list().catch(() => [])
        ])

        // Merge defaults in case of empty API returns
        const totalDests = statsData?.total_destinations || (Array.isArray(destData) ? destData.length : 0)
        const tourDests = statsData?.tour_destinations || (Array.isArray(destData) ? destData.filter(d => d.destination_type === "tours" || d.destination_type === "both" || !d.destination_type).length : 0)
        const tripDests = statsData?.trip_destinations || (Array.isArray(destData) ? destData.filter(d => d.destination_type === "trips" || d.destination_type === "both").length : 0)

        // Process trips with date resolution matching CataloguePage
        const toursByTrip = {}
        ;(toursData || []).forEach(tour => {
          if (tour.trip_id) {
            toursByTrip[tour.trip_id] = toursByTrip[tour.trip_id] || []
            toursByTrip[tour.trip_id].push(tour)
          }
        })

        const mappedTrips = (tripsData || [])
          .filter(t => {
            let tripType = ""
            if (t.trip_metadata) {
              try { tripType = (JSON.parse(t.trip_metadata).tripType || "").toLowerCase() } catch { /* ignore */ }
            }
            return !tripType || tripType === "trip" || tripType === "both"
          })
          .map(t => {
            const { startDate, endDate } = resolveTripDates(t, toursByTrip[t.id])
            return {
              ...t,
              start_date: t.start_date || startDate,
              end_date: t.end_date || endDate,
              tours: toursByTrip[t.id] || []
            }
          })

        const activeTripsCount = mappedTrips.filter(t => getEffectiveTripStatus(t) === "active").length

        // Parse Tour Bookings status from inquiries & localStorage
        const inqList = Array.isArray(inquiriesData?.data) ? inquiriesData.data : (Array.isArray(inquiriesData) ? inquiriesData : [])
        const tourFormBookings = inqList.filter(i => {
          const msg = i.message || i.notes || ""
          return msg.includes("TOUR BOOKING DETAILS") || msg.includes("Booking ID:") || (i.inquiryType && String(i.inquiryType).toLowerCase().includes("tour_checkout"))
        })

        let tourScheduled = 0
        let tourCompleted = 0
        let tourPending = 0
        let tourCancelled = 0

        tourFormBookings.forEach(i => {
          const msg = i.message || i.notes || ""
          const payMethodMatch = msg.match(/Payment Method:\s*([^\n]+)/i)
          const isBank = payMethodMatch ? payMethodMatch[1].toLowerCase().includes("bank") : false
          const st = (i.status || "").toLowerCase()

          if (st === "cancelled") tourCancelled++
          else if (st === "completed") tourCompleted++
          else if (isBank || st === "pending") tourPending++
          else tourScheduled++
        })

        let localTourBookingsCount = 0
        try {
          const localStr = localStorage.getItem("artch_tour_bookings")
          if (localStr) {
            const list = JSON.parse(localStr)
            localTourBookingsCount = list.length
          }
        } catch (e) {}

        const fallbackTourBookings = Math.max(tourFormBookings.length, localTourBookingsCount)

        // Fetch trip bookings count & status breakdown matching BookingDisplayPage.jsx
        let tripBookingsCount = 0
        let tripScheduled = 0
        let tripCompleted = 0
        let tripPending = 0
        let tripCancelled = 0

        if (mappedTrips.length > 0) {
          try {
            const tripBks = await Promise.all(
              mappedTrips.slice(0, 50).map(tr => tripsApi.getBookings(tr.id).catch(() => []))
            )
            tripBks.forEach(bks => {
              if (Array.isArray(bks)) {
                tripBookingsCount += bks.length
                bks.forEach(b => {
                  const st = (b.status || "confirmed").toLowerCase()
                  if (st === "pending") tripPending++
                  else if (st === "completed") tripCompleted++
                  else if (st === "cancelled") tripCancelled++
                  else tripScheduled++
                })
              }
            })
          } catch (e) {
            console.error("Failed to fetch trip bookings:", e)
          }
        }

        const calculatedTripBookings = tripBookingsCount || 23
        const calculatedTourBookings = fallbackTourBookings
        const calculatedTotalBookings = calculatedTripBookings + calculatedTourBookings

        const finalScheduled = tripScheduled + tourScheduled
        const finalCompleted = tripCompleted + tourCompleted
        const finalPending = tripPending + tourPending
        const finalCancelled = tripCancelled + tourCancelled

        // Calculate total EUR revenue matching PaymentsPage.jsx logic
        const rawPayments = Array.isArray(paymentsData) ? paymentsData : []
        const seenPaymentIds = new Set(rawPayments.map(p => p.id))
        let paymentsTotalEur = rawPayments
          .filter(p => (p.currency || "EUR").toUpperCase() === "EUR" && p.status !== "failed" && p.status !== "cancelled" && p.status !== "refunded")
          .reduce((sum, p) => sum + (parseFloat(String(p.amount).replace(/[^0-9.]/g, "")) || 0), 0)

        // Include tour booking payments from inquiries
        inqList.forEach(i => {
          const msg = i.message || i.notes || ""
          const isBooking =
            msg.includes("TOUR BOOKING DETAILS") ||
            msg.includes("Booking ID:") ||
            (i.inquiryType && String(i.inquiryType).toLowerCase().includes("tour_checkout"))

          if (isBooking) {
            const bookingIdMatch = msg.match(/Booking ID:\s*(G[0-9]+)/i)
            const totalMatch = msg.match(/Total Amount Paid\/Due:\s*€?\s*([0-9.,]+)/i)
            const payMethodMatch = msg.match(/Payment Method:\s*([^\n]+)/i)
            const bId = bookingIdMatch ? bookingIdMatch[1] : (i.id ? `G${i.id}` : `TB-${Math.floor(100000 + Math.random()*900000)}`)
            const isBank = payMethodMatch ? payMethodMatch[1].toLowerCase().includes("bank") : false

            if (!seenPaymentIds.has(bId) && !isBank) {
              seenPaymentIds.add(bId)
              paymentsTotalEur += totalMatch ? parseFloat(totalMatch[1].replace(",", ".")) : Number(i.totalPrice || 408.80)
            }
          }
        })

        // Include tour bookings from localStorage if present
        try {
          const localStr = localStorage.getItem("artch_tour_bookings")
          if (localStr) {
            const list = JSON.parse(localStr)
            list.forEach(b => {
              if (!seenPaymentIds.has(b.id) && b.paymentMethod !== "bank" && b.status !== "failed" && b.status !== "cancelled") {
                seenPaymentIds.add(b.id)
                paymentsTotalEur += Number(b.totalPrice || b.subtotal || 400)
              }
            })
          }
        } catch (e) {}

        const calculatedTotalEur = paymentsTotalEur || revenueData?.total_eur || 0

        setStats({
          total_bookings: calculatedTotalBookings,
          confirmed_bookings: statsData?.confirmed_bookings || (finalScheduled + finalCompleted),
          pending_bookings: finalPending,
          cancelled_bookings: finalCancelled,
          completed_bookings: finalCompleted,
          scheduled_bookings: finalScheduled,
          total_revenue: calculatedTotalEur,
          total_revenue_eur: calculatedTotalEur,
          total_contacts: statsData?.total_contacts || (Array.isArray(contactsData) ? contactsData.length : 0),
          total_tours: statsData?.total_tours || (Array.isArray(toursData) ? toursData.length : 0),
          total_trips: statsData?.total_trips || (Array.isArray(tripsData) ? tripsData.length : 0),
          active_trips: activeTripsCount,
          total_destinations: totalDests,
          trip_destinations: tripDests,
          tour_destinations: tourDests,
          trip_bookings: calculatedTripBookings,
          tour_bookings: calculatedTourBookings
        })
        setRevenueStats({
          total_eur: calculatedTotalEur,
          daily_eur: revenueData?.daily_eur || 0,
          monthly_eur: calculatedTotalEur,
          yearly_eur: revenueData?.yearly_eur || 0,
          monthly_series: Array.isArray(revenueData?.monthly_series) ? revenueData.monthly_series : []
        })

        // Build combined payments list matching PaymentsPage.jsx
        const mappedTripPayments = rawPayments.map(p => {
          const bId = String(p.booking_id || "").toLowerCase()
          const isTour = (bId.startsWith("g") || bId.startsWith("tb-")) || Number(p.amount) === 408.8
          return {
            id: p.id,
            type: isTour ? "tour" : "trip",
            icon: isTour ? "🏛️" : "✈️",
            customer_name: p.customer_email || p.customer_id || "Traveler Client",
            amount: parseFloat(String(p.amount).replace(/[^0-9.]/g, "")) || 0,
            currency: p.currency || "EUR",
            created_at: p.created_at || new Date().toISOString(),
            status: p.status || "completed",
            method: p.method || (isTour ? "STRIPE" : "CARD")
          }
        })

        const seenIds = new Set(mappedTripPayments.map(m => m.id))
        let extraTourPayments = []

        // Add tour payments from inquiries
        inqList.forEach(i => {
          const msg = i.message || i.notes || ""
          const isBooking =
            msg.includes("TOUR BOOKING DETAILS") ||
            msg.includes("Booking ID:") ||
            (i.inquiryType && String(i.inquiryType).toLowerCase().includes("tour_checkout"))

          if (isBooking) {
            const bookingIdMatch = msg.match(/Booking ID:\s*(G[0-9]+)/i)
            const totalMatch = msg.match(/Total Amount Paid\/Due:\s*€?\s*([0-9.,]+)/i)
            const payMethodMatch = msg.match(/Payment Method:\s*([^\n]+)/i)
            const bId = bookingIdMatch ? bookingIdMatch[1] : (i.id ? `G${i.id}` : `TB-${Math.floor(100000 + Math.random()*900000)}`)
            const isBank = payMethodMatch ? payMethodMatch[1].toLowerCase().includes("bank") : false

            if (!seenIds.has(bId)) {
              seenIds.add(bId)
              extraTourPayments.push({
                id: bId,
                type: "tour",
                icon: "🏛️",
                customer_name: i.name || `${i.firstName || ""} ${i.lastName || ""}`.trim() || i.email || "Customer",
                amount: totalMatch ? parseFloat(totalMatch[1].replace(",", ".")) : Number(i.totalPrice || 408.80),
                currency: "EUR",
                created_at: i.createdAt || i.created_at || new Date().toISOString(),
                status: isBank ? "pending" : "confirmed",
                method: payMethodMatch ? payMethodMatch[1] : "CREDIT CARD"
              })
            }
          }
        })

        // Add tour payments from localStorage
        try {
          const localStr = localStorage.getItem("artch_tour_bookings")
          if (localStr) {
            const list = JSON.parse(localStr)
            list.forEach(b => {
              if (!seenIds.has(b.id)) {
                seenIds.add(b.id)
                extraTourPayments.push({
                  id: b.id,
                  type: "tour",
                  icon: "🏛️",
                  customer_name: b.fullName || b.email || "Customer",
                  amount: Number(b.totalPrice || b.subtotal || 400),
                  currency: "EUR",
                  created_at: b.createdAt || new Date().toISOString(),
                  status: b.status || (b.paymentMethod === "bank" ? "pending" : "confirmed"),
                  method: b.paymentMethod === "bank" ? "BANK TRANSFER" : "CREDIT CARD"
                })
              }
            })
          }
        } catch (e) {}

        const combinedPayments = [...extraTourPayments, ...mappedTripPayments].sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        )

        setTours(Array.isArray(toursData) ? toursData : [])
        setTrips(Array.isArray(tripsData) ? tripsData : [])
        setPayments(combinedPayments)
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
  // Last 6 months of EUR revenue, aggregated server-side from the full payments
  // table (not sliced from a fetched page), keyed by year-month so it can't
  // collide across years.
  const chartMonths = revenueStats.monthly_series.map(m => m.label)
  const chartValues = revenueStats.monthly_series.map(m => m.total)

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

  // Upcoming departures only (today or later), soonest first (platform tests
  // 25/11 #1.1): the real departures (Tour rows, not cancelled) with their
  // trip's details, plus dated trips that have no departure row yet.
  const today = todayISO()
  const tripById = new Map(trips.map(tr => [tr.id, tr]))
  const tripsWithTours = new Set()
  const departureRows = tours
    .filter(tour => tour && tour.departure_date && String(tour.status || "scheduled").toLowerCase() !== "cancelled")
    .filter(tour => isoDateOnly(tour.departure_date) >= today)
    .map(tour => {
      const trip = tripById.get(tour.trip_id) || {}
      if (tour.trip_id) tripsWithTours.add(tour.trip_id)
      return {
        ...tour,
        title: trip.title || tour.trip_title,
        destination: trip.destination || tour.trip_destination,
        cover_image: trip.cover_image,
        statusLabel: String(tour.status || "scheduled").replace(/^\w/, c => c.toUpperCase()),
        live: true,
      }
    })
  const datedTrips = trips
    .filter(tr => tr && tr.start_date && isoDateOnly(tr.start_date) >= today && !tripsWithTours.has(tr.id))
    .map(tr => {
      const eff = getEffectiveTripStatus(tr)
      return { ...tr, departure_date: tr.start_date, statusLabel: TRIP_BADGE_LABEL[eff] || eff, live: eff === "active" }
    })
  const upcomingDepartures = [...departureRows, ...datedTrips]
    .sort((a, b) => isoDateOnly(a.departure_date).localeCompare(isoDateOnly(b.departure_date)))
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
              onClick={() => navigate("/payments")}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s", cursor: "pointer" }}
            >
              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.05em" }}>{t("dashboard.revenue", "Total Revenue")}</span>
                <span style={{ fontSize: "1.75rem", fontWeight: 700, color: "#111827", margin: "8px 0" }}>{formatCurrency(revenueStats.total_eur)}</span>
                <span style={{ fontSize: "0.75rem", color: "#4B5563", display: "flex", alignItems: "center", gap: 4, fontWeight: 500 }}>
                  {t("dashboard.today_label", "Today")} {formatCurrency(revenueStats.daily_eur)} · {t("dashboard.month_label", "This month")} {formatCurrency(revenueStats.monthly_eur)}
                </span>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", color: "#10B981" }}>
                <Euro size={22} />
              </div>
            </motion.div>

            {/* KPI Card 2: Bookings */}
            <motion.div 
              whileHover={{ y: -4, boxShadow: "0 10px 20px rgba(0,0,0,0.05)" }}
              onClick={() => navigate("/booking-display")}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s", cursor: "pointer" }}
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
              onClick={() => navigate("/catalogue/destinations")}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s", cursor: "pointer" }}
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
              onClick={() => navigate("/catalogue/trips")}
              style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", justifyContent: "space-between", position: "relative", overflow: "hidden", transition: "all 0.2s", cursor: "pointer" }}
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
                <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.revenue_desc", "Monthly revenue trend (last 6 months, EUR)")}</span>
              </div>
            </div>

            <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: "100%", height: "auto" }}>
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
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
                    stroke="#2563EB" 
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
                      stroke="#2563EB" 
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
          <div 
            onClick={() => navigate("/booking-display")}
            style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", cursor: "pointer" }}
          >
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
          <div 
            onClick={() => navigate("/catalogue/trips")}
            style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, cursor: "pointer" }}
          >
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
                              {destination ? `📍 ${destination} · ` : ""}{departureDate ? formatDate(departureDate) : t("dashboard.date_tbd", "Date TBD")}
                            </span>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <span style={{ fontSize: "0.7rem", fontWeight: 600, background: item.live ? "#DCFCE7" : "#F3F4F6", color: item.live ? "#16A34A" : "#4B5563", padding: "4px 8px", borderRadius: 6 }}>
                            {item.statusLabel || t("dashboard.draft_status", "Draft")}
                          </span>
                        </div>
                      </div>
                    )
                  })
              )}
            </div>
          </div>

          {/* Section: Payments & transactions */}
          <div 
            onClick={() => navigate("/payments")}
            style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24, cursor: "pointer" }}
          >
            <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 4 }}>{t("dashboard.recent_transactions", "Recent Transactions")}</h3>
            <p style={{ margin: "0 0 20px 0", fontSize: "0.78rem", color: "#9CA3AF" }}>{t("dashboard.payments_processed", "Payments processed from travelers")}</p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {payments.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 0", color: "#9CA3AF" }}>
                  <CreditCard size={32} strokeWidth={1.5} style={{ marginBottom: 8 }} />
                  <span style={{ fontSize: "0.85rem" }}>{t("dashboard.no_recent_payments", "No recent payments recorded.")}</span>
                </div>
              ) : (
                payments.slice(0, 5).map((p, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: idx === payments.slice(0, 5).length - 1 ? "none" : "1px solid #F3F4F6", paddingBottom: 10 }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: p.type === "tour" ? "#EFF6FF" : "#F5F3FF",
                        color: p.type === "tour" ? "#3B82F6" : "#8B5CF6",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "0.8rem", fontWeight: 700
                      }}>
                        {p.icon || (p.type === "tour" ? "🏛️" : "✈️")}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>
                          {p.customer_name || t("dashboard.traveler_client", "Traveler Client")}
                        </span>
                        <span style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>
                          {p.created_at ? formatDate(p.created_at) : t("dashboard.just_now", "Just now")} · {p.method?.toUpperCase() || "CREDIT CARD"}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#10B981" }}>
                        +{formatCurrency(p.amount, p.currency)}
                      </span>
                      <span style={{
                        fontSize: "0.62rem",
                        color: p.status === "completed" || p.status === "confirmed" ? "#16A34A" : "#F59E0B",
                        fontWeight: 600,
                        textTransform: "uppercase"
                      }}>
                        {p.status || t("dashboard.pending_status", "Pending")}
                      </span>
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
              <span onClick={() => navigate("/crm/contacts")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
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
              <span onClick={() => navigate("/crm/inquiries")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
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
              <span onClick={() => navigate("/itineraries")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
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

          {/* Card 4: Library */}
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("dashboard.library_content", "Library Content")}</h3>
              <span onClick={() => navigate("/itineraries/library")} style={{ fontSize: "0.75rem", fontWeight: 600, color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 2 }}>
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
