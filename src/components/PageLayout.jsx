import Ticker from "./Ticker"
import Footer from "./Footer"
import { NavRail } from "./NavRail"
import { motion } from "framer-motion"

export default function PageLayout({ children, activeTab, onTabChange, tripDetailNav = false, titleTicker = null, showNavRail = true, onSignUpClick = null, authPanel = null }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        background: "#f0f2fa",
      }}
    >
      {/* Top ticker */}
      <Ticker />

      {/* Title ticker (trip detail page) */}
      {titleTicker && (
        <div
          style={{
            background: "#E8554A",
            padding: "10px 16px",
            overflow: "hidden",
          }}
        >
          <div
            className="ticker-inner"
            style={{ color: "#fff", fontSize: "calc(0.72rem + 10px)", fontWeight: 700, letterSpacing: "0.08em" }}
          >
            <span style={{ paddingRight: "3rem" }}>{titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp;</span>
            <span style={{ paddingRight: "3rem" }}>{titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp; {titleTicker} &nbsp;</span>
          </div>
        </div>
      )}

      {/* Main area: content + nav rail */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Page content */}
        <div style={{ flex: 1, overflow: "auto" }}>
          {children}
        </div>

        {/* Right nav rail or inline auth panel */}
        {authPanel
          ? authPanel
          : showNavRail && (
              <NavRail activeTab={activeTab} onTabChange={onTabChange} tripDetailNav={tripDetailNav} onSignUpClick={onSignUpClick} />
            )
        }
      </div>

      <Footer />
    </motion.div>
  )
}
