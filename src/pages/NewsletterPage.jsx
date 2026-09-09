import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import ContactSidebarForm from "../components/ContactSidebarForm"

const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "12px" }

export default function NewsletterPage() {
  const navigate = useNavigate()

  return (
    <PageLayout
      activeTab="CONTACT"
      showNavRail={false}
      onTabChange={(tab) => {
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px" }}>

          {/* Left */}
          <div style={{ padding: "48px 52px", borderRight: "1px solid #E0E0E0" }}>
            <button onClick={() => navigate(-1)} style={{
              background: "none", border: "none", cursor: "pointer", color: "#888",
              fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700,
              letterSpacing: "0.08em", padding: 0, marginBottom: "28px",
              display: "flex", alignItems: "center", gap: "6px",
            }}
              onMouseEnter={e => e.currentTarget.style.color = "#2563EB"}
              onMouseLeave={e => e.currentTarget.style.color = "#888"}
            >← BACK</button>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.45 }}>
              <h1 style={{ fontSize: "2rem", fontWeight: 700, letterSpacing: "0.04em", color: "#111", fontFamily: "inherit", marginTop: 0, marginBottom: "10px" }}>Subscribe to our Newsletter</h1>
              <div style={{ width: "48px", height: "3px", background: "#2563EB", marginBottom: "32px" }} />

              <p style={bodyText}>Stay up to date with upcoming architecture trip departures and special promotions!</p>

              <div style={{ background: "#F0F2FA", border: "1.5px solid #C0CAEE", borderRadius: "4px", padding: "24px 28px", margin: "28px 0" }}>
                <p style={{ ...bodyText, fontWeight: 700, fontSize: "1.05rem", color: "#0F172A", marginBottom: "14px" }}>
                  Get a $/€100 discount on your next architectural trip!
                </p>
                <p style={{ ...bodyText, fontWeight: 700, marginBottom: "12px" }}>How to participate:</p>
                <ol style={{ paddingLeft: "22px", margin: 0 }}>
                  {[
                    <>Follow us on <a href="https://www.instagram.com/artchitectours/" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>Instagram</a> and/or <a href="https://www.facebook.com/artchitectourstravel/" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>Facebook</a></>,
                    "Comment on any of our posts",
                    "Tag your friends on Instagram and/or Facebook",
                    "Share our post or story with your friends",
                    "Subscribe via our registration form",
                  ].map((step, i) => <li key={i} style={{ ...bodyText, marginBottom: "6px" }}>{step}</li>)}
                </ol>
                <p style={{ ...bodyText, marginTop: "14px", marginBottom: 0 }}>Travel with us, enjoy your discount, and don't forget your smile!</p>
              </div>

              <p style={{ ...bodyText, fontWeight: 700 }}>Terms &amp; Conditions</p>
              <p style={{ ...bodyText, fontStyle: "italic" }}>*This promotion cannot be combined with any other offers from Artchitectours or its affiliates.</p>
              <p style={{ ...bodyText, fontStyle: "italic" }}>**Your subscription must remain valid until the end of your trip.</p>
              <p style={{ ...bodyText, marginTop: "20px" }}>Would you like to receive our latest news and updates on architecture trips and tours? Sign up for our newsletter so you won't miss a thing!</p>
            </motion.div>
          </div>

          {/* Right: contact form */}
          <div style={{ background: "#F9F9F9", borderLeft: "1px solid #E0E0E0" }}>
            <ContactSidebarForm />
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
