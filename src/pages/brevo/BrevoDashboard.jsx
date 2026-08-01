import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../../i18n"
import { brevoDashboardApi } from "../../lib/brevoApi"
import { Calendar as CalendarIcon, SlidersHorizontal, Users, Inbox, Clock, CheckSquare } from "lucide-react"

const s = {
  container: { display: "flex", flexDirection: "column", gap: 24, fontFamily: "inherit" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #E5E7EB", paddingBottom: 16 },
  welcome: { margin: 0, fontSize: "1.6rem", fontWeight: 700, color: "#111827" },
  btnCustomize: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, background: "#F3F4F6", color: "#4B5563", border: "none", fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" },
  grid: { display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 24 },
  leftCol: { display: "flex", flexDirection: "column", gap: 24 },
  rightCol: { display: "flex", flexDirection: "column", gap: 24 },
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,0.02)" },
  cardTitle: { margin: "0 0 16px 0", fontSize: "0.95rem", fontWeight: 600, color: "#374151", display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #F3F4F6", paddingBottom: 10 },
  statGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 16 },
  statItem: { display: "flex", flexDirection: "column", gap: 4 },
  statLabel: { fontSize: "0.72rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.03em" },
  statValue: { fontSize: "1.4rem", fontWeight: 700, color: "#111" },
  link: { color: "#0EA5B7", textDecoration: "none", fontWeight: 600, fontSize: "0.82rem", cursor: "pointer" },
  progressContainer: { width: "100%", height: 8, background: "#F3F4F6", borderRadius: 4, overflow: "hidden", marginTop: 8 },
  progressBar: { height: "100%", background: "#0EA5B7", borderRadius: 4 }
}

