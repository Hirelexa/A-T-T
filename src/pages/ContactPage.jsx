import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import { inquiriesApi } from "../lib/api"
import { Check } from "lucide-react"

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
  boxSizing: "border-box",
}

const sectionHead = {
  fontSize: "0.7rem",
  fontWeight: 700,
  color: "#111",
  letterSpacing: "0.08em",
  fontFamily: "inherit",
  textTransform: "uppercase",
  marginBottom: "14px",
  borderBottom: "2px solid #2563EB",
  paddingBottom: "6px",
}

const bodyText = {
  fontSize: "0.65rem",
  color: "#444",
  lineHeight: 1.85,
  fontFamily: "inherit",
  marginBottom: "8px",
}

export default function ContactPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("CONTACT")
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    destination: "", groupSize: "", inquiryType: "",
    message: "", newsletter: "", language: "",
  })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(false)
    setSubmitting(true)
    try {
      await inquiriesApi.create({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        destination: form.destination || null,
        groupSize: form.groupSize ? parseInt(form.groupSize, 10) || null : null,
        inquiryType: form.inquiryType,
        message: form.message,
        language: form.language || "English",
        subscribeNewsletter: form.newsletter === "I want to receive the newsletter",
      })
      setSent(true)
    } catch {
      setError(true)
    } finally {
      setSubmitting(false)
    }
  }

  const Field = ({ label, fkey, type = "text", required = true }) => (
    <div style={{ marginBottom: "12px" }}>
      <label style={labelStyle}>{label}{required && <span style={{ color: "#2563EB" }}> *</span>}</label>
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
      <label style={labelStyle}>{label} <span style={{ color: "#2563EB" }}>*</span></label>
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
    <PageLayout
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        {/* Hero */}
        <div style={{ position: "relative", height: "45vh", minHeight: "280px", flexShrink: 0 }}>
          <img
            src="https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=1400&q=80"
            alt="Contact architecture"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.0) 40%, rgba(0,0,0,0.65) 100%)",
            display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: "36px",
          }}>
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              style={{
                color: "#fff", fontWeight: 700,
                fontSize: "clamp(1.4rem, 3vw, 2.4rem)",
                letterSpacing: "0.06em", fontFamily: "inherit",
                textAlign: "center", margin: 0,
              }}
            >
              Contact us
            </motion.h1>
          </div>
        </div>

        {/* Sub-nav */}
        <div style={{
          borderBottom: "1.5px solid #E2E5F0",
          display: "flex",
          gap: "0",
          overflowX: "auto",
          background: "#F8F8F8",
        }}>
          {[
            { label: "Company", path: "/contact/company" },
            { label: "Clients", path: "/contact/clients" },
            { label: "Booking conditions", path: "/contact/booking-conditions" },
            { label: "Subscribe to our Newsletter", path: "/contact/newsletter" },
          ].map(item => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              style={{
                background: "none",
                border: "none",
                borderRight: "1.5px solid #E2E5F0",
                padding: "12px 20px",
                fontFamily: "inherit",
                fontSize: "0.6rem",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "#333",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
              onMouseEnter={e => { e.currentTarget.style.color = "#2563EB" }}
              onMouseLeave={e => { e.currentTarget.style.color = "#333" }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Two-column layout */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", borderBottom: "1.5px solid #E2E5F0" }}>

          {/* Left: contact info */}
          <div style={{ padding: "48px 40px", borderRight: "1.5px solid #E2E5F0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5 }}>

              <h2 style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.1em", marginBottom: "6px", marginTop: 0, color: "#111", fontFamily: "inherit" }}>
                Artchitectours offers tours, trips and events related to architecture, urban planning and design all over the world.
              </h2>

              <div style={{ width: "40px", height: "3px", background: "#2563EB", marginBottom: "28px" }} />

              <p style={bodyText}>
                <strong>Do you want to receive information about one of our services or destinations?</strong>
              </p>
              <p style={bodyText}>
                Contact us! Response within 24/48 hours (Mon.-Fri.).
              </p>

              <div style={{ marginTop: "28px" }}>
                <div style={sectionHead}>Contact Information</div>

                <p style={bodyText}>
                  <strong>Email:</strong> info (@) artchitectours.com
                </p>
                <p style={bodyText}>
                  <strong>Skype:</strong> Artchitectourstravel
                </p>
                <p style={{ ...bodyText, marginBottom: "4px" }}><strong>Customer Service:</strong> Mon.– Fri. from 9.30am to 6pm – CET</p>
              </div>

              <div style={{ marginTop: "28px" }}>
                <div style={sectionHead}>Phone Numbers</div>
                {[
                  { region: "U.S.", number: "+(1) 646 741 23 75" },
                  { region: "U.K.", number: "+44 20 33 18 21 53" },
                  { region: "Spain", number: "+34 935 196 690" },
                  { region: "France", number: "+33 184 886 993" },
                  { region: "Brazil", number: "+55 113 958 8474" },
                  { region: "Mexico", number: "+52 554 161 4970" },
                ].map(({ region, number }) => (
                  <p key={region} style={{ ...bodyText, marginBottom: "5px" }}>
                    <strong>{region}:</strong> {number}
                  </p>
                ))}
              </div>

            </motion.div>
          </div>

          {/* Right: contact form */}
          <div style={{ padding: "40px 32px", background: "#F8F8F8" }}>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.18em", color: "#2563EB", fontFamily: "inherit", marginBottom: "4px" }}>
              CONTACT FORM
            </div>
            <div style={{ fontSize: "0.58rem", color: "#888", fontFamily: "inherit", marginBottom: "20px", letterSpacing: "0.04em" }}>
              Response within 24/48 hours (Monday–Friday)
            </div>

            {sent ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ textAlign: "center", padding: "32px 0", color: "#000", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em" }}
              >
                <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}><Check size={28} /></div>
                Thank you very much, you have been successfully registered!
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit}>
                <Field label="First name" fkey="firstName" />
                <Field label="Last name" fkey="lastName" />
                <Field label="Email" fkey="email" type="email" />
                <Field label="Phone" fkey="phone" type="tel" required={false} />
                <Field label="Destination" fkey="destination" required={false} />
                <Field label="Group size" fkey="groupSize" required={false} />
                <SelectField
                  label="Inquiry type"
                  fkey="inquiryType"
                  options={["Tours", "Conferences", "Trips", "Events", "Presentations and workshops", "Collaboration", "Other"]}
                />
                <div style={{ marginBottom: "12px" }}>
                  <label style={labelStyle}>Message</label>
                  <textarea
                    rows={3}
                    value={form.message}
                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    style={{ ...inputStyle, resize: "vertical" }}
                  />
                </div>
                <SelectField
                  label="Subscribe Newsletter"
                  fkey="newsletter"
                  options={["I want to receive the newsletter", "I do not want to receive the newsletter"]}
                />
                <SelectField
                  label="Language"
                  fkey="language"
                  options={["English", "French", "Spanish", "Portuguese"]}
                />
                {error && (
                  <div style={{ color: "#2563EB", fontSize: "0.6rem", fontFamily: "inherit", marginBottom: "10px" }}>
                    Something went wrong sending your message. Please try again.
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    width: "100%", padding: "11px", background: "#000", color: "#fff", border: "none",
                    fontFamily: "inherit", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.14em",
                    textTransform: "uppercase", cursor: submitting ? "default" : "pointer", borderRadius: "2px", marginTop: "4px",
                    opacity: submitting ? 0.6 : 1,
                  }}
                >
                  {submitting ? "Sending..." : "Send"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
