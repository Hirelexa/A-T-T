import { useNavigate, useLocation } from "react-router-dom"
import { useEffect } from "react"
import useTripsStore from "../features/my-trips/store/useTripsStore"
import { authApi } from "../lib/api"
import Logo from "./Logo"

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

  const hasToken = !!localStorage.getItem("artch.access_token")
  useEffect(() => { if (!stored && !hasToken) navigate("/signup") }, [])
  if (!stored && !hasToken) return null

  const displayName = stored?.name?.trim() || stored?.email?.split("@")[0] || "Guest"
  const initial = displayName[0]?.toUpperCase() || "U"
  const handleLogout = () => { authApi.logout(); navigate("/") }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f5f5f5", fontFamily: "inherit" }}>
      {/* Ticker */}
      <div style={{ background: "#fff", borderBottom: "1.5px solid #D0D0D0", borderTop: "1.5px solid #D0D0D0", padding: "7px 0", overflow: "hidden", flexShrink: 0 }}>
        <div className="ticker-inner" style={{ color: "#000", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em" }}>
          {["a","b","c"].map(k => (
            <span key={k} style={{ paddingRight: "4rem" }}>
              TRAVEL AGENCY EXPERT IN ARCHITECTURAL TRIPS · CURATED BY ARCHITECTS · ARCHITECTURAL, URBANISM AND DESIGN FOCUS · TRAVEL : LIVE THE ARCHITECTURE ·{" "}
            </span>
          ))}
        </div>
      </div>

      {/* Main header */}
      <header style={{ height: 64, background: "#fff", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, position: "sticky", top: 0, zIndex: 40 }}>
        <button onClick={() => navigate("/")} style={{ display: "flex", alignItems: "center", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
          <Logo height={44} />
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
      <footer style={{ background: "#000", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <Logo inverted height={42} />
        <nav style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {[{ label: "SIGN UP", path: "/" }, { label: "TRIPS", path: "/trips" }, { label: "TRAVEL SERVICES", path: "/travel-services" }, { label: "ABOUT US", path: "/about" }, { label: "CONTACT", path: "/contact" }].map(({ label, path }) => (
            <button key={label} onClick={() => navigate(path)} style={{ background: "none", border: "none", cursor: "pointer", color: "#fff", fontFamily: "inherit", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.1em", padding: 0, whiteSpace: "nowrap" }}>{label}</button>
          ))}
        </nav>
        <span style={{ color: "#888", fontSize: "0.75rem", fontFamily: "inherit", whiteSpace: "nowrap" }}>© Artchitectours. All rights reserved</span>
      </footer>
    </div>
  )
}
