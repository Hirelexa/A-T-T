import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import Logo from "../components/Logo"
import { authApi } from "../lib/api"
import { useLanguage } from "../i18n"

// Public page opened from a Master User's invitation email:
// /accept-invite?token=… → the invited person chooses their password.
const MIN_PASSWORD = 8

const labelStyle = {
  display: "block", fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.12em",
  color: "#000", marginBottom: "6px", fontFamily: "inherit", textTransform: "uppercase",
}
const inputStyle = {
  width: "100%", padding: "12px 14px", border: "1.5px solid #E2E5F0", background: "#f8f8f8",
  fontFamily: "inherit", fontSize: "0.85rem", color: "#000", outline: "none",
  borderRadius: "4px", letterSpacing: "0.02em", boxSizing: "border-box",
}
const messageStyle = (ok) => ({
  color: ok ? "#166534" : "#DC2626", fontSize: "0.78rem", fontFamily: "inherit", textAlign: "center",
  padding: "8px", background: ok ? "#F0FDF4" : "#FEF2F2", borderRadius: 4,
  border: `1px solid ${ok ? "#BBF7D0" : "#FECACA"}`, lineHeight: 1.5,
})

export default function AcceptInvitePage() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const token = params.get("token") || ""

  const [info, setInfo] = useState(null)        // { email, full_name, role, role_label }
  const [checking, setChecking] = useState(true)
  const [linkError, setLinkError] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!token) {
      setLinkError(t("invite.invalid_link", "This invitation link is invalid or has expired."))
      setChecking(false)
      return
    }
    authApi.inviteInfo(token)
      .then(setInfo)
      .catch(err => setLinkError(err.message || t("invite.invalid_link", "This invitation link is invalid or has expired.")))
      .finally(() => setChecking(false))
  }, [token])

  const roleLabel = (role) => role === "admin"
    ? t("users.role_master", "Master User")
    : t("users.role_staff_user", "Staff User")

  const handleSubmit = (e) => {
    e.preventDefault()
    setFormError("")
    if (password.length < MIN_PASSWORD) {
      setFormError(t("invite.password_too_short", "The password must have at least 8 characters."))
      return
    }
    if (password !== confirm) {
      setFormError(t("invite.passwords_dont_match", "The passwords don't match."))
      return
    }
    setSaving(true)
    authApi.acceptInvite(token, password)
      .then(() => setDone(true))
      .catch(err => setFormError(err.message || t("invite.failed", "The password could not be saved.")))
      .finally(() => setSaving(false))
  }

  return (
    <div style={{ minHeight: "100vh", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f5f5f5", fontFamily: "inherit", padding: "24px", boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: "380px", background: "#fff", border: "1.5px solid #E2E5F0", borderRadius: "8px", padding: "40px 32px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ marginBottom: "24px" }}>
          <Logo height={50} />
        </div>
        <h1 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#111827", margin: "0 0 8px", textAlign: "center", fontFamily: "inherit" }}>
          {t("invite.title", "Set your password")}
        </h1>

        {checking ? (
          <p style={{ fontSize: "0.85rem", color: "#6B7280", fontFamily: "inherit" }}>{t("invite.checking", "Checking your invitation…")}</p>
        ) : linkError ? (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 16, marginTop: 8 }}>
            <div style={messageStyle(false)}>{linkError}</div>
            <p style={{ fontSize: "0.8rem", color: "#6B7280", textAlign: "center", margin: 0, fontFamily: "inherit" }}>
              {t("invite.ask_new_link", "Ask a Master User to send you a new invitation.")}
            </p>
            <button type="button" className="pill-btn" onClick={() => navigate("/", { replace: true })} style={{ padding: "12px 0", fontSize: "0.72rem" }}>
              {t("invite.go_login", "GO TO LOGIN")}
            </button>
          </div>
        ) : done ? (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 16, marginTop: 8 }}>
            <div style={messageStyle(true)}>{t("invite.success", "Your password is set. You can now sign in to the administration panel.")}</div>
            <button type="button" className="pill-btn" onClick={() => navigate("/", { replace: true })} style={{ padding: "12px 0", fontSize: "0.72rem" }}>
              {t("invite.go_login", "GO TO LOGIN")}
            </button>
          </div>
        ) : (
          <>
            <p style={{ fontSize: "0.82rem", color: "#6B7280", textAlign: "center", margin: "0 0 24px", lineHeight: 1.5, fontFamily: "inherit" }}>
              {t("invite.intro", "You have been invited to the Artchitectours administration panel as {role}.").replace("{role}", roleLabel(info?.role))}
            </p>
            <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={labelStyle}>{t("login.email", "EMAIL")}</label>
                <input type="email" value={info?.email || ""} readOnly style={{ ...inputStyle, color: "#6B7280" }} autoComplete="username" />
              </div>
              <div>
                <label style={labelStyle}>{t("invite.new_password", "NEW PASSWORD")}</label>
                <input type="password" required autoFocus minLength={MIN_PASSWORD} value={password} onChange={e => setPassword(e.target.value)} style={inputStyle} autoComplete="new-password" placeholder={t("invite.password_hint", "At least 8 characters")} />
              </div>
              <div>
                <label style={labelStyle}>{t("invite.confirm_password", "CONFIRM PASSWORD")}</label>
                <input type="password" required value={confirm} onChange={e => setConfirm(e.target.value)} style={inputStyle} autoComplete="new-password" />
              </div>
              {formError && <div style={messageStyle(false)}>{formError}</div>}
              <button type="submit" disabled={saving} className="pill-btn" style={{ padding: "12px 0", fontSize: "0.72rem", marginTop: "6px", opacity: saving ? 0.7 : 1, cursor: saving ? "not-allowed" : "pointer" }}>
                {saving ? t("actions.saving", "Saving…") : t("invite.submit", "SET PASSWORD")}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
