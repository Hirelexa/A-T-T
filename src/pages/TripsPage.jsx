import { useState } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"
import { trips } from "../data/trips"
import { motion } from "framer-motion"

export default function TripsPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRIPS")

  return (
    <PageLayout
      activeTab={activeTab}
      showNavRail={false}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "ABOUT US") navigate("/about")
        if (tab === "CONTACT") navigate("/contact")
      }}
    >
      <div style={{ padding: "20px", background: "#fff", minHeight: "100%" }}>
        {/* Main box container */}
        <div className="arch-box" style={{ display: "flex", flexDirection: "column" }}>

          {/* NEXT DEPARTURES section */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              padding: "16px 20px",
              borderBottom: "1.5px solid #C0CAEE",
              background: "#fff",
            }}
          >
            <button className="pill-btn" style={{ fontSize: "calc(0.72rem + 10px)", padding: "8px 22px" }}>
              NEXT DEPARTURES
            </button>
          </div>

          {/* Trip cards grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "0",
            }}
          >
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
                  borderRight: i < trips.length - 1 ? "1.5px solid #C0CAEE" : "none",
                  display: "flex",
                  flexDirection: "column",
                  background: "#fff",
                }}
              >
                {/* Title bar */}
                <div
                  style={{
                    background: "#2346C8",
                    color: "#fff",
                    padding: "8px 10px",
                    fontSize: "calc(0.62rem + 10px)",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textAlign: "center",
                    fontFamily: "inherit",
                  }}
                >
                  {trip.title}
                </div>

                {/* Image + price badge */}
                <div style={{ position: "relative", flex: 1, padding: "0 14px", background: "#fff" }}>
                  <img
                    src={trip.image}
                    alt={trip.title}
                    style={{ width: "100%", height: "320px", objectFit: "cover", display: "block" }}
                  />
                  {/* Price badge */}
                  {(() => {
                    const positions = [
                      { top: "35%", right: "0px" },    // card 0: right white space, upper
                      { bottom: "18%", right: "0px" }, // card 1: right white space, lower
                      { top: "12%", left: "0px" },     // card 2: left white space, upper
                      { top: "45%", right: "0px" },    // card 3: right white space, middle
                    ]
                    const pos = positions[i] ?? { bottom: "12px", right: "0px" }
                    return (
                      <div
                        style={{
                          position: "absolute",
                          ...pos,
                          background: "#E8554A",
                          color: "#fff",
                          borderRadius: "999px",
                          padding: "2px 7px",
                          fontSize: "0.6rem",
                          fontWeight: 700,
                          fontFamily: "inherit",
                          letterSpacing: "0.05em",
                          whiteSpace: "nowrap",
                        }}
                      >
                        price € {trip.price}
                      </div>
                    )
                  })()}
                </div>

                {/* Date bar */}
                <div
                  style={{
                    background: "#2346C8",
                    color: "#fff",
                    padding: "8px 10px",
                    fontSize: "calc(0.62rem + 10px)",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textAlign: "center",
                    fontFamily: "inherit",
                  }}
                >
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
