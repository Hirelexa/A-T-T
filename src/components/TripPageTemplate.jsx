import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "./PageLayout"
import { Check } from "lucide-react"

const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  border: "1.5px solid #E2E5F0",
  background: "#fff",
  fontFamily: "inherit",
  fontSize: "0.65rem",
  color: "#000",
  outline: "none",
  borderRadius: "2px",
  letterSpacing: "0.04em",
  resize: "vertical",
  boxSizing: "border-box",
}

const labelStyle = {
  display: "block",
  fontSize: "0.58rem",
  fontWeight: 700,
  letterSpacing: "0.12em",
  color: "#000",
  fontFamily: "inherit",
  marginBottom: "5px",
  textTransform: "uppercase",
}

const sectionHeadStyle = {
  fontSize: "0.7rem", fontWeight: 700, color: "#111",
  letterSpacing: "0.08em", fontFamily: "inherit",
  textTransform: "uppercase", marginBottom: "14px",
  borderBottom: "2px solid #2563EB", paddingBottom: "6px",
}

const bodyTextStyle = {
  fontSize: "0.65rem",
  color: "#444",
  lineHeight: 1.85,
  fontFamily: "inherit",
  marginBottom: "10px",
}

const dayHeadStyle = {
  fontSize: "0.72rem",
  fontWeight: 700,
  color: "#8B1A1A",
  letterSpacing: "0.1em",
  fontFamily: "inherit",
  textTransform: "uppercase",
  marginBottom: "8px",
  marginTop: "24px",
}

