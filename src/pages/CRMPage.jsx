import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { motion, AnimatePresence } from "framer-motion"

const CATEGORIES = [
  { id: "opportunities", label: "Opportunities" },
  { id: "contacts",      label: "Contacts" },
  { id: "fields",        label: "Fields" },
  { id: "email-settings",label: "Email Settings" },
]

const COLUMNS = [
  { id: "new",    label: "New",               count: 0, bg: "#E0F2FE", color: "#0284C7" },
  { id: "shared", label: "Itinerary Shared",  count: 0, bg: "#FFEDD5", color: "#C2410C" },
  { id: "booked", label: "Booked",            count: 0, bg: "#DCFCE7", color: "#15803D" },
  { id: "lost",   label: "Lost",              count: null, bg: "#FEE2E2", color: "#B91C1C" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 700 : 500, color: active ? "#111827" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

export default function CRMPage() {
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState("opportunities")
  const [view, setView] = useState("board")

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
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: "1.25rem", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>Opportunities</span>
            <span style={{ color: "#9CA3AF" }}>›</span>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#111827", margin: 0 }}>Opportunities</h1>
          </div>
          <button style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
            Create Opportunity
          </button>
        </div>

        {/* Action Row 1 */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }}>🔍</span>
            <input placeholder="Search by name, email, or phone" style={{ width: "100%", height: 44, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", outline: "none", background: "#fff", boxSizing: "border-box" }} />
          </div>
          <button style={{ height: 44, padding: "0 16px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#1F2937", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, minWidth: 140 }}>
            More Actions <span style={{ color: "#6B7280" }}>▾</span>
          </button>
          <button style={{ height: 44, padding: "0 16px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#1F2937", cursor: "pointer" }}>
            Settings
          </button>
        </div>

        {/* Action Row 2 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            {[
              { label: "↕ Date created: Latest", minW: 180 },
              { label: "Trips", minW: 100 },
              { label: "Assigned To", minW: 140 },
            ].map(({ label, minW }) => (
              <button key={label} style={{ height: 44, padding: "0 14px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#1F2937", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, minWidth: minW }}>
                <span style={{ flex: 1, textAlign: "left" }}>{label}</span> <span style={{ color: "#6B7280" }}>▾</span>
              </button>
            ))}
            <button style={{ height: 44, padding: "0 14px", border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", color: "#1F2937", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              ⊟ More Filters
              <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", fontSize: "0.65rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>1</span>
            </button>
            <button style={{ background: "none", border: "none", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, cursor: "pointer" }}>Clear filters</button>
          </div>
          {/* Board / List toggle */}
          <div style={{ display: "inline-flex", border: "1.5px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
            {[["board","⊞ Board"],["list","☰ List"]].map(([v, label]) => (
              <button key={v} onClick={() => setView(v)} style={{ padding: "0 16px", height: 44, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", borderLeft: v === "list" ? "1.5px solid #E5E7EB" : "none", cursor: "pointer", background: view === v ? "#0EA5B7" : "#fff", color: view === v ? "#fff" : "#4B5563" }}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Kanban / sub-view */}
        {activeCategory === "opportunities" ? (
          <div style={{ flex: 1, overflowX: "auto", paddingBottom: 16 }}>
            <div style={{ display: "flex", gap: 16, height: "100%", minWidth: "max-content" }}>
              {COLUMNS.map(col => (
                <div key={col.id} style={{ width: 320, display: "flex", flexDirection: "column", background: "#F9FAFB", borderRadius: 12, border: "1px solid #E5E7EB", padding: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, padding: "0 4px" }}>
                    <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 6, background: col.bg, color: col.color, fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "inherit" }}>
                      {col.label}
                    </span>
                    {col.count !== null && <span style={{ fontSize: "0.82rem", color: "#9CA3AF", fontFamily: "inherit" }}>{col.count}</span>}
                  </div>
                  <div style={{ flex: 1, borderRadius: 8, border: "2px dashed #E5E7EB", background: "rgba(255,255,255,0.5)" }} />
                </div>
              ))}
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
