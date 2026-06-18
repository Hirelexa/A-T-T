import { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"
import { trips } from "../data/trips"
import { motion, AnimatePresence } from "framer-motion"

const TRIPS_SUBS = [
  { label: "NEXT DEPARTURES", path: "/passport",    navigate: true },
  { label: "DESTINATIONS",    path: null,            navigate: false },
  { label: "CREATE YOUR TRIP",path: "/coming-soon",  navigate: true },
]

const DESTINATION_REGIONS = [
  {
    label: "European Architecture",
    path: "/destinations/european",
    sub: [
      { label: "Finland: Alvar Aalto",                   path: "/destinations/finland-alvar-aalto" },
      { label: "Dutch Architecture",                      path: "/destinations/dutch-architecture" },
      { label: "French Architecture",                     path: "/destinations/french-architecture" },
      { label: "London at the Olympics",                  path: "/destinations/london-olympics" },
      { label: "Basel Architecture",                      path: "/destinations/basel-architecture" },
      { label: "Danish / Swedish Architecture",           path: "/destinations/danish-swedish-architecture" },
      { label: "Le Corbusier: France & Switzerland",      path: "/destinations/france-switzerland-le-corbusier" },
      { label: "Switzerland: Peter Zumthor",              path: "/destinations/switzerland-peter-zumthor" },
      { label: "German Architecture: The Bauhaus",        path: "/destinations/german-bauhaus" },
      { label: "Glasgow & Edinburgh: Mackintosh",         path: "/destinations/glasgow-edinburgh" },
    ],
  },
  {
    label: "Mediterranean-European",
    path: "/destinations/mediterranean",
    sub: [
      { label: "Spanish Architecture",          path: "/destinations/spanish-architecture" },
      { label: "Cultural Activities in Spain",  path: "/destinations/cultural-activities-spain" },
      { label: "Portugal: Alvaro Siza",         path: "/destinations/portugal-alvaro-siza" },
      { label: "Italian Architecture",          path: "/destinations/italian-architecture" },
      { label: "Greek Architecture",            path: "/destinations/greek-architecture" },
    ],
  },
  {
    label: "America",
    path: "/destinations/america",
    sub: [
      { label: "New York Architecture",          path: "/destinations/new-york-architecture" },
      { label: "Brazil: Oscar Niemeyer",         path: "/destinations/brazil-oscar-niemeyer" },
      { label: "Chicago Architecture",           path: "/destinations/chicago-architecture" },
      { label: "Chile: Landscape Architecture",  path: "/destinations/chile-landscape-architecture" },
      { label: "Architecture of Peru",           path: "/destinations/architecture-of-peru" },
      { label: "Mexico: Luis Barragan",          path: "/destinations/mexican-architecture-luis-barragan" },
    ],
  },
  {
    label: "Asia & Oceania",
    path: "/destinations/asia-oceania",
    sub: [
      { label: "Indian Architecture",          path: "/destinations/indian-architecture" },
      { label: "Japanese Architecture",        path: "/destinations/japanese-architecture" },
      { label: "China: Beijing & Shanghai",    path: "/destinations/china-beijing-shanghai" },
    ],
  },
  {
    label: "Africa & Middle East",
    path: "/destinations/africa-middle-east",
    sub: [
      { label: "Dubai & Abu Dhabi Architecture", path: "/destinations/dubai-abu-dhabi" },
    ],
  },
]

function DestinationsDropdown({ onClose }) {
  const navigate = useNavigate()
  const [hoveredRegion, setHoveredRegion] = useState(DESTINATION_REGIONS[0])

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      style={{
        position: "absolute",
        top: "100%",
        left: 0,
        zIndex: 300,
        display: "flex",
        background: "#ffffff",
        minWidth: "520px",
        maxHeight: "420px",
        boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
        border: "1.5px solid #000000",
      }}
    >
      {/* Left panel — regions */}
      <div style={{
        width: "220px",
        flexShrink: 0,
        borderRight: "1px solid rgba(0,0,0,0.1)",
        overflowY: "auto",
        background: "#ffffff",
      }}>
        {DESTINATION_REGIONS.map((region) => {
          const isActive = hoveredRegion?.label === region.label
          return (
            <div
              key={region.label}
              onMouseEnter={() => setHoveredRegion(region)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "13px 18px",
                cursor: "default",
                borderBottom: "1px solid rgba(0,0,0,0.08)",
                background: isActive ? "rgba(232,85,74,0.12)" : "transparent",
                color: isActive ? "#E8554A" : "#222",
                fontFamily: "inherit",
                fontSize: "0.78rem",
                fontWeight: isActive ? 700 : 500,
                letterSpacing: "0.01em",
                transition: "all 0.12s ease",
                userSelect: "none",
              }}
            >
              <span>{region.label}</span>
              {region.sub.length > 0 && (
                <span style={{
                  fontSize: "1rem",
                  color: isActive ? "#E8554A" : "#aaa",
                  lineHeight: 1,
                }}>›</span>
              )}
            </div>
          )
        })}
      </div>

      {/* Right panel — sub-items of hovered region */}
      <div style={{
        flex: 1,
        overflowY: "auto",
        minWidth: 0,
        background: "#ffffff",
      }}>
        {(hoveredRegion?.sub || []).map((sub) => (
          <div
            key={sub.label}
            onClick={() => { navigate(sub.path); onClose() }}
            style={{
              padding: "12px 20px",
              cursor: "pointer",
              borderBottom: "1px solid rgba(0,0,0,0.08)",
              color: "#333",
              fontFamily: "inherit",
              fontSize: "0.75rem",
              fontWeight: 400,
              letterSpacing: "0.01em",
              transition: "color 0.1s ease",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.color = "#E8554A"
            }}
            onMouseLeave={e => {
              e.currentTarget.style.color = "#333"
            }}
          >
            {sub.label}
          </div>
        ))}
      </div>
    </motion.div>
  )
}

