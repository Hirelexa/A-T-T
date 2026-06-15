import { useState } from "react"
import { useNavigate } from "react-router-dom"
import Ticker from "../components/Ticker"
import Footer from "../components/Footer"
import { motion } from "framer-motion"
import useAuthStore from "../store/useAuthStore"

export default function SignUpPage() {
  const navigate = useNavigate()
  const { login, register } = useAuthStore()
  const [mode, setMode] = useState("signup") // "signup" | "login"
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (mode === "signup") {
        await register({ email: form.email, password: form.password, full_name: form.name })
        await login(form.email, form.password)
      } else {
        await login(form.email, form.password)
      }
      setSubmitted(true)
      setTimeout(() => navigate("/dashboard"), 1800)
    } catch (err) {
      const detail = err?.response?.data?.detail
      if (detail === "Email already registered") {
        setError("This email is already registered. Try logging in.")
      } else if (detail === "Invalid credentials") {
        setError("Incorrect email or password.")
      } else {
        setError(detail || "Something went wrong. Please try again.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#f0f2fa" }}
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
                fontSize: "calc(1.5rem + 10px)",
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
                fontSize: "calc(0.7rem + 10px)",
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
            <img
              src="/image.png"
              alt="Artchitectours Logo"
              style={{
                width: "200px",
                height: "65px",
                margin: "0 auto",
                display: "block"
              }}
            />
          </div>

          {/* Mode toggle */}
          <div style={{ display: "flex", gap: "0", marginBottom: "32px", border: "1.5px solid #C0CAEE", borderRadius: "999px", overflow: "hidden" }}>
            {["signup", "login"].map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError("") }}
                style={{
                  padding: "8px 28px",
                  fontFamily: "inherit",
                  fontSize: "calc(0.65rem + 10px)",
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
                fontSize: "calc(0.8rem + 10px)",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              <div style={{ fontSize: "calc(2rem + 10px)", marginBottom: "12px" }}>✓</div>
              WELCOME TO ARTCHITECTOURS
              <div style={{ fontSize: "calc(0.65rem + 10px)", color: "#8899CC", marginTop: "8px", fontWeight: 400 }}>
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
              {error && (
                <div style={{ color: "#EF4444", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center", padding: "8px 12px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "4px" }}>
                  {error}
                </div>
              )}
              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button type="submit" disabled={loading} className="pill-btn" style={{ flex: 1, textAlign: "center", padding: "10px 0", fontSize: "0.72rem", opacity: loading ? 0.7 : 1 }}>
                  {loading ? "..." : mode === "signup" ? "CREATE ACCOUNT" : "LOG IN"}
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
  fontSize: "calc(0.6rem + 10px)",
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
  fontSize: "calc(0.75rem + 10px)",
  color: "#2346C8",
  outline: "none",
  borderRadius: "2px",
  letterSpacing: "0.04em",
}
