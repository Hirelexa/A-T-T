import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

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
  boxSizing: "border-box",
}

const labelStyle = {
  display: "block",
  fontSize: "0.58rem",
  fontWeight: 700,
  letterSpacing: "0.12em",
  color: "#2346C8",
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
    day: "DAY 1 – AMSTERDAM (FLIGHT)",
    text: "Meet participants at airport for check in and flight to Amsterdam. Flight. Transfer by private bus to hotel and check in.\n\nTour of city center: The Stock Exchange by Berlage (1903), Bike station by VMX Architects, Nemo by Renzo Piano on the port of Osterdok and the Supermarket by Verburg Hoogendijk Architecten.\n\nVisit Arcam by René Van Zuuk; inside we find the Amsterdam Center of Architecture and the Eye Film Museum, Delugan Meissl (Opened in Spring 2012).\n\nNight in Amsterdam.",
  },
  {
    day: "DAY 2 – UTRECHT AND ALMERE",
    text: "Breakfast. Private bus available (8 hours) for Trip to Utrecht. Duration: approx. 45 minutes.\n\nVisit the Rietveld Schröder House and Erasmuslaan 9, both by Gerrit Rietveld. Visit Uithof University Campus, including Minnaert Building by Neutelings Riedijk, Library by Wiel Arets, Educatorium by OMA, Management School by Mecanoo and BasketBar by NL.\n\nExterior visit: Double House by Bjarne Mastenbroek and MVRDV.\n\nReturn, stopping in Almere. Here we will see the new city center: OMA Master Plan, building by OMA, Christian de Portzamparc, Gigon Guyer, SANAA...\n\nNight in Amsterdam.",
  },
  {
    day: "DAY 3 – AMSTERDAM",
    text: "Breakfast. Free morning to explore the historic canal ring.\n\nAfternoon guided architectural walk through the Borneo Sporenburg peninsula and Java Island — two of Amsterdam's most celebrated contemporary residential developments, featuring works by West 8, MVRDV, and various Dutch practices.\n\nEvening free. Night in Amsterdam.",
  },
  {
    day: "DAY 4 – ROTTERDAM AND THE HAGUE",
    text: "Breakfast. Private bus available (8 hours) for trip/tours in Rotterdam and The Hague.\n\nDe Hef Bridge by P. Joosting. Van Nelle Factory by Brinkman & Van der Vlugt, Café de Unie by J.J.P. Oud. Cube housing by Piet Blom, NAI (Netherlands Architecture Institute) by J.M.J. Coenen.\n\nKunsthal de OMA. Hoge Heren by Wiel Arets, Erasmus Bridge by Van Berkel, Megabioscoop by van Velsen, Schouwburgplein by Geuze-West 8, Kop van Zuid by Renzo Piano. Luxor Theater by Bolles & Wilson, Shipping and Transport College by Neutelings Riediij Architecten. World Port Centre by Foster.\n\nStop in The Hague on the way back, to visit Netherlands Dance Theatre, underground tunnel by OMA and \"Netherlands Congress Building\" by J.J.P. Oud.\n\nReturn and Night in Amsterdam.",
  },
  {
    day: "DAY 5 – AMSTERDAM",
    text: "Breakfast. Private bus available (4 hours) for tour of Amsterdam (or bicycle option).\n\nMoederhuis by Aldo van Eyck, Glasshouse hortus botanicus by Zwarts Jansma.\n\nHousing cooperative Het Oosten by Steven Holl, Student housing by Herman Hertzberger. Open-air school by J. Duiker.\n\nNight in Amsterdam.",
  },
  {
    day: "DAY 6 – AMSTERDAM (FLIGHT)",
    text: "Breakfast in the hotel. Check out of hotel.\n\nFree morning. Transfer to Amsterdam Schiphol airport.\n\nReturn flight.",
  },
]

