import { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { tripsApi, toursApi, paymentsApi, inquiriesApi } from "../lib/api"
import {
  Search,
  Filter,
  Users,
  Briefcase,
  Euro,
  X,
  ArrowLeft,
  Calendar,
  Compass,
  MapPin,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  FileText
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
  yellow: "#F59E0B",
  blue: "#3B82F6",
}

const s = {
  cardFlat: {
    background: "#fff",
    border: `1px solid ${C.border}`,
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
  },
  btnPrimary: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    height: 38,
    padding: "0 16px",
    borderRadius: 8,
    background: C.primary,
    color: "#fff",
    border: "none",
    fontFamily: "inherit",
    fontSize: "0.82rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  btnSecondary: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    height: 38,
    padding: "0 16px",
    borderRadius: 8,
    background: "#fff",
    color: C.mid,
    border: `1px solid ${C.border}`,
    fontFamily: "inherit",
    fontSize: "0.82rem",
    fontWeight: 600,
    cursor: "pointer",
  },
  input: {
    width: "100%",
    height: 40,
    padding: "0 12px",
    border: `1px solid ${C.border}`,
    borderRadius: 8,
    fontSize: "0.85rem",
    fontFamily: "inherit",
    outline: "none",
    boxSizing: "border-box",
    background: "#fff",
  },
  badge: (type) => {
    const map = {
      confirmed: { bg: "#DEF7EC", text: "#03543F", icon: CheckCircle },
      scheduled: { bg: "#DEF7EC", text: "#03543F", icon: CheckCircle },
      completed: { bg: "#DBEAFE", text: "#1E429F", icon: CheckCircle },
      pending: { bg: "#FEF3C7", text: "#92400E", icon: Clock },
      cancelled: { bg: "#FDE8E8", text: "#9B1C1C", icon: XCircle },
      trip: { bg: "#F3F4F6", text: "#374151", icon: Compass },
      tour: { bg: "#E0F2FE", text: "#0369A1", icon: MapPin },
    }
    const c = map[type.toLowerCase()] || map.trip
    return {
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      padding: "3px 10px",
      borderRadius: 12,
      fontSize: "0.72rem",
      fontWeight: 600,
      background: c.bg,
      color: c.text,
      textTransform: "capitalize",
    }
  },
}

function fmtMoney(val) {
  const n = Number(val || 0)
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(n)
}

function fmtDate(d) {
  if (!d) return "—"
  try {
    return new Date(d).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  } catch {
    return "—"
  }
}

