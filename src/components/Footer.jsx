import { useState } from "react"
import { useNavigate } from "react-router-dom"
import Logo from "./Logo"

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
    label: "ABOUT US", path: "/about",
    sub: [
      { label: "Our Mission", path: "/about" },
      { label: "Reviews", path: "/coming-soon" },
      { label: "CRS", path: "/coming-soon" },
    ],
  },
  {
    label: "CONTACT", path: "/contact",
    sub: [
      { label: "Get in Touch", path: "/contact" },
      { label: "Social Media", path: "/coming-soon" },
      { label: "Artchitectours Passport", path: "/coming-soon" },
      { label: "Subscribe Newsletter", path: "/coming-soon" },
    ],
  },
]

export default function Footer({ hideNav = false, style = {} }) {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(null)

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
            {FOOTER_NAV.map((item) => (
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
                    <span style={{ fontSize: "0.5rem", opacity: 0.6 }}>▲</span>
                  )}
                </button>
              </div>
            ))}
          </nav>
        )}

        <span style={{ color: "#fff", fontSize: "0.75rem", letterSpacing: "0.04em", fontFamily: "inherit", whiteSpace: "nowrap" }}>
          © Artchitectours. All rights reserved
        </span>
      </div>
    </footer>
  )
}
