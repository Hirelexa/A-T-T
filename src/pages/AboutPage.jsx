import { useState } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"
import { motion } from "framer-motion"

export default function AboutPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("ABOUT US")

  return (
    <PageLayout activeTab={activeTab} onTabChange={(tab) => {
      setActiveTab(tab)
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      if (tab === "SIGN UP") navigate("/signup")
    }}>
      <div style={{ display: "flex", flexDirection: "column", background: "#fff" }}>
        {/* Hero image */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "calc(100vh - 36px - 72px)",
            overflow: "hidden",
            borderTop: "1.5px solid #C0CAEE",
            borderBottom: "1.5px solid #C0CAEE",
            borderLeft: "1.5px solid #C0CAEE",
          }}
        >
          <img
            src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&q=80"
            alt="Interior architecture"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      </div>
    </PageLayout>
  )
}
