import { useNavigate, useLocation } from "react-router-dom"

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

  const stored = (() => {
    try { const r = localStorage.getItem("artch.user"); return r ? JSON.parse(r) : null }
    catch { return null }
  })()

  if (!stored) { navigate("/"); return null }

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
      <header style={{ height: 64, background: "#fff", borderBottom: "2px solid #2346C8", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, position: "sticky", top: 0, zIndex: 40 }}>
        <button onClick={() => navigate("/")} style={{ display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
          <div style={{ width: 40, height: 40, background: "#111", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 4 }}>
            <span style={{ color: "#fff", fontWeight: 900, fontSize: "1.25rem", fontFamily: "inherit" }}>a</span>
          </div>
          <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "#2346C8", letterSpacing: "0.04em", fontFamily: "inherit" }}>artchitectours</span>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: "0.65rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#2346C8", fontFamily: "inherit" }}>
            {displayName}
          </span>
          <button onClick={() => navigate("/trips")} style={{ height: 36, padding: "0 16px", borderRadius: 999, background: "#E8554A", color: "#fff", fontFamily: "inherit", fontSize: "0.65rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", border: "none", cursor: "pointer" }}>
            + CREATE TRIP
          </button>
          <button onClick={handleLogout} title="Sign out" style={{ width: 36, height: 36, borderRadius: "50%", background: "#2346C8", color: "#fff", fontFamily: "inherit", fontSize: "0.65rem", fontWeight: 900, border: "none", cursor: "pointer" }}>
            {initial}
          </button>
        </div>
      </header>

      {/* Secondary nav */}
      <nav style={{ background: "#2346C8", overflowX: "auto", flexShrink: 0 }}>
        <ul style={{ display: "flex", listStyle: "none", margin: 0, padding: "0 16px", minWidth: "max-content" }}>
          {SECONDARY_NAV.map(item => {
            const active = location.pathname === item.path || (item.path !== "/dashboard" && location.pathname.startsWith(item.path))
            return (
              <li key={item.label}>
                <button
                  onClick={() => navigate(item.path)}
                  style={{ display: "inline-flex", alignItems: "center", height: 44, padding: "0 16px", fontFamily: "inherit", fontSize: "0.62rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: active ? "#fff" : "rgba(255,255,255,0.6)", borderBottom: active ? "3px solid #fff" : "3px solid transparent", background: "none", border: "none", borderBottom: active ? "3px solid #fff" : "3px solid transparent", cursor: "pointer", whiteSpace: "nowrap" }}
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
