import { useEffect, useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../../i18n"
import { brevoDashboardApi } from "../../lib/brevoApi"
import {
  Calendar as CalendarIcon,
  SlidersHorizontal,
  Users,
  Inbox,
  Clock,
  CheckSquare,
  EyeOff,
  Plus,
  Save,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Mail,
  UserPlus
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

  // Edit / Customization Mode
  const [isEditing, setIsEditing] = useState(false)
  const [activeWidgets, setActiveWidgets] = useState(() => {
    const saved = localStorage.getItem("brevo_dashboard_widgets")
    return saved ? JSON.parse(saved) : { planned: true, contacts: true, campaigns: true }
  })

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

  const toggleWidget = (key, val) => {
    setActiveWidgets(prev => ({ ...prev, [key]: val }))
  }

  const handleSaveChanges = () => {
    localStorage.setItem("brevo_dashboard_widgets", JSON.stringify(activeWidgets))
    setIsEditing(false)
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
        <button
          onClick={() => setIsEditing(!isEditing)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 border rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer ${
            isEditing
              ? "bg-purple-600 border-purple-600 text-white hover:bg-purple-700 shadow-purple-100"
              : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
          }`}
        >
          <SlidersHorizontal size={14} />
          <span>{isEditing ? t("brevo.editing_mode", "Editing Mode") : t("brevo.customize_dashboard", "Customize dashboard")}</span>
        </button>
      </div>

      {/* Customization mode helper banner */}
      {isEditing && (
        <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-fade-in">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold text-purple-950">
              {t("brevo.customization_mode", "Dashboard Customization Mode")}
            </span>
            <span className="text-xs text-purple-700/90 font-medium">
              {t("brevo.customization_banner", "Add or remove widgets, then save your changes to finalize the customization.")}
            </span>
            {Object.values(activeWidgets).some(v => !v) && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {!activeWidgets.planned && (
                  <button
                    onClick={() => toggleWidget("planned", true)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-purple-200 rounded-full text-xs font-bold text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>{t("brevo.add_calendar", "Add Calendar & Planned")}</span>
                  </button>
                )}
                {!activeWidgets.contacts && (
                  <button
                    onClick={() => toggleWidget("contacts", true)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-purple-200 rounded-full text-xs font-bold text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>{t("brevo.add_contacts", "Add Contacts")}</span>
                  </button>
                )}
                {!activeWidgets.campaigns && (
                  <button
                    onClick={() => toggleWidget("campaigns", true)}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-purple-200 rounded-full text-xs font-bold text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>{t("brevo.add_campaigns", "Add Last Campaigns")}</span>
                  </button>
                )}
              </div>
            )}
          </div>
          <button
            onClick={handleSaveChanges}
            className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-md shadow-purple-100 transition-all cursor-pointer playbook-nowrap"
          >
            <Save size={14} />
            <span>{t("brevo.save_changes", "Save changes")}</span>
          </button>
        </div>
      )}

      {/* Grid containing active widgets */}
      <div className="grid grid-cols-1 gap-6">

        {/* 1. CALENDAR & PLANNED FOR TODAY WIDGET */}
        {activeWidgets.planned && (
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
                  {isEditing && (
                    <button
                      onClick={() => toggleWidget("planned", false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-full text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <EyeOff size={13} />
                      <span>{t("brevo.remove_widget", "Remove widget")}</span>
                    </button>
                  )}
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
        )}

        {/* BOTTOM WIDGETS ROW */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* 2. YOUR CONTACTS WIDGET */}
          {activeWidgets.contacts && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6 border-b border-gray-55 pb-4">
                  <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                    <Users size={18} className="text-purple-600" />
                    <span>{t("nav.contacts", "Your contacts")}</span>
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => toggleWidget("contacts", false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-full text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <EyeOff size={13} />
                      <span>{t("brevo.remove_widget", "Remove widget")}</span>
                    </button>
                  )}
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
          )}

          {/* 3. YOUR LAST CAMPAIGNS WIDGET */}
          {activeWidgets.campaigns && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6 border-b border-gray-55 pb-4">
                  <h3 className="text-base font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                    <Inbox size={18} className="text-purple-600" />
                    <span>{t("nav.campaigns", "Your last campaigns")}</span>
                  </h3>
                  {isEditing && (
                    <button
                      onClick={() => toggleWidget("campaigns", false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-full text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <EyeOff size={13} />
                      <span>{t("brevo.remove_widget", "Remove widget")}</span>
                    </button>
                  )}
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
          )}

        </div>

      </div>
    </div>
  )
}
