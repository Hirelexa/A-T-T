import { useState } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"

export default function TravelServicesPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRAVEL SERVICES")

  return (
    <PageLayout activeTab={activeTab} onTabChange={(tab) => {
      setActiveTab(tab)
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "ABOUT US") navigate("/about")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      if (tab === "SIGN UP") navigate("/signup")
    }}>
      <div style={{ display: "flex", flexDirection: "column", background: "#fff" }}>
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
            src="/travel-services.jpg"
            alt="Travel services architecture"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      </div>
    </PageLayout>
  )
}
