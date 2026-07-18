import { useNavigate, useLocation } from "react-router-dom"
import { useEffect, useState, useRef } from "react"
import useTripsStore from "../features/my-trips/store/useTripsStore"
import { authApi, isAdmin } from "../lib/api"
import Logo from "./Logo"
import Footer from "./Footer"

const MAIN_NAV = [
  { label: "My Trips",    path: "/dashboard" },
  { label: "Itineraries", path: "/itineraries" },
  { label: "CRM",         path: "/crm" },
  { label: "Payments",    path: "/payments" },
  { label: "Reports",     path: "/reports" },
  { label: "Inventory",   path: "/inventory" },
  { label: "Destinations",path: "/create-destination" },
  { label: "Network",     path: "/network" },
  { label: "Guides",      path: "/guides",   adminOnly: true },
  { label: "Suppliers",   path: "/suppliers",adminOnly: true },
  { label: "Content",     path: "/content",  adminOnly: true },
  { label: "Users",       path: "/users",    adminOnly: true },
]

export function DashboardShell({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)

  const stored = (() => {
    try { const r = localStorage.getItem("artch.user"); return r ? JSON.parse(r) : null }
    catch { return null }
  })()

  const hasToken = !!localStorage.getItem("artch.access_token")
  useEffect(() => { if (!stored && !hasToken) navigate("/") }, [])
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  if (!stored && !hasToken) return null

  const displayName = stored?.name?.trim() || stored?.email?.split("@")[0] || "Guest"
  const initial = displayName[0]?.toUpperCase() || "U"
  const handleLogout = () => { authApi.logout(); navigate("/") }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f5f5f5", fontFamily: "inherit" }}>
      {/* Main header */}
      <header style={{ height: 64, background: "#fff", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, position: "sticky", top: 0, zIndex: 40, borderBottom: "1px solid #e5e7eb" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <button onClick={() => navigate("/dashboard")} style={{ display: "flex", alignItems: "center", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <Logo height={44} />
          </button>
          
          <nav style={{ overflowX: "auto", scrollbarWidth: "none", msOverflowStyle: "none", display: "flex", alignItems: "center" }}>
            <style dangerouslySetInnerHTML={{__html: `
              nav::-webkit-scrollbar {
                display: none;
              }
            `}} />
            <ul style={{ display: "flex", listStyle: "none", margin: 0, padding: 0, gap: 24 }}>
              {MAIN_NAV.filter(item => !item.adminOnly || isAdmin()).map(item => {
                const active = location.pathname === item.path || (item.path !== "/dashboard" && location.pathname.startsWith(item.path)) || (location.pathname === '/' && item.path === '/network')
                return (
                  <li key={item.label}>
                    <button
                      onClick={() => navigate(item.path)}
                      style={{ 
                        display: "inline-flex", alignItems: "center", height: 64, padding: "0 4px", fontFamily: "inherit", 
                        fontSize: "0.85rem", fontWeight: 600, color: active ? "#0EA5B7" : "#4B5563", 
                        background: "none", border: "none", borderBottom: active ? "3px solid #0EA5B7" : "3px solid transparent", 
                        cursor: "pointer", whiteSpace: "nowrap", transition: "color 0.2s" 
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div ref={dropdownRef} style={{ position: "relative" }}>
            <button 
              onClick={() => setDropdownOpen(!dropdownOpen)} 
              title="Profile menu" 
              style={{ width: 32, height: 32, borderRadius: "50%", background: "#111", color: "#fff", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              {initial}
            </button>
            {dropdownOpen && (
              <div style={{ position: "absolute", top: "100%", right: 0, marginTop: 8, width: 200, background: "#fff", borderRadius: 8, boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)", border: "1px solid #e5e7eb", py: 1, zIndex: 50, overflow: "hidden" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid #e5e7eb" }}>
                  <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#111" }}>{displayName}</div>
                </div>
                <div style={{ padding: "4px 0" }}>
                  <button onClick={() => { navigate("/account"); setDropdownOpen(false) }} style={{ width: "100%", textAlign: "left", padding: "8px 16px", background: "none", border: "none", fontSize: "0.875rem", color: "#4B5563", cursor: "pointer" }}>Account</button>
                  <button onClick={() => setDropdownOpen(false)} style={{ width: "100%", textAlign: "left", padding: "8px 16px", background: "none", border: "none", fontSize: "0.875rem", color: "#4B5563", cursor: "pointer" }}>Help Center</button>
                  <button onClick={() => setDropdownOpen(false)} style={{ width: "100%", textAlign: "left", padding: "8px 16px", background: "none", border: "none", fontSize: "0.875rem", color: "#4B5563", cursor: "pointer" }}>Artchitectours</button>
                </div>
                <div style={{ padding: "4px 0", borderTop: "1px solid #e5e7eb" }}>
                  <button onClick={handleLogout} style={{ width: "100%", textAlign: "left", padding: "8px 16px", background: "none", border: "none", fontSize: "0.875rem", color: "#EF4444", cursor: "pointer", fontWeight: 500 }}>Sign out</button>
                </div>
              </div>
            )}
          </div>
          <span style={{ fontSize: "1.1rem", color: "#6B7280", cursor: "pointer" }}>🔔</span>
          <button onClick={() => navigate("/create-options")} style={{ height: 36, padding: "0 20px", borderRadius: 4, background: "#F97316", color: "#fff", fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer", transition: "background 0.2s" }}>
            CREATE
          </button>
        </div>
      </header>

      {/* Body */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {children}
      </div>

      {/* Footer hidden per user request */}
      {/* <Footer /> */}
    </div>
  )
}

