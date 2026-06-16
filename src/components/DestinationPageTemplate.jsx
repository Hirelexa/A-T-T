import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "./PageLayout"

export default function DestinationPageTemplate({
  heroImage,
  heroTitle,
  tagline,
  description,
  destinations = [],
}) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", message: "" })
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setSent(true)
  }

  const field = (label, key, type = "text", multiline = false) => (
    <div style={{ marginBottom: "14px" }}>
      <label style={{
        display: "block",
        fontSize: "0.58rem",
        fontWeight: 700,
        letterSpacing: "0.12em",
        color: "#2346C8",
        fontFamily: "inherit",
        marginBottom: "5px",
        textTransform: "uppercase",
      }}>
        {label} <span style={{ color: "#E8554A" }}>*</span>
      </label>
      {multiline ? (
        <textarea
          required
          rows={4}
          value={form[key]}
          onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
          style={inputStyle}
        />
      ) : (
        <input
          type={type}
          required
          value={form[key]}
          onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
          style={inputStyle}
        />
      )}
    </div>
  )

  return (
    <PageLayout activeTab="TRIPS" onTabChange={(tab) => {
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "ABOUT US") navigate("/about")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
    }}>
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* ── Hero ── */}
        <div style={{ position: "relative", height: "42vh", minHeight: "260px", flexShrink: 0 }}>
          <img
            src={heroImage}
            alt={heroTitle}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.58) 100%)",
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
                fontSize: "clamp(1.4rem, 3.2vw, 2.6rem)",
                letterSpacing: "0.06em",
                textShadow: "0 2px 14px rgba(0,0,0,0.5)",
                fontFamily: "inherit",
                textAlign: "center",
                padding: "0 24px",
              }}
            >
              {heroTitle}
            </motion.div>
          </div>
        </div>

        {/* ── Two-column: tagline + form ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 360px",
          gap: "0",
          borderBottom: "1.5px solid #C0CAEE",
        }}>
          {/* Left: tagline + description */}
          <div style={{ padding: "48px 40px", borderRight: "1.5px solid #C0CAEE" }}>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <div style={{
                fontSize: "clamp(1rem, 1.8vw, 1.3rem)",
                fontWeight: 700,
                color: "#111",
                lineHeight: 1.4,
                fontFamily: "inherit",
                marginBottom: "20px",
              }}>
                {tagline}
              </div>
              <div style={{ width: "40px", height: "3px", background: "#E8554A", marginBottom: "20px" }} />
              <div style={{
                fontSize: "0.68rem",
                color: "#556080",
                lineHeight: 1.8,
                fontFamily: "inherit",
                fontWeight: 400,
                maxWidth: "520px",
              }}>
                {description}
              </div>
            </motion.div>
          </div>

          {/* Right: enquiry form */}
          <div style={{ padding: "40px 32px", background: "#f8f9fd" }}>
            <div style={{
              fontSize: "0.6rem",
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: "#E8554A",
              fontFamily: "inherit",
              marginBottom: "16px",
            }}>
              ENQUIRE ABOUT THIS DESTINATION
            </div>

            {sent ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  textAlign: "center",
                  padding: "32px 0",
                  color: "#2346C8",
                  fontFamily: "inherit",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                <div style={{ fontSize: "1.8rem", marginBottom: "12px" }}>✓</div>
                MESSAGE SENT!
                <div style={{ fontSize: "0.62rem", color: "#8899CC", marginTop: "8px", fontWeight: 400 }}>
                  We'll be in touch shortly.
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit}>
                {field("First Name", "firstName")}
                {field("Last Name", "lastName")}
                {field("Email", "email", "email")}
                {field("Phone", "phone", "tel")}
                {field("Message", "message", "text", true)}
                <button
                  type="submit"
                  style={{
                    width: "100%",
                    padding: "11px",
                    background: "#2346C8",
                    color: "#fff",
                    border: "none",
                    fontFamily: "inherit",
                    fontSize: "0.62rem",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    borderRadius: "2px",
                    marginTop: "4px",
                  }}
                >
                  SEND ENQUIRY
                </button>
              </form>
            )}
          </div>
        </div>

        {/* ── Destination cards grid ── */}
        {destinations.length > 0 && (
          <div style={{ padding: "48px 40px 64px", background: "#f8f9fd" }}>
            <div style={{ textAlign: "center", marginBottom: "36px" }}>
              <div style={{
                fontSize: "0.6rem",
                fontWeight: 700,
                letterSpacing: "0.2em",
                color: "#E8554A",
                fontFamily: "inherit",
                marginBottom: "10px",
              }}>
                EXPLORE DESTINATIONS
              </div>
              <div style={{
                fontSize: "clamp(0.9rem, 1.6vw, 1.2rem)",
                fontWeight: 700,
                color: "#2346C8",
                letterSpacing: "0.06em",
                fontFamily: "inherit",
              }}>
                FEATURED TRIPS
              </div>
              <div style={{ width: "40px", height: "3px", background: "#E8554A", margin: "12px auto 0" }} />
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "0",
              border: "1.5px solid #C0CAEE",
            }}>
              {destinations.map((dest, i) => (
                <motion.div
                  key={dest.name}
                  className="trip-card"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i, duration: 0.4 }}
                  onClick={() => navigate("/coming-soon")}
                  style={{
                    cursor: "pointer",
                    borderRight: "1.5px solid #C0CAEE",
                    borderBottom: "1.5px solid #C0CAEE",
                    display: "flex",
                    flexDirection: "column",
                    background: "#fff",
                  }}
                >
                  <div style={{ position: "relative", overflow: "hidden" }}>
                    <img
                      src={dest.image}
                      alt={dest.name}
                      style={{ width: "100%", height: "160px", objectFit: "cover", display: "block" }}
                    />
                    <div style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(35,70,200,0.12)",
                    }} />
                  </div>
                  <div style={{
                    background: "#2346C8",
                    color: "#fff",
                    padding: "10px 12px",
                    fontSize: "0.6rem",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    fontFamily: "inherit",
                    textAlign: "center",
                    textTransform: "uppercase",
                    lineHeight: 1.3,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}>
                    {dest.name}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  )
}

const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  border: "1.5px solid #C0CAEE",
  background: "#fff",
  fontFamily: "'Space Mono','Courier New',monospace",
  fontSize: "0.65rem",
  color: "#2346C8",
  outline: "none",
  borderRadius: "2px",
  letterSpacing: "0.04em",
  resize: "vertical",
}