export default function BrevoDashboard() {
  const navigate = useNavigate()
  const { t, language } = useLanguage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Calendar & Selected Date State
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

  const formatSentTime = (campaign) => {
    if (campaign.status === "sent" && campaign.sent_at) {
      return `${t("brevo.sent_on", "Sent on")} ${new Date(campaign.sent_at).toLocaleString(language)}`
    } else if (campaign.status === "scheduled" && campaign.scheduled_at) {
      return `${t("brevo.scheduled_for", "Scheduled for")} ${new Date(campaign.scheduled_at).toLocaleString(language)}`
    } else {
      return `${t("brevo.created_on", "Created on")} ${new Date(campaign.created_at).toLocaleString(language)}`
    }
  }

  const getMetricsStr = (c) => {
    if (c.status !== "sent") return "—"
    const sent = c.sent_count || 0
    if (sent === 0) return `${t("brevo.open", "Open")}: 0% | ${t("brevo.click", "Click")}: 0%`
    const openRate = ((c.open_count || 0) / sent) * 100
    const clickRate = ((c.click_count || 0) / sent) * 100
    return `${t("brevo.open", "Open")}: ${openRate.toFixed(1)}% | ${t("brevo.click", "Click")}: ${clickRate.toFixed(1)}%`
  }

  const getStatusBadge = (status) => {
    if (status === "sent") {
      return <span style={{ background: "#DCFCE7", color: "#166534", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600 }}>{t("brevo.sent_status", "Sent")}</span>
    } else if (status === "draft") {
      return <span style={{ background: "#F3F4F6", color: "#4B5563", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600 }}>{t("brevo.draft_status", "Draft")}</span>
    } else if (status === "scheduled") {
      return <span style={{ background: "#E0F2FE", color: "#0369A1", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600 }}>{t("brevo.scheduled_status", "Scheduled")}</span>
    } else {
      return <span style={{ background: "#FEE2E2", color: "#991B1B", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600 }}>{status}</span>
    }
  }

  // Get campaigns matching a specific day/month/year
  const getCampaignsForDate = (day, month, year) => {
    if (!data?.recent_campaigns) return []
    return data.recent_campaigns.filter(c => {
      const dateStr = c.sent_at || c.scheduled_at || c.created_at
      if (!dateStr) return false
      const d = new Date(dateStr)
      return d.getDate() === day && d.getMonth() === month && d.getFullYear() === year
    })
  }

  // Calendar Generator helper
  const getDaysInMonth = (date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDayIndex = new Date(year, month, 1).getDay() // 0 = Sun
    const totalDays = new Date(year, month + 1, 0).getDate()
    
    // Shift index so Monday is 0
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

  if (loading) return <div style={{ padding: 24, color: "#6B7280" }}>{t("brevo.loading_dashboard", "Loading dashboard...")}</div>
  if (error) return <div style={{ padding: 24, color: "#991B1B" }}>{t("common.error", "Error")}: {error}</div>

  const { startOffset, totalDays } = getDaysInMonth(currentDate)
  const daysArray = []
  for (let i = 0; i < startOffset; i++) daysArray.push(null)
  for (let i = 1; i <= totalDays; i++) daysArray.push(i)

  const monthName = currentDate.toLocaleString(language, { month: "long", year: "numeric" })

  // Find campaigns for the currently selected date
  const selectedCampaigns = getCampaignsForDate(
    selectedDate.getDate(),
    selectedDate.getMonth(),
    selectedDate.getFullYear()
  )

  const isSelectedToday = selectedDate.getDate() === new Date().getDate() &&
                          selectedDate.getMonth() === new Date().getMonth() &&
                          selectedDate.getFullYear() === new Date().getFullYear()

  const plannedHeader = isSelectedToday 
    ? t("brevo.planned_for_today", "Planned for Today") 
    : `${t("brevo.planned_for_today", "Planned for")} ${selectedDate.toLocaleDateString(language, { month: "short", day: "numeric", year: "numeric" })}`

  return (
    <div style={s.container}>
      {/* Header */}
      <div style={s.header}>
        <div>
          <h1 style={s.welcome}>{t("brevo.hello_admin", "Hello Admin")}</h1>
          <span style={{ fontSize: "0.85rem", color: "#6B7280" }}>{t("brevo.workspace_welcome", "Welcome to your campaign and audience workspace.")}</span>
        </div>
      </div>

      {/* Grid Layout */}
      <div style={s.grid}>
        
        {/* Left Column (Calendar & Recent Campaigns List) */}
        <div style={s.leftCol}>
          
          {/* Calendar Card */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <CalendarIcon size={16} color="#0EA5B7" />
              <span>{t("nav.calendar", "Calendar")}</span>
            </div>
            
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{monthName}</span>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={handlePrevMonth} style={{ background: "none", border: "1px solid #E5E7EB", borderRadius: 6, cursor: "pointer", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>&lt;</button>
                <button onClick={handleNextMonth} style={{ background: "none", border: "1px solid #E5E7EB", borderRadius: 6, cursor: "pointer", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>&gt;</button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, textAlign: "center" }}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => (
                <span key={d} style={{ fontSize: "0.74rem", fontWeight: 600, color: "#6B7280" }}>{d}</span>
              ))}
              
              {daysArray.map((day, idx) => {
                const isToday = day === activeDay && currentDate.getMonth() === activeMonth && currentDate.getFullYear() === activeYear
                const isSelected = day === selectedDate.getDate() && 
                                   currentDate.getMonth() === selectedDate.getMonth() && 
                                   currentDate.getFullYear() === selectedDate.getFullYear()
                
                const dayCampaigns = day ? getCampaignsForDate(day, currentDate.getMonth(), currentDate.getFullYear()) : []

                let bg = "transparent"
                let color = day ? "#374151" : "transparent"
                let border = "none"

                if (isToday) {
                  bg = "#0EA5B7"
                  color = "#fff"
                } else if (isSelected) {
                  bg = "#e0f7fa"
                  border = "1px solid #0EA5B7"
                  color = "#006064"
                }

                return (
                  <div
                    key={idx}
                    onClick={() => handleDayClick(day)}
                    style={{
                      height: 38,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.82rem",
                      borderRadius: 6,
                      background: bg,
                      color: color,
                      border: border,
                      fontWeight: (isToday || isSelected) ? 700 : 500,
                      cursor: day ? "pointer" : "default",
                      position: "relative"
                    }}
                  >
                    <span>{day}</span>
                    {dayCampaigns.length > 0 && (
                      <span 
                        style={{ 
                          width: 5, 
                          height: 5, 
                          borderRadius: "50%", 
                          background: isToday ? "#fff" : "#0EA5B7", 
                          position: "absolute", 
                          bottom: 3 
                        }} 
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Your Last Campaigns */}
          <div style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: "1px solid #F3F4F6", paddingBottom: 10 }}>
              <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", display: "flex", alignItems: "center", gap: 8 }}>
                <Inbox size={16} color="#0EA5B7" />
                {t("nav.campaigns", "Your Campaigns")}
              </span>
              <span onClick={() => navigate("/brevo/marketing/campaigns")} style={s.link}>{t("brevo.go_to_campaigns", "Go to Campaigns")}</span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "#6B7280" }}>{t("brevo.campaign_name", "Campaign Name")}</th>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "#6B7280" }}>{t("form.status", "Status")}</th>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "#6B7280" }}>{t("brevo.sent_time", "Sent Time")}</th>
                  <th style={{ textAlign: "right", padding: "8px 10px", color: "#6B7280" }}>{t("brevo.metrics", "Metrics")}</th>
                </tr>
              </thead>
              <tbody>
                {!data?.recent_campaigns || data.recent_campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: "20px 10px", textAlign: "center", color: "#6B7280" }}>
                      {t("brevo.no_campaigns", "No campaigns found.")}
                    </td>
                  </tr>
                ) : (
                  // Display only last 5 in the "recent list" table to keep layout clean, while the calendar gets access to all!
                  data.recent_campaigns.slice(0, 5).map((c, idx) => (
                    <tr key={c.id} style={{ borderTop: idx > 0 ? "1px solid #F3F4F6" : "none" }}>
                      <td style={{ padding: "10px 10px", color: "#374151", fontWeight: 600 }}>{c.name}</td>
                      <td style={{ padding: "10px 10px" }}>{getStatusBadge(c.status)}</td>
                      <td style={{ padding: "10px 10px", color: "#6B7280" }}>{formatSentTime(c)}</td>
                      <td style={{ padding: "10px 10px", textAlign: "right", color: "#111827" }}>
                        {getMetricsStr(c)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Activity count */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <Clock size={16} color="#0EA5B7" />
              <span>{t("brevo.automation_activity", "Automation & Transactional Emails Activity")}</span>
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#4B5563" }}>
              {t("brevo.automation_runs_text", "Total automated emails processed and sent over the last 7 days:")} <span style={{ fontWeight: 700, color: "#111827" }}>{data.automation_runs_last_30_days + data.transactional_emails_last_30_days} runs</span>
            </p>
          </div>
        </div>

        {/* Right Column (Tasks, Contacts Card, Plan Usage) */}
        <div style={s.rightCol}>
          
          {/* Planned for Today / Selected Date */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <CheckSquare size={16} color="#0EA5B7" />
              <span>{plannedHeader}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {selectedCampaigns.length === 0 ? (
                <span style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>{t("brevo.nothing_planned", "Nothing planned for this day")}</span>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {selectedCampaigns.map(c => (
                    <div key={c.id} style={{ display: "flex", flexDirection: "column", gap: 4, padding: "10px", background: "#F9FAFB", borderRadius: 8, border: "1px solid #E5E7EB" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 700, fontSize: "0.82rem", color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "160px" }} title={c.name}>{c.name}</span>
                        {getStatusBadge(c.status)}
                      </div>
                      <span style={{ fontSize: "0.74rem", color: "#6B7280" }}>
                        {c.status === "sent" 
                          ? t("brevo.sent_at", "Sent at") 
                          : c.status === "scheduled" 
                          ? t("brevo.scheduled_at", "Scheduled at") 
                          : t("brevo.created_at", "Created at")}: {new Date(c.sent_at || c.scheduled_at || c.created_at).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              
              <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #F3F4F6", paddingTop: 12 }}>
                <span style={{ fontSize: "0.8rem", color: "#6B7280" }}>{t("brevo.new_contacts_question", "Do you have new contacts to organize?")}</span>
                <span onClick={() => navigate("/brevo/crm/segments")} style={s.link}>{t("brevo.segment_contacts_link", "→ Segment contacts")}</span>
              </div>
            </div>
          </div>

          {/* Your Contacts Card */}
          <div style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: "1px solid #F3F4F6", paddingBottom: 10 }}>
              <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", display: "flex", alignItems: "center", gap: 8 }}>
                <Users size={16} color="#0EA5B7" />
                {t("nav.contacts", "Your Contacts")}
              </span>
              <span onClick={() => navigate("/brevo/crm/lists")} style={s.link}>{t("brevo.go_to_contacts", "Go to Contacts")}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#9CA3AF" }}>{t("brevo.total_contacts", "TOTAL CONTACTS")}</span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "1.6rem", fontWeight: 700 }}>{data.contacts_total}</h3>
              </div>
              <div>
                <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#9CA3AF" }}>{t("brevo.new_last_30_days", "NEW (LAST 30 DAYS)")}</span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "1.4rem", fontWeight: 700, color: "#10B981" }}>+{data.contacts_new_last_30_days}</h3>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
