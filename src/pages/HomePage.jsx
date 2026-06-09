import { useState } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"
import { motion } from "framer-motion"

export default function HomePage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRIPS")

  return (
    <PageLayout activeTab={activeTab} onTabChange={(tab) => {
      setActiveTab(tab)
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "ABOUT US") navigate("/about")
      if (tab === "CONTACT") navigate("/contact")
    }}>
      {/* Hero section */}
      <div style={{ position: "relative", width: "100%", height: "calc(100vh - 36px - 72px)" }}>
        {/* Hero image */}
        <img
          src="/rotterdam-cube-houses.jpg"
          alt="Cube Houses Rotterdam"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />

        {/* Hero text overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "12px",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            style={{ textAlign: "center" }}
          >
            <div
              style={{
                color: "#5B8DEF",
                fontFamily: "inherit",
                fontWeight: 700,
                fontSize: "calc(clamp(2rem, 5vw, 4rem) + 10px)",
                letterSpacing: "0.05em",
                lineHeight: 1.15,
                textShadow: "0 1px 8px rgba(0,0,0,0.18)",
              }}
            >
              TYPOGRAPHIE ·<br />
              TT INTERPHASES<br />
              MONO
            </div>
          </motion.div>

        </div>
      </div>
    </PageLayout>
  )
}
