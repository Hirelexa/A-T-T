import { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import Ticker from "./Ticker"
import Footer from "./Footer"
import { NavRail } from "./NavRail"
import { motion, AnimatePresence } from "framer-motion"
import LanguageSelector from "./LanguageSelector"
import { useLanguage } from "../i18n"
import { X } from "lucide-react"

const SIDEBAR_KEY = "artch.sidebarWidth"
const MIN_WIDTH = 220
const MAX_WIDTH = 480
const DEFAULT_WIDTH = 260

const NAV_ITEMS = [
  {
    label: "TRIPS", path: "/trips",
    sub: ["Next Departures", "Destinations", "Create Your Trip"],
  },
  {
    label: "TRAVEL SERVICES", path: "/travel-services",
    sub: ["Student Trips for Groups", "Trips for Professionals", "Tailor Made"],
  },
  {
    label: "CSR", path: "/csr/unicef-pymes-amigas",
    sub: ["UNICEF – Pymes Amigas", "CO2 Footprint"],
  },
  {
    label: "CONTACT", path: "/contact",
    sub: ["Company", "Clients", "Booking conditions", "Subscribe to our Newsletter"],
  },
]

const SUB_PATHS = {
  "Next Departures": "/passport",
  "Destinations": "/trips",
  "Create Your Trip": "/coming-soon",
  "Student Trips for Groups": "/services/student-trips",
  "Trips for Professionals": "/services/professionals",
  "Tailor Made": "/services/tailor-made",
  "UNICEF – Pymes Amigas": "/csr/unicef-pymes-amigas",
  "CO2 Footprint": "/csr/co2-footprint",
  "Company": "/contact/company",
  "Clients": "/contact/clients",
  "Booking conditions": "/contact/booking-conditions",
  "Subscribe to our Newsletter": "/contact/newsletter",
}

function HamburgerDrawer({ onClose }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useLanguage()
  const translateLabel = (lbl) => {
    if (!lbl) return ""
    const key = "nav." + lbl.toLowerCase()
      .replace(/ – /g, "_")
      .replace(/ - /g, "_")
      .replace(/ & /g, "_")
      .replace(/ /g, "_")
    return t(key, lbl)
  }
  const [expanded, setExpanded] = useState(null)

  const go = (path) => { navigate(path); onClose() }

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
          zIndex: 1000,
        }}
      />

      {/* Drawer */}
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
        style={{
          position: "fixed", top: 0, left: 0, bottom: 0,
          width: "300px", background: "#fff", zIndex: 1001,
          display: "flex", flexDirection: "column",
          boxShadow: "4px 0 24px rgba(0,0,0,0.18)",
          overflowY: "auto",
        }}
      >
        {/* Header */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "20px 24px", borderBottom: "1.5px solid #E8E8E8",
          background: "#000",
        }}>
          <span style={{
            fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700,
            letterSpacing: "0.18em", color: "#fff", textTransform: "uppercase",
          }}>
            {t("nav.menu", "Menu")}
          </span>
          <button onClick={onClose} style={{
            background: "none", border: "none", cursor: "pointer",
            color: "#fff", lineHeight: 1, padding: "2px 6px",
            fontFamily: "inherit", display: "flex",
          }} aria-label="Close"><X size={22} /></button>
        </div>

        {/* Nav items */}
        <div style={{ flex: 1, padding: "12px 0" }}>
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/")
            const isOpen = expanded === item.label

            return (
              <div key={item.label}>
                <div
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "14px 24px", cursor: "pointer",
                    borderLeft: isActive ? "3px solid #2563EB" : "3px solid transparent",
                    background: isActive ? "#FFF5F4" : "transparent",
                  }}
                  onClick={() => {
                    if (item.sub.length > 0) {
                      setExpanded(isOpen ? null : item.label)
                    } else {
                      go(item.path)
                    }
                  }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = "#F8F8F8" }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent" }}
                >
                  <span style={{
                    fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 700,
                    letterSpacing: "0.1em", color: isActive ? "#2563EB" : "#111",
                    textTransform: "uppercase",
                  }}>{translateLabel(item.label)}</span>
                  {item.sub.length > 0 && (
                    <span style={{
                      fontSize: "0.75rem", color: "#888",
                      transform: isOpen ? "rotate(90deg)" : "rotate(0deg)",
                      transition: "transform 0.2s",
                      display: "inline-block",
                    }}>›</span>
                  )}
                </div>

                {/* Sub items */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      style={{ overflow: "hidden", background: "#F8F8F8" }}
                    >
                      {item.sub.map((sub) => {
                        const subPath = SUB_PATHS[sub]
                        const subActive = subPath && location.pathname === subPath
                        return (
                          <div
                            key={sub}
                            onClick={() => subPath && go(subPath)}
                            style={{
                              padding: "11px 24px 11px 36px", cursor: "pointer",
                              fontFamily: "inherit", fontSize: "0.78rem",
                              color: subActive ? "#2563EB" : "#444",
                              fontWeight: subActive ? 700 : 400,
                              borderLeft: subActive ? "3px solid #2563EB" : "3px solid transparent",
                              letterSpacing: "0.04em",
                            }}
                            onMouseEnter={e => e.currentTarget.style.color = "#2563EB"}
                            onMouseLeave={e => e.currentTarget.style.color = subActive ? "#2563EB" : "#444"}
                          >
                            {translateLabel(sub)}
                          </div>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>

        {/* Footer in drawer */}
        <div style={{ padding: "20px 24px", borderTop: "1.5px solid #E8E8E8" }}>
          <p style={{ fontFamily: "inherit", fontSize: "0.65rem", color: "#aaa", margin: 0, letterSpacing: "0.05em" }}>
            ARTCHITECTOURS · Architecture Travel
          </p>
        </div>
      </motion.div>
    </>
  )
}

function useResizableSidebar() {
  const [width, setWidth] = useState(() => {
    try {
      const stored = localStorage.getItem(SIDEBAR_KEY)
      if (stored) {
        const n = parseInt(stored, 10)
        if (!isNaN(n)) return Math.min(Math.max(n, MIN_WIDTH), MAX_WIDTH)
      }
    } catch {}
    return DEFAULT_WIDTH
  })

  const [isResizing, setIsResizing] = useState(false)
  const sidebarRef = useRef(null)
  const startXRef = useRef(0)
  const startWidthRef = useRef(width)
  const liveWidthRef = useRef(width)

  const handleMouseDown = useCallback((e) => {
    e.preventDefault()
    startXRef.current = e.clientX
    startWidthRef.current = liveWidthRef.current
    setIsResizing(true)
  }, [])

  useEffect(() => {
    if (!isResizing) return
    const onMouseMove = (e) => {
      const delta = e.clientX - startXRef.current
      const next = Math.min(Math.max(startWidthRef.current - delta, MIN_WIDTH), MAX_WIDTH)
      liveWidthRef.current = next
      if (sidebarRef.current) sidebarRef.current.style.width = `${next}px`
    }
    const onMouseUp = () => {
      const final = liveWidthRef.current
      setWidth(final)
      try { localStorage.setItem(SIDEBAR_KEY, String(final)) } catch {}
      setIsResizing(false)
    }
    document.addEventListener("mousemove", onMouseMove)
    document.addEventListener("mouseup", onMouseUp)
    return () => {
      document.removeEventListener("mousemove", onMouseMove)
      document.removeEventListener("mouseup", onMouseUp)
    }
  }, [isResizing])

  useEffect(() => { liveWidthRef.current = width }, [width])
  return { width, isResizing, sidebarRef, handleMouseDown }
}

export default function PageLayout({
  children,
  activeTab,
  onTabChange,
  tripDetailNav = false,
  titleTicker = null,
  showNavRail = true,
  showFooterNav = true,
  onSignUpClick = null,
  authPanel = null,
  maxSubDepth = 1,
  footerStyle = {},
}) {
  const { width, isResizing, sidebarRef, handleMouseDown } = useResizableSidebar()
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        background: "#f5f5f5",
        userSelect: isResizing ? "none" : undefined,
        cursor: isResizing ? "col-resize" : undefined,
      }}
    >
      {isResizing && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, cursor: "col-resize" }} />
      )}

      {/* Hamburger toggle button — fixed left edge, vertically centred */}
      <button
        onClick={() => setDrawerOpen(true)}
        style={{
          position: "fixed", top: "50%", left: 0,
          transform: "translateY(-50%)",
          zIndex: 900,
          background: "#fff",
          border: "none",
          borderRight: "1.5px solid #E0E0E0",
          borderTop: "1.5px solid #E0E0E0",
          borderBottom: "1.5px solid #E0E0E0",
          borderRadius: "0 6px 6px 0",
          padding: "14px 10px",
          cursor: "pointer",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "5px",
          boxShadow: "2px 0 8px rgba(0,0,0,0.08)",
        }}
        title="Open menu"
        onMouseEnter={e => e.currentTarget.style.background = "#FFF5F4"}
        onMouseLeave={e => e.currentTarget.style.background = "#fff"}
      >
        <span style={{ display: "block", width: "20px", height: "2px", background: "#222", borderRadius: "2px" }} />
        <span style={{ display: "block", width: "20px", height: "2px", background: "#222", borderRadius: "2px" }} />
        <span style={{ display: "block", width: "20px", height: "2px", background: "#222", borderRadius: "2px" }} />
      </button>

      {/* Slide-out drawer */}
      <AnimatePresence>
        {drawerOpen && <HamburgerDrawer onClose={() => setDrawerOpen(false)} />}
      </AnimatePresence>

      <div style={{ position: "fixed", top: 12, right: 20, zIndex: 1000 }}>
        <LanguageSelector />
      </div>

      <Ticker />

      {titleTicker && (
        <div style={{ background: "#2563EB", padding: "10px 16px", overflow: "hidden" }}>
          <div
            className="ticker-inner"
            style={{ color: "#fff", fontSize: "calc(0.72rem + 10px)", fontWeight: 700, letterSpacing: "0.08em" }}
          >
            <span style={{ paddingRight: "3rem" }}>{titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp;</span>
            <span style={{ paddingRight: "3rem" }}>{titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp;</span>
          </div>
        </div>
      )}

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column" }}>
          {children}
        </div>

        {authPanel
          ? authPanel
          : showNavRail && (
              <div
                ref={sidebarRef}
                className="resizable-sidebar"
                style={{ width: `${width}px` }}
              >
                <div
                  className={`sidebar-resize-handle${isResizing ? " is-resizing" : ""}`}
                  onMouseDown={handleMouseDown}
                  title="Drag to resize"
                />
                <NavRail
                  activeTab={activeTab}
                  onTabChange={onTabChange}
                  tripDetailNav={tripDetailNav}
                  onSignUpClick={onSignUpClick}
                  maxSubDepth={maxSubDepth}
                />
              </div>
            )
        }
      </div>

      <Footer hideNav={!showFooterNav} style={footerStyle} />
    </motion.div>
  )
}