export default function DutchArchitecturePage() {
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
        {label}{required && <span style={{ color: "#E8554A" }}> *</span>}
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
        {label} <span style={{ color: "#E8554A" }}>*</span>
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
      if (tab === "ABOUT US") navigate("/about")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
    }}>
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* ── Hero ── */}
        <div style={{ position: "relative", height: "42vh", minHeight: "260px", flexShrink: 0 }}>
          <img
            src="https://images.unsplash.com/photo-1534351590666-13e3e96b5017?w=1400&q=80"
            alt="Dutch Architecture"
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
              DUTCH ARCHITECTURE
            </motion.div>
          </div>
        </div>

        {/* ── Two-column: description + form ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 360px",
          gap: "0",
          borderBottom: "1.5px solid #C0CAEE",
        }}>
          {/* Left: description */}
          <div style={{ padding: "48px 40px", borderRight: "1.5px solid #C0CAEE" }}>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <p style={bodyTextStyle}>
                Amsterdam is quite possibly the most historically <strong>relevant european city</strong> in
                terms of <strong>urban design</strong>. We find works of{" "}
                <strong>contemporary dutch architecture</strong> all over the city, especially in the zone of{" "}
                <strong>Borneo sporenburg and Java</strong>, full of interesting buildings by distinct architects.
              </p>
              <p style={bodyTextStyle}>
                Rotterdam is internationally recognized for its <strong>innovative architecture</strong>. We
                find the new and the old here, together in harmony. Some of the better-known architectural
                studios have their offices in this Dutch city.
              </p>
              <p style={bodyTextStyle}>
                Here, <strong>Rem Koolhaas</strong> endeavors to redesign the world. Founders of{" "}
                <strong>OMA, MVRDV and Mecanoo</strong> also have their offices here. In The Hague we find
                more interesting examples of <strong>contemporary dutch architecture</strong>.
              </p>
              <p style={bodyTextStyle}>
                A trip to Utrecht to see the <strong>Rietveld-schröder</strong> house is a must. This
                building, on the UNESCO list of Heritage Sites, is considered to be the{" "}
                <strong>most influential residential building</strong> from the beginning of the modern era.
              </p>

              {/* Two photos */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", margin: "28px 0" }}>
                <img
                  src="https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?w=600&q=80"
                  alt="Dutch architecture 1"
                  style={{ width: "100%", height: "200px", objectFit: "cover", display: "block", borderRadius: "2px" }}
                />
                <img
                  src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80"
                  alt="Dutch architecture 2"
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
                    borderBottom: "2px solid #E8554A", paddingBottom: "6px",
                  }}>
                    INCLUDED IN THIS TRIP THROUGH THE DUTCH ARCHITECTURE
                  </div>
                  {[
                    "Preparation of itinerary and tours guided by an architect throughout the trip.",
                    "Lodging in 3* hotel in double room.",
                    "Breakfast.",
                    "Transfer to/from airport.",
                    "Public transport pass in Amsterdam.",
                    "Organized entrance tickets.",
                    "Basic travel insurance.",
                  ].map((item, i) => (
                    <div key={i} style={{ ...bodyTextStyle, marginBottom: "6px" }}>– {item}</div>
                  ))}

                  <div style={{
                    fontSize: "0.7rem", fontWeight: 700, color: "#111",
                    letterSpacing: "0.08em", fontFamily: "inherit",
                    textTransform: "uppercase", marginBottom: "14px", marginTop: "24px",
                    borderBottom: "2px solid #E8554A", paddingBottom: "6px",
                  }}>
                    MAIN INTERIOR VISITS
                  </div>
                  {[
                    "Rietveld Schröder House, by Gerrit Rietveld.",
                    "NAI (Netherlands Architecture Institute) by J.M.J. Coenen.",
                    "Uithof University Campus, buildings by Wiel Arets, Mecanoo and OMA.",
                    "Arcam by René Van Zuuk.",
                    "Zones of Borneo Sporenburg and Java.",
                  ].map((item, i) => (
                    <div key={i} style={{ ...bodyTextStyle, marginBottom: "6px" }}>– {item}</div>
                  ))}
                </div>

                {/* ITINERARY OVERVIEW */}
                <div>
                  <div style={{
                    fontSize: "0.7rem", fontWeight: 700, color: "#111",
                    letterSpacing: "0.08em", fontFamily: "inherit",
                    textTransform: "uppercase", marginBottom: "14px",
                    borderBottom: "2px solid #E8554A", paddingBottom: "6px",
                  }}>
                    SUGGESTED ITINERARY<br />6 DAYS THROUGH THE<br />DUTCH ARCHITECTURE
                  </div>
                  {[
                    "DAY 1 – AMSTERDAM (flight)",
                    "DAY 2 – UTRECHT – ALMERE",
                    "DAY 3 – AMSTERDAM",
                    "DAY 4 – ROTTERDAM – THE HAGUE – AMSTERDAM",
                    "DAY 5 – AMSTERDAM",
                    "DAY 6 – AMSTERDAM (flight)",
                  ].map((day, i) => (
                    <div key={i} style={{
                      ...bodyTextStyle,
                      marginBottom: "8px",
                      paddingBottom: "8px",
                      borderBottom: "1px solid #E8EDF5",
                    }}>
                      {day}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right: extended enquiry form */}
          <div style={{ padding: "40px 32px", background: "#f8f9fd" }}>
            <div style={{
              fontSize: "0.6rem",
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: "#E8554A",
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

        {/* ── Detailed Day-by-Day Itinerary + Map ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 433px", gap: "48px", padding: "48px 40px 64px", alignItems: "start" }}>
          <div>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#E8554A", fontFamily: "inherit", marginBottom: "8px" }}>
              FULL ITINERARY
            </div>
            <div style={{ fontSize: "clamp(0.9rem, 1.6vw, 1.2rem)", fontWeight: 700, color: "#2346C8", letterSpacing: "0.06em", fontFamily: "inherit", marginBottom: "4px" }}>
              6 DAYS THROUGH THE DUTCH ARCHITECTURE
            </div>
            <div style={{ width: "40px", height: "3px", background: "#E8554A", marginBottom: "28px" }} />
            {ITINERARY_DETAIL.map((item, i) => (
              <div key={i} style={{ borderBottom: "1px solid #E8EDF5", paddingBottom: "16px" }}>
                <div style={dayHeadStyle}>{item.day}</div>
                {item.text.split("\n\n").map((para, j) => (
                  <p key={j} style={bodyTextStyle}>{para}</p>
                ))}
              </div>
            ))}
          </div>

          <div style={{ position: "sticky", top: "20px" }}>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#E8554A", fontFamily: "inherit", marginBottom: "16px", textTransform: "uppercase" }}>
              LOCATION
            </div>
            <div style={{ overflow: "hidden", height: "283px", width: "433px" }}>
              <iframe
                width="433"
                height="283"
                src="https://maps.google.com/maps?q=Amsterdam%2C+Netherlands&t=&z=13&ie=UTF8&iwloc=&output=embed"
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
