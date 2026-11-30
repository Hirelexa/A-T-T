import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import PageLayout from "../components/PageLayout"
import { motion, AnimatePresence } from "framer-motion"
import Logo from "../components/Logo"
import { authApi } from "../lib/api"
import { Check } from "lucide-react"

/* ── Inline auth panel ── */
function InlineAuthPanel({ onBack, initialMode = "signup", resetToken = "" }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [info, setInfo] = useState("")
  const [forgotEmail, setForgotEmail] = useState("")
  const [forgotSent, setForgotSent] = useState(false)
  const [resetForm, setResetForm] = useState({ password: "", confirm: "" })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      if (mode === "signup") {
        await authApi.register({ email: form.email, password: form.password })
      }
      const tokens = await authApi.login({ email: form.email, password: form.password })
      authApi.setTokens(tokens)
      const user = await authApi.me()
      authApi.saveUser({ ...user, name: form.name || user.email })
      setSubmitted(true)
      const savedRedirect = localStorage.getItem("artch.redirect")
      localStorage.removeItem("artch.redirect")
      setTimeout(() => navigate(savedRedirect || "/dashboard"), 1200)
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      await authApi.forgotPassword(forgotEmail)
    } catch (err) {
      // Intentionally ignore errors here too — showing a generic success message
      // regardless of outcome avoids leaking whether an email is registered.
    } finally {
      setLoading(false)
      setForgotSent(true)
    }
  }

  const handleResetSubmit = async (e) => {
    e.preventDefault()
    setError("")
    if (resetForm.password !== resetForm.confirm) {
      setError("Passwords do not match.")
      return
    }
    setLoading(true)
    try {
      await authApi.resetPassword(resetToken, resetForm.password)
      setInfo("Password reset successful. Please log in with your new password.")
      setMode("login")
    } catch (err) {
      setError(err.message || "This reset link is invalid or has expired.")
    } finally {
      setLoading(false)
    }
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
        borderLeft: "1.5px solid #E2E5F0",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 32px",
      }}
    >
      {/* Logo */}
      <div style={{ marginBottom: "28px", display: "flex", justifyContent: "center" }}>
        <Logo height={50} />
      </div>

      {/* Mode toggle */}
      {(mode === "signup" || mode === "login") && (
        <div style={{ display: "flex", marginBottom: "28px", border: "1.5px solid #E2E5F0", borderRadius: "999px", overflow: "hidden" }}>
          {["signup", "login"].map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(""); setInfo("") }}
              style={{
                padding: "8px 28px",
                fontFamily: "inherit",
                fontSize: "0.65rem",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                border: "none",
                cursor: "pointer",
                background: mode === m ? "#000" : "#fff",
                color: mode === m ? "#fff" : "#000",
                transition: "background 0.2s",
              }}
            >
              {m === "signup" ? "SIGN UP" : "LOG IN"}
            </button>
          ))}
        </div>
      )}

      {/* Success or form */}
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: "center", color: "#000", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.08em" }}
          >
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}><Check size={32} /></div>
            WELCOME TO ARTCHITECTOURS
            <div style={{ fontSize: "0.65rem", color: "#888", marginTop: "8px", fontWeight: 400 }}>Redirecting...</div>
          </motion.div>
        ) : mode === "forgot" ? (
          <motion.div
            key="forgot"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            style={{ width: "100%", maxWidth: "280px" }}
          >
            {forgotSent ? (
              <div style={{ textAlign: "center", color: "#000", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700, letterSpacing: "0.08em" }}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}><Check size={32} /></div>
                CHECK YOUR EMAIL
                <div style={{ fontSize: "0.65rem", color: "#888", marginTop: "8px", fontWeight: 400, letterSpacing: "0.02em" }}>
                  If that email exists, a password reset link has been sent.
                </div>
                <button
                  type="button"
                  onClick={() => { setMode("login"); setForgotSent(false); setForgotEmail("") }}
                  style={{ marginTop: "20px", padding: "10px 0", width: "100%", fontSize: "0.68rem", background: "transparent", border: "1.5px solid #E2E5F0", borderRadius: "999px", color: "#000", fontFamily: "inherit", fontWeight: 700, letterSpacing: "0.08em", cursor: "pointer", textTransform: "uppercase" }}
                >
                  BACK TO LOG IN
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={labelStyle}>EMAIL</label>
                  <input type="email" required value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} style={inputStyle} placeholder="your@email.com" />
                </div>
                {error && (
                  <div style={{ color: "#DC2626", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center", padding: "8px", background: "#FEF2F2", borderRadius: 4, border: "1px solid #FECACA" }}>
                    {error}
                  </div>
                )}
                <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
                  <button type="submit" disabled={loading} className="pill-btn" style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
                    {loading ? "..." : "SEND RESET LINK"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMode("login"); setError("") }}
                    style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", background: "transparent", border: "1.5px solid #E2E5F0", borderRadius: "999px", color: "#000", fontFamily: "inherit", fontWeight: 700, letterSpacing: "0.08em", cursor: "pointer", textTransform: "uppercase" }}
                  >
                    BACK
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        ) : mode === "reset" ? (
          <motion.form
            key="reset"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            onSubmit={handleResetSubmit}
            style={{ width: "100%", maxWidth: "280px", display: "flex", flexDirection: "column", gap: "14px" }}
          >
            <div>
              <label style={labelStyle}>NEW PASSWORD</label>
              <input type="password" required value={resetForm.password} onChange={(e) => setResetForm(f => ({ ...f, password: e.target.value }))} style={inputStyle} placeholder="••••••••" />
            </div>
            <div>
              <label style={labelStyle}>CONFIRM PASSWORD</label>
              <input type="password" required value={resetForm.confirm} onChange={(e) => setResetForm(f => ({ ...f, confirm: e.target.value }))} style={inputStyle} placeholder="••••••••" />
            </div>
            {error && (
              <div style={{ color: "#DC2626", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center", padding: "8px", background: "#FEF2F2", borderRadius: 4, border: "1px solid #FECACA" }}>
                {error}
              </div>
            )}
            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <button type="submit" disabled={loading} className="pill-btn" style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
                {loading ? "..." : "RESET PASSWORD"}
              </button>
              <button
                type="button"
                onClick={() => { setMode("login"); setError("") }}
                style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", background: "transparent", border: "1.5px solid #E2E5F0", borderRadius: "999px", color: "#000", fontFamily: "inherit", fontWeight: 700, letterSpacing: "0.08em", cursor: "pointer", textTransform: "uppercase" }}
              >
                BACK
              </button>
            </div>
          </motion.form>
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
            {mode === "login" && (
              <div style={{ textAlign: "right", marginTop: "-8px" }}>
                <button
                  type="button"
                  onClick={() => { setMode("forgot"); setError(""); setInfo("") }}
                  style={{ background: "none", border: "none", padding: 0, fontFamily: "inherit", fontSize: "0.62rem", color: "#666", cursor: "pointer", textDecoration: "underline", letterSpacing: "0.04em" }}
                >
                  Forgot password?
                </button>
              </div>
            )}
            {info && (
              <div style={{ color: "#15803D", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center", padding: "8px", background: "#F0FDF4", borderRadius: 4, border: "1px solid #BBF7D0" }}>
                {info}
              </div>
            )}
            {error && (
              <div style={{ color: "#DC2626", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center", padding: "8px", background: "#FEF2F2", borderRadius: 4, border: "1px solid #FECACA" }}>
                {error}
              </div>
            )}
            <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
              <button type="submit" disabled={loading} className="pill-btn" style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
                {loading ? "..." : mode === "signup" ? "CREATE ACCOUNT" : "LOG IN"}
              </button>
              <button
                type="button"
                onClick={onBack}
                style={{ flex: 1, padding: "10px 0", fontSize: "0.68rem", background: "transparent", border: "1.5px solid #E2E5F0", borderRadius: "999px", color: "#000", fontFamily: "inherit", fontWeight: 700, letterSpacing: "0.08em", cursor: "pointer", textTransform: "uppercase" }}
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
  color: "#000", marginBottom: "6px", fontFamily: "inherit", textTransform: "uppercase",
}
const inputStyle = {
  width: "100%", padding: "10px 14px", border: "1.5px solid #E2E5F0", background: "#f8f8f8",
  fontFamily: "inherit", fontSize: "0.75rem", color: "#000", outline: "none",
  borderRadius: "2px", letterSpacing: "0.04em",
}

/* ── Home page ── */
export default function HomePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const resetToken = searchParams.get("token") || ""
  const [activeTab, setActiveTab] = useState("TRIPS")
  const [showAuth, setShowAuth] = useState(!!resetToken)

  return (
    <PageLayout
      activeTab={activeTab}
      showNavRail={true}
      maxSubDepth={1}
      showFooterNav={false}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "CONTACT") navigate("/contact")
      }}
      onSignUpClick={() => setShowAuth(true)}
      authPanel={
        showAuth
          ? <InlineAuthPanel
              onBack={() => setShowAuth(false)}
              initialMode={resetToken ? "reset" : "signup"}
              resetToken={resetToken}
            />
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
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <div style={{ color: "#fff", fontWeight: 700, fontSize: "clamp(1.6rem, 3vw, 2.8rem)", letterSpacing: "0.05em", lineHeight: 1.1, textShadow: "0 1px 10px rgba(0,0,0,0.35)" }}>
              LIVE THE<br />ARCHITECTURE
            </div>
            <div style={{ color: "#fff", fontSize: "0.7rem", letterSpacing: "0.1em", marginTop: "10px", textShadow: "0 1px 6px rgba(0,0,0,0.5)" }}>
              CURATED TRIPS · EXPERT ARCHITECTS · UNIQUE EXPERIENCES
            </div>
          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
