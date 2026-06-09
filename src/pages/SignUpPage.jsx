import { useState } from "react"
import { useNavigate } from "react-router-dom"
import Ticker from "../components/Ticker"
import Footer from "../components/Footer"
import { motion } from "framer-motion"

export default function SignUpPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState("signup") // "signup" | "login"
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    setTimeout(() => navigate("/"), 1800)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "#f0f2fa" }}
    >
      <Ticker />

      <div style={{ flex: 1, display: "flex" }}>
        {/* Left: architecture image */}
        <div style={{ flex: "0 0 55%", position: "relative", overflow: "hidden" }}>
          <img
            src="https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=900&q=80"
            alt="Architecture"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          {/* Overlay text */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(35, 70, 200, 0.25)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              padding: "40px",
            }}
          >
            <div
              style={{
                color: "#fff",
                fontFamily: "inherit",
                fontWeight: 700,
                fontSize: "1.5rem",
                letterSpacing: "0.06em",
                lineHeight: 1.3,
                textShadow: "0 1px 8px rgba(0,0,0,0.3)",
              }}
            >
              LIVE THE<br />ARCHITECTURE
            </div>
            <div
              style={{
                color: "rgba(255,255,255,0.85)",
                fontSize: "0.7rem",
                letterSpacing: "0.1em",
                marginTop: "10px",
                fontFamily: "inherit",
              }}
            >
              CURATED TRIPS · EXPERT ARCHITECTS · UNIQUE EXPERIENCES
            </div>
          </div>
        </div>

        {/* Right: form */}
        <div
          style={{
            flex: 1,
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "48px 40px",
            borderLeft: "1.5px solid #C0CAEE",
          }}
        >
          {/* Logo */}
          <div style={{ marginBottom: "36px", textAlign: "center" }}>
            <div
              style={{
                width: 64,
                height: 64,
                background: "#1a1a1a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px",
              }}
            >
              <span style={{ color: "#fff", fontWeight: 700, fontSize: "2rem", fontFamily: "inherit" }}>a</span>
            </div>
            <div style={{ color: "#2346C8", fontWeight: 700, fontSize: "0.85rem", letterSpacing: "0.06em", fontFamily: "inherit" }}>
              artchitectours
            </div>
          </div>

          {/* Mode toggle */}
          <div style={{ display: "flex", gap: "0", marginBottom: "32px", border: "1.5px solid #C0CAEE", borderRadius: "999px", overflow: "hidden" }}>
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

          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                textAlign: "center",
                color: "#2346C8",
                fontFamily: "inherit",
                fontSize: "0.8rem",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              <div style={{ fontSize: "2rem", marginBottom: "12px" }}>✓</div>
              WELCOME TO ARTCHITECTOURS
              <div style={{ fontSize: "0.65rem", color: "#8899CC", marginTop: "8px", fontWeight: 400 }}>
                Redirecting...
              </div>
            </motion.div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{ width: "100%", maxWidth: "320px", display: "flex", flexDirection: "column", gap: "16px" }}
            >
              {mode === "signup" && (
                <div>
                  <label style={labelStyle}>FULL NAME</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    style={inputStyle}
                    placeholder="Your name"
                  />
                </div>
              )}
              <div>
                <label style={labelStyle}>EMAIL</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  style={inputStyle}
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label style={labelStyle}>PASSWORD</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  style={inputStyle}
                  placeholder="••••••••"
                />
              </div>
              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button type="submit" className="pill-btn" style={{ flex: 1, textAlign: "center", padding: "10px 0", fontSize: "0.72rem" }}>
                  {mode === "signup" ? "CREATE ACCOUNT" : "LOG IN"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    padding: "10px 0",
                    fontSize: "0.72rem",
                    background: "transparent",
                    border: "1.5px solid #C0CAEE",
                    borderRadius: "999px",
                    color: "#2346C8",
                    fontFamily: "inherit",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    cursor: "pointer",
                    textTransform: "uppercase",
                  }}
                >
                  BACK
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <Footer />
    </motion.div>
  )
}

const labelStyle = {
  display: "block",
  fontSize: "0.6rem",
  fontWeight: 700,
  letterSpacing: "0.12em",
  color: "#2346C8",
  marginBottom: "6px",
  fontFamily: "inherit",
  textTransform: "uppercase",
}

const inputStyle = {
  width: "100%",
  padding: "10px 14px",
  border: "1.5px solid #C0CAEE",
  background: "#f8f9fd",
  fontFamily: "inherit",
  fontSize: "0.75rem",
  color: "#2346C8",
  outline: "none",
  borderRadius: "2px",
  letterSpacing: "0.04em",
}
