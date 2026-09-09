import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import { trips } from "../data/trips"

const YOUTUBE_VIDEO_ID = "o4mPMnPQFp4"

export default function NextDeparturesPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRIPS")

  return (
    <PageLayout
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "CONTACT") navigate("/contact")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* ── Hero ── */}
        <div style={{ position: "relative", height: "42vh", minHeight: "260px", flexShrink: 0 }}>
          <img
            src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=1400&q=80"
            alt="Upcoming Departures"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.55) 100%)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: "36px",
          }}>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              style={{
                color: "#fff",
                fontWeight: 700,
                fontSize: "clamp(1.8rem, 4vw, 3rem)",
                letterSpacing: "0.06em",
                textShadow: "0 2px 12px rgba(0,0,0,0.5)",
                fontFamily: "inherit",
              }}
            >
              UPCOMING DEPARTURES
            </motion.div>
          </div>
        </div>

        {/* ── Body ── */}
        <div style={{ padding: "48px 40px 64px", maxWidth: "860px", margin: "0 auto" }}>

          {/* Heading */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            style={{ textAlign: "center", marginBottom: "40px" }}
          >
            <div style={{
              fontSize: "clamp(1rem, 2vw, 1.35rem)",
              fontWeight: 700,
              color: "#111",
              letterSpacing: "0.02em",
              lineHeight: 1.4,
              fontFamily: "inherit",
              marginBottom: "16px",
            }}>
              Explore our upcoming scheduled trips around the world
            </div>
            <div style={{ width: "48px", height: "3px", background: "#2563EB", margin: "0 auto" }} />
          </motion.div>

          {/* YouTube embed */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            style={{ display: "flex", justifyContent: "center", marginBottom: "52px" }}
          >
            <div style={{
              width: "100%",
              maxWidth: "580px",
              aspectRatio: "16 / 9",
              border: "1.5px solid #E2E5F0",
              overflow: "hidden",
            }}>
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}`}
                title="Artchitectural Trips 2026 — Artchitectours"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ display: "block" }}
              />
            </div>
          </motion.div>

          {/* Trip cards */}
          <div className="next-deps-grid" style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "0",
            border: "1.5px solid #E2E5F0",
          }}>
            {trips.map((trip, i) => (
              <motion.div
                key={trip.id}
                className="trip-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08, duration: 0.4 }}
                onClick={() => navigate(`/trips/${trip.id}`)}
                style={{
                  cursor: "pointer",
                  borderRight: (i + 1) % 3 !== 0 ? "1.5px solid #E2E5F0" : "none",
                  borderTop: i >= 3 ? "1.5px solid #E2E5F0" : "none",
                  display: "flex",
                  flexDirection: "column",
                  background: "#fff",
                }}
              >
                {/* Blue title bar */}
                <div style={{
                  background: "#000",
                  color: "#fff",
                  padding: "8px 12px",
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textAlign: "center",
                  fontFamily: "inherit",
                  textTransform: "uppercase",
                }}>
                  {trip.title}
                </div>

                {/* Image + price badge */}
                <div style={{ position: "relative", overflow: "hidden" }}>
                  <img
                    src={trip.image}
                    alt={trip.title}
                    style={{ width: "100%", height: "200px", objectFit: "cover", display: "block" }}
                  />
                  {/* Price badge — alternates left/right per card */}
                  <div style={{
                    position: "absolute",
                    bottom: "12px",
                    left: i % 2 === 0 ? "10px" : "auto",
                    right: i % 2 !== 0 ? "10px" : "auto",
                    background: "#2563EB",
                    color: "#fff",
                    borderRadius: "999px",
                    padding: "5px 12px",
                    fontSize: "0.62rem",
                    fontWeight: 700,
                    fontFamily: "inherit",
                    letterSpacing: "0.06em",
                    whiteSpace: "nowrap",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
                  }}>
                    price € {trip.price}
                  </div>
                </div>

                {/* Blue dates bar */}
                <div style={{
                  background: "#000",
                  color: "#fff",
                  padding: "8px 12px",
                  fontSize: "0.62rem",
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