function BookingDrawer({ booking, onClose }) {
  if (!booking) return null

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: 14,
          width: 640,
          maxWidth: "94vw",
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 20px 50px rgba(0,0,0,0.15)",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: `1px solid ${C.border}`,
            display: "flex",
            justify: "space-between",
            alignItems: "center",
            position: "sticky",
            top: 0,
            background: "#fff",
            zIndex: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: C.dark }}>
              Booking Details
            </h2>
            <span style={s.badge(booking.type)}>{booking.type.toUpperCase()} BOOKING</span>
          </div>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: C.muted }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Key Overview Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, background: "#F9FAFB", padding: 16, borderRadius: 10, border: `1px solid ${C.border}` }}>
            <div>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>
                Booking ID
              </div>
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: C.dark, marginTop: 2 }}>
                {booking.id}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>
                Status
              </div>
              <div style={{ marginTop: 4 }}>
                <span style={s.badge(booking.status)}>{booking.status}</span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>
                Booking Date
              </div>
              <div style={{ fontSize: "0.85rem", color: C.dark, marginTop: 2 }}>
                {fmtDate(booking.created_at)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase" }}>
                Item / Departure Title
              </div>
              <div style={{ fontSize: "0.85rem", fontWeight: 600, color: C.dark, marginTop: 2 }}>
                {booking.title || booking.destination || "—"}
              </div>
            </div>
          </div>

          {/* Customer Information */}
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
            <h4 style={{ margin: "0 0 12px 0", fontSize: "0.85rem", fontWeight: 700, color: C.dark, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Customer Information
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <span style={{ fontSize: "0.75rem", color: C.muted }}>Full Name:</span>
                <div style={{ fontSize: "0.85rem", fontWeight: 600, color: C.dark }}>
                  {booking.customer_name || "—"}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.75rem", color: C.muted }}>Email Address:</span>
                <div style={{ fontSize: "0.85rem", fontWeight: 600, color: C.dark }}>
                  {booking.customer_email || "—"}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.75rem", color: C.muted }}>Phone:</span>
                <div style={{ fontSize: "0.85rem", color: C.dark }}>
                  {booking.customer_phone || "—"}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.75rem", color: C.muted }}>Group / Travelers:</span>
                <div style={{ fontSize: "0.85rem", color: C.dark }}>
                  {booking.group_size ? `${booking.group_size} travelers` : "1 traveler"}
                </div>
              </div>
            </div>
          </div>

          {/* Financials & Payment Breakdown */}
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
            <h4 style={{ margin: "0 0 12px 0", fontSize: "0.85rem", fontWeight: 700, color: C.dark, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Financials & Payments
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, background: "#F0FDF4", padding: 16, borderRadius: 10, border: "1px solid #DCFCE7" }}>
              <div>
                <span style={{ fontSize: "0.7rem", color: "#166534", fontWeight: 600 }}>Total Price</span>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#14532D" }}>
                  {fmtMoney(booking.total_price)}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.7rem", color: "#166534", fontWeight: 600 }}>Deposit Paid</span>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#15803D" }}>
                  {fmtMoney(booking.deposit_paid)}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "0.7rem", color: "#166534", fontWeight: 600 }}>Balance Due</span>
                <div style={{ fontSize: "1.1rem", fontWeight: 700, color: booking.balance_due > 0 ? C.red : "#166534" }}>
                  {fmtMoney(booking.balance_due)}
                </div>
              </div>
            </div>
          </div>

          {/* Package & Additional Meta */}
          {(booking.package_name || booking.payment_method || booking.billing_address || booking.vat_number || booking.passport_number) && (
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
              <h4 style={{ margin: "0 0 12px 0", fontSize: "0.85rem", fontWeight: 700, color: C.dark, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Package & Billing Info
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {booking.package_name && (
                  <div>
                    <span style={{ fontSize: "0.75rem", color: C.muted }}>Package Type:</span>
                    <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.package_name}</div>
                  </div>
                )}
                {booking.payment_method && (
                  <div>
                    <span style={{ fontSize: "0.75rem", color: C.muted }}>Payment Method:</span>
                    <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.payment_method}</div>
                  </div>
                )}
                {booking.passport_number && (
                  <div>
                    <span style={{ fontSize: "0.75rem", color: C.muted }}>Passport Number:</span>
                    <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.passport_number}</div>
                  </div>
                )}
                {booking.vat_number && (
                  <div>
                    <span style={{ fontSize: "0.75rem", color: C.muted }}>VAT Number:</span>
                    <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.vat_number}</div>
                  </div>
                )}
                {booking.billing_address && (
                  <div style={{ gridColumn: "span 2" }}>
                    <span style={{ fontSize: "0.75rem", color: C.muted }}>Billing Address:</span>
                    <div style={{ fontSize: "0.85rem", color: C.dark }}>{booking.billing_address}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {booking.notes && (
            <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
              <h4 style={{ margin: "0 0 8px 0", fontSize: "0.85rem", fontWeight: 700, color: C.dark, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Notes / Special Instructions
              </h4>
              <div style={{ fontSize: "0.82rem", color: C.mid, background: "#F9FAFB", padding: 12, borderRadius: 8, border: `1px solid ${C.border}`, whiteSpace: "pre-wrap" }}>
                {booking.notes}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function BookingDisplayPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("all") // 'all', 'trip', 'tour'
  const [statusFilter, setStatusFilter] = useState("all") // 'all', 'confirmed', 'completed', 'pending', 'cancelled'
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedBooking, setSelectedBooking] = useState(null)

  const [tripBookings, setTripBookings] = useState([])
  const [tourBookings, setTourBookings] = useState([])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [tripsData, paymentsData, inquiriesData] = await Promise.all([
        tripsApi.list(0, 100).catch(() => []),
        paymentsApi.list(0, 200).catch(() => []),
        inquiriesApi.list().catch(() => ({ data: [] })),
      ])

      const tripList = Array.isArray(tripsData) ? tripsData : []
      const paymentList = Array.isArray(paymentsData) ? paymentsData : []
      const inqList = Array.isArray(inquiriesData?.data) ? inquiriesData.data : (Array.isArray(inquiriesData) ? inquiriesData : [])

      // 1. Fetch Trip Bookings from Trip Summaries
      const tripBookingItems = []
      if (tripList.length > 0) {
        try {
          const summaries = await Promise.all(
            tripList.slice(0, 50).map(tr =>
              tripsApi.getBookings(tr.id).then(bks => ({ trip: tr, bks })).catch(() => null)
            )
          )
          summaries.forEach(item => {
            if (item && Array.isArray(item.bks)) {
              item.bks.forEach(b => {
                tripBookingItems.push({
                  id: b.id,
                  type: "trip",
                  title: item.trip.title || "Custom Trip",
                  destination: item.trip.destination || "Trip Departure",
                  customer_name: b.customer?.full_name || b.customer_name || "Traveler",
                  customer_email: b.customer?.email || b.customer_email || "—",
                  customer_phone: b.customer?.phone || "—",
                  package_name: b.package_name || "Custom Package",
                  total_price: b.total_price || 0,
                  deposit_paid: b.deposit_paid || 0,
                  balance_due: b.balance_due || 0,
                  status: (b.status || "confirmed").toLowerCase(),
                  created_at: b.created_at || new Date().toISOString(),
                  notes: b.notes || "",
                })
              })
            }
          })
        } catch (e) {
          console.error("Failed to fetch trip bookings:", e)
        }
      }

      // 2. Parse Tour Bookings from Inquiries & localStorage
      const tourBookingItems = []
      const seenTourIds = new Set()

      inqList.forEach(i => {
        const msg = i.message || i.notes || ""
        const isBooking =
          msg.includes("TOUR BOOKING DETAILS") ||
          msg.includes("Booking ID:") ||
          (i.inquiryType && String(i.inquiryType).toLowerCase().includes("tour booking")) ||
          i.city

        if (isBooking) {
          const bookingIdMatch = msg.match(/Booking ID:\s*(G[0-9]+)/i)
          const totalMatch = msg.match(/Total Amount Paid\/Due:\s*€?\s*([0-9.,]+)/i)
          const payMethodMatch = msg.match(/Payment Method:\s*([^\n]+)/i)
          const vatMatch = msg.match(/VAT Number:\s*([^\n]+)/i)
          const passportMatch = msg.match(/Passport Number:\s*([^\n]+)/i)

          const totalPrice = totalMatch ? parseFloat(totalMatch[1].replace(",", ".")) : (i.totalPrice || 408.80)
          const isBank = payMethodMatch ? payMethodMatch[1].toLowerCase().includes("bank") : false
          const bId = bookingIdMatch ? bookingIdMatch[1] : (i.id ? `G${i.id}` : `TB-${Math.floor(100000 + Math.random()*900000)}`)

          if (!seenTourIds.has(bId)) {
            seenTourIds.add(bId)
            tourBookingItems.push({
              id: bId,
              type: "tour",
              title: i.city ? `Architecture Tour (${i.city})` : "Architecture Tour",
              destination: i.city || "Tour City",
              customer_name: i.name || `${i.firstName || ""} ${i.lastName || ""}`.trim() || "Traveler Client",
              customer_email: i.email || "—",
              customer_phone: i.phone || "—",
              group_size: i.groupSize || 2,
              package_name: i.package_type || i.duration || "Standard Tour Package",
              total_price: totalPrice,
              deposit_paid: isBank ? 0 : totalPrice,
              balance_due: isBank ? totalPrice : 0,
              status: isBank ? "pending" : (i.status === "completed" ? "completed" : "confirmed"),
              payment_method: payMethodMatch ? payMethodMatch[1] : "Credit Card",
              created_at: i.createdAt || i.created_at || new Date().toISOString(),
              vat_number: vatMatch ? vatMatch[1] : "",
              passport_number: passportMatch ? passportMatch[1] : "",
              notes: msg,
            })
          }
        }
      })

      // Also parse from localStorage (public website bookings http://localhost:5174)
      try {
        const localStr = localStorage.getItem("artch_tour_bookings")
        if (localStr) {
          const list = JSON.parse(localStr)
          list.forEach(b => {
            if (!seenTourIds.has(b.id)) {
              seenTourIds.add(b.id)
              tourBookingItems.push({
                id: b.id,
                type: "tour",
                title: b.tourTitle || (b.tourCity ? `Architecture Tour (${b.tourCity})` : "Architecture Tour"),
                destination: b.tourCity || "Tour City",
                customer_name: b.fullName || "Traveler Client",
                customer_email: b.email || "—",
                customer_phone: b.phone || "—",
                group_size: b.numPeople || 1,
                package_name: b.package || `${b.packageType || "4h"} Tour`,
                total_price: b.totalPrice || b.subtotal || 400,
                deposit_paid: b.depositPaid !== undefined ? b.depositPaid : (b.status === "confirmed" ? b.totalPrice : 0),
                balance_due: b.balanceDue !== undefined ? b.balanceDue : (b.status === "confirmed" ? 0 : b.totalPrice),
                status: b.status || (b.paymentMethod === "bank" ? "pending" : "confirmed"),
                payment_method: b.paymentMethod === "bank" ? "Bank Transfer" : "Credit Card",
                created_at: b.createdAt || new Date().toISOString(),
                vat_number: b.vatNumber || "",
                passport_number: b.passportNumber || "",
                notes: b.comments || "",
              })
            }
          })
        }
      } catch (e) {
        console.error("Local tour bookings error:", e)
      }

      setTripBookings(tripBookingItems)
      setTourBookings(tourBookingItems)
    } catch (err) {
      console.error("Failed to load booking display data:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Combine and filter items
  const allCombined = useMemo(() => {
    return [...tripBookings, ...tourBookings].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    )
  }, [tripBookings, tourBookings])

  const filteredItems = useMemo(() => {
    return allCombined.filter((b) => {
      // 1. Tab filter
      if (activeTab === "trip" && b.type !== "trip") return false
      if (activeTab === "tour" && b.type !== "tour") return false

      // 2. Status filter
      if (statusFilter !== "all") {
        if (statusFilter === "scheduled" && b.status !== "confirmed" && b.status !== "scheduled") return false
        if (statusFilter !== "scheduled" && b.status !== statusFilter) return false
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const nameMatch = b.customer_name && b.customer_name.toLowerCase().includes(q)
        const emailMatch = b.customer_email && b.customer_email.toLowerCase().includes(q)
        const titleMatch = b.title && b.title.toLowerCase().includes(q)
        const idMatch = b.id && b.id.toLowerCase().includes(q)
        return nameMatch || emailMatch || titleMatch || idMatch
      }

      return true
    })
  }, [allCombined, activeTab, statusFilter, searchQuery])

  // Metrics
  const totalCount = allCombined.length
  const tripCount = tripBookings.length
  const tourCount = tourBookings.length
  const totalValue = allCombined.reduce((acc, item) => acc + (item.total_price || 0), 0)

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", padding: "24px 32px", background: C.bg, fontFamily: "inherit" }}>
        
        {/* Navigation & Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <button
              onClick={() => navigate("/dashboard")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "none",
                border: "none",
                color: C.muted,
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
                padding: 0,
                marginBottom: 8,
              }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </button>
            <h1 style={{ margin: 0, fontSize: "1.65rem", fontWeight: 700, color: C.dark }}>
              Bookings Management
            </h1>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: C.muted }}>
              Comprehensive overview of traveler bookings for custom trips and architecture tours.
            </p>
          </div>
        </div>

        {/* Summary KPI Tiles */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginBottom: 28 }}>
          
          <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Total Bookings
              </span>
              <div style={{ fontSize: "1.65rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>
                {totalCount}
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", color: C.blue }}>
              <Briefcase size={20} />
            </div>
          </div>

          <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Trip Bookings
              </span>
              <div style={{ fontSize: "1.65rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>
                {tripCount}
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", color: "#8B5CF6" }}>
              <Compass size={20} />
            </div>
          </div>

          <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Tour Bookings
              </span>
              <div style={{ fontSize: "1.65rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>
                {tourCount}
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: "#E0F2FE", display: "flex", alignItems: "center", justifyContent: "center", color: "#0369A1" }}>
              <MapPin size={20} />
            </div>
          </div>

          <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Total Revenue Value
              </span>
              <div style={{ fontSize: "1.65rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>
                {fmtMoney(totalValue)}
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", color: C.green }}>
              <Euro size={20} />
            </div>
          </div>

        </div>

        {/* Toolbar & Filter Bar */}
        <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 12, padding: "16px 20px", marginBottom: 24, display: "flex", gap: 16, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
          
          {/* Tabs */}
          <div style={{ display: "flex", gap: 6, background: "#F3F4F6", padding: 4, borderRadius: 8 }}>
            <button
              onClick={() => setActiveTab("all")}
              style={{
                padding: "6px 14px",
                border: "none",
                borderRadius: 6,
                background: activeTab === "all" ? "#fff" : "transparent",
                color: activeTab === "all" ? C.dark : C.muted,
                fontWeight: 600,
                fontSize: "0.8rem",
                cursor: "pointer",
                boxShadow: activeTab === "all" ? "0 1px 3px rgba(0,0,0,0.05)" : "none",
              }}
            >
              All ({totalCount})
            </button>
            <button
              onClick={() => setActiveTab("trip")}
              style={{
                padding: "6px 14px",
                border: "none",
                borderRadius: 6,
                background: activeTab === "trip" ? "#fff" : "transparent",
                color: activeTab === "trip" ? C.primary : C.muted,
                fontWeight: 600,
                fontSize: "0.8rem",
                cursor: "pointer",
                boxShadow: activeTab === "trip" ? "0 1px 3px rgba(0,0,0,0.05)" : "none",
              }}
            >
              Trip Bookings ({tripCount})
            </button>
            <button
              onClick={() => setActiveTab("tour")}
              style={{
                padding: "6px 14px",
                border: "none",
                borderRadius: 6,
                background: activeTab === "tour" ? "#fff" : "transparent",
                color: activeTab === "tour" ? "#0369A1" : C.muted,
                fontWeight: 600,
                fontSize: "0.8rem",
                cursor: "pointer",
                boxShadow: activeTab === "tour" ? "0 1px 3px rgba(0,0,0,0.05)" : "none",
              }}
            >
              Tour Bookings ({tourCount})
            </button>
          </div>

          {/* Search & Status Filters */}
          <div style={{ display: "flex", gap: 12, alignItems: "center", flex: "1 1 300px", maxWidth: 500 }}>
            <div style={{ position: "relative", flex: 1 }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex", alignItems: "center" }}>
                <Search size={15} />
              </span>
              <input
                type="text"
                placeholder="Search customer, email, title or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ ...s.input, paddingLeft: 34 }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ ...s.input, width: 140 }}
            >
              <option value="all">All Statuses</option>
              <option value="scheduled">Scheduled / Confirmed</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

        </div>

        {/* Data Table View */}
        <div style={s.cardFlat}>
          <div
            style={{
              display: "flex",
              padding: "14px 20px",
              background: C.bg,
              borderBottom: `1px solid ${C.border}`,
              fontSize: "0.72rem",
              fontWeight: 700,
              color: C.muted,
              letterSpacing: "0.05em",
            }}
          >
            <div style={{ width: 100 }}>TYPE</div>
            <div style={{ flex: 2.2 }}>CUSTOMER</div>
            <div style={{ flex: 2.2 }}>TRIP / TOUR TITLE</div>
            <div style={{ flex: 1.5 }}>PACKAGE</div>
            <div style={{ flex: 1.4 }}>AMOUNT</div>
            <div style={{ width: 120 }}>STATUS</div>
            <div style={{ width: 110 }}>BOOKED ON</div>
            <div style={{ width: 90, textAlign: "right" }}>ACTIONS</div>
          </div>

          {loading ? (
            <div style={{ padding: 48, textAlign: "center", color: C.subtle }}>
              Loading bookings...
            </div>
          ) : filteredItems.length === 0 ? (
            <div style={{ padding: 48, textAlign: "center", color: C.subtle }}>
              No bookings found matching your search or filters.
            </div>
          ) : (
            filteredItems.map((b) => (
              <div
                key={b.id}
                onClick={() => setSelectedBooking(b)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "14px 20px",
                  borderBottom: `1px solid ${C.border}`,
                  fontSize: "0.84rem",
                  cursor: "pointer",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#F9FAFB")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
              >
                <div style={{ width: 100 }}>
                  <span style={s.badge(b.type)}>{b.type.toUpperCase()}</span>
                </div>

                <div style={{ flex: 2.2 }}>
                  <div style={{ fontWeight: 600, color: C.dark }}>{b.customer_name}</div>
                  <div style={{ color: C.muted, fontSize: "0.74rem" }}>{b.customer_email}</div>
                </div>

                <div style={{ flex: 2.2, paddingRight: 10 }}>
                  <div style={{ fontWeight: 600, color: C.dark, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {b.title}
                  </div>
                  <div style={{ color: C.muted, fontSize: "0.74rem" }}>📍 {b.destination}</div>
                </div>

                <div style={{ flex: 1.5, color: C.mid }}>
                  {b.package_name || "—"}
                </div>

                <div style={{ flex: 1.4 }}>
                  <div style={{ fontWeight: 700, color: C.dark }}>{fmtMoney(b.total_price)}</div>
                  {b.balance_due > 0 && (
                    <div style={{ fontSize: "0.7rem", color: C.red }}>Due: {fmtMoney(b.balance_due)}</div>
                  )}
                </div>

                <div style={{ width: 120 }}>
                  <span style={s.badge(b.status)}>{b.status}</span>
                </div>

                <div style={{ width: 110, color: C.muted, fontSize: "0.8rem" }}>
                  {fmtDate(b.created_at)}
                </div>

                <div style={{ width: 90, textAlign: "right" }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedBooking(b)
                    }}
                    style={{
                      background: "none",
                      border: `1px solid ${C.border}`,
                      borderRadius: 6,
                      padding: "4px 10px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: C.primary,
                      cursor: "pointer",
                    }}
                  >
                    Details
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>

      <BookingDrawer
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
      />
    </DashboardShell>
  )
}
