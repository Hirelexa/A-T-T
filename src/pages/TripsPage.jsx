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
      <div style={{ padding: "20px", background: "#f0f2fa", minHeight: "100%" }}>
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
              background: "#f8f9fd",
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
                <div style={{ position: "relative", flex: 1 }}>
                  <img
                    src={trip.image}
                    alt={trip.title}
                    style={{ width: "100%", height: "320px", objectFit: "cover", display: "block" }}
                  />
                  {/* Price badge */}
                  <div
                    style={{
                      position: "absolute",
                      bottom: "12px",
                      left: i % 2 === 0 ? "10px" : "auto",
                      right: i % 2 !== 0 ? "10px" : "auto",
                      background: "#E8554A",
                      color: "#fff",
                      borderRadius: "999px",
                      padding: "3px 10px",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      fontFamily: "inherit",
                      letterSpacing: "0.05em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    price € {trip.price}
                  </div>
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
