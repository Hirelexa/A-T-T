import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import Logo from "./Logo"
import { ChevronUp } from "lucide-react"

const FOOTER_NAV = [
  { label: "SIGN UP", path: "/", sub: [] },
  {
    label: "TRIPS", path: "/trips",
    sub: [
      { label: "Next Departures", path: "/passport" },
      { label: "Destinations", path: "/trips" },
      { label: "Create Your Trip", path: "/coming-soon" },
    ],
  },
  {
    label: "TRAVEL SERVICES", path: "/travel-services",
    sub: [
      { label: "Student Trips for Groups", path: "/services/student-trips" },
      { label: "Trips for Professionals", path: "/services/professionals" },
      { label: "Tailor Made", path: "/services/tailor-made" },
    ],
  },
  {
    label: "CSR", path: "/csr/unicef-pymes-amigas",
    sub: [
      { label: "UNICEF – Pymes Amigas", path: "/csr/unicef-pymes-amigas" },
      { label: "CO2 Footprint", path: "/csr/co2-footprint" },
    ],
  },
  {
    label: "CONTACT", path: "/contact",
    sub: [
      { label: "Company", path: "/contact/company" },
      { label: "Clients", path: "/contact/clients" },
      { label: "Booking conditions", path: "/contact/booking-conditions" },
      { label: "Subscribe to our Newsletter", path: "/contact/newsletter" },
    ],
  },
]

function findActiveModule(pathname) {
  for (const item of FOOTER_NAV) {
    if (item.sub.length === 0) continue
    if (pathname === item.path) return item
    if (item.sub.some(s => pathname === s.path)) return item
    if (item.path !== "/" && pathname.startsWith(item.path + "/")) return item
  }
  return null
}

export default function Footer({ hideNav = false, style = {} }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [hovered, setHovered] = useState(null)

  const activeModule = findActiveModule(location.pathname)

  return (
    <footer style={{ background: "#000", flexShrink: 0, position: "relative", zIndex: 100, overflow: "visible", ...style }}>
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "22px 32px",
      }}>
        <div style={{ cursor: "pointer", flexShrink: 0 }} onClick={() => navigate("/")}>
          <Logo inverted height={38} />
        </div>

        {!hideNav && (
          <nav style={{ display: "flex", alignItems: "center", gap: 36 }}>
            {activeModule ? (
              /* Context-aware nav: show active module label + its sub-items flat */
              <>
                {/* Parent module label */}
                <button
                  onClick={() => navigate(activeModule.path)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#fff",
                    fontFamily: "inherit",
                    fontSize: "0.62rem",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    padding: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {activeModule.label}
                </button>

                {/* Divider */}
                <span style={{ color: "#444", fontSize: "0.7rem" }}>›</span>

                {/* Sub-items flat, active one highlighted */}
                {activeModule.sub.map(({ label, path }) => {
                  const isActive = location.pathname === path
                  return (
                    <button
                      key={label}
                      onClick={() => navigate(path)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: isActive ? "#2563EB" : "#ccc",
                        fontFamily: "inherit",
                        fontSize: "0.62rem",
                        fontWeight: isActive ? 700 : 400,
                        letterSpacing: "0.05em",
                        padding: 0,
                        whiteSpace: "nowrap",
                        transition: "color 0.15s",
                      }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = "#fff" }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = "#ccc" }}
                    >
                      {label}
                    </button>
                  )
                })}
              </>
            ) : (
              /* Default: show all top-level items with hover dropdowns */
              FOOTER_NAV.map((item) => (
                <div
                  key={item.label}
                  style={{ position: "relative" }}
                  onMouseEnter={() => item.sub.length > 0 && setHovered(item.label)}
                  onMouseLeave={() => setHovered(null)}
                >
                  {hovered === item.label && item.sub.length > 0 && (
                    <div style={{
                      position: "absolute",
                      bottom: "100%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      paddingBottom: 8,
                      zIndex: 200,
                    }}>
                      <div style={{
                        background: "#111",
                        border: "1px solid #2a2a2a",
                        borderRadius: 6,
                        padding: "8px 0",
                        minWidth: 190,
                        boxShadow: "0 -4px 20px rgba(0,0,0,0.5)",
                        whiteSpace: "nowrap",
                      }}>
                        {item.sub.map(({ label, path }) => (
                          <button
                            key={label}
                            onClick={() => { navigate(path); setHovered(null) }}
                            style={{
                              display: "block",
                              width: "100%",
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              color: "#aaa",
                              fontFamily: "inherit",
                              fontSize: "0.65rem",
                              fontWeight: 400,
                              letterSpacing: "0.05em",
                              padding: "8px 18px",
                              textAlign: "left",
                              transition: "color 0.15s, background 0.15s",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "#1e1e1e" }}
                            onMouseLeave={e => { e.currentTarget.style.color = "#aaa"; e.currentTarget.style.background = "none" }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => navigate(item.path)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: hovered === item.label ? "#fff" : "#ccc",
                      fontFamily: "inherit",
                      fontSize: "0.62rem",
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      padding: 0,
                      whiteSpace: "nowrap",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                      transition: "color 0.15s",
                    }}
                  >
                    {item.label}
                    {item.sub.length > 0 && (
                      <ChevronUp size={11} style={{ opacity: 0.6 }} />
                    )}
                  </button>
                </div>
              ))
            )}
          </nav>
        )}

        <span style={{ color: "#fff", fontSize: "0.75rem", letterSpacing: "0.04em", fontFamily: "inherit", whiteSpace: "nowrap" }}>
          © Artchitectours. All rights reserved
        </span>
      </div>
    </footer>
  )
}
