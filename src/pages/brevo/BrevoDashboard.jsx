import { useEffect, useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../../i18n"
import { brevoDashboardApi } from "../../lib/brevoApi"
import { tripsApi, toursApi, bookingsApi } from "../../lib/api"
import { trips as defaultTrips } from "../../data/trips"
import {
  Users,
  Inbox,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Mail,
  UserPlus,
  Compass,
  MapPin,
  UserCheck,
  Layers,
  ExternalLink
} from "lucide-react"

// Simple helper to turn UUID/string IDs into clean 8-digit numeric display IDs
const getShortNumericId = (id) => {
  if (!id) return "12345678"
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs((hash % 90000000) + 10000000).toString()
}

export default function BrevoDashboard() {
  const navigate = useNavigate()
  const { t, language } = useLanguage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Live aggregated data states for Brevo workspace
  const [tripsData, setTripsData] = useState([])
  const [toursData, setToursData] = useState([])
  const [bookingsData, setBookingsData] = useState([])

  // Calendar Date Navigation
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState(new Date())

  const activeDay = new Date().getDate()
  const activeMonth = new Date().getMonth()
  const activeYear = new Date().getFullYear()

  useEffect(() => {
    let cancelled = false
    brevoDashboardApi.get()
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setError(e.message || "Failed to load dashboard") })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Fetch Trips, Tours, and Bookings for Brevo Workspace
  useEffect(() => {
    let cancelled = false

    tripsApi.list(0, 500)
      .then(res => {
        if (cancelled) return
        const list = Array.isArray(res) ? res : (res?.data || res?.items || [])
        setTripsData(list)
      })
      .catch(() => {})

    toursApi.list(0, 500)
      .then(res => {
        if (cancelled) return
        const list = Array.isArray(res) ? res : (res?.data || res?.items || [])
        setToursData(list)
      })
      .catch(() => {})

    bookingsApi.list(0, 500)
      .then(res => {
        if (cancelled) return
        const list = Array.isArray(res) ? res : (res?.data || res?.items || [])
        setBookingsData(list)
      })
      .catch(() => {})

    return () => { cancelled = true }
  }, [])

  const getCampaignsForDate = useCallback((day, month, year) => {
    if (!data?.recent_campaigns) return []
    return data.recent_campaigns.filter(c => {
      const dateStr = c.sent_at || c.scheduled_at || c.created_at
      if (!dateStr) return false
      const d = new Date(dateStr)
      return d.getDate() === day && d.getMonth() === month && d.getFullYear() === year
    })
  }, [data])

  const getDaysInMonth = (date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDayIndex = new Date(year, month, 1).getDay()
    const totalDays = new Date(year, month + 1, 0).getDate()
    const startOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1
    return { startOffset, totalDays }
  }

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }
  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const handleDayClick = (day) => {
    if (day) {
      setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))
    }
  }

  if (loading) return <div className="p-6 text-sm font-semibold text-gray-500">{t("brevo.loading_dashboard", "Loading dashboard...")}</div>
  if (error) return <div className="p-6 text-sm font-bold text-red-600">{t("common.error", "Error")}: {error}</div>

  const { startOffset, totalDays } = getDaysInMonth(currentDate)
  const daysArray = []
  for (let i = 0; i < startOffset; i++) daysArray.push(null)
  for (let i = 1; i <= totalDays; i++) daysArray.push(i)

  const monthName = currentDate.toLocaleString(language || "en", { month: "long", year: "numeric" })

  // Planned campaigns for selected date
  const selectedCampaigns = getCampaignsForDate(
    selectedDate.getDate(),
    selectedDate.getMonth(),
    selectedDate.getFullYear()
  )

  const isSelectedToday = selectedDate.getDate() === new Date().getDate() &&
                          selectedDate.getMonth() === new Date().getMonth() &&
                          selectedDate.getFullYear() === new Date().getFullYear()

  const plannedHeader = isSelectedToday
    ? t("brevo.planned_for_today", "Planned for today")
    : `${t("brevo.planned_for_today", "Planned for")} ${selectedDate.toLocaleDateString(language || "en", { month: "short", day: "numeric", year: "numeric" })}`

  // Effective Trips list (API or fallback)
  const effectiveTrips = tripsData.length > 0 ? tripsData : defaultTrips.map(t => ({
    id: t.id,
    title: t.title,
    subtitle: t.subtitle,
    dates: t.dates,
    price: `€${t.price}`,
    city: t.title.split(" · ")[0] || "Destination",
    status: "active"
  }))

  // Effective Tours DB list (API or fallback)
  const effectiveTours = toursData.length > 0 ? toursData : [
    { id: "t-1", title: "Contemporary Architecture Workshop", city: "Amsterdam", category: "workshops", duration: "4 Days", price: "€1.890", status: "Active" },
    { id: "t-2", title: "Urban Regeneration & Port Architecture", city: "Rotterdam", category: "tour-packages", duration: "4 Days", price: "€2.150", status: "Active" },
    { id: "t-3", title: "Bauhaus & Deconstructivist Masters", city: "Berlin", category: "talks", duration: "3 Days", price: "€1.750", status: "Active" },
    { id: "t-4", title: "Modernist Waterfront & Floating Pavilion", city: "Barcelona", category: "tailor-made", duration: "5 Days", price: "€2.400", status: "Active" },
  ]

  // Effective Participants list (API or fallback)
  const effectiveParticipants = bookingsData.length > 0 
    ? bookingsData.map(b => ({
        id: b.id,
        name: b.contact_name || b.customer_name || (b.first_name ? `${b.first_name} ${b.last_name || ""}` : "Participant"),
        email: b.contact_email || b.email || "participant@email.com",
        tripTitle: b.trip_title || b.trip_name || "Architecture Tour",
        status: b.status || "Confirmed",
        date: b.created_at ? new Date(b.created_at).toLocaleDateString() : "Recent"
      }))
    : [
        { id: "p-1", name: "Elena Rostova", email: "elena.rostova@example.com", tripTitle: "AMSTERDAM · ARCHITECTURE", status: "Confirmed", date: "Aug 18, 2026" },
        { id: "p-2", name: "Marcus Vance", email: "m.vance@designstudio.io", tripTitle: "ROTTERDAM · URBAN DESIGN", status: "Paid", date: "Aug 15, 2026" },
        { id: "p-3", name: "Sophie Dubois", email: "sophie.dubois@arch.fr", tripTitle: "BERLIN · BAUHAUS & BEYOND", status: "Confirmed", date: "Aug 12, 2026" },
        { id: "p-4", name: "Carlos Mendez", email: "carlos.mendez@studio.es", tripTitle: "AMSTERDAM · ARCHITECTURE", status: "Pending", date: "Aug 10, 2026" },
      ]

  return (
    <div className="space-y-6 flex flex-col font-sans text-gray-950 pb-12">
      {/* Header Banner */}
      <div className="flex items-center justify-between border-b border-gray-150 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
            {t("brevo.hello_admin", "Hello Admin")}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("brevo.workspace_welcome", "Welcome to your campaign and audience workspace.")}
          </p>
        </div>
      </div>

      {/* Grid containing active widgets */}
      <div className="grid grid-cols-1 gap-6">

        {/* 1. CALENDAR & PLANNED FOR TODAY WIDGET */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row gap-8 relative">
          
          {/* Calendar Block (Left Side) */}
          <div className="flex-1 lg:max-w-sm">
            <div className="flex items-center justify-between mb-6">
              <span className="text-sm font-bold text-gray-800">{monthName}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-y-2.5 gap-x-2 text-center">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => (
                <span key={d} className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{d}</span>
              ))}

              {daysArray.map((day, idx) => {
                const isToday = day === activeDay && currentDate.getMonth() === activeMonth && currentDate.getFullYear() === activeYear
                const isSelected = day === selectedDate.getDate() &&
                                   currentDate.getMonth() === selectedDate.getMonth() &&
                                   currentDate.getFullYear() === selectedDate.getFullYear()
                
                const dayCampaigns = day ? getCampaignsForDate(day, currentDate.getMonth(), currentDate.getFullYear()) : []

                let baseStyle = "relative h-9 w-9 flex flex-col items-center justify-center text-sm rounded-full transition-all cursor-pointer font-medium "
                if (isSelected) {
                  baseStyle += "bg-[#9890e3] text-white font-bold shadow-md shadow-purple-100"
                } else if (isToday) {
                  baseStyle += "border-2 border-purple-600 text-purple-600 font-bold"
                } else {
                  baseStyle += day ? "text-gray-700 hover:bg-gray-50" : "text-transparent pointer-events-none"
                }

                return (
                  <div
                    key={idx}
                    onClick={() => handleDayClick(day)}
                    className={baseStyle}
                  >
                    <span>{day}</span>
                    {dayCampaigns.length > 0 && (
                      <span
                        className={`absolute bottom-1 w-1 h-1 rounded-full ${isSelected ? "bg-white" : "bg-purple-600"}`}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Planned for today (Right Side) */}
          <div className="flex-1 border-t lg:border-t-0 lg:border-l border-gray-100 pt-6 lg:pt-0 lg:pl-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                  <CheckSquare size={18} className="text-purple-600" />
                  <span>{plannedHeader}</span>
                </h3>
              </div>

              <div className="space-y-4 max-h-[280px] overflow-y-auto pr-1">
                {selectedCampaigns.length === 0 ? (
                  <div className="p-6 border border-dashed border-gray-150 rounded-2xl flex items-center justify-center text-sm text-gray-400">
                    {t("brevo.nothing_planned", "Nothing planned for this day")}
                  </div>
                ) : (
                  selectedCampaigns.map(c => {
                    const isWhatsapp = c.name.toLowerCase().includes("whatsapp")
                    const formattedTime = new Date(c.sent_at || c.scheduled_at || c.created_at).toLocaleDateString(language || "en", { month: "short", day: "numeric", year: "numeric" })
                    const metricsSent = c.sent_count || 0
                    const metricsOpenRate = metricsSent > 0 ? ((c.open_count || 0) / metricsSent) * 100 : 0
                    const metricsClickRate = metricsSent > 0 ? ((c.click_count || 0) / metricsSent) * 100 : 0

                    return (
                      <div key={c.id} className="p-4 border border-gray-100 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex flex-col">
                            <span className="font-bold text-gray-900 text-sm">{c.name}</span>
                            <span className="text-xs text-gray-400 mt-1">#{getShortNumericId(c.id)} • {c.status === "sent" ? "Sent" : "Scheduled"} on {formattedTime}</span>
                          </div>
                          <div className="flex items-center gap-5 text-right">
                            {c.status === "sent" ? (
                              <>
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Open rate</span>
                                  <span className="text-xs font-extrabold text-gray-800">{metricsOpenRate.toFixed(1)}%</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Click rate</span>
                                  <span className="text-xs font-extrabold text-gray-800">{metricsClickRate.toFixed(1)}%</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Conversions</span>
                                  <span className="text-xs font-extrabold text-gray-800">0</span>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Sent</span>
                                  <span className="text-xs font-extrabold text-gray-800">{metricsSent}</span>
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase">Read</span>
                                  <span className="text-xs font-extrabold text-gray-800">{metricsOpenRate.toFixed(1)}%</span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 mt-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            c.status === "sent" ? "bg-green-50 text-green-700" : "bg-purple-50 text-purple-700"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${c.status === "sent" ? "bg-green-500" : "bg-purple-500"}`} />
                            <span>{c.status === "sent" ? "Sent" : "Scheduled"}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            {isWhatsapp ? <MessageSquare size={11} /> : <Mail size={11} />}
                            <span>{isWhatsapp ? "Whatsapp" : "Email"}</span>
                          </span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 pt-5 mt-5">
              <span className="text-xs text-gray-500">{t("brevo.new_contacts_question", "Do you have new contacts to organize?")}</span>
              <button
                onClick={() => navigate("/brevo/crm/segments")}
                className="text-xs font-bold text-purple-600 hover:text-purple-700 hover:underline cursor-pointer"
              >
                {t("brevo.segment_contacts_link", "→ Segment contacts")}
              </button>
            </div>
          </div>

        </div>

        {/* 2. TRIPS INFO & OPEN TRAVEL PACKAGES WIDGET */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
              <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-2">
                <Compass size={20} className="text-[#0EA5B7]" />
                <span>{t("brevo.trips_info_title", "Trips Info & Open Travel Packages")}</span>
              </h3>
              <button
                onClick={() => navigate("/library")}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0EA5B7] hover:underline cursor-pointer"
              >
                <span>View Itineraries</span>
                <ExternalLink size={12} />
              </button>
            </div>

            {/* Stats Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="p-4 border border-teal-100 bg-teal-50/40 rounded-xl">
                <div className="text-[10px] font-bold text-teal-800 uppercase tracking-wider">Total Trips</div>
                <div className="text-2xl font-extrabold text-teal-950 mt-1">{effectiveTrips.length}</div>
              </div>
              <div className="p-4 border border-blue-100 bg-blue-50/40 rounded-xl">
                <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">Active / Scheduled</div>
                <div className="text-2xl font-extrabold text-blue-950 mt-1">
                  {effectiveTrips.filter(t => t.status !== "past").length}
                </div>
              </div>
              <div className="p-4 border border-purple-100 bg-purple-50/40 rounded-xl">
                <div className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Destinations</div>
                <div className="text-2xl font-extrabold text-purple-950 mt-1">
                  {new Set(effectiveTrips.map(t => t.city || t.title.split("·")[0]?.trim())).size || 3}
                </div>
              </div>
            </div>

            {/* Trips List */}
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {effectiveTrips.map((tr) => (
                <div key={tr.id} className="p-4 border border-gray-150 rounded-xl hover:border-teal-300 transition-all bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-bold text-gray-900 text-sm truncate">{tr.title}</h4>
                    {tr.subtitle && <p className="text-xs text-gray-500 mt-0.5 truncate">{tr.subtitle}</p>}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-600 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-teal-600" />
                        <span>{tr.city || "Destination"}</span>
                      </span>
                      <span>•</span>
                      <span>{tr.dates || "Scheduled Dates"}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                    <span className="font-extrabold text-sm text-gray-900">{tr.price}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-155 capitalize">
                      {tr.status || "Active"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM WIDGETS ROW */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* 3. YOUR CONTACTS WIDGET */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6 border-b border-gray-55 pb-4">
                <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                  <Users size={18} className="text-purple-600" />
                  <span>{t("nav.contacts", "Your contacts")}</span>
                </h3>
              </div>

              <div className="space-y-4">
                {/* Total Contacts Box */}
                <div className="flex items-center justify-between p-5 border border-gray-100 rounded-2xl bg-white shadow-sm hover:border-gray-200 transition-colors">
                  <div>
                    <h4 className="text-2xl font-extrabold text-gray-900">{data?.contacts_total?.toLocaleString() || "0"}</h4>
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-1 block">Total contacts</span>
                  </div>
                  <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                    <Users size={20} />
                  </div>
                </div>

                {/* New Contacts Box */}
                <div className="flex items-center justify-between p-5 border border-gray-100 rounded-2xl bg-white shadow-sm hover:border-gray-200 transition-colors">
                  <div>
                    <h4 className="text-2xl font-extrabold text-gray-900">{data?.contacts_new_last_30_days?.toLocaleString() || "0"}</h4>
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mt-1 block">New contacts over the last 30 days</span>
                  </div>
                  <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                    <UserPlus size={20} />
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => navigate("/brevo/crm/lists")}
              className="text-center text-sm font-bold text-purple-600 hover:text-purple-700 transition-colors mt-6 hover:underline cursor-pointer block w-full"
            >
              {t("brevo.go_to_contacts", "Go to Contacts")}
            </button>
          </div>

          {/* 4. YOUR LAST CAMPAIGNS WIDGET */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6 border-b border-gray-55 pb-4">
                <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                  <Inbox size={18} className="text-purple-600" />
                  <span>{t("nav.campaigns", "Your last campaigns")}</span>
                </h3>
              </div>

              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {!data?.recent_campaigns || data.recent_campaigns.length === 0 ? (
                  <div className="p-6 border border-dashed border-gray-150 rounded-2xl flex items-center justify-center text-sm text-gray-400">
                    {t("brevo.no_campaigns", "No campaigns found.")}
                  </div>
                ) : (
                  data.recent_campaigns.slice(0, 3).map(c => {
                    const isWhatsapp = c.name.toLowerCase().includes("whatsapp")
                    const formattedTime = new Date(c.sent_at || c.scheduled_at || c.created_at).toLocaleDateString(language || "en", { month: "short", day: "numeric", year: "numeric" })
                    const metricsSent = c.sent_count || 0
                    const metricsOpenRate = metricsSent > 0 ? ((c.open_count || 0) / metricsSent) * 100 : 0
                    const metricsClickRate = metricsSent > 0 ? ((c.click_count || 0) / metricsSent) * 100 : 0

                    return (
                      <div key={c.id} className="p-4 border border-gray-100 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all flex justify-between items-start">
                        <div className="flex flex-col max-w-[55%]">
                          <span className="font-bold text-gray-900 text-sm overflow-hidden text-overflow-ellipsis whitespace-nowrap block" title={c.name}>{c.name}</span>
                          <span className="text-xs text-gray-400 mt-1">#{getShortNumericId(c.id)} • Sent on {formattedTime}</span>
                          
                          <div className="flex items-center gap-2 mt-2.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                              <span>Sent</span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">
                              {isWhatsapp ? <MessageSquare size={9} /> : <Mail size={9} />}
                              <span>{isWhatsapp ? "Whatsapp" : "Email"}</span>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 text-right">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Open rate</span>
                            <span className="text-xs font-extrabold text-gray-800">{metricsOpenRate.toFixed(1)}%</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Click rate</span>
                            <span className="text-xs font-extrabold text-gray-800">{metricsClickRate.toFixed(1)}%</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">Conversions</span>
                            <span className="text-xs font-extrabold text-gray-800">0</span>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            <button
              onClick={() => navigate("/brevo/marketing/campaigns")}
              className="text-center text-sm font-bold text-purple-600 hover:text-purple-700 transition-colors mt-6 hover:underline cursor-pointer block w-full"
            >
              {t("brevo.go_to_campaigns", "Go to Campaigns")}
            </button>
          </div>

          {/* 5. PARTICIPANTS DATABASE WIDGET */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
                <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-2">
                  <UserCheck size={18} className="text-green-600" />
                  <span>{t("brevo.participants_title", "Participants & Booking Database")}</span>
                </h3>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {effectiveParticipants.map((p) => {
                  const initials = p.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()
                  return (
                    <div key={p.id} className="p-3.5 border border-gray-100 rounded-xl bg-white flex items-center justify-between gap-3 hover:border-green-200 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-green-50 text-green-700 font-bold text-xs flex items-center justify-center shrink-0 border border-green-150">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-bold text-gray-900 text-xs truncate">{p.name}</h5>
                          <p className="text-[11px] text-gray-500 truncate">{p.email}</p>
                          <p className="text-[10px] text-teal-700 font-semibold mt-0.5 truncate">{p.tripTitle}</p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === "Paid" || p.status === "Confirmed" 
                            ? "bg-green-50 text-green-700 border border-green-150"
                            : "bg-amber-50 text-amber-700 border border-amber-150"
                        }`}>
                          {p.status}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-1">{p.date}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <button
              onClick={() => navigate("/brevo/contacts")}
              className="text-center text-xs font-bold text-green-700 hover:text-green-800 transition-colors mt-6 hover:underline cursor-pointer block w-full"
            >
              Go to Contacts & Participants →
            </button>
          </div>

          {/* 6. TOURS DATABASE & DETAILS WIDGET */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
                <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-2">
                  <Layers size={18} className="text-purple-600" />
                  <span>{t("brevo.tours_db_title", "Database of Tours & Details")}</span>
                </h3>
              </div>

              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {effectiveTours.map((tr) => (
                  <div key={tr.id} className="p-3.5 border border-gray-100 rounded-xl bg-white flex items-center justify-between gap-3 hover:border-purple-200 transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-150 text-[10px] font-bold rounded-full uppercase">
                          {tr.category || "Tour"}
                        </span>
                        <span className="text-[11px] text-gray-500 font-semibold">{tr.city || "Destination"}</span>
                      </div>
                      <h5 className="font-bold text-gray-900 text-xs truncate">{tr.title}</h5>
                      <p className="text-[11px] text-gray-400 mt-0.5">{tr.duration || "Standard Duration"}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-xs text-gray-900">{tr.price}</div>
                      <span className="text-[10px] font-semibold text-gray-400 uppercase mt-0.5 block">{tr.status || "Active"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => navigate("/catalogue")}
              className="text-center text-xs font-bold text-purple-600 hover:text-purple-700 transition-colors mt-6 hover:underline cursor-pointer block w-full"
            >
              Go to Tours Catalogue →
            </button>
          </div>

        </div>

      </div>
    </div>
  )
}
