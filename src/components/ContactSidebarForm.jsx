import { useState } from "react"
import { motion } from "framer-motion"
import { inquiriesApi } from "../lib/api"
import { Check } from "lucide-react"

const labelStyle = {
  display: "block", fontSize: "0.75rem", fontWeight: 600,
  color: "#222", fontFamily: "inherit", marginBottom: "5px",
}
const inputStyle = {
  width: "100%", padding: "10px 12px", border: "1px solid #E2E5F0",
  background: "#fff", fontFamily: "inherit", fontSize: "0.88rem",
  color: "#000", outline: "none", borderRadius: "3px",
  letterSpacing: "0.01em", boxSizing: "border-box",
  transition: "border-color 0.15s",
}

export default function ContactSidebarForm() {
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    destination: "", groupSize: "", inquiryType: "",
    message: "", newsletter: "", language: "",
  })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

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

  const Field = ({ label, k, type = "text", required = true }) => (
    <div style={{ marginBottom: "14px" }}>
      <label style={labelStyle}>{label}{required && <span style={{ color: "#2563EB" }}> *</span>}</label>
      <input type={type} required={required} value={form[k]} onChange={set(k)}
        style={inputStyle}
        onFocus={e => e.currentTarget.style.borderColor = "#0F172A"}
        onBlur={e => e.currentTarget.style.borderColor = "#E2E5F0"}
      />
    </div>
  )

  const Select = ({ label, k, options, required = true }) => (
    <div style={{ marginBottom: "14px" }}>
      <label style={labelStyle}>{label}{required && <span style={{ color: "#2563EB" }}> *</span>}</label>
      <select required={required} value={form[k]} onChange={set(k)}
        style={{ ...inputStyle, appearance: "none", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23666' stroke-width='1.5' fill='none'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center", paddingRight: "32px", cursor: "pointer" }}
        onFocus={e => e.currentTarget.style.borderColor = "#0F172A"}
        onBlur={e => e.currentTarget.style.borderColor = "#E2E5F0"}
      >
        <option value="">Choose one option</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )

  if (sent) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        style={{ padding: "60px 20px", textAlign: "center", fontFamily: "inherit" }}>
        <div style={{ display: "flex", justifyContent: "center", color: "#2563EB", marginBottom: "16px" }}><Check size={48} /></div>
        <p style={{ fontSize: "1rem", fontWeight: 700, color: "#111" }}>Thank you!</p>
        <p style={{ fontSize: "0.88rem", color: "#666", marginTop: "8px" }}>We'll get back to you within 24–48 hours.</p>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit}
      style={{ padding: "28px 24px", fontFamily: "inherit" }}>
      <Field label="First name" k="firstName" />
      <Field label="Last name" k="lastName" />
      <Field label="Email" k="email" type="email" />
      <Field label="Phone" k="phone" type="tel" required={false} />
      <Field label="Destination" k="destination" />
      <Field label="Group size" k="groupSize" />
      <Select label="Inquiry type" k="inquiryType"
        options={["Tours", "Conferences", "Trips", "Events", "Presentations and workshops", "Collaboration", "Other"]} />
      <div style={{ marginBottom: "14px" }}>
        <label style={labelStyle}>Message</label>
        <textarea rows={3} value={form.message} onChange={set("message")}
          style={{ ...inputStyle, resize: "vertical" }}
          onFocus={e => e.currentTarget.style.borderColor = "#0F172A"}
          onBlur={e => e.currentTarget.style.borderColor = "#E2E5F0"}
        />
      </div>
      <Select label="Subscribe Newsletter" k="newsletter"
        options={["I want to receive the newsletter", "I do not want to receive the newsletter"]} />
      <Select label="Language" k="language" options={["English", "French", "Spanish", "Portuguese"]} />

      <div style={{ fontSize: "0.65rem", color: "#888", lineHeight: 1.6, marginBottom: "14px", padding: "10px", background: "#F8F8F8", borderRadius: "3px", border: "1px solid #E8E8E8" }}>
        <strong>Registrar:</strong> Arquitectura Lúdica S.L.<br />
        <strong>Purpose:</strong> solve all doubts raised.<br />
        <strong>Legitimation:</strong> is thanks to your consent.<br />
        <strong>Recipients:</strong> your data is hosted on my Flashactiva hosting platform.<br />
        You are entitled to correct and update any personal information about you, and to request this information be deleted. More information in <a href="/legal" style={{ color: "#0F172A" }}>LEGAL NOTICE</a>.
      </div>

      {error && (
        <div style={{ color: "#2563EB", fontSize: "0.75rem", fontFamily: "inherit", marginBottom: "12px" }}>
          Something went wrong sending your message. Please try again.
        </div>
      )}
      <button type="submit" disabled={submitting} style={{
        width: "100%", padding: "14px", background: "#2563EB", color: "#fff",
        border: "none", fontFamily: "inherit", fontSize: "0.88rem",
        fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
        cursor: submitting ? "default" : "pointer", borderRadius: "3px",
        opacity: submitting ? 0.6 : 1,
      }}
        onMouseEnter={e => { if (!submitting) e.currentTarget.style.background = "#1D4ED8" }}
        onMouseLeave={e => { if (!submitting) e.currentTarget.style.background = "#2563EB" }}
      >{submitting ? "Sending..." : "Send"}</button>
    </form>
  )
}
