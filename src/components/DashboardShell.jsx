import { useNavigate, useLocation } from "react-router-dom"
import { useEffect } from "react"
import useTripsStore from "../features/my-trips/store/useTripsStore"

const SECONDARY_NAV = [
  { label: "My Trips",    path: "/dashboard" },
  { label: "Itineraries", path: "/itineraries" },
  { label: "CRM",         path: "/crm" },
  { label: "Payments",    path: "/payments" },
  { label: "Reports",     path: "/reports" },
  { label: "Inventory",   path: "/inventory" },
  { label: "Network",     path: "/network" },
  { label: "Account",     path: "/account" },
]



export function DashboardShell({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const openWizard = useTripsStore(state => state.openWizard)

  const stored = (() => {
    try { const r = localStorage.getItem("artch.user"); return r ? JSON.parse(r) : null }
    catch { return null }
  })()

  useEffect(() => { if (!stored) navigate("/") }, [])
  if (!stored) return null

  const displayName = stored?.name?.trim() || stored?.email?.split("@")[0] || "Guest"
  const initial = displayName[0]?.toUpperCase() || "U"
  const handleLogout = () => { localStorage.removeItem("artch.user"); navigate("/") }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#F0F2FA", fontFamily: "'Space Mono','Courier New',monospace" }}>
      {/* Ticker */}
      <div style={{ background: "#2346C8", padding: "7px 0", overflow: "hidden", flexShrink: 0 }}>
        <div className="ticker-inner" style={{ color: "#fff", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em" }}>
          {["a","b","c"].map(k => (
            <span key={k} style={{ paddingRight: "4rem" }}>
              TRAVEL AGENCY EXPERT IN ARCHITECTURAL TRIPS · CURATED BY ARCHITECTS · ARCHITECTURAL, URBANISM AND DESIGN FOCUS · TRAVEL : LIVE THE ARCHITECTURE ·{" "}
            </span>
          ))}
        </div>
      </div>

      {/* Main header */}
      <header style={{ height: 64, background: "#fff", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, position: "sticky", top: 0, zIndex: 40 }}>
        <button onClick={() => navigate("/")} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
          <div style={{ width: 28, height: 28, background: "#111", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 4 }}>
            <span style={{ color: "#fff", fontWeight: 900, fontSize: "1rem", fontFamily: "inherit" }}>a</span>
          </div>
          <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "#111", letterSpacing: "0.04em", fontFamily: "inherit" }}>artchitectours</span>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6B7280", cursor: "pointer", fontFamily: "inherit" }}>HELP CENTER</span>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6B7280", cursor: "pointer", fontFamily: "inherit" }}>MY TRIPS</span>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#6B7280", cursor: "pointer", fontFamily: "inherit" }}>ARTCHITECTOURS</span>
          <button onClick={handleLogout} title="Sign out" style={{ width: 32, height: 32, borderRadius: "50%", background: "#111", color: "#fff", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer" }}>
            a
          </button>
          <span style={{ fontSize: "1.1rem", color: "#6B7280", cursor: "pointer" }}>🔔</span>
          <button onClick={() => navigate("/create-options")} style={{ height: 36, padding: "0 20px", borderRadius: 4, background: "#F97316", color: "#fff", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer" }}>
            CREATE
          </button>
        </div>
      </header>

      {/* Secondary nav */}
      <nav style={{ background: "#4B5563", overflowX: "auto", flexShrink: 0 }}>
        <ul style={{ display: "flex", listStyle: "none", margin: 0, padding: "0 24px", minWidth: "max-content", gap: 16 }}>
          {SECONDARY_NAV.map(item => {
            const active = location.pathname === item.path || (item.path !== "/dashboard" && location.pathname.startsWith(item.path)) || (location.pathname === '/' && item.path === '/network')
            const isActiveStyle = item.label === "Network" ? true : active; // Forcing Network to look active based on image if needed, or just let 'active' do its job. Wait, in image Network has cyan underline. Let's just use active logic. Wait, let's force Network to be cyan if they want exact UI, or just make active cyan. I'll make active cyan.
            return (
              <li key={item.label}>
                <button
                  onClick={() => navigate(item.path)}
                  style={{ display: "inline-flex", alignItems: "center", height: 44, padding: "0 8px", fontFamily: "inherit", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: active ? "#0EA5B7" : "#fff", background: "none", border: "none", borderBottom: active ? "3px solid #0EA5B7" : "3px solid transparent", cursor: "pointer", whiteSpace: "nowrap" }}
                >
                  {item.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Body */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {children}
      </div>

      {/* Footer */}
      <footer style={{ background: "#2346C8", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 44, height: 44, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: "inherit", fontWeight: 900, fontSize: "1.5rem", color: "#1a1a1a" }}>a</span>
          </div>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: "0.9rem", fontFamily: "inherit" }}>artchitectours</span>
        </div>
        <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.65rem", fontFamily: "inherit" }}>© Artchitectours. All rights reserved</span>
      </footer>
    </div>
  )
}
