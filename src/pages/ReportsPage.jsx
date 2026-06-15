import { useState, useEffect } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { analyticsApi } from "../lib/api"

const PERFORMANCE_CATEGORIES = [
  { id: "trips",             label: "Trips",          badge: "BETA" },
  { id: "bookings",          label: "Bookings",       badge: "BETA" },
  { id: "travelers",         label: "Travelers",      badge: "BETA" },
  { id: "packages-addons",   label: "Packages & Add-Ons", badge: "BETA" },
]

const PAYMENT_CATEGORIES = [
  { id: "payments",          label: "Payments" },
  { id: "transactions",      label: "Transactions" },
  { id: "transfers",         label: "Transfers" },
  { id: "top-ups",           label: "Top-ups" },
  { id: "cash-flow",         label: "Cash Flow" },
  { id: "upcoming-payments", label: "Upcoming Payments" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 700 : 500, color: active ? "#111827" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

export default function ReportsPage() {
  const [activeCategory, setActiveCategory] = useState("trips")
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [analytics, setAnalytics] = useState({ dashboard: null, revenue: null, bookings: null })

  useEffect(() => {
    analyticsApi.dashboard().then(d => setAnalytics(a => ({ ...a, dashboard: d }))).catch(() => {})
    analyticsApi.revenue().then(d => setAnalytics(a => ({ ...a, revenue: d }))).catch(() => {})
    analyticsApi.bookings().then(d => setAnalytics(a => ({ ...a, bookings: d }))).catch(() => {})
  }, [])

  const closeDropdown = () => setActiveDropdown(null)

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        
        {/* Performance Reports */}
        <div style={{ marginBottom: 24 }}>
           <p style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#6B7280", margin: "0 0 12px 4px", fontFamily: "inherit" }}>Performance Reports</p>
           <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
             {PERFORMANCE_CATEGORIES.map(cat => {
               const active = cat.id === activeCategory
               return (
                 <li key={cat.id}>
                   <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                     <span>
                        {cat.label}
                     </span>
                     <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {cat.badge && <span style={{ color: "#0EA5B7", fontSize: "0.65rem", fontWeight: 700 }}>{cat.badge}</span>}
                        {active && <span style={{ color: "#9CA3AF", fontSize: "0.72rem" }}>›</span>}
                     </div>
                   </button>
                 </li>
               )
             })}
           </ul>
        </div>

        {/* Payment Reports */}
        <div>
           <p style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#6B7280", margin: "0 0 12px 4px", fontFamily: "inherit" }}>Payment Reports</p>
           <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
             {PAYMENT_CATEGORIES.map(cat => {
               const active = cat.id === activeCategory
               return (
                 <li key={cat.id}>
                   <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                     {cat.label}
                     {active && <span style={{ color: "#9CA3AF", fontSize: "0.72rem" }}>›</span>}
                   </button>
                 </li>
               )
             })}
           </ul>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", overflowY: "auto" }}>
        {analytics.dashboard && (
          <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
            {[
              { label: "Total Trips",    value: analytics.dashboard.total_trips    ?? "—" },
              { label: "Total Bookings", value: analytics.dashboard.total_bookings ?? "—" },
              { label: "Total Revenue",  value: analytics.dashboard.total_revenue != null ? `€${Number(analytics.dashboard.total_revenue).toLocaleString()}` : "—" },
              { label: "Active Users",   value: analytics.dashboard.active_users   ?? "—" },
            ].map(stat => (
              <div key={stat.label} style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "16px 20px" }}>
                <div style={{ fontSize: "0.75rem", color: "#6B7280", fontFamily: "inherit", marginBottom: 6 }}>{stat.label}</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#111827", fontFamily: "inherit" }}>{stat.value}</div>
              </div>
            ))}
          </div>
        )}
        {activeCategory === "trips" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
             <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: "0 0 24px 0" }}>Trips Report</h1>

             <div style={{ background: "#F0FDFA", border: "1px solid #CCFBF1", borderRadius: 8, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 600 }}>!</div>
                <span style={{ fontSize: "0.85rem", color: "#6B7280" }}>This report updates periodically. Recent activity may not be visible yet.</span>
             </div>

             {/* Filters & Export */}
             <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32 }}>
                <div>
                   <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Filters</h2>
                   <div style={{ position: "relative" }}>
                      <button onClick={() => setActiveDropdown(activeDropdown === 'filters' ? null : 'filters')} style={{ height: 42, padding: "0 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.9rem", color: "#6B7280", cursor: "pointer", fontWeight: 500 }}>
                         Filters <span style={{ background: "#0EA5B7", color: "#fff", fontSize: "0.75rem", padding: "2px 8px", borderRadius: 12, fontWeight: 700 }}>2</span>
                      </button>

                      {/* Filter Dropdown */}
                      {activeDropdown === 'filters' && (
                         <>
                            <div onClick={closeDropdown} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 90 }} />
                            <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, width: 320, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 100, padding: 24 }}>
                               <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
                                  <div style={{ fontWeight: 600, color: "#4B5563" }}>Filters</div>
                                  <button style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, padding: "6px 12px", fontSize: "0.8rem", color: "#6B7280", fontWeight: 600, cursor: "pointer" }}>Clear All</button>
                               </div>

                               {/* Departure Date */}
                               <div style={{ marginBottom: 16 }}>
                                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563", fontWeight: 600, marginBottom: 12, cursor: "pointer" }}>
                                     <input type="checkbox" defaultChecked style={{ accentColor: "#0EA5B7" }} /> Departure Date
                                  </label>
                                  <div style={{ paddingLeft: 24, display: "flex", flexDirection: "column", gap: 8 }}>
                                     <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 38 }}>
                                        <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#4B5563", appearance: "none" }}>
                                           <option>Is After</option>
                                        </select>
                                        <span style={{ color: "#0EA5B7", fontSize: "0.7rem" }}>▼</span>
                                     </div>
                                     <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 38 }}>
                                        <input defaultValue="Jun 11, 2026" style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#4B5563" }} />
                                        <span style={{ color: "#0EA5B7", fontSize: "1rem" }}>📅</span>
                                     </div>
                                  </div>
                               </div>

                               <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#6B7280", fontWeight: 500, marginBottom: 16, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#0EA5B7" }} /> Trips</label>
                               <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#6B7280", fontWeight: 500, marginBottom: 16, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#0EA5B7" }} /> Trip ID</label>
                               <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#6B7280", fontWeight: 500, marginBottom: 16, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#0EA5B7" }} /> Trip Owner</label>

                               {/* Currency */}
                               <div style={{ marginBottom: 16 }}>
                                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563", fontWeight: 600, marginBottom: 12, cursor: "pointer" }}>
                                     <input type="checkbox" defaultChecked style={{ accentColor: "#0EA5B7" }} /> Currency
                                  </label>
                                  <div style={{ paddingLeft: 24 }}>
                                     <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1px solid #E5E7EB", borderRadius: 6, padding: "0 12px", height: 38 }}>
                                        <select style={{ flex: 1, border: "none", outline: "none", background: "none", fontSize: "0.85rem", color: "#4B5563", appearance: "none" }}>
                                           <option>EUR</option>
                                        </select>
                                        <span style={{ color: "#0EA5B7", fontSize: "0.7rem" }}>▼</span>
                                     </div>
                                  </div>
                               </div>

                               <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#6B7280", fontWeight: 500, marginBottom: 24, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#0EA5B7" }} /> Archived</label>

                               <button onClick={closeDropdown} style={{ width: "100%", height: 42, background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Apply</button>
                            </div>
                         </>
                      )}
                   </div>
                </div>
                <button style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Export <span style={{ fontSize: "1rem" }}>↗</span>
                </button>
             </div>

             {/* Summary */}
             <div style={{ marginBottom: 32 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Summary</h2>
                <div style={{ display: "flex", gap: 16 }}>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>All Trips</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>7</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>No Bookings</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>2</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Partially Booked</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>5</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Sold Out</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>0</div>
                   </div>
                </div>
             </div>

             {/* Data Table */}
             <div style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Data</h2>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto" }}>
                   <table style={{ width: "100%", minWidth: 1200, borderCollapse: "collapse", fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                     <thead>
                       <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip ID <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Owner <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Owner Email <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Departure Date <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Currency <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Destination <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>End Date <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Duration <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Max Capacity <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Bookings <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                       </tr>
                     </thead>
                     <tbody>
                       {[
                         ["MARRUECOS : Earthen Architectu...", "T2612_MARRUE...", "Artchitectours", "cbaccino@artchitectours.com", "2026-12-05", "EUR", "Maroc", "2026-12-12", "8", "12", "0"],
                         ["South of France : Modern & Cont...", "T26_10_SUR D...", "Artchitectours", "cbaccino@artchitectours.com", "2026-10-27", "EUR", "Marseille, Francia", "2026-10-31", "5", "18", "3"],
                         ["Architecture trip to China : ...", "T2610_China", "Artchitectours", "cbaccino@artchitectours.com", "2026-10-10", "EUR", "Beijing, China", "2026-10-23", "14", "20", "1"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "Reykjavik", "2026-09-26", "5", "30", "21"],
                         ["Le Corbusier Route: France and S...", "T2609_Ruta Le...", "Artchitectours", "cbaccino@artchitectours.com", "2026-09-12", "EUR", "Basilea, Suiza", "2026-09-16", "5", "10", "5"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "2026-08-22", "EUR", "Helsinki, Finland", "2026-08-30", "9", "24", "11"],
                         ["Professional Architecture trip to ...", "T2606_UIA_Ba...", "Artchitectours", "cbaccino@artchitectours.com", "2026-06-28", "EUR", "Barcelona", "2026-07-02", "5", "24", "0"],
                       ].map((row, i) => (
                         <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}>
                            <td style={{ padding: "16px", color: "#0EA5B7", cursor: "pointer" }}>{row[0]}</td>
                            <td style={{ padding: "16px", color: "#4B5563" }}>{row[1]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[2]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[3]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[4]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[5]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[6]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[7]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[8]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[9]}</td>
                            <td style={{ padding: "16px", color: "#6B7280" }}>{row[10]}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                   {/* Pagination */}
                   <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#9CA3AF", fontSize: "0.8rem", background: "#fff" }}>
                      <span style={{ fontSize: "1.2rem", cursor: "pointer" }}>◀</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                         <span>Rows 1-7 of 7</span>
                         <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ cursor: "pointer" }}>&lt;</span>
                            <span style={{ cursor: "pointer" }}>&gt;</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>

             {/* Insights */}
             <div style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Insights</h2>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                   {/* Bookings by Trip Chart Placeholder */}
                   <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, background: "#fff", height: 300, display: "flex", flexDirection: "column" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Bookings by Trip</div>
                      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "space-around", paddingBottom: 24, borderBottom: "1px solid #E5E7EB", position: "relative" }}>
                         {/* Dummy Bars */}
                         {[28, 25, 12, 13, 7, 5, 1, 2, 3, 2, 0, 0].map((h, i) => (
                           <div key={i} style={{ width: 12, height: `${h * 3}%`, background: i % 2 === 0 ? "#84CC16" : "#3B82F6", borderRadius: "2px 2px 0 0" }} />
                         ))}
                      </div>
                   </div>

                   {/* Booked Amount Chart Placeholder */}
                   <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, background: "#fff", height: 300, display: "flex", flexDirection: "column" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Booked Amount (by Trip Departure Date)</div>
                      <div style={{ flex: 1, position: "relative" }}>
                         <svg width="100%" height="100%" viewBox="0 0 800 200" preserveAspectRatio="none">
                            <path d="M 0 180 L 100 180 L 200 180 L 300 180 L 400 180 L 500 150 L 600 50 L 700 120 L 800 140" fill="none" stroke="#84CC16" strokeWidth="2" />
                            <circle cx="500" cy="150" r="3" fill="#84CC16" />
                            <circle cx="600" cy="50" r="3" fill="#84CC16" />
                            <circle cx="700" cy="120" r="3" fill="#84CC16" />
                            <circle cx="800" cy="140" r="3" fill="#84CC16" />
                         </svg>
                      </div>
                   </div>

                   {/* Travelers Chart Placeholder */}
                   <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, background: "#fff", height: 300, display: "flex", flexDirection: "column" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Travelers (by Trip Departure Date)</div>
                      <div style={{ flex: 1, position: "relative" }}>
                         <svg width="100%" height="100%" viewBox="0 0 800 200" preserveAspectRatio="none">
                            <path d="M 0 180 L 100 180 L 200 180 L 300 180 L 400 180 L 500 150 L 600 50 L 700 150 L 800 160" fill="none" stroke="#84CC16" strokeWidth="2" />
                            <circle cx="500" cy="150" r="3" fill="#84CC16" />
                            <circle cx="600" cy="50" r="3" fill="#84CC16" />
                            <circle cx="700" cy="150" r="3" fill="#84CC16" />
                            <circle cx="800" cy="160" r="3" fill="#84CC16" />
                         </svg>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        ) : activeCategory === "bookings" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
             <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: "0 0 24px 0" }}>Bookings Report</h1>

             <div style={{ background: "#F0FDFA", border: "1px solid #CCFBF1", borderRadius: 8, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 600 }}>!</div>
                <span style={{ fontSize: "0.85rem", color: "#6B7280" }}>This report updates periodically. Recent activity may not be visible yet.</span>
             </div>

             {/* Filters & Export */}
             <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32 }}>
                <div>
                   <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Filters</h2>
                   <div style={{ position: "relative" }}>
                      <button onClick={() => setActiveDropdown(activeDropdown === 'filters' ? null : 'filters')} style={{ height: 42, padding: "0 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.9rem", color: "#6B7280", cursor: "pointer", fontWeight: 500 }}>
                         Filters <span style={{ background: "#0EA5B7", color: "#fff", fontSize: "0.75rem", padding: "2px 8px", borderRadius: 12, fontWeight: 700 }}>2</span>
                      </button>
                   </div>
                </div>
                <button style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Export <span style={{ fontSize: "1rem" }}>↗</span>
                </button>
             </div>

             {/* Summary */}
             <div style={{ marginBottom: 32 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Summary</h2>
                <div style={{ display: "flex", gap: 16 }}>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Bookings</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>44</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Travelers</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>55</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Booked Amount</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€139,450.00</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Paid Amount</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€53,772.00</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Upcoming Installments</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€92,803.00</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Past Due Installments</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€2,321.00</div>
                   </div>
                </div>
             </div>

             {/* Data Table */}
             <div style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Data</h2>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto" }}>
                   <table style={{ width: "100%", minWidth: 2000, borderCollapse: "collapse", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                     <thead>
                       <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip ID <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Owner <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Owner Email <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Departure Date <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Currency <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Buyer First Name <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Buyer Last Name <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Buyer Email <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Travelers <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Canceled Travelers <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Packages <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Add-ons <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Booked Amount <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Paid Amount <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Upcoming Installments <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                       </tr>
                     </thead>
                     <tbody>
                       {[
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "STEPHANE", "REYMOND", "stephane.reymond.pivinol-immobil...", "1", "0", "Prix personne en chamb...", "Supplément chambr...", "€3,295.00", "€177.00", "€1,540.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "stephane", "Pailler", "s.pailler@origanitechdectes.com", "1", "0", "Prix personne en chamb...", "Supplément chambr...", "€3,200.00", "€2,364.00", "€0.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "Eric", "BONNET", "ebonnet51@orange.fr", "2", "0", "Prix personne en chamb...", "-", "€5,380.00", "€2,364.00", "€3,016.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "Denis", "LEGER", "dleger@orange.fr", "1", "0", "Prix personne en chamb...", "Supplément chambr...", "€3,200.00", "€1,652.00", "€1,540.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "FRAPPAT CECILE", "FRAPPAT", "cefrap@gmail.com", "1", "0", "Prix personne en chamb...", "-", "€2,580.00", "€1,032.00", "€1,548.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "CHRISTIAN", "DERINTE", "cderinte@orange.fr", "2", "0", "Prix personne en chamb...", "-", "€5,180.00", "€2,064.00", "€3,096.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "Patrick", "Milan", "p.milan@sahel-archi.com", "1", "0", "Prix personne en chamb...", "-", "€2,580.00", "€2,580.00", "€4,081.00"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "artchitectours", "cbaccino@artchitectours.com", "2026-09-22", "EUR", "DIDIER", "SALLET", "dsallet@orange.fr", "1", "0", "Prix personne en chamb...", "-", "€2,580.00", "€1,032.00", "€1,548.00"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "2026-08-22", "EUR", "José Luis", "Sanz Guerrero-Strau...", "joseluisutopia21@gmail.com", "1", "0", "Total price per person (i...", "-", "€2,650.00", "€100.00", "€2,550.00"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "2026-08-22", "EUR", "Muriel", "Bensaid", "muriel.bensaid@orange.fr", "1", "0", "Total price per person (i...", "-", "€2,650.00", "€1,275.00", "€1,375.00"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "2026-08-22", "EUR", "Dallan", "Holmes", "holmes.dallan@gmail.com", "1", "0", "Total price per person (i...", "Airport transfer, Extra...", "€3,130.00", "€1,200.00", "€1,930.00"],
                       ].map((row, i) => (
                         <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#6B7280" }}>
                            <td style={{ padding: "12px 16px", color: "#0EA5B7", cursor: "pointer" }}>{row[0]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[1]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[2]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[3]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[4]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[5]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[6]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[7]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[8]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[9]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[10]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[11]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[12]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[13]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[14]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[15]}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                   {/* Pagination */}
                   <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#9CA3AF", fontSize: "0.8rem", background: "#fff" }}>
                      <span style={{ fontSize: "1.2rem", cursor: "pointer" }}>◀</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                         <span>Rows 1-44 of 44</span>
                         <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ cursor: "pointer" }}>&lt;</span>
                            <span style={{ cursor: "pointer" }}>&gt;</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>

             {/* Insights */}
             <div style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Insights</h2>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                   {/* Booking Amount Chart Placeholder */}
                   <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, background: "#fff", height: 300, display: "flex", flexDirection: "column" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Booking Amount (by Booking Date)</div>
                      <div style={{ flex: 1, position: "relative" }}>
                         <svg width="100%" height="100%" viewBox="0 0 800 200" preserveAspectRatio="none">
                            {/* Green Line */}
                            <path d="M 0 180 L 100 180 L 200 40 L 300 170 L 400 180 L 500 180" fill="none" stroke="#84CC16" strokeWidth="2" />
                            <circle cx="100" cy="180" r="3" fill="#84CC16" />
                            <circle cx="200" cy="40" r="3" fill="#84CC16" />
                            <circle cx="300" cy="170" r="3" fill="#84CC16" />
                            
                            {/* Blue Line */}
                            <path d="M 700 130 L 800 140" fill="none" stroke="#3B82F6" strokeWidth="2" />
                            <circle cx="700" cy="130" r="3" fill="#3B82F6" />
                            <circle cx="800" cy="140" r="3" fill="#3B82F6" />
                         </svg>
                      </div>
                   </div>

                   {/* Travelers Chart Placeholder */}
                   <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, background: "#fff", height: 300, display: "flex", flexDirection: "column" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Travelers (by Booking Date)</div>
                      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "space-around", paddingBottom: 24, borderBottom: "1px solid #E5E7EB" }}>
                         {/* Dummy Bars */}
                         {[2, 0, 30, 2, 2, 2, 0, 0, 0, 6, 6].map((h, i) => (
                           <div key={i} style={{ width: 16, height: `${h * 3}%`, background: "#3B82F6", borderRadius: "2px 2px 0 0" }} />
                         ))}
                      </div>
                   </div>
                </div>
             </div>
          </div>
        ) : activeCategory === "travelers" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
             <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: "0 0 24px 0" }}>Travelers Report</h1>

             <div style={{ background: "#F0FDFA", border: "1px solid #CCFBF1", borderRadius: 8, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 600 }}>!</div>
                <span style={{ fontSize: "0.85rem", color: "#6B7280" }}>This report updates periodically. Recent activity may not be visible yet.</span>
             </div>

             {/* Filters & Export */}
             <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 32 }}>
                <div>
                   <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Filters</h2>
                   <div style={{ position: "relative" }}>
                      <button onClick={() => setActiveDropdown(activeDropdown === 'filters' ? null : 'filters')} style={{ height: 42, padding: "0 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.9rem", color: "#6B7280", cursor: "pointer", fontWeight: 500 }}>
                         Filters <span style={{ background: "#0EA5B7", color: "#fff", fontSize: "0.75rem", padding: "2px 8px", borderRadius: 12, fontWeight: 700 }}>3</span>
                      </button>
                   </div>
                </div>
                <button style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Export <span style={{ fontSize: "1rem" }}>↗</span>
                </button>
             </div>

             {/* Summary */}
             <div style={{ marginBottom: 32 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Summary</h2>
                <div style={{ display: "flex", gap: 16 }}>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Bookings</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>45</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Travelers</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>57</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Booked Amount</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€149,100.00</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Paid Amount</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€56,422.00</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Upcoming Installments</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€99,803.00</div>
                   </div>
                   <div style={{ flex: 1.5, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Past Due Installments</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>€5,121.00</div>
                   </div>
                </div>
             </div>

             {/* Data Table */}
             <div style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Data</h2>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto" }}>
                   <table style={{ width: "100%", minWidth: 2000, borderCollapse: "collapse", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                     <thead>
                       <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip ID <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Owner <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Owner Email <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Currency <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Departure Date <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Departure End Date <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Buyer First Name <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Buyer Last Name <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Buyer Email <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Traveler First Name <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Traveler Last Name <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Traveler Email <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Status <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Package <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                       </tr>
                     </thead>
                     <tbody>
                       {[
                         ["Architecture trip to China...", "T2610_China", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-10-10", "2026-10-23", "JOSÉ LUIS", "SÁNCHEZ", "arkisanchez1@gmail.com", "JOSÉ LUIS", "SÁNCHEZ", "arkisanchez1@gmail.com", "Active", "Total price per person"],
                         ["Architecture trip to China...", "T2610_China", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-10-10", "2026-10-23", "JOSÉ LUIS", "SÁNCHEZ", "arkisanchez1@gmail.com", "LUIS", "SEGUNDO", "lsegun1@gmail.com", "Active", "Total price per person"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-08-22", "2026-08-30", "Rafael", "Noguera Santamaria", "rafaelnoguera@icav.es", "Rafael", "Noguera Santamaria", "rafaelnoguera@icav.es", "Active", "Total price per per..."],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-08-22", "2026-08-30", "Rafael", "Noguera Santamaria", "rafaelnoguera@icav.es", "Desamparados", "Pérez Mestre", "062515502@telefonica.net", "Active", "Total price per per..."],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-08-22", "2026-08-30", "Michael", "Coy", "michaelcleyarchitect@gmail.com", "Michael", "Coy", "michaelcleyarchitect@gmail.com", "Active", "Total price per per..."],
                         ["South of France : Modern & Cont...", "T26_10_SUR D...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-10-27", "2026-10-31", "Concepcion", "RODRIGUEZ FERRER", "crferrer@arquitepen.com", "Concepcion", "RODRIGUEZ FERRER", "crferrer@arquitepen.com", "Active", "Price per person in a..."],
                         ["Professional Architecture trip to ...", "T2606_UIA_Ba...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-06-28", "2026-07-02", "Delors", "Dubbin", "delorsdubbin@gmail.com", "Delors", "Dubbin", "delorsdubbin@gmail.com", "Cancelled", "Total price per person"],
                         ["South of France : Modern & Cont...", "T26_10_SUR D...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-10-27", "2026-10-31", "Mariluz", "Pistía", "mariluzpistia@hotmail.com", "Mariluz", "Pistía", "mariluzpistia@hotmail.com", "Active", "Price per person in a..."],
                         ["Architecture trip to China...", "T2610_China", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-10-10", "2026-10-23", "Michael", "Mays", "mike_mays@yahoo.com", "Michael", "Mays", "mike_mays@yahoo.com", "Active", "Total price per person"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Valérie", "GILLET", "gillet.valerie@gmail.com", "Valérie", "GILLET", "gillet.valerie@gmail.com", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Karine", "GIDON", "karine.gidon@teginot.notaires.fr", "Karine", "GIDON", "karine.gidon@teginot.notaires.fr", "Active", "Prix personne en cha..."],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-08-22", "2026-08-30", "Botho", "von Cheinm", "botho1956@gmail.com", "Botho", "Dheimb", "botho1956@gmail.com", "Active", "Total price per per..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Virginie", "Mathieu", "v.mathieu@groupe-lyon.fr", "Serge", "Mathieu", "s.mathieu@groupe-lyon.fr", "Active", "Prix personne en cha..."],
                         ["South of France : Modern & Cont...", "T26_10_SUR D...", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-10-27", "2026-10-31", "Bernard", "Corinne", "ca.rives@orange.fr", "Corinne", "Bernard", "ca.rives@orange.fr", "Active", "Price per person in a..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Isabelle", "Monot", "isabelle.monot@me.com", "Isabelle", "Monot", "isabelle.monot@me.com", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Serge", "MATHIEU", "s.mathieu@groupe-lyon.fr", "Serge", "MATHIEU", "s.mathieu@groupe-lyon.fr", "Cancelled", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "JEAN-michel", "VILLOT", "jmvillot@jmv.archi", "JEAN-michel", "VILLOT", "jmvillot@jmv.archi", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "JEAN-michel", "VILLOT", "jmvillot@jmv.archi", "Audrey", "Gastex-Guépin", "audrey@jmv.archi", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Philippe", "Lagrange", "philippe.lagrange@steria.archi", "Veronique", "Lagrange", "contact@festou.archi", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Philippe", "Lagrange", "philippe.lagrange@steria.archi", "Philippe", "Lagrange", "philippe.lagrange@steria.archi", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "Tom", "Pre", "tom.pre@reynaers.com", "Tom", "Pre", "tom.pre@reynaers.com", "Active", "Prix personne en cha..."],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "Artchitectours", "cbaccino@artchitectours.com", "EUR", "2026-09-22", "2026-09-26", "PETITOT", "Franck", "franck-petitot@wanadoo.fr", "PETITOT", "Franck", "franck-petitot@wanadoo.fr", "Active", "Prix personne en cha..."],
                       ].map((row, i) => (
                         <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#6B7280" }}>
                            <td style={{ padding: "12px 16px", color: "#0EA5B7", cursor: "pointer" }}>{row[0]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[1]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[2]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[3]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[4]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[5]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[6]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[7]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[8]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[9]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[10]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[11]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[12]}</td>
                            <td style={{ padding: "12px 16px" }}>
                               <span style={{ 
                                  background: row[13] === "Active" ? "#DCFCE7" : "#FEE2E2", 
                                  color: row[13] === "Active" ? "#166534" : "#991B1B", 
                                  padding: "2px 8px", 
                                  borderRadius: 4, 
                                  fontSize: "0.65rem", 
                                  fontWeight: 600,
                                  textTransform: "uppercase" 
                               }}>
                                  {row[13]}
                               </span>
                            </td>
                            <td style={{ padding: "12px 16px" }}>{row[14]}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                   {/* Pagination */}
                   <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#9CA3AF", fontSize: "0.8rem", background: "#fff" }}>
                      <span style={{ fontSize: "1.2rem", cursor: "pointer" }}>◀</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                         <span>Rows 1-57 of 57</span>
                         <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ cursor: "pointer" }}>&lt;</span>
                            <span style={{ cursor: "pointer" }}>&gt;</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        ) : activeCategory === "packages-addons" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
             <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: "0 0 24px 0" }}>Booked Packages & Add-Ons Report</h1>

             <div style={{ background: "#F0FDFA", border: "1px solid #CCFBF1", borderRadius: 8, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 600 }}>!</div>
                <span style={{ fontSize: "0.85rem", color: "#6B7280" }}>This report updates periodically. Recent activity may not be visible yet.</span>
             </div>

             {/* Filters */}
             <div style={{ marginBottom: 32 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Filters</h2>
                <div style={{ position: "relative" }}>
                   <button onClick={() => setActiveDropdown(activeDropdown === 'filters' ? null : 'filters')} style={{ height: 42, padding: "0 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.9rem", color: "#6B7280", cursor: "pointer", fontWeight: 500 }}>
                      Filters <span style={{ background: "#0EA5B7", color: "#fff", fontSize: "0.75rem", padding: "2px 8px", borderRadius: 12, fontWeight: 700 }}>0</span>
                   </button>
                </div>
             </div>

             {/* Summary */}
             <div style={{ marginBottom: 32 }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Summary</h2>
                <div style={{ display: "flex", gap: 16 }}>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Trips</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>6</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Packages</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>4</div>
                   </div>
                   <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 }}>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Add-Ons</div>
                      <div style={{ fontSize: "1.8rem", color: "#111827", fontWeight: 700 }}>16</div>
                   </div>
                   <div style={{ flex: 3 }} /> {/* Empty space to match layout */}
                </div>
             </div>

             {/* Packages & Add-Ons by Trips Table */}
             <div style={{ marginBottom: 48 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                   <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563" }}>Packages & Add-Ons by Trips</h2>
                   <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                     Export <span style={{ fontSize: "0.9rem" }}>↗</span>
                   </button>
                </div>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto" }}>
                   <table style={{ width: "100%", minWidth: 1200, borderCollapse: "collapse", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                     <thead>
                       <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip ID <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Departure Date <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Item Type <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Item Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Currency <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Booked Amount <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Max Capacity <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Booked <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Booked % <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                       </tr>
                     </thead>
                     <tbody>
                       {[
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "2026-08-22", "Add-on", "Cancellation Insurance", "EUR", "€270.00", "24", "3", "13%"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "2026-08-22", "Add-on", "Extra Night before the trip", "EUR", "€1,200.00", "-", "5", "0%"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "2026-08-22", "Add-on", "Use of individual room", "EUR", "€3,120.00", "10", "4", "40%"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "2026-08-22", "Add-on", "eSIM", "EUR", "€35.00", "-", "1", "0%"],
                         ["Architectural trip to Finland: Alva...", "T2608_Finland...", "2026-08-22", "Package", "Total price per person (in doubl...", "EUR", "€34,450.00", "20", "13", "65%"],
                         ["Architecture trip to China :...", "T2610_China", "2026-10-10", "Add-on", "Travel insurance", "EUR", "€150.00", "-", "1", "0%"],
                         ["Architecture trip to China :...", "T2610_China", "2026-10-10", "Add-on", "Use of individual room", "EUR", "€720.00", "-", "1", "0%"],
                         ["Architecture trip to China :...", "T2610_China", "2026-10-10", "Add-on", "e-SIM", "EUR", "€150.00", "-", "2", "0%"],
                         ["Architecture trip to China :...", "T2610_China", "2026-10-10", "Package", "Total price per person", "EUR", "€14,250.00", "20", "3", "15%"],
                         ["Le Corbusier Route: France and S...", "T2609_Ruta Le...", "2026-09-12", "Add-on", "Individual Airport Transfer - ON...", "EUR", "€600.00", "-", "8", "0%"],
                         ["Le Corbusier Route: France and S...", "T2609_Ruta Le...", "2026-09-12", "Add-on", "insurance", "EUR", "€80.00", "-", "1", "0%"],
                         ["Le Corbusier Route: France and S...", "T2609_Ruta Le...", "2026-09-12", "Add-on", "Single room supplement", "EUR", "€650.00", "-", "2", "0%"],
                         ["Le Corbusier Route: France and S...", "T2609_Ruta Le...", "2026-09-12", "Package", "Price per person in a double ro...", "EUR", "€11,900.00", "10", "5", "50%"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "2026-09-22", "Add-on", "Assurance annulation", "EUR", "€500.00", "-", "6", "0%"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "2026-09-22", "Add-on", "Supplement chambre individu...", "EUR", "€3,100.00", "-", "5", "0%"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "2026-09-22", "Add-on", "eSIM", "EUR", "€280.00", "-", "8", "0%"],
                         ["Planète Architecture_Islande", "T2609_ISLANDE", "2026-09-22", "Package", "Prix personne en chambre dou...", "EUR", "€72,240.00", "30", "28", "93%"],
                       ].map((row, i) => (
                         <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#6B7280" }}>
                            <td style={{ padding: "12px 16px", color: "#0EA5B7", cursor: "pointer" }}>{row[0]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[1]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[2]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[3]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[4]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[5]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[6]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[7]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[8]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[9]}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                   {/* Pagination */}
                   <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#9CA3AF", fontSize: "0.8rem", background: "#fff" }}>
                      <span style={{ fontSize: "1.2rem", cursor: "pointer" }}>◀</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                         <span>Rows 1-24 of 24</span>
                         <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ cursor: "pointer" }}>&lt;</span>
                            <span style={{ cursor: "pointer" }}>&gt;</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>

             {/* Packages Table */}
             <div style={{ marginBottom: 48 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                   <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563" }}>Packages</h2>
                   <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                     Export <span style={{ fontSize: "0.9rem" }}>↗</span>
                   </button>
                </div>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto" }}>
                   <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                     <thead>
                       <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Package Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Trips <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Booked <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Currency <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Booked Amount <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                       </tr>
                     </thead>
                     <tbody>
                       {[
                         ["Prix personne en chambre double", "1", "29", "EUR", "€72,240.00"],
                         ["Total price per person (in double room)", "2", "13", "EUR", "€34,450.00"],
                         ["Price per person in a double room", "2", "6", "EUR", "€16,000.00"],
                         ["Total price per person", "1", "3", "EUR", "€14,250.00"],
                       ].map((row, i) => (
                         <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#6B7280" }}>
                            <td style={{ padding: "12px 16px" }}>{row[0]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[1]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[2]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[3]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[4]}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                   {/* Pagination */}
                   <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#9CA3AF", fontSize: "0.8rem", background: "#fff" }}>
                      <span style={{ fontSize: "1.2rem", cursor: "pointer", visibility: "hidden" }}>◀</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                         <span>Rows 1-4 of 4</span>
                         <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ cursor: "pointer" }}>&lt;</span>
                            <span style={{ cursor: "pointer" }}>&gt;</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>

             {/* Add-Ons Table */}
             <div style={{ marginBottom: 48 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                   <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563" }}>Add-Ons</h2>
                   <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                     Export <span style={{ fontSize: "0.9rem" }}>↗</span>
                   </button>
                </div>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflowX: "auto" }}>
                   <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                     <thead>
                       <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Add-On Title <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Trips <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "center", fontWeight: 600, color: "#6B7280" }}>Booked <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Currency <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                         <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Booked Amount <span style={{ fontSize: "0.6rem" }}>▼</span></th>
                       </tr>
                     </thead>
                     <tbody>
                       {[
                         ["Use of individual room", "2", "5", "EUR", "€3,840.00"],
                         ["Supplement chambre individuelle", "1", "5", "EUR", "€3,100.00"],
                         ["Extra Night before the trip", "1", "5", "EUR", "€1,200.00"],
                         ["Single room supplement", "1", "2", "EUR", "€650.00"],
                         ["Individual Airport Transfer - ONE WAY", "1", "8", "EUR", "€600.00"],
                         ["Assurance annulation", "1", "6", "EUR", "€500.00"],
                         ["Room supplement", "1", "1", "EUR", "€500.00"],
                         ["eSIM", "1", "8", "EUR", "€280.00"],
                         ["Cancellation Insurance", "1", "3", "EUR", "€270.00"],
                         ["Airport transfer", "1", "2", "EUR", "€200.00"],
                         ["Travel insurance", "1", "1", "EUR", "€150.00"],
                         ["e-SIM", "1", "2", "EUR", "€150.00"],
                         ["insurance", "1", "1", "EUR", "€80.00"],
                       ].map((row, i) => (
                         <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#6B7280" }}>
                            <td style={{ padding: "12px 16px" }}>{row[0]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[1]}</td>
                            <td style={{ padding: "12px 16px", textAlign: "center" }}>{row[2]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[3]}</td>
                            <td style={{ padding: "12px 16px" }}>{row[4]}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                   {/* Pagination */}
                   <div style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", color: "#9CA3AF", fontSize: "0.8rem", background: "#fff" }}>
                      <span style={{ fontSize: "1.2rem", cursor: "pointer", visibility: "hidden" }}>◀</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                         <span>Rows 1-13 of 13</span>
                         <div style={{ display: "flex", gap: 8 }}>
                            <span style={{ cursor: "pointer" }}>&lt;</span>
                            <span style={{ cursor: "pointer" }}>&gt;</span>
                         </div>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        ) : activeCategory === "payments" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 24 }}>Payments Reporting</h1>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottom: "1px solid #E5E7EB" }}>
                 <div style={{ position: "relative" }}>
                    <button onClick={() => setActiveDropdown(activeDropdown === 'payments-filters' ? null : 'payments-filters')} style={{ height: 36, padding: "0 16px", display: "flex", alignItems: "center", gap: 24, border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", cursor: "pointer" }}>
                       Filters <span style={{ color: "#0EA5B7" }}>▴</span>
                    </button>
                    {activeDropdown === 'payments-filters' && (
                       <>
                          <div onClick={closeDropdown} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 90 }} />
                          <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, width: 280, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 100, padding: 16 }}>
                             <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                                <div style={{ fontWeight: 600, color: "#4B5563", fontSize: "0.9rem" }}>Filters</div>
                                <button style={{ background: "none", border: "none", fontSize: "0.75rem", color: "#6B7280", cursor: "pointer" }}>Clear All</button>
                             </div>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Date</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Payment Source</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Status</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Currency</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 16, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Trips</label>
                             <button onClick={closeDropdown} style={{ width: "100%", height: 36, background: "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Apply</button>
                          </div>
                       </>
                    )}
                 </div>
                <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                  Export <span style={{ fontSize: "1rem" }}>↗</span>
                </button>
              </div>
              {/* Table */}
              <div style={{ overflowX: "auto" }}>
                 <table style={{ width: "100%", minWidth: 1000, borderCollapse: "collapse", fontSize: "0.75rem" }}>
                   <thead>
                     <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Amount</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Customer</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Trip</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Date</th>
                     </tr>
                   </thead>
                   <tbody>
                      {[
                        ["€400.00", "EUR", "", "artchite@arquicpro.com", "South of France : Modern & Contemporary Arc...", "2026/05/20"],
                        ["€2,600.00", "EUR", "refunded", "debaudublon@gmail.com", "Professional Architecture trip to Barcelona", "2026/05/15"],
                        ["€390.00", "EUR", "", "jhecuna@coag.es", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/04"],
                        ["€390.00", "EUR", "", "arq.diego.mosquera@gma...", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "angeles.santos@udc.es", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "albertocamposbahamonde...", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "tfrago.arq@gmail.com", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "ceiros@gmail.com", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "pueyovarela.m@gmail.com", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€780.00", "EUR", "", "juanantoniovillanueva@g...", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "pablo.lopez.prat@gmail.com", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€390.00", "EUR", "", "arquitecto@emma.gal", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€780.00", "EUR", "", "lourdespe@consorciodesa...", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€1,170.00", "EUR", "", "beavazquezarooy@coag.es", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                        ["€780.00", "EUR", "", "miguel.rodriguez@coag.es", "COAG - Viaje Arquitectónico a Finlandia", "2026/05/03"],
                      ].map((row, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#4B5563" }}>
                           <td style={{ padding: "14px 24px", display: "flex", alignItems: "center", gap: 12 }}>
                              <span style={{ fontSize: "1rem", color: "#9CA3AF" }}>🏦</span>
                              <span style={{ fontWeight: 500 }}>{row[0]}</span>
                              <span>{row[1]}</span>
                              {row[2] && (
                                 <span style={{ background: "#F97316", color: "#fff", padding: "2px 6px", borderRadius: 4, fontSize: "0.65rem", fontWeight: 600 }}>{row[2]}</span>
                              )}
                           </td>
                           <td style={{ padding: "14px 24px" }}>{row[3]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[4]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[5]}</td>
                        </tr>
                      ))}
                   </tbody>
                 </table>
              </div>
            </div>
          </div>
        ) : activeCategory === "transactions" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 24 }}>Transaction Reporting</h1>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottom: "1px solid #E5E7EB" }}>
                 <div style={{ position: "relative" }}>
                    <button onClick={() => setActiveDropdown(activeDropdown === 'tx-filters' ? null : 'tx-filters')} style={{ height: 36, padding: "0 16px", display: "flex", alignItems: "center", gap: 24, border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", cursor: "pointer" }}>
                       Filters <span style={{ color: "#0EA5B7" }}>▴</span>
                    </button>
                    {activeDropdown === 'tx-filters' && (
                       <>
                          <div onClick={closeDropdown} style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 90 }} />
                          <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, width: 280, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 100, padding: 16 }}>
                             <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                                <div style={{ fontWeight: 600, color: "#4B5563", fontSize: "0.9rem" }}>Filters</div>
                                <button style={{ background: "none", border: "none", fontSize: "0.75rem", color: "#6B7280", cursor: "pointer" }}>Clear All</button>
                             </div>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Date</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Type</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 12, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Currency</label>
                             <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6B7280", marginBottom: 16, cursor: "pointer" }}><input type="checkbox" style={{ accentColor: "#22C55E" }} /> Trips</label>
                             <button onClick={closeDropdown} style={{ width: "100%", height: 36, background: "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Apply</button>
                          </div>
                       </>
                    )}
                 </div>
                 <div style={{ display: "flex", gap: 12 }}>
                   <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#fff", border: "1px solid #0EA5B7", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
                     QuickBooks CSV
                   </button>
                   <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                     Export <span style={{ fontSize: "1rem" }}>↗</span>
                   </button>
                 </div>
              </div>
              {/* Table */}
              <div style={{ overflowX: "auto" }}>
                 <table style={{ width: "100%", minWidth: 1000, borderCollapse: "collapse", fontSize: "0.75rem" }}>
                   <thead>
                     <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Type</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Currency</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Amount</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Net</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Fee</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Description</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Date</th>
                     </tr>
                   </thead>
                   <tbody>
                      {[
                        ["Payment", "EUR", "€12.80", "-", "-", "JOSE LUIS SANCHEZ for Architect...", "2026/06/10"],
                        ["Payment", "EUR", "€14.30", "-", "-", "Michael Mays for Architecture tri...", "2026/06/10"],
                        ["Payment", "EUR", "€51.35", "-", "-", "Delors Dubbin for Professional Ar...", "2026/06/10"],
                        ["Payment", "EUR", "€6.50", "-", "-", "Rafael Noguera Santamaria for ...", "2026/06/05"],
                        ["Payout", "EUR", "-€20,000.00", "-€20,000.00", "€0.00", "To account ending 7553", "2026/06/02"],
                        ["Payment", "EUR", "€2,643.00", "€2,670.00", "€27.00", "Patricia VARELA WEBER for COAG...", "2026/05/29"],
                        ["Payment", "EUR", "€1,197.60", "€1,210.00", "€12.40", "Michael Day for Architectural tri...", "2026/05/26"],
                        ["Payment", "EUR", "€1,261.95", "€1,275.00", "€13.05", "Michael Day for Architectural tri...", "2026/05/26"],
                        ["Payment", "EUR", "€0.00", "€400.00", "€0.00", "Concepcion RODRIGUEZ FERRER f...", "2026/05/20"],
                        ["Payment", "EUR", "€2,573.70", "€2,600.00", "€26.30", "Delors Dubbin for Professional Ar...", "2026/05/15"],
                        ["Payout", "EUR", "-€20,000.00", "-€20,000.00", "€0.00", "To account ending 7553", "2026/05/12"],
                        ["Payment", "EUR", "€385.80", "€390.00", "€4.20", "Tamara Fraga for COAG - Viaje ...", "2026/05/12"],
                        ["Payment", "EUR", "€385.80", "€390.00", "€4.20", "Pablo López Prat for COAG - Viaj...", "2026/05/12"],
                        ["Payment", "EUR", "€385.80", "€390.00", "€4.20", "manuel abelleira argibay for CO...", "2026/05/12"],
                        ["Payment", "EUR", "€385.80", "€390.00", "€4.20", "Ana Pena Roces for COAG - Viaj...", "2026/05/12"],
                        ["Payment", "EUR", "€385.80", "€390.00", "€4.20", "José Manuel López Suárez for C...", "2026/05/12"],
                        ["Payment", "EUR", "€385.80", "€390.00", "€4.20", "cmg arquitectura for COAG - Vi...", "2026/05/12"],
                        ["Payment", "EUR", "€3,058.80", "€3,090.00", "€31.20", "ALBERTO ESCOBAR MOLINERO for...", "2026/05/12"],
                      ].map((row, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#4B5563" }}>
                           <td style={{ padding: "14px 24px" }}>{row[0]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[1]}</td>
                           <td style={{ padding: "14px 24px", color: row[0] === 'Payout' ? "#4B5563" : "#0EA5B7" }}>{row[2]}</td>
                           <td style={{ padding: "14px 24px", color: row[0] === 'Payout' ? "#4B5563" : "#0EA5B7" }}>{row[3]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[4]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[5]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[6]}</td>
                        </tr>
                      ))}
                   </tbody>
                 </table>
              </div>
            </div>
          </div>
        ) : activeCategory === "transfers" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 24 }}>Transfers Reporting</h1>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottom: "1px solid #E5E7EB" }}>
                 <div style={{ position: "relative" }}>
                    <button onClick={() => setActiveDropdown(activeDropdown === 'transfers-filters' ? null : 'transfers-filters')} style={{ height: 36, padding: "0 16px", display: "flex", alignItems: "center", gap: 24, border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", cursor: "pointer" }}>
                       Filters <span style={{ color: "#0EA5B7" }}>▾</span>
                    </button>
                 </div>
                <button style={{ height: 36, padding: "0 16px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                  Export <span style={{ fontSize: "1rem" }}>↗</span>
                </button>
              </div>
              {/* Table */}
              <div style={{ overflowX: "auto" }}>
                 <table style={{ width: "100%", minWidth: 1000, borderCollapse: "collapse", fontSize: "0.75rem" }}>
                   <thead>
                     <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Amount</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Recipient</th>
                       <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Date</th>
                     </tr>
                   </thead>
                   <tbody>
                      {[
                        ["-€15,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/06/02"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/05/12"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/04/15"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/04/08"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/03/30"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/03/18"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/03/12"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/03/04"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/02/26"],
                        ["-€20,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/02/12"],
                        ["-€15,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/01/20"],
                        ["-€15,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2026/01/12"],
                        ["-€10,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2025/12/24"],
                        ["-€2,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2025/12/12"],
                        ["-€4,000.00", "EUR", "Artchitectours, REVOLUT BANK UAB, SUCURSAL EN...", "2025/12/11"],
                        ["-$1,000.00", "USD", "Arquitectura Ludica SL, Revolut Bank UAB, ****75...", "2025/12/09"],
                      ].map((row, i) => (
                        <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#4B5563" }}>
                           <td style={{ padding: "14px 24px", display: "flex", gap: 12 }}>
                              <span style={{ fontWeight: 500 }}>{row[0]}</span>
                              <span>{row[1]}</span>
                           </td>
                           <td style={{ padding: "14px 24px" }}>{row[2]}</td>
                           <td style={{ padding: "14px 24px" }}>{row[3]}</td>
                        </tr>
                      ))}
                   </tbody>
                 </table>
              </div>
            </div>
          </div>
        ) : activeCategory === "top-ups" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 24 }}>Top-up Reporting</h1>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {/* Toolbar */}
              <div style={{ padding: 16, borderBottom: "1px solid #E5E7EB" }}>
                 <div style={{ position: "relative", display: "inline-block" }}>
                    <button onClick={() => setActiveDropdown(activeDropdown === 'topups-filters' ? null : 'topups-filters')} style={{ height: 36, padding: "0 16px", display: "flex", alignItems: "center", gap: 24, border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", cursor: "pointer" }}>
                       Filters <span style={{ color: "#0EA5B7" }}>▾</span>
                    </button>
                 </div>
              </div>
              {/* Table */}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["Amount","Payment Source","Date"].map(h => (
                      <th key={h} style={{ padding: "14px 24px", textAlign: "center", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", width: "33%" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={3} style={{ padding: "48px 24px", color: "#6B7280", fontFamily: "inherit" }}>No results found</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : activeCategory === "cash-flow" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
             <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Cash Flow Dashboard</h1>
                <div style={{ display: "flex", gap: 12 }}>
                   <button style={{ height: 36, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#6B7280", fontFamily: "inherit", fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>Filter by Trip ▾</button>
                   <button style={{ height: 36, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#6B7280", fontFamily: "inherit", fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>USD ▾</button>
                </div>
             </div>

             <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                <div style={{ marginBottom: 24 }}>
                   <button style={{ height: 36, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#9CA3AF", fontFamily: "inherit", fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, width: 250, justifyContent: "space-between" }}>
                      📅 Select a range... <span>▾</span>
                   </button>
                </div>

                <div style={{ display: "flex", gap: 24, marginBottom: 24 }}>
                   {/* Payments Collected */}
                   <div style={{ flex: 1, border: "1px solid #E5E7EB", borderRadius: 8, padding: 20 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                         <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", letterSpacing: 0.5 }}>PAYMENTS COLLECTED</div>
                         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0EA5B7" }}>$1,844.94</span>
                            <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>ⓘ</span>
                         </div>
                      </div>
                      <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                         <div style={{ position: "absolute", top: 10, left: "50%", width: 8, height: 8, borderRadius: "50%", background: "#0EA5B7" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "25%" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "50%" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "75%" }} />
                         <div style={{ width: "100%", borderTop: "1px solid #E5E7EB", position: "absolute", bottom: 0 }} />
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#9CA3AF" }}>Feb 26</div>
                      </div>
                   </div>

                   {/* Available Balance / Payouts */}
                   <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                      <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 20, display: "flex", justifyContent: "space-between" }}>
                         <div>
                            <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 8 }}>Available Balance as of today</div>
                            <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#0EA5B7" }}>$844.94</div>
                         </div>
                         <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>ⓘ</span>
                      </div>
                      <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 20, flex: 1 }}>
                         <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                            <div>
                               <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 8 }}>Total Payouts as of today</div>
                               <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#0EA5B7" }}>-$1,000.00</div>
                            </div>
                            <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>ⓘ</span>
                         </div>
                         <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#6B7280", marginBottom: 12 }}>
                            <span>Local Payouts</span><span>-</span>
                         </div>
                         <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#6B7280", marginBottom: 12 }}>
                            <span>Wire Transfers</span><span style={{ fontWeight: 600 }}>-$1,000</span>
                         </div>
                         <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#6B7280", marginBottom: 12 }}>
                            <span>WeTravel Cards</span><span>-</span>
                         </div>
                         <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#6B7280" }}>
                            <span>Supplier Transfers</span><span>-</span>
                         </div>
                      </div>
                   </div>
                </div>

                <div style={{ display: "flex", gap: 24, marginBottom: 24 }}>
                   {/* Net Collected */}
                   <div style={{ flex: 1, border: "1px solid #E5E7EB", borderRadius: 8, padding: 20 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                         <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", letterSpacing: 0.5 }}>NET COLLECTED</div>
                         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "#22C55E" }}>$1,844.94</span>
                            <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>ⓘ</span>
                         </div>
                      </div>
                      <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                         <div style={{ position: "absolute", top: 10, left: "50%", width: 8, height: 8, borderRadius: "50%", background: "#22C55E" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "25%" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "50%" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "75%" }} />
                         <div style={{ width: "100%", borderTop: "1px solid #E5E7EB", position: "absolute", bottom: 0 }} />
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#9CA3AF" }}>Feb 26</div>
                      </div>
                   </div>
                   {/* Sales */}
                   <div style={{ flex: 1, border: "1px solid #E5E7EB", borderRadius: 8, padding: 20 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                         <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", letterSpacing: 0.5 }}>SALES</div>
                         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: "1.1rem", fontWeight: 700, color: "#3B82F6" }}>$1,000.00</span>
                            <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>ⓘ</span>
                         </div>
                      </div>
                      <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                         <div style={{ position: "absolute", top: 10, left: "50%", width: 8, height: 8, borderRadius: "50%", background: "#3B82F6" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "25%" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "50%" }} />
                         <div style={{ width: "100%", borderTop: "1px dashed #E5E7EB", position: "absolute", top: "75%" }} />
                         <div style={{ width: "100%", borderTop: "1px solid #E5E7EB", position: "absolute", bottom: 0 }} />
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#9CA3AF" }}>Feb 26</div>
                      </div>
                   </div>
                </div>

                {/* Grid stats */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 16 }}>
                   {[
                      { label: "Customers", val: "1" },
                      { label: "Cancelled Customers", val: "0" },
                      { label: "Disputes", val: "-" },
                      { label: "Refunds", val: "-" },
                      { label: "Add-on options", val: "0" },
                      { label: "Add-ons Canceled", val: "0" },
                      { label: "External Payments", val: "-" },
                      { label: "External Refunds", val: "-" },
                      { label: "Leads", val: "99" },
                      { label: "Leads Converted", val: "49" },
                      { label: "Revenue from Leads", val: "-" },
                      { label: "Contributions", val: "-" },
                      { label: "Waitlisted", val: "7" }
                   ].map((stat, i) => (
                      <div key={i} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, display: "flex", justifyContent: "space-between" }}>
                         <div>
                            <div style={{ fontSize: "0.75rem", color: "#6B7280", marginBottom: 8 }}>{stat.label}</div>
                            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#111827" }}>{stat.val}</div>
                         </div>
                         <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>ⓘ</span>
                      </div>
                   ))}
                </div>
             </div>
          </div>
        ) : activeCategory === "upcoming-payments" ? (
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>
             <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Upcoming Payments Dashboard</h1>
                <div style={{ display: "flex", gap: 12 }}>
                   <button style={{ height: 36, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#6B7280", fontFamily: "inherit", fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>Filter by Trip ▾</button>
                   <button style={{ height: 36, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#6B7280", fontFamily: "inherit", fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>EUR ▾</button>
                </div>
             </div>

             {/* Chart Box */}
             <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 32, marginBottom: 48, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
                   <div style={{ textAlign: "center", flex: 1, borderRight: "1px solid #E5E7EB" }}>
                      <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#EF4444", marginBottom: 4 }}>€5,121</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280", fontWeight: 500 }}>Past Due</div>
                   </div>
                   <div style={{ textAlign: "center", flex: 1, borderRight: "1px solid #E5E7EB" }}>
                      <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>-</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280", fontWeight: 500 }}>Upcoming Today</div>
                   </div>
                   <div style={{ textAlign: "center", flex: 1, borderRight: "1px solid #E5E7EB" }}>
                      <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>€0</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280", fontWeight: 500 }}>Upcoming This Week</div>
                   </div>
                   <div style={{ textAlign: "center", flex: 1 }}>
                      <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>€14,025</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280", fontWeight: 500 }}>Upcoming This Month</div>
                   </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                   <button style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#4B5563", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: 8 }}>
                      📅 Next 6 months (Includes L... <span>×</span>
                   </button>
                   <div style={{ display: "flex", gap: 16, fontSize: "0.75rem", color: "#6B7280", fontWeight: 500 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 10, height: 10, background: "#EF4444", borderRadius: 2 }}/> Past Due</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 6 }}><div style={{ width: 10, height: 10, background: "#A5D8E0", borderRadius: 2 }}/> Upcoming</span>
                   </div>
                </div>

                <div style={{ height: 300, position: "relative", paddingBottom: 24 }}>
                   {/* Y Axis */}
                   <div style={{ position: "absolute", left: 0, bottom: 24, top: 0, width: 40, display: "flex", flexDirection: "column", justifyContent: "space-between", fontSize: "0.7rem", color: "#9CA3AF" }}>
                      <span>€75.0k</span><span>€50.0k</span><span>€25.0k</span><span>€0.00</span>
                   </div>
                   {/* Grid lines */}
                   <div style={{ position: "absolute", left: 40, right: 0, bottom: 24, top: 0, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                      <div style={{ borderTop: "1px dashed #E5E7EB", width: "100%" }}/>
                      <div style={{ borderTop: "1px dashed #E5E7EB", width: "100%" }}/>
                      <div style={{ borderTop: "1px dashed #E5E7EB", width: "100%" }}/>
                      <div style={{ borderTop: "1px solid #E5E7EB", width: "100%" }}/>
                   </div>
                   {/* Bars */}
                   <div style={{ position: "absolute", left: 40, right: 0, bottom: 24, top: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-end", padding: "0 20px" }}>
                      {/* Jul 2026 */}
                      <div style={{ width: "12%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                         <div style={{ width: "100%", background: "#A5D8E0", height: 70, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "0.7rem", fontWeight: 600 }}>€14.0k</div>
                         <div style={{ width: "100%", background: "#EF4444", height: 10 }} />
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#6B7280" }}>Jul 2026</div>
                      </div>
                      {/* Aug 2026 */}
                      <div style={{ width: "12%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                         <div style={{ width: "100%", background: "#A5D8E0", height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "0.7rem", fontWeight: 600 }}>€45.2k</div>
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#6B7280" }}>Aug 2026</div>
                      </div>
                      {/* Sep 2026 */}
                      <div style={{ width: "12%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                         <div style={{ width: "100%", background: "#A5D8E0", height: 120, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "0.7rem", fontWeight: 600 }}>€25.6k</div>
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#6B7280" }}>Sep 2026</div>
                      </div>
                      {/* Oct 2026 */}
                      <div style={{ width: "12%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                         <div style={{ width: "100%", background: "#A5D8E0", height: 25, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "0.7rem", fontWeight: 600 }}>€5.5k</div>
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#6B7280" }}>Oct 2026</div>
                      </div>
                      {/* Nov 2026 */}
                      <div style={{ width: "12%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                         <div style={{ position: "absolute", bottom: -20, fontSize: "0.7rem", color: "#6B7280" }}>Nov 2026</div>
                      </div>
                   </div>
                </div>
             </div>

             {/* Upcoming Payments Table */}
             <div style={{ marginBottom: 48 }}>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Upcoming Payments</h2>
                <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                   <div style={{ padding: 16, borderBottom: "1px solid #E5E7EB" }}>
                      <button style={{ height: 36, padding: "0 16px", display: "flex", alignItems: "center", gap: 24, border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", cursor: "pointer" }}>
                         Filters <span style={{ color: "#0EA5B7" }}>▾</span>
                      </button>
                   </div>
                   <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", minWidth: 1000, borderCollapse: "collapse", fontSize: "0.8rem" }}>
                         <thead>
                           <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                             <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Amount</th>
                             <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Customer</th>
                             <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Trip</th>
                             <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#0EA5B7", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 4 }}>Date <span>▲</span></th>
                           </tr>
                         </thead>
                         <tbody>
                            {[
                              ["€620.00", "EUR", "stéphane Poiller", "s.poiller@origamiarchitect...", "Planète Architecture_Islande", "2026/03/15"],
                              ["€204.00", "EUR", "Isabelle Monet", "isabelle.monet@me.com", "Planète Architecture_Islande", "2026/03/20"],
                              ["€300.00", "EUR", "Bernard Corinne", "ca.rives@orange.fr", "South of France : Modern & Contemporary Arch...", "2026/03/23"],
                              ["€165.00", "EUR", "Valérie GALLET", "gillet.valerie@gmail.com", "Planète Architecture_Islande", "2026/03/30"],
                              ["€1,032.00", "EUR", "Valérie GALLET", "", "Planète Architecture_Islande", "2026/03/30"],
                            ].map((row, i) => (
                              <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", color: "#4B5563" }}>
                                 <td style={{ padding: "14px 24px", display: "flex", gap: 12 }}>
                                    <span style={{ fontWeight: 500 }}>{row[0]}</span>
                                    <span>{row[1]}</span>
                                 </td>
                                 <td style={{ padding: "14px 24px" }}>
                                    <div style={{ color: "#4B5563" }}>{row[2]}</div>
                                    {row[3] && <div style={{ color: "#9CA3AF", fontSize: "0.75rem" }}>{row[3]}</div>}
                                 </td>
                                 <td style={{ padding: "14px 24px" }}>
                                    <span style={{ color: "#0EA5B7", textDecoration: "underline", cursor: "pointer" }}>{row[4]}</span>
                                 </td>
                                 <td style={{ padding: "14px 24px" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                                       <span style={{ background: "#FEE2E2", color: "#EF4444", padding: "2px 8px", borderRadius: 4, fontSize: "0.65rem", fontWeight: 600 }}>Past Due</span>
                                       <span>{row[5]}</span>
                                       <span style={{ color: "#9CA3AF", cursor: "pointer", fontSize: "1.2rem" }}>⋮</span>
                                    </div>
                                 </td>
                              </tr>
                            ))}
                         </tbody>
                      </table>
                   </div>
                </div>
             </div>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {[...PERFORMANCE_CATEGORIES, ...PAYMENT_CATEGORIES].find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div style={{ background: "#4B5563", color: "#D1D5DB", padding: "48px 32px", marginTop: 48, borderRadius: 8, display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 32, fontSize: "0.8rem", lineHeight: 2 }}>
           <div>
              <div style={{ color: "#0EA5B7", fontWeight: 700, marginBottom: 16 }}>About WeTravel</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>About Us</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Contact Us</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Jobs</a></li>
              </ul>
           </div>
           <div>
              <div style={{ color: "#0EA5B7", fontWeight: 700, marginBottom: 16 }}>Resources</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Plans</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>How it works</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Help Center</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>FAQ for Operators</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>FAQ for Travelers</a></li>
              </ul>
           </div>
           <div>
              <div style={{ color: "#0EA5B7", fontWeight: 700, marginBottom: 16 }}>Solutions</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Travel Agencies</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Wellness Retreats</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Group Travel</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Custom Travel</a></li>
              </ul>
           </div>
           <div>
              <div style={{ color: "#0EA5B7", fontWeight: 700, marginBottom: 16 }}>Products</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Itinerary Builder</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Booking Management</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Inventory Management</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Payment Plans</a></li>
                 <li><a href="#" style={{ color: "#fff", textDecoration: "none" }}>Payment Processing</a></li>
              </ul>
           </div>
           <div style={{ gridColumn: "1 / -1", borderTop: "1px solid #6B7280", paddingTop: 24, marginTop: 24, fontSize: "0.75rem", display: "flex", gap: 24 }}>
              <span>© 2026 WeTravel</span>
              <a href="#" style={{ color: "#fff", textDecoration: "none" }}>Terms</a>
              <a href="#" style={{ color: "#fff", textDecoration: "none" }}>Privacy Policy</a>
              <a href="#" style={{ color: "#fff", textDecoration: "none" }}>Your Privacy Choices</a>
           </div>
        </div>
      </main>
    </DashboardShell>
  )
}
