import { useState } from "react"
import { DashboardShell } from "../components/DashboardShell"

const CATEGORIES = [
  { id: "balance",           label: "Balance" },
  { id: "business-payments", label: "Business Payments" },
  { id: "suppliers",         label: "Suppliers" },
  { id: "payout-accounts",   label: "Payout Accounts" },
  { id: "voyaria-cards",     label: "Voyaria Cards" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 700 : 500, color: active ? "#111827" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

export default function PaymentsPage() {
  const [activeCategory, setActiveCategory] = useState("balance")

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
                  {cat.label}
                  {active && <span style={{ color: "#6B7280" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px" }}>
        {activeCategory === "balance" ? (
          <>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: "1.25rem", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Balance</span>
                <span style={{ color: "#9CA3AF" }}>›</span>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#111827", margin: 0 }}>Overview</h1>
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                {["Request","Convert"].map(label => (
                  <button key={label} style={{ height: 40, padding: "0 20px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, color: "#1F2937", cursor: "pointer" }}>{label}</button>
                ))}
                <button style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>Transfer</button>
              </div>
            </div>

            {/* Currency Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 24, marginBottom: 48 }}>
              {/* USD */}
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 16, padding: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", height: 160, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", overflow: "hidden", border: "1px solid #E5E7EB", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#F9FAFB", fontSize: "1.2rem" }}>🇺🇸</div>
                <div>
                  <div style={{ fontFamily: "inherit", fontSize: "1.875rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>$0.00</div>
                  <div style={{ fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#6B7280" }}>USD</div>
                </div>
              </div>
              {/* EUR */}
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 16, padding: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", height: 160, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", overflow: "hidden", border: "1px solid #E5E7EB", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#F9FAFB", fontSize: "1.2rem" }}>🇪🇺</div>
                <div>
                  <div style={{ fontFamily: "inherit", fontSize: "1.875rem", fontWeight: 700, color: "#111827", marginBottom: 4 }}>€0.00</div>
                  <div style={{ fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#6B7280" }}>EUR</div>
                </div>
              </div>
              {/* Add currency */}
              <button style={{ height: 160, borderRadius: 16, border: "2px dashed #0EA5B7", background: "rgba(255,255,255,0.5)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, cursor: "pointer" }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", border: "2px solid #0EA5B7", display: "flex", alignItems: "center", justifyContent: "center", color: "#0EA5B7", fontSize: "1.5rem" }}>+</div>
                <span style={{ fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, color: "#1F2937" }}>Add a currency</span>
              </button>
            </div>

            {/* Recent Payments */}
            <h2 style={{ fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 600, color: "#111827", marginBottom: 24 }}>Recent Payments</h2>
            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["Amount","Customer","Trip"].map(h => (
                      <th key={h} style={{ padding: "14px 24px", textAlign: "left", fontWeight: 500, color: "#6B7280", fontFamily: "inherit" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={3} style={{ padding: "32px 24px", textAlign: "center", color: "#6B7280", fontFamily: "inherit" }}>No recent payments</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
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
