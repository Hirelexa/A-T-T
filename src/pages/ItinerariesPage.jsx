import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"

const CATEGORIES = [
  { id: "itineraries", label: "Itineraries", count: 2 },
  { id: "library",     label: "Library" },
  { id: "archived",    label: "Archived Itineraries" },
]

const MOCK_DATA = [
  { name: "Proposal Sample",   customer: "", status: "Draft", owner: "AH", lastUpdated: "Yesterday, 16:00" },
  { name: "Day-by-day Sample", customer: "", status: "Draft", owner: "AH", lastUpdated: "2026/04/29, 14:55" },
]

const s = { /* shared inline style helpers */
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 700 : 500, color: active ? "#111827" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

export default function ItinerariesPage() {
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState("itineraries")
  const [view, setView] = useState("list")

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {cat.label}
                    {cat.count !== undefined && <span style={{ fontSize: "0.75rem", color: active ? "#111827" : "#9CA3AF" }}>({cat.count})</span>}
                  </span>
                  {active && <span style={{ color: "#6B7280" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px" }}>
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#111827", margin: 0 }}>Itineraries</h1>
          <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
            {[["list","List view"],["card","Card view"]].map(([v, label]) => (
              <button key={v} onClick={() => setView(v)} style={{ padding: "0 16px", height: 36, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", borderLeft: v === "card" ? "1px solid #E5E7EB" : "none", cursor: "pointer", background: view === v ? "#0EA5B7" : "#fff", color: view === v ? "#fff" : "#4B5563" }}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Action row */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 400 }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }}>🔍</span>
            <input placeholder="Search for itineraries and customers" style={{ width: "100%", height: 44, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", outline: "none", background: "#fff", boxSizing: "border-box" }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button style={{ height: 44, padding: "0 16px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#1F2937", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              Filters <span style={{ color: "#6B7280" }}>▾</span>
            </button>
            <button style={{ height: 44, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#7C3AED", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              ✦ Smart Import
            </button>
            <button onClick={() => navigate("/trips")} style={{ height: 44, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              + Create New Itinerary
            </button>
          </div>
        </div>

        {/* Table / sub-view */}
        {activeCategory === "itineraries" ? (
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
              <thead>
                <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                  {["Name","Customer","Status","Owner","Last Updated",""].map(h => (
                    <th key={h} style={{ padding: "14px 24px", textAlign: h === "" ? "right" : "left", fontWeight: 500, color: "#6B7280", fontFamily: "inherit" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MOCK_DATA.map((row, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                    onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                  >
                    <td style={{ padding: "14px 24px", fontWeight: 500, color: "#111827", fontFamily: "inherit" }}>{row.name}</td>
                    <td style={{ padding: "14px 24px", color: "#6B7280", fontFamily: "inherit" }}>{row.customer}</td>
                    <td style={{ padding: "14px 24px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", borderRadius: 6, background: "#E0F2FE", color: "#0369A1", fontSize: "0.75rem", fontWeight: 500, border: "1px solid #BAE6FD", fontFamily: "inherit" }}>
                        {row.status} ▾
                      </span>
                    </td>
                    <td style={{ padding: "14px 24px" }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.72rem", fontWeight: 700, fontFamily: "inherit" }}>{row.owner}</div>
                    </td>
                    <td style={{ padding: "14px 24px", color: "#4B5563", fontFamily: "inherit" }}>{row.lastUpdated}</td>
                    <td style={{ padding: "14px 24px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 12, color: "#6B7280" }}>
                        <button style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.9rem" }} title="Edit">✏️</button>
                        <button style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.9rem" }} title="View">👁</button>
                        <button style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.9rem" }} title="More">⋮</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {CATEGORIES.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>
    </DashboardShell>
  )
}
