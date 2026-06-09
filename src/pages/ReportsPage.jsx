import { useState } from "react"
import { DashboardShell } from "../components/DashboardShell"

const CATEGORIES = [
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
  const [activeCategory, setActiveCategory] = useState("payments")

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <p style={{ fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#6B7280", margin: "0 0 12px 4px", fontFamily: "inherit" }}>Payment Reports</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {CATEGORIES.map(cat => {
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
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px" }}>
        {activeCategory === "payments" ? (
          <div style={{ maxWidth: 960, margin: "0 auto" }}>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", marginBottom: 24 }}>Payments Reporting</h1>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottom: "1px solid #E5E7EB" }}>
                <button style={{ height: 36, padding: "0 16px", display: "flex", alignItems: "center", gap: 24, border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", cursor: "pointer" }}>
                  Filters <span style={{ color: "#0EA5B7" }}>▾</span>
                </button>
                <button style={{ height: 36, padding: "0 16px", borderRadius: 4, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                  Export ↗
                </button>
              </div>
              {/* Table */}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["Amount","Customer","Trip","Date"].map(h => (
                      <th key={h} style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", width: "25%" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={4} style={{ padding: "48px 24px", color: "#6B7280", fontFamily: "inherit" }}>No results found</td>
                  </tr>
                </tbody>
              </table>
            </div>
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