export default function TripPageTemplate({
  heroImage,
  heroTitle,
  description,
  photo1,
  photo2,
  includesTitle,
  includesList = [],
  mainVisits = [],
  itineraryTitle,
  itineraryOverview = [],
  itineraryDetail = [],
  showMap = true,
  mapQuery = "",
}) {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    destination: "", groupSize: "", inquiryType: "",
    message: "", newsletter: "", language: "",
  })
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => { e.preventDefault(); setSent(true) }

  const Field = ({ label, fkey, type = "text", required = true }) => (
    <div style={{ marginBottom: "12px" }}>
      <label style={labelStyle}>{label}{required && <span style={{ color: "#2563EB" }}> *</span>}</label>
      <input type={type} required={required} value={form[fkey]}
        onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))} style={inputStyle} />
    </div>
  )

  const SelectField = ({ label, fkey, options }) => (
    <div style={{ marginBottom: "12px" }}>
      <label style={labelStyle}>{label} <span style={{ color: "#2563EB" }}>*</span></label>
      <select required value={form[fkey]}
        onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))}
        style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}>
        <option value="">Choose one option</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )

  return (
    <PageLayout activeTab="TRIPS" showNavRail={false} onTabChange={(tab) => {
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
    }}>
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* Hero */}
        <div style={{ position: "relative", height: "60vh", minHeight: "360px", flexShrink: 0 }}>
          <img src={heroImage} alt={heroTitle}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          <button
            onClick={() => navigate("/trips")}
            style={{
              position: "absolute",
              top: "24px",
              left: "32px",
              zIndex: 10,
              background: "rgba(0, 0, 0, 0.5)",
              color: "#fff",
              border: "1.5px solid rgba(255, 255, 255, 0.8)",
              borderRadius: "999px",
              padding: "8px 18px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.75rem",
              fontWeight: 700,
              fontFamily: "inherit",
              letterSpacing: "0.08em",
              backdropFilter: "blur(4px)",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#fff"
              e.currentTarget.style.color = "#000"
              e.currentTarget.style.borderColor = "#fff"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(0, 0, 0, 0.5)"
              e.currentTarget.style.color = "#fff"
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.8)"
            }}
          >
            ← BACK TO TRIPS
          </button>
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.0) 40%, rgba(0,0,0,0.62) 100%)",
            display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: "40px",
          }}>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              style={{
                color: "#fff", fontWeight: 700,
                fontSize: "clamp(1.2rem, 2.8vw, 2.2rem)",
                letterSpacing: "0.06em",
                fontFamily: "inherit", textAlign: "center",
                lineHeight: 1.25, padding: "0 40px",
              }}
            >
              {heroTitle}
            </motion.div>
          </div>
        </div>

        {/* Two-column: description + form */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", borderBottom: "1.5px solid #E2E5F0" }}>
          {/* Left */}
          <div style={{ padding: "48px 40px", borderRight: "1.5px solid #E2E5F0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>
              {description}

              {/* Photos */}
              {(photo1 || photo2) && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", margin: "28px 0" }}>
                  {photo1 && <img src={photo1} alt="" style={{ width: "100%", height: "200px", objectFit: "cover", borderRadius: "2px" }} />}
                  {photo2 && <img src={photo2} alt="" style={{ width: "100%", height: "200px", objectFit: "cover", borderRadius: "2px" }} />}
                </div>
              )}

              {/* Includes + Itinerary overview */}
              {(includesList.length > 0 || itineraryOverview.length > 0) && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", marginTop: "12px" }}>
                  <div>
                    {includesList.length > 0 && (
                      <>
                        <div style={{ ...sectionHeadStyle }}>{includesTitle || "INCLUDES"}</div>
                        {includesList.map((item, i) => (
                          <div key={i} style={{ ...bodyTextStyle, marginBottom: "6px" }}>– {item}</div>
                        ))}
                      </>
                    )}
                    {mainVisits.length > 0 && (
                      <>
                        <div style={{ ...sectionHeadStyle, marginTop: "24px" }}>MAIN INTERIOR VISITS</div>
                        {mainVisits.map((item, i) => (
                          <div key={i} style={{ ...bodyTextStyle, marginBottom: "6px" }}>– {item}</div>
                        ))}
                      </>
                    )}
                  </div>
                  {itineraryOverview.length > 0 && (
                    <div>
                      <div style={{ ...sectionHeadStyle }}>{itineraryTitle || "SUGGESTED ITINERARY"}</div>
                      {itineraryOverview.map((day, i) => (
                        <div key={i} style={{ ...bodyTextStyle, marginBottom: "8px", paddingBottom: "8px", borderBottom: "1px solid #EBEBEB" }}>
                          {day}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>

          {/* Right: form */}
          <div style={{ padding: "40px 32px", background: "#F8F8F8" }}>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.18em", color: "#2563EB", fontFamily: "inherit", marginBottom: "16px" }}>
              ENQUIRE ABOUT THIS TRIP
            </div>
            {sent ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ textAlign: "center", padding: "32px 0", color: "#000", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em" }}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}><Check size={28} /></div>
                MESSAGE SENT!
                <div style={{ fontSize: "0.62rem", color: "#888", marginTop: "8px", fontWeight: 400 }}>We'll be in touch shortly.</div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit}>
                <Field label="First Name" fkey="firstName" />
                <Field label="Last Name" fkey="lastName" />
                <Field label="Email" fkey="email" type="email" />
                <Field label="Phone" fkey="phone" type="tel" required={false} />
                <Field label="Destination" fkey="destination" />
                <Field label="Group Size" fkey="groupSize" />
                <SelectField label="Inquiry Type" fkey="inquiryType"
                  options={["Individual trip", "Group trip", "Student group", "Professional group", "Tailor made"]} />
                <div style={{ marginBottom: "12px" }}>
                  <label style={labelStyle}>Message</label>
                  <textarea rows={3} value={form.message}
                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))} style={inputStyle} />
                </div>
                <SelectField label="Subscribe Newsletter" fkey="newsletter" options={["Yes", "No"]} />
                <SelectField label="Language" fkey="language"
                  options={["English", "Spanish", "French", "German", "Italian"]} />
                <button type="submit" style={{
                  width: "100%", padding: "11px", background: "#000", color: "#fff", border: "none",
                  fontFamily: "inherit", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.14em",
                  textTransform: "uppercase", cursor: "pointer", borderRadius: "2px", marginTop: "4px",
                }}>SEND ENQUIRY</button>
              </form>
            )}
          </div>
        </div>

        {/* Detailed itinerary + Map */}
        {(itineraryDetail.length > 0 || showMap) && (
          <div style={{
            display: "grid",
            gridTemplateColumns: itineraryDetail.length > 0 && showMap ? "1fr 433px" : "1fr",
            gap: "48px",
            padding: "48px 40px 64px",
            alignItems: "start",
          }}>
            {itineraryDetail.length > 0 && (
              <div>
                <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#2563EB", fontFamily: "inherit", marginBottom: "8px" }}>
                  FULL ITINERARY
                </div>
                <div style={{ fontSize: "clamp(0.9rem, 1.6vw, 1.2rem)", fontWeight: 700, color: "#000", letterSpacing: "0.06em", fontFamily: "inherit", marginBottom: "4px" }}>
                  {itineraryTitle}
                </div>
                <div style={{ width: "40px", height: "3px", background: "#2563EB", marginBottom: "28px" }} />
                {itineraryDetail.map((item, i) => (
                  <div key={i} style={{ borderBottom: "1px solid #EBEBEB", paddingBottom: "16px" }}>
                    <div style={dayHeadStyle}>{item.day}</div>
                    {item.text.split("\n\n").map((para, j) => (
                      <p key={j} style={bodyTextStyle}>{para}</p>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {showMap && (
              <div style={{ position: "sticky", top: "20px" }}>
                <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#2563EB", fontFamily: "inherit", marginBottom: "16px", textTransform: "uppercase" }}>
                  LOCATION
                </div>
                <div style={{ overflow: "hidden", height: "283px", width: "433px" }}>
                  <iframe
                    width="433"
                    height="283"
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    title="Location Map"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PageLayout>
  )
}

export { bodyTextStyle }
