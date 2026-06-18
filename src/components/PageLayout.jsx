import { useState, useEffect, useRef, useCallback } from "react"
import Ticker from "./Ticker"
import Footer from "./Footer"
import { NavRail } from "./NavRail"
import { motion } from "framer-motion"

const SIDEBAR_KEY = "artch.sidebarWidth"
const MIN_WIDTH = 220
const MAX_WIDTH = 480
const DEFAULT_WIDTH = 260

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
  showNavRail = false,
  showFooterNav = true,
  onSignUpClick = null,
  authPanel = null,
  maxSubDepth = 1,
  footerStyle = {},
}) {
  const { width, isResizing, sidebarRef, handleMouseDown } = useResizableSidebar()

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
      {/* Full-screen drag overlay — prevents iframes/media from stealing events */}
      {isResizing && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9999, cursor: "col-resize" }} />
      )}

      <Ticker />

      {titleTicker && (
        <div style={{ background: "#E8554A", padding: "10px 16px", overflow: "hidden" }}>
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
