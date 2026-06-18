import { useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { trips } from "../data/trips"
import Ticker from "../components/Ticker"
import Footer from "../components/Footer"
import { NavRail } from "../components/NavRail"
import { motion, AnimatePresence } from "framer-motion"


const DETAIL_TABS = ["PROGRAM", "HIGHLIGHTS", "HOTELS", "PRICE / TERMS", "ADD ONS"]

export default function TripDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const trip = trips.find((t) => t.id === Number(id))
  const [activeTab, setActiveTab] = useState("PROGRAM")
  const [navTab, setNavTab] = useState("TRIPS")

  if (!trip) {
    return <div style={{ padding: 40, color: "#000", fontFamily: "inherit" }}>Trip not found.</div>
  }

  const tabContent = {
    PROGRAM: (
      <div style={{ padding: "28px 32px" }}>
        {trip.program.map((p) => (
          <div key={p.day} style={{ marginBottom: "24px" }}>
            <div style={{ fontSize: "calc(0.65rem + 10px)", fontWeight: 700, color: "#E8554A", letterSpacing: "0.12em", marginBottom: "4px" }}>{p.day}</div>
            <div style={{ fontSize: "calc(0.8rem + 10px)", fontWeight: 700, color: "#000", marginBottom: "6px", letterSpacing: "0.06em" }}>{p.title}</div>
            <div style={{ fontSize: "calc(0.72rem + 10px)", color: "#4a5a99", lineHeight: 1.6 }}>{p.desc}</div>
            <div style={{ height: "1px", background: "#D0D0D0", marginTop: "20px" }} />
          </div>
        ))}
      </div>
    ),
    HIGHLIGHTS: (
      <div style={{ padding: "28px 32px" }}>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "18px" }}>ARCHITECTURAL HIGHLIGHTS</div>
        {trip.highlights.map((h, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
            <div style={{ width: 8, height: 8, background: "#E8554A", borderRadius: "50%", flexShrink: 0 }} />
            <span style={{ fontSize: "calc(0.75rem + 10px)", color: "#000", letterSpacing: "0.06em" }}>{h}</span>
          </div>
        ))}
      </div>
    ),
    HOTELS: (
      <div style={{ padding: "28px 32px" }}>
        {trip.hotels.map((h) => (
          <div key={h.name} style={{ marginBottom: "20px" }}>
            <div style={{ fontSize: "calc(0.8rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.06em", marginBottom: "4px" }}>{h.name}</div>
            <div style={{ fontSize: "calc(0.65rem + 10px)", color: "#E8554A", fontWeight: 700, letterSpacing: "0.1em", marginBottom: "6px" }}>{"★".repeat(h.stars)}</div>
            <div style={{ fontSize: "calc(0.7rem + 10px)", color: "#4a5a99" }}>{h.location}</div>
          </div>
        ))}
      </div>
    ),
    "PRICE / TERMS": (
      <div style={{ padding: "28px 32px" }}>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "8px" }}>PRICE</div>
        <div style={{ fontSize: "calc(2rem + 10px)", fontWeight: 700, color: "#E8554A", marginBottom: "24px" }}>€ {trip.price}</div>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "10px" }}>INCLUDED</div>
        {trip.included.map((it) => (
          <div key={it} style={{ display: "flex", gap: "10px", marginBottom: "8px", fontSize: "calc(0.7rem + 10px)", color: "#4a5a99", alignItems: "center" }}>
            <span style={{ color: "#000" }}>+</span> {it}
          </div>
        ))}
        <div style={{ height: "1px", background: "#D0D0D0", margin: "16px 0" }} />
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "10px" }}>NOT INCLUDED</div>
        {trip.notIncluded.map((it) => (
          <div key={it} style={{ display: "flex", gap: "10px", marginBottom: "8px", fontSize: "calc(0.7rem + 10px)", color: "#4a5a99", alignItems: "center" }}>
            <span style={{ color: "#E8554A" }}>—</span> {it}
          </div>
        ))}
        <div style={{ marginTop: "28px" }}>
          <button className="pill-btn" style={{ fontSize: "calc(0.72rem + 10px)", padding: "10px 28px" }}>BOOK THIS TRIP</button>
        </div>
      </div>
    ),
    "ADD ONS": (
      <div style={{ padding: "28px 32px" }}>
        <div style={{ fontSize: "calc(0.72rem + 10px)", fontWeight: 700, color: "#000", letterSpacing: "0.1em", marginBottom: "18px" }}>OPTIONAL ADD-ONS</div>
        {["Private Architecture Consultation", "Extra Night in Hotel", "Photography Workshop", "Architectural Book Set"].map((item) => (
          <div key={item} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #D0D0D0" }}>
            <span style={{ fontSize: "calc(0.7rem + 10px)", color: "#000" }}>{item}</span>
            <button className="pill-btn" style={{ fontSize: "calc(0.6rem + 10px)", padding: "4px 14px" }}>+ ADD</button>
          </div>
        ))}
      </div>
    ),
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f5f5f5" }}>
      <Ticker />

      {/* Main: image + right panel */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", minHeight: 0 }}>
        {/* Left: hero image — fixed, non-scrolling */}
        <div style={{ flex: "0 0 65%", position: "relative", background: "#D0D0D0" }}>
          <img
            src={trip.detailImage}
            alt=""
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            onError={e => { e.currentTarget.style.display = "none" }}
          />
          <button
            onClick={() => navigate("/trips")}
            style={{
              position: "absolute",
              top: "24px",
              left: "32px",
              zIndex: 10,
              background: "rgba(0, 0, 0, 0.5)",
              color: "#fff",
              border: "1.5px solid rgba(255, 255, 255, 0.8)",
              borderRadius: "999px",
              padding: "8px 18px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.75rem",
              fontWeight: 700,
              fontFamily: "inherit",
              letterSpacing: "0.08em",
              backdropFilter: "blur(4px)",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#fff"
              e.currentTarget.style.color = "#000"
              e.currentTarget.style.borderColor = "#fff"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(0, 0, 0, 0.5)"
              e.currentTarget.style.color = "#fff"
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.8)"
            }}
          >
            ← BACK TO TRIPS
          </button>
          <div style={{
            position: "absolute",
            bottom: "28px",
            left: "32px",
            color: "#fff",
            fontWeight: 700,
            fontSize: "clamp(1rem, 2.2vw, 1.6rem)",
            letterSpacing: "0.08em",
            textShadow: "0 2px 12px rgba(0,0,0,0.55)",
          }}>
            {trip.title}
          </div>
        </div>

        {/* Right: tab content + tab nav */}
        <div style={{ flex: 1, display: "flex", background: "#fff", overflow: "hidden" }}>
          {/* Content area — scrollable */}
          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {tabContent[activeTab]}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Tab nav columns */}
          <div style={{ display: "flex", borderLeft: "1.5px solid #D0D0D0" }}>
            {DETAIL_TABS.map((tab) => (
              <div
                key={tab}
                className="nav-col"
                onClick={() => setActiveTab(tab)}
                style={
                  activeTab === tab
                    ? { background: "#E8554A", color: "#fff" }
                    : {}
                }
              >
                <span className="dot" style={activeTab === tab ? { background: "#fff" } : {}} />
                <span
                  className="vert-text"
                  style={{
                    fontSize: "calc(0.65rem + 10px)",
                    color: activeTab === tab ? "#fff" : "#000",
                  }}
                >
                  {tab}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