export default function TripsPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRIPS")
  const [destOpen, setDestOpen] = useState(false)
  const closeTimer = useRef(null)

  const openDest  = () => { clearTimeout(closeTimer.current); setDestOpen(true) }
  const closeDest = () => { closeTimer.current = setTimeout(() => setDestOpen(false), 120) }

  return (
    <PageLayout
      activeTab={activeTab}
      showNavRail={false}
      footerStyle={{ background: "#000000" }}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "ABOUT US") navigate("/about")
        if (tab === "CONTACT") navigate("/contact")
      }}
    >
      <div style={{ padding: "20px", background: "#fff", flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", border: "1.5px solid #000000", background: "#fff" }}>

          {/* Submodule selection row */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: "10px",
            padding: "16px 20px",
            borderBottom: "1.5px solid #000000",
            background: "#EEF2F6",
            flexWrap: "wrap",
          }}>
            {/* NEXT DEPARTURES */}
            <button
              onClick={() => navigate("/passport")}
              className="pill-btn"
              style={{ fontSize: "calc(0.72rem + 10px)", padding: "8px 22px" }}
            >
              NEXT DEPARTURES
            </button>

            {/* DESTINATIONS — hover to open, hover-out to close */}
            <div
              style={{ position: "relative" }}
              onMouseEnter={openDest}
              onMouseLeave={closeDest}
            >
              <button
                className="pill-btn"
                style={{
                  fontSize: "calc(0.72rem + 10px)",
                  padding: "8px 22px",
                  background: destOpen ? "#c0392b" : "#E8554A",
                  cursor: "default",
                }}
              >
                DESTINATIONS
              </button>
              <AnimatePresence>
                {destOpen && (
                  <DestinationsDropdown onClose={() => setDestOpen(false)} />
                )}
              </AnimatePresence>
            </div>

            {/* CREATE YOUR TRIP */}
            <button
              onClick={() => navigate("/coming-soon")}
              className="pill-btn"
              style={{ fontSize: "calc(0.72rem + 10px)", padding: "8px 22px" }}
            >
              CREATE YOUR TRIP
            </button>
          </div>

          {/* Trip cards grid */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "24px",
            padding: "24px",
            background: "#EEF2F6",
          }}>
            {trips.map((trip, i) => (
              <motion.div
                key={trip.id}
                className="trip-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                onClick={() => navigate(`/trips/${trip.id}`)}
                style={{
                  cursor: "pointer",
                  border: "1.5px solid #000000",
                  display: "flex",
                  flexDirection: "column",
                  background: "#fff",
                }}
              >
                <div style={{
                  background: "#000000",
                  color: "#fff",
                  padding: "8px 10px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textAlign: "center",
                  fontFamily: "inherit",
                }}>
                  {trip.title}
                </div>

                <div style={{ position: "relative", flex: 1, padding: "16px", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <img
                    src={trip.image}
                    alt={trip.title}
                    style={{ width: "100%", height: "300px", objectFit: "cover", display: "block" }}
                  />
                  {(() => {
                    const positions = [
                      { top: "35%", right: "16px" },
                      { bottom: "18%", right: "16px" },
                      { top: "12%", left: "16px" },
                      { top: "45%", right: "16px" },
                    ]
                    const pos = positions[i] ?? { bottom: "12px", right: "16px" }
                    return (
                      <div style={{
                        position: "absolute",
                        ...pos,
                        background: "#E8554A",
                        color: "#fff",
                        borderRadius: "999px",
                        padding: "3px 9px",
                        fontSize: "0.6rem",
                        fontWeight: 700,
                        fontFamily: "inherit",
                        letterSpacing: "0.05em",
                        whiteSpace: "nowrap",
                        boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                      }}>
                        price € {trip.price}
                      </div>
                    )
                  })()}
                </div>

                <div style={{
                  background: "#000000",
                  color: "#fff",
                  padding: "8px 10px",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textAlign: "center",
                  fontFamily: "inherit",
                }}>
                  {trip.dates}
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </div>
    </PageLayout>
  )
}
