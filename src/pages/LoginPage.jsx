import { useState } from "react"
import { useNavigate } from "react-router-dom"
import Logo from "../components/Logo"
import { authApi, isStaffRole } from "../lib/api"
import { useLanguage } from "../i18n"

const labelStyle = {
  display: "block", fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.12em",
  color: "#000", marginBottom: "6px", fontFamily: "inherit", textTransform: "uppercase",
}
const inputStyle = {
  width: "100%", padding: "12px 14px", border: "1.5px solid #E2E5F0", background: "#f8f8f8",
  fontFamily: "inherit", fontSize: "0.85rem", color: "#000", outline: "none",
  borderRadius: "4px", letterSpacing: "0.02em", boxSizing: "border-box",
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  // "credentials" (wrong email / password) or "no_access" (valid login, but
  // not an Admin Portal user: customer, guide, supplier).
  const [errorKind, setErrorKind] = useState("credentials")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setErrorKind("credentials")
    setLoading(true)
    try {
      const tokens = await authApi.login({ email, password })
      authApi.setTokens(tokens)
      const user = await authApi.me()
      if (!isStaffRole(user?.role)) {
        // Only Master and Staff Users may use the administration panel.
        await authApi.logout()
        setErrorKind("no_access")
        setError("no_access")
        return
      }
      authApi.saveUser(user)
      const savedRedirect = localStorage.getItem("artch.redirect")
      localStorage.removeItem("artch.redirect")
      navigate(savedRedirect || "/dashboard", { replace: true })
    } catch (err) {
      authApi.clearTokens()
      setError(err.message || "Invalid email or password.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5f5f5",
        fontFamily: "inherit",
        padding: "24px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "360px",
          background: "#fff",
          border: "1.5px solid #E2E5F0",
          borderRadius: "8px",
          padding: "40px 32px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <h1 style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap", border: 0 }}>
          {t("login.heading", "Artchitectours Admin Portal Login")}
        </h1>

        <div style={{ marginBottom: "28px" }}>
          <Logo height={50} />
        </div>

        <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label style={labelStyle}>{t("login.email", "EMAIL")}</label>
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
              placeholder="your@email.com"
            />
          </div>
          <div>
            <label style={labelStyle}>{t("login.password", "PASSWORD")}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div style={{ color: "#DC2626", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center", padding: "8px", background: "#FEF2F2", borderRadius: 4, border: "1px solid #FECACA" }}>
              {errorKind === "no_access"
                ? t("login.no_access", "This account does not have access to the administration panel.")
                : t("login.error", "Invalid email or password.")}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="pill-btn"
            style={{ padding: "12px 0", fontSize: "0.72rem", marginTop: "6px", opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer" }}
          >
            {loading ? t("actions.loading", "SIGNING IN...") : t("nav.login", "LOG IN")}
          </button>
        </form>
      </div>
    </div>
  )
}
