import React, { useState, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"

const MAIN_TABS = [
  {
    label: "SIGN UP",
    path: "/signup",
    sub: [],
  },
  {
    label: "TRIPS",
    path: "/trips",
    sub: ["NEXT DEPARTURES", "DESTINATIONS", "CREATE YOUR TRIP"],
  },
  {
    label: "TRAVEL SERVICES",
    path: "/travel-services",
    sub: [],
  },
  {
    label: "ABOUT US",
    path: "/about",
    sub: ["OUR MISSION", "REVIEWS", "CRS"],
  },
  {
    label: "CONTACT",
    path: "/contact",
    sub: ["GET IN TOUCH", "SOCIAL MEDIA", "ARTCHITECTOURS PASSPORT", "SUBSCRIBE NEWSLETTER"],
  },
]

export function NavRail({ activeTab, onTabChange, onSignUpClick }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [openTab, setOpenTab] = useState(() => {
    return location.pathname === "/" ? null : activeTab
  })

  useEffect(() => {
    if (location.pathname === "/") {
      setOpenTab(null)
    } else {
      setOpenTab(activeTab)
    }
  }, [activeTab, location.pathname])

  const handleTab = (tabObj) => {
    const { label, path, sub } = tabObj
    if (sub.length === 0) {
      if (label === "SIGN UP" && onSignUpClick) { onSignUpClick(); return; }
      onTabChange && onTabChange(label)
      if (path) navigate(path)
    } else {
      if (openTab === label) {
        onTabChange && onTabChange(label)
        if (path) navigate(path)
      } else {
        setOpenTab(label)
      }
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "row", flexShrink: 0, alignItems: "stretch" }}>
      {MAIN_TABS.map((tab, index) => {
        const isActive = activeTab === tab.label
        const isOpen = openTab === tab.label
        const isLast = index === MAIN_TABS.length - 1
        return (
          <div key={tab.label} style={{ position: "relative", display: "flex", flexDirection: "column", alignSelf: "stretch" }}>
            {/* Column (full height via flex-1) */}
            <div
              className="nav-col"
              onClick={() => handleTab(tab)}
            >
              {/* Capsule Container */}
              <div
                className="nav-capsule"
                style={{
                  background: isActive ? "#FC6A56" : "#E8EDF5",
                }}
              >
                <span
                  className="dot"
                  style={{ background: isActive ? "#fff" : "#2346C8" }}
                />
                <span
                  className="vert-text"
                  style={{ fontSize: "calc(0.68rem + 10px)", color: "#2346C8" }}
                >
                  {tab.label}
                </span>
              </div>

              {/* Sub-items block (in-flow, centered below capsule) */}
              {isOpen && tab.sub.length > 0 && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "8px",
                    marginTop: "16px",
                    width: "100%",
                    zIndex: 200,
                    transform: isLast ? "translateX(-19px)" : "none",
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {tab.sub.map((s) => (
                    <button
                      key={s}
                      className="pill-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        onTabChange && onTabChange(tab.label)
                        if (tab.path) navigate(tab.path)
                      }}
                      style={{
                        fontSize: "calc(0.56rem + 5px)",
                        padding: "6px 4px",
                        width: "90px",
                        textAlign: "center",
                        display: "block",
                        whiteSpace: "normal",
                        wordBreak: "break-word",
                        lineHeight: "1.1",
                        boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
                        borderRadius: "4px",
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
