import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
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

const bodyTextStyle = {
  fontSize: "0.65rem",
  color: "#444",
  lineHeight: 1.85,
  fontFamily: "inherit",
  marginBottom: "10px",
}

const ITINERARY_DETAIL = [
  {
    day: "DAY 1 – HELSINKI (FLIGHT)",
    text: "Departure flight to Helsinki. Transfer to hotel. Check in hotel. Free afternoon and evening. Night in Helsinki.",
  },
  {
    day: "DAY 2 – HELSINKI – LAHTI – JYVÄSKYLAÄ",
    text: "Breakfast in the hotel. Bus from Helsinki to Lahti. Visit to the Church of the Cross, A. Aalto. Continue to Jyväskylä. Alvar Aalto Museum, University of Jyväskylä by A. Aalto, City Theatre by A. Aalto. Check in hotel. Dinner and free evening. Night in Jyväskylä.",
  },
  {
    day: "DAY 3 – JYVÄSKYLAÄ",
    text: "Breakfast in the hotel. Jyväskylä Worker's Club by A. Aalto. Police Station, A. Aalto. Säynätsalo Town Hall, A. Aalto. Return to Jyväskylä. Afternoon free. Dinner and free evening. Night in Jyväskylä.",
  },
  {
    day: "DAY 4 – SÄYNÄTSALO AND SEINÄJUKI",
    text: "Breakfast in the hotel. Bus to Seinäjoki. Seinäjoki Cultural Center Complex: Church of Seinäjoki, Parish Center, Town Hall, Library, Theatre — all by Alvar Aalto. Return to Jyväskylä. Check out hotel. Bus to Noormarkku. Check in hotel. Dinner and free evening.",
  },
  {
    day: "DAY 5 – NOORMARKKU – RAUMA – TURKU",
    text: "Breakfast in the hotel. Villa Mairea, A. Aalto. Bus to Rauma — Unesco World Heritage old town. Continue to Turku. Check in hotel, dinner and free evening. Night in Turku.",
  },
  {
    day: "DAY 6 – TURKU – PAIMIO – HELSINKI",
    text: "Breakfast in the hotel. Exterior tour of Turku: Agricultural Cooperative Building, Apartment buildings, Turun Sanomat newspaper building, all by A. Aalto. Castle (13th – 16th century) and Cathedral 13th century).\n\nBus from Turku to Paimio. (half an hour) Sanatorium A. Aalto. Lunch on your own. Bus from Paimio to Hvitträsk. Visit house and study of Gesellius, Lindgren, and Saarinen. Return from Hvitträsk to Helsinki. Lodging in Helsinki. Check in hotel, dinner and free evening. Night in Helsinki.",
  },
  {
    day: "DAY 7 – HELSINKI – ESPOO",
    text: "Breakfast in the hotel. Bus from Helsinki to Espoo (regular line). Helsinki University of Technology, Alvar Aalto architecture: main building, sports center, Electrical center, Student residence, Library, Water Tower.\n\nReturn to Helsinki, lunch and free afternoon in the city. Return to hotel. Night in Helsinki.",
  },
  {
    day: "DAY 8 – HELSINKI AND RETURN",
    text: "Breakfast in the hotel. Check out of hotel.\n\nTransport to Helsinki airport.\n\nReturn flight to UK.",
  },
]

export default function FinlandAlvarAaltoPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    destination: "", groupSize: "", inquiryType: "",
    message: "", newsletter: "", language: "",
  })
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setSent(true)
  }

  const Field = ({ label, fkey, type = "text", required = true }) => (
    <div style={{ marginBottom: "12px" }}>
      <label style={labelStyle}>
        {label}{required && <span style={{ color: "#2563EB" }}> *</span>}
      </label>
      <input
        type={type}
        required={required}
        value={form[fkey]}
        onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))}
        style={inputStyle}
      />
    </div>
  )

  const SelectField = ({ label, fkey, options }) => (
    <div style={{ marginBottom: "12px" }}>
      <label style={labelStyle}>
        {label} <span style={{ color: "#2563EB" }}>*</span>
      </label>
      <select
        required
        value={form[fkey]}
        onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))}
        style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}
      >
        <option value="">Choose one option</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )

  return (
    <PageLayout activeTab="TRIPS" onTabChange={(tab) => {
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
    }}>
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* ── Hero ── */}
        <div style={{ position: "relative", height: "60vh", minHeight: "360px", flexShrink: 0 }}>
          <img
            src="https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1400&q=80"
            alt="Finland Alvar Aalto Architecture"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.0) 40%, rgba(0,0,0,0.62) 100%)",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            paddingBottom: "40px",
          }}>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              style={{
                color: "#fff",
                fontWeight: 700,
                fontSize: "clamp(1.4rem, 3.2vw, 2.6rem)",
                letterSpacing: "0.06em",
                fontFamily: "inherit",
                textAlign: "center",
                lineHeight: 1.25,
                padding: "0 40px",
              }}
            >
              FINLAND: ALVAR AALTO ARCHITECTURE
            </motion.div>
          </div>
        </div>

        {/* ── Two-column: description + form ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 360px",
          gap: "0",
          borderBottom: "1.5px solid #E2E5F0",
        }}>
          {/* Left: description */}
          <div style={{ padding: "48px 40px", borderRight: "1.5px solid #E2E5F0" }}>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <p style={bodyTextStyle}>
                Finland is a country more vital and brilliant than one might expect. Surrounded by a beautiful{" "}
                <strong>natural environment of lakes and forests</strong>, we find exceptional buildings,
                among them some of the most important examples of <strong>modern architecture</strong>.
              </p>
              <p style={bodyTextStyle}>
                An architectural visit to Finland must include a tour through the{" "}
                <strong>Alvar Aalto architecture, one of the masters of 20th century</strong> architecture.
              </p>
              <p style={bodyTextStyle}>
                His extensive work is mainly found here. As we travel through Finland, we will take the
                opportunity to see other architecture: in Turku, Finland's oldest city, we find a{" "}
                <strong>gothic cathedral and in Helsinki</strong>, from its city center of neoclassical
                building to the <strong>Kiasma Museum of Contemporary Art by Steven Holl</strong>, built in 1998.
              </p>
              <p style={{ ...bodyTextStyle, fontStyle: "italic" }}>
                "Every building, every architectural work is a symbol that represents our intention to build a{" "}
                <strong>paradise on Earth</strong>," said Alvar Aalto in 1958.
              </p>

              {/* Two photos */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", margin: "28px 0" }}>
                <img
                  src="https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=600&q=80"
                  alt="Aalto architecture 1"
                  style={{ width: "100%", height: "200px", objectFit: "cover", display: "block", borderRadius: "2px" }}
                />
                <img
                  src="https://images.unsplash.com/photo-1548625361-58a9d386c2f0?w=600&q=80"
                  alt="Aalto architecture 2"
                  style={{ width: "100%", height: "200px", objectFit: "cover", display: "block", borderRadius: "2px" }}
                />
              </div>

              {/* Two-column: INCLUDES + ITINERARY OVERVIEW */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", marginTop: "12px" }}>
                {/* INCLUDES */}
                <div>
                  <div style={{
                    fontSize: "0.7rem", fontWeight: 700, color: "#111",
                    letterSpacing: "0.08em", fontFamily: "inherit",
                    textTransform: "uppercase", marginBottom: "14px",
                    borderBottom: "2px solid #2563EB", paddingBottom: "6px",
                  }}>
                    INCLUDES
                  </div>
                  {[
                    "Preparation of itinerary and tours guided by an architect throughout the trip.",
                    "Private bus for entire trip.",
                    "Lodging in 3* hotel in double room.",
                    "Breakfast.",
                    "Transport to/from airports.",
                    "Public transport pass in Helsinki.",
                    "Organized entrance tickets.",
                    "Basic travel insurance.",
                  ].map((item, i) => (
                    <div key={i} style={{ ...bodyTextStyle, marginBottom: "6px" }}>
                      – {item}
                    </div>
                  ))}

                  <div style={{
                    fontSize: "0.7rem", fontWeight: 700, color: "#111",
                    letterSpacing: "0.08em", fontFamily: "inherit",
                    textTransform: "uppercase", marginBottom: "14px", marginTop: "24px",
                    borderBottom: "2px solid #2563EB", paddingBottom: "6px",
                  }}>
                    MAIN INTERIOR VISITS
                  </div>
                  {[
                    "Alvar Aalto Museum, A. Aalto.",
                    "Villa Mairea. A. Aalto.",
                    "Helsinki, University of Technology A. Aalto.",
                    "Church of the Cross, A. Aalto.",
                    "Paimio Sanatorium. A. Aalto.",
                    "Jyväskylä University. A. Aalto.",
                  ].map((item, i) => (
                    <div key={i} style={{ ...bodyTextStyle, marginBottom: "6px" }}>
                      – {item}
                    </div>
                  ))}
                </div>

                {/* ITINERARY OVERVIEW */}
                <div>
                  <div style={{
                    fontSize: "0.7rem", fontWeight: 700, color: "#111",
                    letterSpacing: "0.08em", fontFamily: "inherit",
                    textTransform: "uppercase", marginBottom: "14px",
                    borderBottom: "2px solid #2563EB", paddingBottom: "6px",
                  }}>
                    SUGGESTED ITINERARY<br />8 DAYS THROUGH THE<br />ALVAR AALTO ARCHITECTURE
                  </div>
                  {[
                    "DAY 1 – HELSINKI (Flight)",
                    "DAY 2 – HELSINKI – LAHTI – JYVÄSKYLAÄ",
                    "DAY 3 – JYVÄSKYLAÄ",
                    "DAY 4 – SÄYNÄTSALO AND SEINÄJUKI",
                    "DAY 5 – NOORMARKKU – RAUMA – TURKU",
                    "DAY 6 – TURKU – PAIMIO – HELSINKI",
                    "DAY 7 – HELSINKI – ESPOO",
                    "DAY 8 – HELSINKI (Return flight to UK)",
                  ].map((day, i) => (
                    <div key={i} style={{
                      ...bodyTextStyle,
                      marginBottom: "8px",
                      paddingBottom: "8px",
                      borderBottom: "1px solid #EBEBEB",
                    }}>
                      {day}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right: extended enquiry form */}
          <div style={{ padding: "40px 32px", background: "#F8F8F8" }}>
            <div style={{
              fontSize: "0.6rem",
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: "#2563EB",
              fontFamily: "inherit",
              marginBottom: "16px",
            }}>
              ENQUIRE ABOUT THIS TRIP
            </div>

            {sent ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  textAlign: "center",
                  padding: "32px 0",
                  color: "#000",
                  fontFamily: "inherit",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}><Check size={28} /></div>
                MESSAGE SENT!
                <div style={{ fontSize: "0.62rem", color: "#888", marginTop: "8px", fontWeight: 400 }}>
                  We'll be in touch shortly.
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit}>
                <Field label="First Name" fkey="firstName" />
                <Field label="Last Name" fkey="lastName" />
                <Field label="Email" fkey="email" type="email" />
                <Field label="Phone" fkey="phone" type="tel" required={false} />
                <Field label="Destination" fkey="destination" />
                <Field label="Group Size" fkey="groupSize" />
                <SelectField
                  label="Inquiry Type"
                  fkey="inquiryType"
                  options={["Individual trip", "Group trip", "Student group", "Professional group", "Tailor made"]}
                />
                <div style={{ marginBottom: "12px" }}>
                  <label style={labelStyle}>Message</label>
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    style={inputStyle}
                  />
                </div>
                <SelectField
                  label="Subscribe Newsletter"
                  fkey="newsletter"
                  options={["Yes", "No"]}
                />
                <SelectField
                  label="Language"
                  fkey="language"
                  options={["English", "Spanish", "French", "German", "Italian"]}
                />
                <button
                  type="submit"
                  style={{
                    width: "100%",
                    padding: "11px",
                    background: "#000",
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

        {/* ── Detailed Day-by-Day Itinerary + Map ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 433px", gap: "48px", padding: "48px 40px 64px", alignItems: "start" }}>
          <div>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#2563EB", fontFamily: "inherit", marginBottom: "8px" }}>
              FULL ITINERARY
            </div>
            <div style={{ fontSize: "clamp(0.9rem, 1.6vw, 1.2rem)", fontWeight: 700, color: "#000", letterSpacing: "0.06em", fontFamily: "inherit", marginBottom: "4px" }}>
              8 DAYS THROUGH THE ALVAR AALTO ARCHITECTURE
            </div>
            <div style={{ width: "40px", height: "3px", background: "#2563EB", marginBottom: "28px" }} />
            {ITINERARY_DETAIL.map((item, i) => (
              <div key={i} style={{ borderBottom: "1px solid #EBEBEB", paddingBottom: "16px" }}>
                <div style={dayHeadStyle}>{item.day}</div>
                {item.text.split("\n\n").map((para, j) => (
                  <p key={j} style={bodyTextStyle}>{para}</p>
                ))}
              </div>
            ))}
          </div>

          <div style={{ position: "sticky", top: "20px" }}>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#2563EB", fontFamily: "inherit", marginBottom: "16px", textTransform: "uppercase" }}>
              LOCATION
            </div>
            <div style={{ overflow: "hidden", height: "283px", width: "433px" }}>
              <iframe
                width="433"
                height="283"
                src="https://maps.google.com/maps?q=Helsinki%2C+Finland&t=&z=13&ie=UTF8&iwloc=&output=embed"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                title="Location Map"
              />
            </div>
          </div>
        </div>

      </div>
    </PageLayout>
  )
}
