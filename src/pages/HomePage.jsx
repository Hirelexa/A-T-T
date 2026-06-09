import { useState } from "react"
import { useNavigate } from "react-router-dom"
import PageLayout from "../components/PageLayout"
import { motion, AnimatePresence } from "framer-motion"

/* ── Inline auth panel — same design as SignUpPage.jsx ── */
function InlineAuthPanel({ onBack }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState("signup")
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    localStorage.setItem("artch.user", JSON.stringify({ email: form.email, name: form.name || form.email }))
    setSubmitted(true)
    setTimeout(() => { window.location.href = "/dashboard" }, 1800)
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: "380px",
        flexShrink: 0,
        background: "#fff",
        borderLeft: "1.5px solid #C0CAEE",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 32px",
      }}
    >
      {/* Logo */}
      <div style={{ marginBottom: "28px", textAlign: "center" }}>
        <div style={{ width: 64, height: 64, background: "#1a1a1a", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
          <span style={{ color: "#fff", fontWeight: 700, fontSize: "2rem", fontFamily: "inherit" }}>a</span>
        </div>
        <div style={{ color: "#2346C8", fontWeight: 700, fontSize: "0.85rem", letterSpacing: "0.06em" }}>artchitectours</div>
      </div>

      {/* Mode toggle */}
      <div style={{ display: "flex", marginBottom: "28px", border: "1.5px solid #C0CAEE", borderRadius: "999px", overflow: "hidden" }}>
        {["signup", "login"].map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            style={{
              padding: "8px 28px",
              fontFamily: "inherit",
              fontSize: "0.65rem",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              border: "none",
              cursor: "pointer",
              background: mode === m ? "#2346C8" : "#fff",
              color: mode === m ? "#fff" : "#2346C8",
              transition: "background 0.2s",
            }}
          >
            {m === "signup" ? "SIGN UP" : "LOG IN"}
          </button>
        ))}
      </div>

      {/* Success or form */}
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: "center", color: "#2346C8", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.08em" }}
          >
            <div style={{ fontSize: "2rem", marginBottom: "12px" }}>✓</div>
            WELCOME TO ARTCHITECTOURS
            <div style={{ fontSize: "0.65rem", color: "#8899CC", marginTop: "8px", fontWeight: 400 }}>Redirecting to dashboard...</div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            onSubmit={handleSubmit}
            style={{ width: "100%", maxWidth: "280px", display: "flex", flexDirection: "column", gap: "14px" }}
          >
            {mode === "signup" && (
              <div>
                <label style={labelStyle}>FULL NAME</label>
                <input type="text" required value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} placeholder="Your name" />
              </div>
            )}
            <div>
              <label style={labelStyle}>EMAIL</label>
              <input type="email" required value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} style={inputStyle} placeholder="your@email.com" />
            </div>
            <div>
              <label style={labelStyle}>PASSWORD</label>
              <input type="password" required value={form.password} onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))} style={inputStyle} placeholder="••••••••" />
            </div>
            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <button type="submit" className="pill-btn" style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem" }}>
                {mode === "signup" ? "CREATE ACCOUNT" : "LOG IN"}
              </button>
              <button
                type="button"
                onClick={onBack}
                style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", background: "transparent", border: "1.5px solid #C0CAEE", borderRadius: "999px", color: "#2346C8", fontFamily: "inherit", fontWeight: 700, letterSpacing: "0.08em", cursor: "pointer", textTransform: "uppercase" }}
              >
                BACK
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

const labelStyle = {
  display: "block", fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.12em",
  color: "#2346C8", marginBottom: "6px", fontFamily: "inherit", textTransform: "uppercase",
}
const inputStyle = {
  width: "100%", padding: "10px 14px", border: "1.5px solid #C0CAEE", background: "#f8f9fd",
  fontFamily: "inherit", fontSize: "0.75rem", color: "#2346C8", outline: "none",
  borderRadius: "2px", letterSpacing: "0.04em",
}

/* ── Home page ── */
export default function HomePage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRIPS")
  const [showAuth, setShowAuth] = useState(false)

  return (
    <PageLayout
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "ABOUT US") navigate("/about")
        if (tab === "CONTACT") navigate("/contact")
      }}
      onSignUpClick={() => setShowAuth(true)}
      authPanel={
        showAuth
          ? <InlineAuthPanel onBack={() => setShowAuth(false)} />
          : null
      }
    >
      {/* Hero section */}
      <div style={{ position: "relative", width: "100%", height: "calc(100vh - 36px - 72px)" }}>
        <img
          src="/rotterdam-cube-houses.jpg"
          alt="Cube Houses Rotterdam"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
        {/* Hero text overlay */}
        <div style={{ position: "absolute", bottom: "40px", left: "40px" }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <div style={{ color: "#fff", fontWeight: 700, fontSize: "clamp(1.6rem, 3vw, 2.8rem)", letterSpacing: "0.05em", lineHeight: 1.1, textShadow: "0 1px 10px rgba(0,0,0,0.35)" }}>
              LIVE THE<br />ARCHITECTURE
            </div>
            <div style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.7rem", letterSpacing: "0.1em", marginTop: "10px", textShadow: "0 1px 6px rgba(0,0,0,0.4)" }}>
              CURATED TRIPS · EXPERT ARCHITECTS · UNIQUE EXPERIENCES
            </div>
          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
