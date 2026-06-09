import { useState } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"

export default function ContactPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("CONTACT")

  return (
    <PageLayout activeTab={activeTab} onTabChange={(tab) => {
      setActiveTab(tab)
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "ABOUT US") navigate("/about")
    }}>
      <div style={{ background: "#fff", width: "100%", height: "calc(100vh - 36px - 72px)", overflow: "hidden" }}>
        <img
          src="https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=1200&q=80"
          alt="Contact architecture"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      </div>
    </PageLayout>
  )
}
