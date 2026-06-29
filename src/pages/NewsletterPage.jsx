import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const h1Style = { fontSize: "2rem", fontWeight: 700, letterSpacing: "0.04em", color: "#111", fontFamily: "inherit", marginTop: 0, marginBottom: "10px" }
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "12px" }

const labelStyle = {
  display: "block", fontSize: "0.72rem", fontWeight: 700,
  letterSpacing: "0.1em", color: "#111", fontFamily: "inherit",
  marginBottom: "6px", textTransform: "uppercase",
}
const inputStyle = {
  width: "100%", padding: "10px 12px", border: "1.5px solid #D0D0D0",
  background: "#fff", fontFamily: "inherit", fontSize: "0.88rem",
  color: "#000", outline: "none", borderRadius: "2px",
  letterSpacing: "0.02em", boxSizing: "border-box",
}

const SUB_NAV = [
  { label: "Contact us",                  path: "/contact" },
  { label: "Company",                     path: "/contact/company" },
  { label: "Clients",                     path: "/contact/clients" },
  { label: "Booking conditions",          path: "/contact/booking-conditions" },
  { label: "Subscribe to our Newsletter", path: "/contact/newsletter" },
]

export default function NewsletterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", destination: "", groupSize: "", inquiryType: "", message: "", newsletter: "", language: "" })
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => { e.preventDefault(); setSent(true) }

  const Field = ({ label, fkey, type = "text", required = true }) => (
    <div style={{ marginBottom: "14px" }}>
      <label style={labelStyle}>{label}{required && <span style={{ color: "#E8554A" }}> *</span>}</label>
      <input type={type} required={required} value={form[fkey]}
        onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))} style={inputStyle} />
    </div>
  )

  const SelectField = ({ label, fkey, options }) => (
    <div style={{ marginBottom: "14px" }}>
      <label style={labelStyle}>{label} <span style={{ color: "#E8554A" }}>*</span></label>
      <select required value={form[fkey]} onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))}
        style={{ ...inputStyle, appearance: "none", cursor: "pointer" }}>
        <option value="">Choose one option</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )

  return (
    <PageLayout
      activeTab="CONTACT"
      onTabChange={(tab) => {
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        {/* Sub-nav */}
        <div style={{ borderBottom: "1.5px solid #D0D0D0", display: "flex", overflowX: "auto", background: "#F8F8F8" }}>
          {SUB_NAV.map(item => {
            const active = item.path === "/contact/newsletter"
            return (
              <button key={item.label} onClick={() => navigate(item.path)} style={{
                background: active ? "#E8554A" : "none", border: "none",
                borderRight: "1.5px solid #D0D0D0", padding: "13px 22px",
                fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700,
                letterSpacing: "0.08em", textTransform: "uppercase",
                color: active ? "#fff" : "#444", cursor: "pointer", whiteSpace: "nowrap",
              }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.color = "#E8554A" }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.color = "#444" }}
              >{item.label}</button>
            )
          })}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 440px" }}>

          {/* Left */}
          <div style={{ padding: "40px 56px", borderRight: "1.5px solid #D0D0D0" }}>
            <button onClick={() => navigate(-1)} style={{
              background: "none", border: "none", cursor: "pointer", color: "#888",
              fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700,
              letterSpacing: "0.08em", padding: 0, marginBottom: "28px",
              display: "flex", alignItems: "center", gap: "6px",
            }}
              onMouseEnter={e => e.currentTarget.style.color = "#E8554A"}
              onMouseLeave={e => e.currentTarget.style.color = "#888"}
            >← BACK</button>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.45 }}>
              <h1 style={h1Style}>Subscribe to our Newsletter</h1>
              <div style={{ width: "48px", height: "3px", background: "#E8554A", marginBottom: "32px" }} />

              <p style={bodyText}>Stay up to date with upcoming architecture trip departures and special promotions!</p>

              <div style={{ background: "#F0F2FA", border: "1.5px solid #C0CAEE", borderRadius: "4px", padding: "24px 28px", margin: "28px 0" }}>
                <p style={{ ...bodyText, fontWeight: 700, fontSize: "1.05rem", color: "#2346C8", marginBottom: "14px" }}>
                  Get a $/€100 discount on your next architectural trip!
                </p>
                <p style={{ ...bodyText, fontWeight: 700, marginBottom: "12px" }}>How to participate:</p>
                <ol style={{ paddingLeft: "22px", margin: 0 }}>
                  {[
                    <>Follow us on <a href="https://www.instagram.com/artchitectours/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>Instagram</a> and/or <a href="https://www.facebook.com/artchitectourstravel/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>Facebook</a></>,
                    "Comment on any of our posts",
                    "Tag your friends on Instagram and/or Facebook",
                    "Share our post or story with your friends",
                    "Subscribe via our registration form",
                  ].map((step, i) => <li key={i} style={{ ...bodyText, marginBottom: "6px" }}>{step}</li>)}
                </ol>
                <p style={{ ...bodyText, marginTop: "14px", marginBottom: 0 }}>Travel with us, enjoy your discount, and don't forget your smile 😊</p>
              </div>

              <p style={{ ...bodyText, fontWeight: 700 }}>Terms &amp; Conditions</p>
              <p style={{ ...bodyText, fontStyle: "italic" }}>*This promotion cannot be combined with any other offers from Artchitectours or its affiliates.</p>
              <p style={{ ...bodyText, fontStyle: "italic" }}>**Your subscription must remain valid until the end of your trip.</p>
              <p style={{ ...bodyText, marginTop: "20px" }}>Would you like to receive our latest news and updates on architecture trips and tours? Sign up for our newsletter so you won't miss a thing!</p>
            </motion.div>
          </div>

          {/* Right: form */}
          <div style={{ padding: "40px 36px", background: "#F8F8F8" }}>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.15em", color: "#E8554A", fontFamily: "inherit", marginBottom: "4px" }}>CONTACT FORM</div>
            <div style={{ fontSize: "0.8rem", color: "#888", fontFamily: "inherit", marginBottom: "22px" }}>Response within 24/48 hours (Monday–Friday)</div>

            {sent ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ textAlign: "center", padding: "40px 0", color: "#000", fontFamily: "inherit", fontSize: "1rem", fontWeight: 700, letterSpacing: "0.06em" }}>
                <div style={{ fontSize: "2.2rem", marginBottom: "14px" }}>✓</div>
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
                <SelectField label="Inquiry type" fkey="inquiryType"
                  options={["Tours", "Conferences", "Trips", "Events", "Presentations and workshops", "Collaboration", "Other"]} />
                <div style={{ marginBottom: "14px" }}>
                  <label style={labelStyle}>Message</label>
                  <textarea rows={3} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    style={{ ...inputStyle, resize: "vertical" }} />
                </div>
                <SelectField label="Subscribe Newsletter" fkey="newsletter"
                  options={["I want to receive the newsletter", "I do not want to receive the newsletter"]} />
                <SelectField label="Language" fkey="language" options={["English", "French", "Spanish", "Portuguese"]} />
                <button type="submit" style={{
                  width: "100%", padding: "13px", background: "#000", color: "#fff", border: "none",
                  fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.12em",
                  textTransform: "uppercase", cursor: "pointer", borderRadius: "2px", marginTop: "6px",
                }}>Send</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
