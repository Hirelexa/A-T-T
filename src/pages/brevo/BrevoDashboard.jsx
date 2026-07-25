import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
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
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Calendar State
  const [currentDate, setCurrentDate] = useState(new Date())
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

  // Calendar Generator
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

  if (loading) return <div style={{ padding: 24, color: "#6B7280" }}>Loading dashboard...</div>
  if (error) return <div style={{ padding: 24, color: "#991B1B" }}>Error: {error}</div>

  const { startOffset, totalDays } = getDaysInMonth(currentDate)
  const daysArray = []
  for (let i = 0; i < startOffset; i++) daysArray.push(null)
  for (let i = 1; i <= totalDays; i++) daysArray.push(i)

  const monthName = currentDate.toLocaleString("en-US", { month: "long", year: "numeric" })

  return (
    <div style={s.container}>
      {/* Header */}
      <div style={s.header}>
        <div>
          <h1 style={s.welcome}>Hello Admin</h1>
          <span style={{ fontSize: "0.85rem", color: "#6B7280" }}>Welcome to your campaign and audience workspace.</span>
        </div>
        <button style={s.btnCustomize}>
          <SlidersHorizontal size={14} /> Customize page
        </button>
      </div>

      {/* Grid Layout */}
      <div style={s.grid}>
        
        {/* Left Column (Calendar & Recent Campaigns List) */}
        <div style={s.leftCol}>
          
          {/* Calendar Card */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <CalendarIcon size={16} color="#0EA5B7" />
              <span>Calendar</span>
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
                return (
                  <div
                    key={idx}
                    style={{
                      height: 32,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.82rem",
                      borderRadius: 6,
                      background: isToday ? "#0EA5B7" : "transparent",
                      color: isToday ? "#fff" : day ? "#374151" : "transparent",
                      fontWeight: isToday ? 700 : 500
                    }}
                  >
                    {day}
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
                Your Last Campaigns
              </span>
              <span onClick={() => navigate("/brevo/marketing/campaigns")} style={s.link}>Go to Campaigns</span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
              <thead>
                <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "#6B7280" }}>Campaign Name</th>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "#6B7280" }}>Status</th>
                  <th style={{ textAlign: "left", padding: "8px 10px", color: "#6B7280" }}>Sent Time</th>
                  <th style={{ textAlign: "right", padding: "8px 10px", color: "#6B7280" }}>Metrics</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: "10px 10px", color: "#374151", fontWeight: 600 }}>CAMP_2026_EN</td>
                  <td style={{ padding: "10px 10px" }}><span style={{ background: "#DCFCE7", color: "#166534", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600 }}>Sent</span></td>
                  <td style={{ padding: "10px 10px", color: "#6B7280" }}>Sent on May 27, 2026 at 1:31 PM</td>
                  <td style={{ padding: "10px 10px", textAlign: "right", color: "#111827" }}>
                    Open: <span style={{ fontWeight: 600 }}>29.4%</span> | Click: <span style={{ fontWeight: 600 }}>3.88%</span>
                  </td>
                </tr>
                <tr style={{ borderTop: "1px solid #F3F4F6" }}>
                  <td style={{ padding: "10px 10px", color: "#374151", fontWeight: 600 }}>CAMP_2026_FR</td>
                  <td style={{ padding: "10px 10px" }}><span style={{ background: "#DCFCE7", color: "#166534", padding: "2px 8px", borderRadius: 10, fontSize: "0.7rem", fontWeight: 600 }}>Sent</span></td>
                  <td style={{ padding: "10px 10px", color: "#6B7280" }}>Sent on May 25, 2026 at 9:15 AM</td>
                  <td style={{ padding: "10px 10px", textAlign: "right", color: "#111827" }}>
                    Open: <span style={{ fontWeight: 600 }}>24.1%</span> | Click: <span style={{ fontWeight: 600 }}>2.90%</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Activity count */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <Clock size={16} color="#0EA5B7" />
              <span>Automation & Transactional Emails Activity</span>
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#4B5563" }}>
              Total automated emails processed and sent over the last 7 days: <span style={{ fontWeight: 700, color: "#111827" }}>{data.automation_runs_last_30_days + data.transactional_emails_last_30_days} runs</span>
            </p>
          </div>
        </div>

        {/* Right Column (Tasks, Contacts Card, Plan Usage) */}
        <div style={s.rightCol}>
          
          {/* Planned for Today */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <CheckSquare size={16} color="#0EA5B7" />
              <span>Planned for Today</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <span style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>Nothing planned for today</span>
              
              <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #F3F4F6", paddingTop: 12 }}>
                <span style={{ fontSize: "0.8rem", color: "#6B7280" }}>Do you have new contacts to organize?</span>
                <span onClick={() => navigate("/brevo/crm/segments")} style={s.link}>→ Segment contacts</span>
                
                <span style={{ fontSize: "0.8rem", color: "#6B7280", marginTop: 6 }}>Expand your reach with sign-up forms</span>
                <span onClick={() => navigate("/brevo/marketing/templates")} style={s.link}>→ Create sign-up form</span>
              </div>
            </div>
          </div>

          {/* Your Contacts Card */}
          <div style={s.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, borderBottom: "1px solid #F3F4F6", paddingBottom: 10 }}>
              <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", display: "flex", alignItems: "center", gap: 8 }}>
                <Users size={16} color="#0EA5B7" />
                Your Contacts
              </span>
              <span onClick={() => navigate("/brevo/crm/lists")} style={s.link}>Go to Contacts</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#9CA3AF" }}>TOTAL CONTACTS</span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "1.6rem", fontWeight: 700 }}>{data.contacts_total}</h3>
              </div>
              <div>
                <span style={{ fontSize: "0.74rem", fontWeight: 600, color: "#9CA3AF" }}>NEW (LAST 30 DAYS)</span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "1.4rem", fontWeight: 700, color: "#10B981" }}>+{data.contacts_new_last_30_days}</h3>
              </div>
            </div>
          </div>

          {/* Your Plan Usage */}
          <div style={s.card}>
            <div style={s.cardTitle}>
              <span>Your Plan Usage</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                <span style={{ color: "#6B7280" }}>Email Capacity</span>
                <span style={{ fontWeight: 600 }}>60,000 / 60,000 Remaining</span>
              </div>
              <div style={s.progressContainer}>
                <div style={{ ...s.progressBar, width: "100%" }}></div>
              </div>
              <span style={{ fontSize: "0.78rem", color: "#9CA3AF", marginTop: 4 }}>Prepaid email and SMS balances are active and validated.</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
