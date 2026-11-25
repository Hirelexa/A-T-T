import { useState, useEffect, useCallback } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { portalApi, authApi, bookingsApi, paymentsApi } from "../lib/api"

const CATEGORIES = [
  { id: "profile", label: "Profile" },
  { id: "bookings", label: "My Bookings" },
  { id: "partner-hub", label: "Partner Hub" },
  { id: "trust", label: "Trust & Verification" },
  { id: "reviews", label: "Reviews" },
  { id: "references", label: "References" },
  { id: "team", label: "Team Members" },
  { id: "payment-settings", label: "Payment Settings" },
  { id: "discounts", label: "Discounts" },
  { id: "notifications", label: "Notification Settings" },
  { id: "crm-email", label: "CRM Email Settings" },
  { id: "widgets", label: "Website Widgets" },
]

const CATEGORY_ROLES = {
  "profile": ["admin", "manager", "staff", "viewer", "customer", "guide", "supplier"],
  "bookings": ["admin", "manager", "customer"],
  "partner-hub": ["admin", "manager", "supplier"],
  "trust": ["admin", "manager", "staff", "viewer", "customer", "guide", "supplier"],
  "reviews": ["admin", "manager", "staff", "viewer", "customer", "guide", "supplier"],
  "references": ["admin", "manager", "staff", "viewer", "customer", "guide", "supplier"],
  "team": ["admin", "manager"],
  "payment-settings": ["admin", "manager"],
  "discounts": ["admin", "manager"],
  "notifications": ["admin", "manager", "staff", "viewer", "customer", "guide", "supplier"],
  "crm-email": ["admin", "manager", "staff"],
  "widgets": ["admin", "manager"],
}

function AccessDeniedCard({ category }) {
  return (
    <div style={{ background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: 8, padding: "52px 24px", textAlign: "center" }}>
      <div style={{ fontSize: "2.4rem", marginBottom: 12 }}>🔒</div>
      <div style={{ fontWeight: 700, color: "#111827", fontSize: "1.1rem", marginBottom: 8, fontFamily: "inherit" }}>
        Access Restricted
      </div>
      <div style={{ fontSize: "0.85rem", color: "#6B7280", maxWidth: 440, margin: "0 auto", lineHeight: 1.6, fontFamily: "inherit" }}>
        You do not have role permissions to access the <strong>{category}</strong> settings on your account. Please contact an administrator if you require access.
      </div>
    </div>
  )
}

// ─── Design tokens ────────────────────────────────────────
const C = {
  primary: "#2563EB", primaryHover: "#1D4ED8",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#22C55E", greenBg: "#DCFCE7", greenText: "#166534",
  red: "#EF4444", redBg: "#FEE2E2", redText: "#991B1B",
  yellow: "#F59E0B", yellowBg: "#FEF9C3", yellowText: "#78350F",
}

const s = {
  card:     { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "32px", marginBottom: 24 },
  cardFlat: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" },
  pageTitle:    { fontSize: "1.35rem", fontWeight: 700, color: C.dark,  margin: "0 0 4px",  fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem",  color: C.muted, margin: "0 0 32px", fontFamily: "inherit" },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 8, fontFamily: "inherit" },
  input: { width: "100%", height: 42, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "14px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  btnPrimary: { height: 42, padding: "0 20px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnBlue:    { height: 42, padding: "0 20px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnOutline: { height: 42, padding: "0 20px", border: `1.5px solid ${C.primary}`, borderRadius: 6, background: "transparent", color: C.primary, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost:   { height: 36, padding: "0 18px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnDanger:  { height: 36, padding: "0 16px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.red, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnIcon: { background: "none", border: "none", cursor: "pointer", padding: "6px", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: C.subtle },
  toast: (ok) => ({ position: "fixed", bottom: 24, right: 24, zIndex: 9999, background: ok ? C.green : C.red, color: "#fff", padding: "12px 20px", borderRadius: 10, fontWeight: 600, fontSize: "0.875rem", fontFamily: "inherit", boxShadow: "0 4px 20px rgba(0,0,0,0.18)", display: "flex", alignItems: "center", gap: 8 }),
}

// ─── Icons ────────────────────────────────────────────────
const Ico = {
  check: (col = C.green) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
  x: (col = C.subtle) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  trash: (col = C.red) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /></svg>,
  edit: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>,
  copy: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>,
  refresh: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>,
  reply: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 17 4 12 9 7" /><path d="M20 18v-2a4 4 0 0 0-4-4H4" /></svg>,
  bookmark: (f) => <svg width="17" height="17" viewBox="0 0 24 24" fill={f ? C.primary : "none"} stroke={f ? C.primary : C.subtle} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>,
  star: (f) => <svg width="13" height="13" viewBox="0 0 24 24" fill={f ? C.primary : "none"} stroke={f ? C.primary : C.border} strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>,
  chevDown: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>,
  chevUp: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15" /></svg>,
  plus: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  card: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>,
  bank: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="22" x2="21" y2="22" /><line x1="6" y1="18" x2="6" y2="11" /><line x1="10" y1="18" x2="10" y2="11" /><line x1="14" y1="18" x2="14" y2="11" /><line x1="18" y1="18" x2="18" y2="11" /><polygon points="12 2 20 7 4 7" /></svg>,
  tag: () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg>,
  mail: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>,
  globe: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>,
  code: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>,
}

// ─── Shared components ────────────────────────────────────
function Toast({ msg, ok, onClose }) {
  useEffect(() => { if (msg) { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) } }, [msg, onClose])
  if (!msg) return null
  return <div style={s.toast(ok)}>{ok ? Ico.check("#fff") : Ico.x("#fff")}{msg}</div>
}

function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, ok = true) => setToast({ msg, ok }), [])
  return [toast, show, () => setToast(null)]
}

function Toggle({ checked, onChange, disabled }) {
  return (
    <div onClick={disabled ? undefined : onChange} style={{ width: 44, height: 24, borderRadius: 12, background: checked ? C.primary : C.border, cursor: disabled ? "default" : "pointer", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
      <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", position: "absolute", top: 3, left: checked ? 23 : 3, transition: "left 0.18s", boxShadow: "0 1px 4px rgba(0,0,0,0.22)" }} />
    </div>
  )
}

function Avatar({ name, size = 40 }) {
  const initials = (name || "?").split(" ").map(p => p[0]).join("").toUpperCase().slice(0, 2)
  const palette = ["#6366F1", "#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EF4444", "#14B8A6"]
  const bg = palette[(name?.charCodeAt(0) || 0) % palette.length]
  return <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.36, fontFamily: "inherit", flexShrink: 0 }}>{initials}</div>
}

function Stars({ rating }) {
  return <span style={{ display: "flex", gap: 2 }}>{[1, 2, 3, 4, 5].map(i => <span key={i}>{Ico.star(i <= rating)}</span>)}</span>
}

function Badge({ label, color = "gray" }) {
  const map = { gray: [C.bg, C.mid], green: [C.greenBg, C.greenText], red: [C.redBg, C.redText], yellow: [C.yellowBg, C.yellowText], blue: ["#E0F2FE", "#075985"], purple: ["#EDE9FE", "#6D28D9"] }
  const [bg, col] = map[color] || map.gray
  return <span style={{ background: bg, color: col, padding: "3px 10px", borderRadius: 20, fontSize: "0.76rem", fontWeight: 600, fontFamily: "inherit", textTransform: "capitalize", whiteSpace: "nowrap" }}>{label}</span>
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
      <div><h1 style={s.pageTitle}>{title}</h1>{subtitle && <p style={s.pageSubtitle}>{subtitle}</p>}</div>
      {action && <div style={{ flexShrink: 0, marginTop: 2 }}>{action}</div>}
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: "flex", alignItems: "center", padding: "13px 0", borderBottom: `1px solid ${C.bg}` }}>
      <div style={{ width: 160, fontSize: "0.83rem", color: C.muted, fontFamily: "inherit" }}>{label}</div>
      <div style={{ flex: 1, fontSize: "0.88rem", fontWeight: 500, color: C.dark, fontFamily: "inherit" }}>{value || "—"}</div>
    </div>
  )
}

function Modal({ show, onClose, title, children, footer }) {
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: "#fff", borderRadius: 14, width: 480, maxWidth: "94vw", boxShadow: "0 24px 64px rgba(0,0,0,0.2)", overflow: "hidden" }}>
        <div style={{ padding: "18px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button onClick={onClose} style={{ ...s.btnIcon, fontSize: "1.1rem", lineHeight: 1 }}>✕</button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
        {footer && <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, justifyContent: "flex-end" }}>{footer}</div>}
      </div>
    </div>
  )
}

function EmptyState({ emoji, title, subtitle }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 24px" }}>
      <div style={{ fontSize: "2.4rem", marginBottom: 12 }}>{emoji}</div>
      <div style={{ fontWeight: 600, color: C.mid, marginBottom: 6, fontSize: "0.95rem", fontFamily: "inherit" }}>{title}</div>
      {subtitle && <div style={{ fontSize: "0.83rem", color: C.subtle, fontFamily: "inherit" }}>{subtitle}</div>}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
      <label style={{ width: 160, flexShrink: 0, fontSize: "0.75rem", fontWeight: 600, color: C.mid, fontFamily: "inherit", margin: 0 }}>
        {label}
      </label>
      <div style={{ flex: 1, position: "relative" }}>
        {children}
      </div>
    </div>
  )
}


// ════════════════════════════════════════
//  PROFILE
// ════════════════════════════════════════
function ProfileContent() {
  const [draft, setDraft] = useState({ email: "", full_name: "" })
  const [saving, setSaving] = useState(false)
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "", confirm: "" })
  const [pwSaving, setPwSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  useEffect(() => {
    const cached = authApi.getUser()
    if (cached) setDraft(cached)
    portalApi.getProfile().then(u => { setDraft(u); authApi.saveUser(u) }).catch(() => {})
  }, [])

  const handleSave = () => {
    setSaving(true)
    portalApi.updateProfile({ email: draft.email, full_name: draft.full_name })
      .then(u => { setDraft(u); authApi.saveUser(u); showToast("Profile saved") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleChangePw = () => {
    if (pwForm.new_password !== pwForm.confirm) { showToast("Passwords don't match", false); return }
    if (pwForm.new_password.length < 8) { showToast("Password must be at least 8 characters", false); return }
    setPwSaving(true)
    portalApi.changePassword({ current_password: pwForm.current_password, new_password: pwForm.new_password })
      .then(() => { showToast("Password updated"); setPwForm({ current_password: "", new_password: "", confirm: "" }) })
      .catch(e => showToast(e.message, false))
      .finally(() => setPwSaving(false))
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32, width: '100%' }}>
      <Toast {...toast} onClose={closeToast} />
      
      <div style={{ flex: '1 1 300px', minWidth: 0 }}>
        <PageHeader title="Profile" subtitle="Manage your personal information and account security." />

        {/* Identity card */}
        <div style={s.card}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, paddingBottom: 20, marginBottom: 32, borderBottom: `1px solid ${C.border}` }}>
            <Avatar name={draft.full_name} size={60} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: C.dark, fontSize: "1rem", fontFamily: "inherit" }}>{draft.full_name || "New User"}</div>
              <div style={{ fontSize: "0.83rem", color: C.muted, marginTop: 3, fontFamily: "inherit" }}>{draft.email}</div>
            </div>
          </div>

          <Field label={<span>Full Name <span style={{ color: C.red }}>*</span></span>}>
            <input style={s.input} type="text" value={draft.full_name || ""} onChange={e => setDraft(p => ({ ...p, full_name: e.target.value }))} placeholder="Your full name" />
          </Field>
          <Field label={<span>Email <span style={{ color: C.red }}>*</span></span>}>
            <input style={s.input} type="email" value={draft.email || ""} onChange={e => setDraft(p => ({ ...p, email: e.target.value }))} />
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 24 }}>
            <button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : "Save Changes"}</button>
          </div>
        </div>

        {/* Password card */}
        <div style={s.card}>
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontWeight: 700, color: C.dark, fontSize: "1rem", fontFamily: "inherit" }}>Change Password</div>
            <div style={{ fontSize: "0.8rem", color: C.muted, marginTop: 4, fontFamily: "inherit" }}>Leave blank if you don't want to change it.</div>
          </div>
          
          <Field label="Current Password">
            <input type="password" style={s.input} placeholder="Enter current password" value={pwForm.current_password} onChange={e => setPwForm(p => ({ ...p, current_password: e.target.value }))} />
          </Field>
          <Field label="New Password">
            <input type="password" style={s.input} placeholder="Minimum 8 characters" value={pwForm.new_password} onChange={e => setPwForm(p => ({ ...p, new_password: e.target.value }))} />
          </Field>
          <Field label="Confirm Password">
            <input type="password" style={s.input} placeholder="Repeat new password" value={pwForm.confirm} onChange={e => setPwForm(p => ({ ...p, confirm: e.target.value }))} />
          </Field>
          
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 24 }}>
            <button onClick={handleChangePw} disabled={pwSaving} style={s.btnPrimary}>{pwSaving ? "Updating…" : "Update Password"}</button>
          </div>
        </div>
      </div>

      {/* Side Tips Card */}
      <div style={{ width: 280, maxWidth: '100%', flexShrink: 0, marginTop: 0 }}>
        <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: 24, background: C.white }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: C.mid, fontWeight: 600, fontFamily: 'inherit' }}>Your Profile</h4>
            <span style={{ color: C.primary, fontSize: '1.2rem' }}>💡</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: C.muted, lineHeight: 1.6, margin: '0 0 12px', fontFamily: 'inherit' }}>Keep your personal information up to date so travelers know who they are booking with.</p>
          <p style={{ fontSize: '0.75rem', color: C.muted, lineHeight: 1.6, margin: 0, fontFamily: 'inherit' }}>Fields marked <span style={{ color: C.red }}>*</span> are required.</p>
        </div>
      </div>
    </div>
  )
}


// ════════════════════════════════════════
//  PARTNER HUB
// ════════════════════════════════════════
function PartnerHubContent() {
  const [hub, setHub] = useState({ is_visible: true, business_name: "", business_description: "", travel_types: "", countries: "", regions: "", website_url: "" })
  const [draft, setDraft] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  useEffect(() => {
    portalApi.getPartnerHub().then(d => { setHub(d); setDraft(d) }).catch(() => { })
  }, [])

  const handleSave = () => {
    setSaving(true)
    portalApi.updatePartnerHub(draft)
      .then(d => { setHub(d); setDraft(d); setEditing(false); showToast("Partner Hub saved") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const fields = [
    { key: "business_name", label: "Business Name", type: "text", ph: "Your business name" },
    { key: "business_description", label: "Business Description", type: "textarea", ph: "Describe your travel business…" },
    { key: "travel_types", label: "Travel Types", type: "text", ph: "e.g. Cultural, Adventure, Luxury" },
    { key: "countries", label: "Operating Countries", type: "text", ph: "e.g. Spain, Japan, Brazil" },
    { key: "regions", label: "Regions", type: "text", ph: "e.g. Europe, Asia, South America" },
    { key: "website_url", label: "Website URL", type: "url", ph: "https://yoursite.com" },
  ]

  return (
    <div style={{ maxWidth: 720 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Partner Hub"
        subtitle="Your public profile visible to travellers searching for operators."
        action={!editing && <button onClick={() => setEditing(true)} style={{ ...s.btnGhost, display: "flex", alignItems: "center", gap: 6 }}>{Ico.edit()} Edit</button>}
      />

      <div style={s.card}>
        {/* Visibility toggle */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 18, marginBottom: 18, borderBottom: `1px solid ${C.border}` }}>
          <div>
            <div style={{ fontWeight: 600, color: C.dark, fontSize: "0.9rem", fontFamily: "inherit" }}>Public Visibility</div>
            <div style={{ fontSize: "0.8rem", color: C.muted, marginTop: 3, fontFamily: "inherit" }}>Show your profile in the Partner directory</div>
          </div>
          {editing
            ? <Toggle checked={draft?.is_visible} onChange={() => setDraft(h => ({ ...h, is_visible: !h.is_visible }))} />
            : <Badge label={hub.is_visible ? "Visible" : "Hidden"} color={hub.is_visible ? "green" : "gray"} />
          }
        </div>

        {!editing ? (
          fields.map(f => <InfoRow key={f.key} label={f.label} value={hub[f.key]} />)
        ) : (
          <>
            {fields.map(f => (
              <Field key={f.key} label={f.label}>
                {f.type === "textarea"
                  ? <textarea style={{ ...s.textarea, height: 90 }} value={draft?.[f.key] || ""} onChange={e => setDraft(h => ({ ...h, [f.key]: e.target.value }))} placeholder={f.ph} />
                  : <input type={f.type} style={s.input} value={draft?.[f.key] || ""} onChange={e => setDraft(h => ({ ...h, [f.key]: e.target.value }))} placeholder={f.ph} />
                }
              </Field>
            ))}
            <div style={{ display: "flex", gap: 10, paddingTop: 4 }}>
              <button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : "Save Changes"}</button>
              <button onClick={() => { setDraft({ ...hub }); setEditing(false) }} style={s.btnGhost}>Cancel</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}


// ════════════════════════════════════════
//  TRUST & VERIFICATION
// ════════════════════════════════════════
function TrustContent() {
  const [tv, setTv] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  useEffect(() => { portalApi.getTrustVerification().then(setTv).catch(() => { }) }, [])

  const toggle = (field) => {
    setSaving(true)
    portalApi.updateTrustVerification({ [field]: !tv[field] })
      .then(d => { setTv(d); showToast("Verification updated") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const verifications = [
    { key: "email_verified", label: "Email Verified", desc: "Confirm your email address" },
    { key: "phone_verified", label: "Phone Verified", desc: "Verify your phone number via SMS" },
    { key: "identity_verified", label: "Identity Verified", desc: "Submit a government-issued ID" },
    { key: "business_verified", label: "Business Verified", desc: "Submit business registration documents" },
  ]

  const levelColor = !tv ? C.border : tv.trust_level >= 3 ? C.green : tv.trust_level >= 2 ? C.yellow : C.red

  return (
    <div style={{ maxWidth: 700 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader title="Trust & Verification" subtitle="Build trust with travellers by completing your verifications." />

      {tv && (
        <>
          {/* Trust level card */}
          <div style={{ ...s.card, marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "0.8rem", color: C.muted, fontFamily: "inherit", marginBottom: 8 }}>TRUST LEVEL</div>
                <div style={{ display: "flex", gap: 6 }}>
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: i <= tv.trust_level ? levelColor : C.bg, transition: "background 0.3s" }} />
                  ))}
                </div>
                <div style={{ fontSize: "0.8rem", color: C.muted, fontFamily: "inherit", marginTop: 8 }}>
                  {tv.trust_level} of 4 verifications complete
                </div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "2rem", fontWeight: 800, color: levelColor, fontFamily: "inherit", lineHeight: 1 }}>{tv.trust_level}</div>
                <div style={{ fontSize: "0.72rem", color: C.muted, fontFamily: "inherit", marginTop: 4 }}>/ 4</div>
              </div>
            </div>
          </div>

          {/* Verification items */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {verifications.map(v => (
              <div key={v.key} style={{ ...s.cardFlat, padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: C.dark, fontSize: "0.9rem", fontFamily: "inherit" }}>{v.label}</div>
                  <div style={{ fontSize: "0.8rem", color: C.muted, marginTop: 3, fontFamily: "inherit" }}>{v.desc}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  {tv[v.key]
                    ? <div style={{ display: "flex", alignItems: "center", gap: 6, background: C.greenBg, padding: "5px 14px", borderRadius: 20 }}>
                      {Ico.check(C.green)}<span style={{ fontSize: "0.82rem", fontWeight: 600, color: C.greenText, fontFamily: "inherit" }}>Verified</span>
                    </div>
                    : <div style={{ display: "flex", alignItems: "center", gap: 6, background: C.bg, padding: "5px 14px", borderRadius: 20 }}>
                      {Ico.x(C.subtle)}<span style={{ fontSize: "0.82rem", fontWeight: 600, color: C.subtle, fontFamily: "inherit" }}>Not verified</span>
                    </div>
                  }
                  {!tv[v.key] && (
                    <button onClick={() => toggle(v.key)} disabled={saving} style={s.btnBlue}>Verify</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {tv.trust_level < 4 && (
            <div style={{ marginTop: 20, padding: "14px 20px", background: "#F0FDFA", border: `1px solid #5EEAD4`, borderRadius: 10, fontSize: "0.83rem", color: "#0F766E", fontFamily: "inherit" }}>
              Complete all 4 verifications to unlock full Trip Organizer permissions and maximum partner hub visibility.
            </div>
          )}
        </>
      )}
    </div>
  )
}


// ════════════════════════════════════════
//  REVIEWS
// ════════════════════════════════════════
function ReviewsContent() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [replyId, setReplyId] = useState(null)
  const [replyText, setReplyText] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [createForm, setCreateForm] = useState({ trip_id: "", booking_id: "", rating: "5", title: "", body: "" })
  const [creating, setCreating] = useState(false)
  const [editId, setEditId] = useState(null)
  const [editForm, setEditForm] = useState({ rating: "", title: "", body: "" })
  const [editSaving, setEditSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()
  const myId = authApi.getUser()?.id

  const load = useCallback(() => {
    setLoading(true)
    portalApi.getReviews().then(setReviews).catch(() => setReviews([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const handleCreate = () => {
    if (!createForm.trip_id || !createForm.body) { showToast("Trip ID and review body are required", false); return }
    setCreating(true)
    portalApi.createReview({
      trip_id: createForm.trip_id,
      booking_id: createForm.booking_id || null,
      rating: Number(createForm.rating) || 5,
      title: createForm.title || null,
      body: createForm.body,
    })
      .then(r => { setReviews(rs => [r, ...rs]); setShowCreate(false); setCreateForm({ trip_id: "", booking_id: "", rating: "5", title: "", body: "" }); showToast("Review submitted") })
      .catch(e => showToast(e.message, false))
      .finally(() => setCreating(false))
  }

  const startEdit = (r) => { setEditId(r.id); setEditForm({ rating: String(r.rating || ""), title: r.title || "", body: r.body || "" }); setReplyId(null) }
  const cancelEdit = () => setEditId(null)
  const handleUpdate = (id) => {
    setEditSaving(true)
    portalApi.updateReview(id, { rating: Number(editForm.rating) || undefined, title: editForm.title, body: editForm.body })
      .then(u => { setReviews(rs => rs.map(r => r.id === id ? u : r)); setEditId(null); showToast("Review updated") })
      .catch(e => showToast(e.message, false))
      .finally(() => setEditSaving(false))
  }

  const handleReply = (id) => {
    portalApi.replyToReview(id, replyText)
      .then(u => { setReviews(rs => rs.map(r => r.id === id ? u : r)); setReplyId(null); setReplyText(""); showToast("Reply posted") })
      .catch(e => showToast(e.message, false))
  }

  const handleFeature = (id) => {
    portalApi.featureReview(id)
      .then(u => { setReviews(rs => rs.map(r => r.id === id ? u : r)); showToast("Review updated") })
      .catch(e => showToast(e.message, false))
  }

  const handleDelete = (id) => {
    if (!window.confirm("Delete this review?")) return
    portalApi.deleteReview(id)
      .then(() => { setReviews(rs => rs.filter(r => r.id !== id)); showToast("Review deleted") })
      .catch(e => showToast(e.message, false))
  }

  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : "—"

  return (
    <div style={{ maxWidth: 800, paddingBottom: 40 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Reviews"
        subtitle="Read and respond to reviews left by your travellers, or write your own."
        action={<button onClick={() => setShowCreate(v => !v)} style={s.btnPrimary}>{showCreate ? "Cancel" : "+ Write a Review"}</button>}
      />

      {showCreate && (
        <div style={{ ...s.card, marginBottom: 24 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: C.dark, fontFamily: "inherit", marginBottom: 18 }}>Write a Review</h3>
          <Field label="Trip ID">
            <input type="text" style={s.input} value={createForm.trip_id} onChange={e => setCreateForm(f => ({ ...f, trip_id: e.target.value }))} placeholder="ID of the trip you took" />
          </Field>
          <Field label="Booking ID — optional">
            <input type="text" style={s.input} value={createForm.booking_id} onChange={e => setCreateForm(f => ({ ...f, booking_id: e.target.value }))} placeholder="ID of the related booking" />
          </Field>
          <Field label="Rating (1–5)">
            <select style={{ ...s.input, width: 100, cursor: "pointer" }} value={createForm.rating} onChange={e => setCreateForm(f => ({ ...f, rating: e.target.value }))}>
              {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field label="Title — optional">
            <input type="text" style={s.input} value={createForm.title} onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))} placeholder="Summarize your experience" />
          </Field>
          <Field label="Review">
            <textarea style={{ ...s.textarea, height: 100 }} value={createForm.body} onChange={e => setCreateForm(f => ({ ...f, body: e.target.value }))} placeholder="Share details of your trip…" />
          </Field>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={handleCreate} disabled={creating} style={s.btnPrimary}>{creating ? "Submitting…" : "Submit Review"}</button>
            <button onClick={() => setShowCreate(false)} style={s.btnGhost}>Cancel</button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Avg Rating", val: avg, sub: "/ 5.0" },
          { label: "Total Reviews", val: reviews.length, sub: "received" },
          { label: "Featured", val: reviews.filter(r => r.is_featured).length, sub: "highlighted" },
          { label: "Replied", val: reviews.filter(r => r.reply).length, sub: "responded" },
        ].map((st, i) => (
          <div key={i} style={{ flex: 1, background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 20px" }}>
            <div style={{ fontSize: "0.78rem", color: C.muted, fontFamily: "inherit", marginBottom: 6 }}>{st.label}</div>
            <div style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>
              {st.val} <span style={{ fontSize: "0.82rem", color: C.subtle, fontWeight: 400 }}>{st.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", color: C.subtle, padding: 40 }}>Loading reviews…</div>
      ) : reviews.length === 0 ? (
        <div style={s.cardFlat}><EmptyState emoji="⭐" title="No reviews yet" subtitle="Reviews from your travellers will appear here." /></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {reviews.map(r => (
            <div key={r.id} style={s.card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <Stars rating={r.rating} />
                  {r.title && <div style={{ fontWeight: 600, color: C.dark, fontSize: "0.92rem", fontFamily: "inherit", marginTop: 6 }}>{r.title}</div>}
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  {r.reviewer_id === myId && (
                    <button onClick={() => startEdit(r)} style={s.btnIcon} title="Edit your review">{Ico.edit()}</button>
                  )}
                  <button onClick={() => handleFeature(r.id)} style={{ ...s.btnIcon, color: r.is_featured ? C.primary : C.subtle }} title={r.is_featured ? "Unfeature" : "Feature"}>{Ico.bookmark(r.is_featured)}</button>
                  <button onClick={() => handleDelete(r.id)} style={s.btnIcon} title="Delete">{Ico.trash()}</button>
                </div>
              </div>

              {editId === r.id ? (
                <div style={{ marginTop: 4, marginBottom: 10 }}>
                  <Field label="Rating (1–5)">
                    <select style={{ ...s.input, width: 100, cursor: "pointer" }} value={editForm.rating} onChange={e => setEditForm(f => ({ ...f, rating: e.target.value }))}>
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </Field>
                  <Field label="Title">
                    <input type="text" style={s.input} value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
                  </Field>
                  <Field label="Review">
                    <textarea style={{ ...s.textarea, height: 90 }} value={editForm.body} onChange={e => setEditForm(f => ({ ...f, body: e.target.value }))} />
                  </Field>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => handleUpdate(r.id)} disabled={editSaving} style={{ ...s.btnPrimary, height: 34, fontSize: "0.82rem" }}>{editSaving ? "Saving…" : "Save"}</button>
                    <button onClick={cancelEdit} style={{ ...s.btnGhost, height: 34, fontSize: "0.82rem" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <p style={{ fontSize: "0.875rem", color: C.mid, lineHeight: 1.65, margin: "0 0 10px", fontFamily: "inherit" }}>{r.body}</p>
                  <div style={{ fontSize: "0.78rem", color: C.subtle, fontFamily: "inherit" }}>{new Date(r.created_at).toLocaleDateString()}</div>
                </>
              )}

              {r.reply && (
                <div style={{ marginTop: 14, background: "#F0FDFA", border: `1px solid #5EEAD4`, borderRadius: 8, padding: "12px 16px" }}>
                  <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0F766E", fontFamily: "inherit", marginBottom: 4 }}>YOUR REPLY</div>
                  <div style={{ fontSize: "0.85rem", color: C.mid, fontFamily: "inherit" }}>{r.reply}</div>
                </div>
              )}

              {replyId === r.id ? (
                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
                  <textarea value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Write your reply…" style={{ ...s.textarea, height: 80 }} />
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => handleReply(r.id)} style={{ ...s.btnPrimary, height: 34, fontSize: "0.82rem" }}>Post Reply</button>
                    <button onClick={() => { setReplyId(null); setReplyText("") }} style={{ ...s.btnGhost, height: 34, fontSize: "0.82rem" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                !r.reply && (
                  <button onClick={() => { setReplyId(r.id); setReplyText("") }} style={{ marginTop: 12, background: "none", border: "none", cursor: "pointer", color: C.primary, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                    {Ico.reply()} Reply to review
                  </button>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}


// ════════════════════════════════════════
//  REFERENCES
// ════════════════════════════════════════
function ReferencesContent() {
  const [received, setReceived] = useState([])
  const [written, setWritten] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ to_email: "", body: "", rating: "" })
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ rating: "", body: "" })
  const [editSaving, setEditSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    Promise.all([portalApi.getReferencesReceived(), portalApi.getReferencesWritten()])
      .then(([r, w]) => { setReceived(r); setWritten(w) })
      .catch(() => { })
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const handleCreate = async () => {
    if (!form.to_email || !form.body) { showToast("Recipient email and message are required", false); return }
    setSaving(true)
    try {
      const user = await portalApi.lookupUserByEmail(form.to_email)
      const ref = await portalApi.createReference({ to_user_id: user.id, body: form.body, rating: form.rating ? Number(form.rating) : null })
      setWritten(w => [ref, ...w])
      setShowForm(false)
      setForm({ to_email: "", body: "", rating: "" })
      showToast("Reference submitted")
    } catch (e) {
      showToast(e.message, false)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (id) => {
    if (!window.confirm("Delete this reference?")) return
    portalApi.deleteReference(id)
      .then(() => { setWritten(w => w.filter(r => r.id !== id)); showToast("Reference deleted") })
      .catch(e => showToast(e.message, false))
  }

  const startEdit = (item) => { setEditingId(item.id); setEditForm({ rating: item.rating ? String(item.rating) : "", body: item.body }) }
  const cancelEdit = () => setEditingId(null)
  const saveEdit = (id) => {
    setEditSaving(true)
    portalApi.updateReference(id, { body: editForm.body, rating: editForm.rating ? Number(editForm.rating) : null })
      .then(u => { setWritten(w => w.map(r => r.id === id ? u : r)); setEditingId(null); showToast("Reference updated") })
      .catch(e => showToast(e.message, false))
      .finally(() => setEditSaving(false))
  }

  const RefCard = ({ item, canDelete, canEdit }) => (
    editingId === item.id ? (
      <div style={{ ...s.cardFlat, padding: "18px 22px" }}>
        <Field label="Rating (1–5)">
          <input type="number" min="1" max="5" style={{ ...s.input, width: 100 }} value={editForm.rating} onChange={e => setEditForm(f => ({ ...f, rating: e.target.value }))} />
        </Field>
        <Field label="Message">
          <textarea style={{ ...s.textarea, height: 90 }} value={editForm.body} onChange={e => setEditForm(f => ({ ...f, body: e.target.value }))} />
        </Field>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => saveEdit(item.id)} disabled={editSaving} style={{ ...s.btnPrimary, height: 34, fontSize: "0.82rem" }}>{editSaving ? "Saving…" : "Save"}</button>
          <button onClick={cancelEdit} style={{ ...s.btnGhost, height: 34, fontSize: "0.82rem" }}>Cancel</button>
        </div>
      </div>
    ) : (
      <div style={{ ...s.cardFlat, padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          {item.rating && <div style={{ marginBottom: 8 }}><Stars rating={item.rating} /></div>}
          <p style={{ fontSize: "0.875rem", color: C.mid, lineHeight: 1.65, margin: "0 0 8px", fontFamily: "inherit" }}>{item.body}</p>
          <div style={{ fontSize: "0.78rem", color: C.subtle, fontFamily: "inherit" }}>{new Date(item.created_at).toLocaleDateString()}</div>
        </div>
        {(canEdit || canDelete) && (
          <div style={{ display: "flex", gap: 4, marginLeft: 12 }}>
            {canEdit && <button onClick={() => startEdit(item)} style={s.btnIcon} title="Edit reference">{Ico.edit()}</button>}
            {canDelete && <button onClick={() => handleDelete(item.id)} style={{ ...s.btnIcon, color: C.red }} title="Delete">{Ico.trash(C.red)}</button>}
          </div>
        )}
      </div>
    )
  )

  return (
    <div style={{ maxWidth: 760, paddingBottom: 40 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="References"
        subtitle="References written by or for you from the Artchitectours community."
        action={<button onClick={() => setShowForm(v => !v)} style={s.btnPrimary}>{showForm ? "Cancel" : "+ Write a Reference"}</button>}
      />

      {showForm && (
        <div style={{ ...s.card, marginBottom: 24 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: C.dark, fontFamily: "inherit", marginBottom: 18 }}>Write a Reference</h3>
          <Field label="Recipient Email Address">
            <input type="email" style={s.input} value={form.to_email} onChange={e => setForm(f => ({ ...f, to_email: e.target.value }))} placeholder="colleague@example.com" />
          </Field>
          <Field label="Rating (1–5) — optional">
            <input type="number" min="1" max="5" style={{ ...s.input, width: 100 }} value={form.rating} onChange={e => setForm(f => ({ ...f, rating: e.target.value }))} placeholder="4" />
          </Field>
          <Field label="Reference Message">
            <textarea style={{ ...s.textarea, height: 100 }} value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} placeholder="Write your reference…" />
          </Field>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={handleCreate} disabled={saving} style={s.btnPrimary}>{saving ? "Submitting…" : "Submit Reference"}</button>
            <button onClick={() => setShowForm(false)} style={s.btnGhost}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: "center", color: C.subtle, padding: 40 }}>Loading…</div>
      ) : (
        <>
          <h2 style={{ fontSize: "0.9rem", fontWeight: 700, color: C.muted, letterSpacing: "0.06em", fontFamily: "inherit", margin: "0 0 12px" }}>REFERENCES YOU RECEIVED</h2>
          {received.length === 0
            ? <div style={{ ...s.cardFlat, marginBottom: 28 }}><EmptyState emoji="📬" title="No references received yet" /></div>
            : <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 28 }}>{received.map(r => <RefCard key={r.id} item={r} canDelete={false} />)}</div>
          }

          <h2 style={{ fontSize: "0.9rem", fontWeight: 700, color: C.muted, letterSpacing: "0.06em", fontFamily: "inherit", margin: "0 0 12px" }}>REFERENCES YOU WROTE</h2>
          {written.length === 0
            ? <div style={s.cardFlat}><EmptyState emoji="✍️" title="You haven't written any references yet" /></div>
            : <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{written.map(r => <RefCard key={r.id} item={r} canDelete={true} canEdit={true} />)}</div>
          }
        </>
      )}
    </div>
  )
}


// ════════════════════════════════════════
//  TEAM MEMBERS
// ════════════════════════════════════════
function TeamMembersContent() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [form, setForm] = useState({ email: "", full_name: "", role: "viewer", permissions: "" })
  const [saving, setSaving] = useState(false)
  const [menuId, setMenuId] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    portalApi.getTeamMembers().then(setMembers).catch(() => setMembers([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openAdd = () => { setForm({ email: "", full_name: "", role: "viewer", permissions: "" }); setEditMember(null); setShowModal(true) }
  const openEdit = (m) => { setForm({ email: m.email, full_name: m.full_name, role: m.role, permissions: m.permissions || "" }); setEditMember(m); setShowModal(true); setMenuId(null) }

  const handleSave = () => {
    setSaving(true)
    const p = editMember
      ? portalApi.updateTeamMember(editMember.id, { full_name: form.full_name, role: form.role, permissions: form.permissions })
      : portalApi.addTeamMember(form)
    p.then(() => { load(); setShowModal(false); showToast(editMember ? "Member updated" : "Member added") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleRemove = (id) => {
    if (!window.confirm("Remove this team member?")) return
    portalApi.removeTeamMember(id)
      .then(() => { setMembers(ms => ms.filter(m => m.id !== id)); showToast("Member removed"); setMenuId(null) })
      .catch(e => showToast(e.message, false))
  }

  const roleColor = { admin: "red", manager: "yellow", staff: "blue", viewer: "gray" }
  const filtered = members.filter(m => (m.full_name + m.email).toLowerCase().includes(search.toLowerCase()))

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader title="Team Members" subtitle="Manage who has access to your Artchitectours account." />

      <div style={s.cardFlat}>
        {/* Toolbar */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <input type="text" placeholder="Search members…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...s.input, width: 240 }} />
          <button onClick={openAdd} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6 }}>{Ico.plus()} Add Team Member</button>
        </div>

        {/* Header row */}
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.76rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2.5 }}>MEMBER</div>
          <div style={{ flex: 2 }}>EMAIL</div>
          <div style={{ flex: 1 }}>ROLE</div>
          <div style={{ flex: 1 }}>STATUS</div>
          <div style={{ width: 44 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <EmptyState emoji="👥" title="No team members found" />
        ) : filtered.map(m => (
          <div key={m.id}>
            <div style={{ display: "flex", alignItems: "center", padding: "12px 20px", borderBottom: `1px solid ${C.bg}`, position: "relative" }}>
              <div style={{ flex: 2.5, display: "flex", alignItems: "center", gap: 12 }}>
                <Avatar name={m.full_name} size={34} />
                <span style={{ fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{m.full_name}</span>
              </div>
              <div style={{ flex: 2, fontSize: "0.85rem", color: C.muted, fontFamily: "inherit" }}>{m.email}</div>
              <div style={{ flex: 1 }}><Badge label={m.role} color={roleColor[m.role] || "gray"} /></div>
              <div style={{ flex: 1 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.83rem", fontFamily: "inherit", color: m.is_active ? C.green : C.subtle }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: m.is_active ? C.green : C.subtle }} />
                  {m.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <button onClick={() => setExpandedId(expandedId === m.id ? null : m.id)} style={{ ...s.btnIcon, width: 32, height: 32 }} title="View details">
                {expandedId === m.id ? Ico.chevUp() : Ico.chevDown()}
              </button>
              <div style={{ width: 44, position: "relative" }}>
                <button onClick={() => setMenuId(menuId === m.id ? null : m.id)} style={{ ...s.btnIcon, width: 32, height: 32 }}>⋮</button>
                {menuId === m.id && (
                  <div style={{ position: "absolute", right: 0, top: 34, background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.1)", zIndex: 10, minWidth: 160, overflow: "hidden" }}>
                    <div onClick={() => openEdit(m)} style={{ padding: "10px 16px", fontSize: "0.85rem", color: C.mid, cursor: "pointer", fontFamily: "inherit" }}>Edit permissions</div>
                    <div onClick={() => handleRemove(m.id)} style={{ padding: "10px 16px", fontSize: "0.85rem", color: C.red, cursor: "pointer", fontFamily: "inherit" }}>Remove member</div>
                  </div>
                )}
              </div>
            </div>
            {expandedId === m.id && (
              <div style={{ padding: "4px 20px 14px", background: C.bg, borderBottom: `1px solid ${C.border}` }}>
                <InfoRow label="Member ID" value={m.id} />
                <InfoRow label="Permissions" value={m.permissions || "Default for role"} />
                <InfoRow label="Invited On" value={m.invited_at ? new Date(m.invited_at).toLocaleDateString() : "—"} />
                <InfoRow label="Member Since" value={m.created_at ? new Date(m.created_at).toLocaleDateString() : "—"} />
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={editMember ? "Edit Team Member" : "Add Team Member"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleSave} disabled={saving} style={s.btnPrimary}>{saving ? "Saving…" : editMember ? "Update" : "Add Member"}</button></>}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <Field label="Full Name">
            <input type="text" style={s.input} value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} placeholder="Team member's full name" />
          </Field>
          <Field label="Email Address">
            <input type="email" style={{ ...s.input, background: editMember ? C.bg : C.white }} disabled={!!editMember} value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="email@company.com" />
          </Field>
          <Field label="Role">
            <select style={{ ...s.input, cursor: "pointer" }} value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
              {["admin", "manager", "staff", "viewer"].map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
            </select>
          </Field>
        </div>
      </Modal>
    </div>
  )
}


// ════════════════════════════════════════
//  PAYMENT SETTINGS
// ════════════════════════════════════════
function PaymentSettingsContent() {
  const [methods, setMethods] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ type: "card", provider: "stripe", provider_id: "", last4: "", brand: "visa", exp_month: "", exp_year: "", bank_name: "" })
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    portalApi.getPaymentMethods().then(setMethods).catch(() => setMethods([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const handleAdd = () => {
    setSaving(true)
    portalApi.addPaymentMethod({ ...form, exp_month: form.exp_month ? +form.exp_month : null, exp_year: form.exp_year ? +form.exp_year : null })
      .then(m => { setMethods(ms => [...ms, m]); setShowAdd(false); showToast("Payment method added") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleSetDefault = (id) => {
    portalApi.setDefaultPayment(id)
      .then(() => { setMethods(ms => ms.map(m => ({ ...m, is_default: m.id === id }))); showToast("Default updated") })
      .catch(e => showToast(e.message, false))
  }

  const handleDelete = (id) => {
    if (!window.confirm("Remove this payment method?")) return
    portalApi.deletePaymentMethod(id)
      .then(() => { setMethods(ms => ms.filter(m => m.id !== id)); showToast("Method removed") })
      .catch(e => showToast(e.message, false))
  }

  const cards = methods.filter(m => m.type === "card")
  const banks = methods.filter(m => m.type === "bank_account")

  const MethodRow = ({ m }) => (
    <div style={{ display: "flex", alignItems: "center", padding: "14px 20px", borderBottom: `1px solid ${C.bg}`, gap: 12 }}>
      <div style={{ color: C.muted, flexShrink: 0 }}>{m.type === "card" ? Ico.card() : Ico.bank()}</div>
      <div style={{ flex: 2, fontWeight: 600, color: C.dark, fontSize: "0.875rem", fontFamily: "inherit" }}>{m.bank_name || (m.brand?.toUpperCase() || "Card")}</div>
      <div style={{ flex: 1.5, fontSize: "0.85rem", color: C.muted, fontFamily: "monospace" }}>•••• {m.last4}</div>
      {m.exp_month && <div style={{ flex: 1, fontSize: "0.85rem", color: C.muted, fontFamily: "inherit" }}>{m.exp_month}/{m.exp_year}</div>}
      <div style={{ flex: 1.5 }}>
        {m.is_default
          ? <Badge label="Default" color="green" />
          : <button onClick={() => handleSetDefault(m.id)} style={{ background: "none", border: "none", cursor: "pointer", color: C.primary, fontFamily: "inherit", fontSize: "0.83rem", fontWeight: 600, padding: 0 }}>Set default</button>
        }
      </div>
      <button onClick={() => handleDelete(m.id)} style={{ ...s.btnIcon, color: C.red }}>{Ico.trash(C.red)}</button>
    </div>
  )

  return (
    <div style={{ maxWidth: 800 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Payment Settings"
        subtitle="Manage your saved cards and bank accounts."
        action={<button onClick={() => setShowAdd(true)} style={s.btnPrimary}>+ Add Payment Method</button>}
      />

      {loading ? (
        <div style={{ textAlign: "center", color: C.subtle, padding: 40 }}>Loading…</div>
      ) : (
        <>
          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: C.muted, letterSpacing: "0.06em", fontFamily: "inherit", marginBottom: 10 }}>CARDS</div>
          <div style={{ ...s.cardFlat, marginBottom: 24 }}>
            {cards.length === 0 ? <EmptyState emoji="💳" title="No cards saved" /> : cards.map(m => <MethodRow key={m.id} m={m} />)}
          </div>

          <div style={{ fontSize: "0.82rem", fontWeight: 700, color: C.muted, letterSpacing: "0.06em", fontFamily: "inherit", marginBottom: 10 }}>BANK ACCOUNTS</div>
          <div style={s.cardFlat}>
            {banks.length === 0 ? <EmptyState emoji="🏦" title="No bank accounts saved" /> : banks.map(m => <MethodRow key={m.id} m={m} />)}
          </div>
        </>
      )}

      <Modal show={showAdd} onClose={() => setShowAdd(false)} title="Add Payment Method"
        footer={<><button onClick={() => setShowAdd(false)} style={s.btnGhost}>Cancel</button><button onClick={handleAdd} disabled={saving} style={s.btnPrimary}>{saving ? "Adding…" : "Add Method"}</button></>}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          <Field label="Type">
            <select style={{ ...s.input, cursor: "pointer" }} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="card">Credit / Debit Card</option>
              <option value="bank_account">Bank Account</option>
            </select>
          </Field>
          <Field label="Provider">
            <select style={{ ...s.input, cursor: "pointer" }} value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))}>
              <option value="stripe">Stripe</option>
              <option value="paypal">PayPal</option>
            </select>
          </Field>
          <Field label="Provider Token / ID">
            <input type="text" style={s.input} value={form.provider_id} onChange={e => setForm(f => ({ ...f, provider_id: e.target.value }))} placeholder="pm_xxx or tok_xxx" />
          </Field>
          {form.type === "card" ? (
            <>
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ flex: 1 }}><Field label="Brand"><input type="text" style={s.input} value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))} placeholder="visa" /></Field></div>
                <div style={{ flex: 1 }}><Field label="Last 4 digits"><input type="text" maxLength={4} style={s.input} value={form.last4} onChange={e => setForm(f => ({ ...f, last4: e.target.value }))} placeholder="4242" /></Field></div>
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ flex: 1 }}><Field label="Exp Month"><input type="number" min="1" max="12" style={s.input} value={form.exp_month} onChange={e => setForm(f => ({ ...f, exp_month: e.target.value }))} placeholder="12" /></Field></div>
                <div style={{ flex: 1 }}><Field label="Exp Year"><input type="number" style={s.input} value={form.exp_year} onChange={e => setForm(f => ({ ...f, exp_year: e.target.value }))} placeholder="2028" /></Field></div>
              </div>
            </>
          ) : (
            <Field label="Bank Name">
              <input type="text" style={s.input} value={form.bank_name} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} placeholder="Chase, HSBC, Barclays…" />
            </Field>
          )}
        </div>
      </Modal>
    </div>
  )
}


// ════════════════════════════════════════
//  DISCOUNTS & PROMOTION PASSWORDS
// ════════════════════════════════════════
function DiscountsContent() {
  const [discounts, setDiscounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterCategory, setFilterCategory] = useState("all") // "all" | "discount" | "promotion_password"
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ category: "discount", description: "", code: "", type: "percentage", value: "0", max_uses: "", expires_at: "" })
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    portalApi.getDiscounts().then(setDiscounts).catch(() => setDiscounts([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const handleCreate = () => {
    if (!form.code || form.value === "") { showToast("Code and value are required", false); return }
    setSaving(true)
    portalApi.createDiscount({
      category: form.category,
      description: form.description.trim() || null,
      code: form.code.toUpperCase(),
      type: form.type,
      value: Number(form.value),
      max_uses: form.max_uses ? +form.max_uses : null,
      expires_at: form.expires_at || null,
    })
      .then(d => {
        setDiscounts(ds => [d, ...ds])
        setShowModal(false)
        setForm({ category: "discount", description: "", code: "", type: "percentage", value: "0", max_uses: "", expires_at: "" })
        showToast(form.category === "promotion_password" ? "Promotion password created" : "Discount code created")
      })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (d) => {
    const isPromo = d.category === "promotion_password"
    if (!window.confirm(`Delete ${isPromo ? "promotion password" : "discount code"} "${d.code}"?`)) return
    portalApi.deleteDiscount(d.id)
      .then(() => { setDiscounts(ds => ds.filter(item => item.id !== d.id)); showToast(isPromo ? "Promotion password deleted" : "Discount code deleted") })
      .catch(e => showToast(e.message, false))
  }

  const isExpired = (d) => d.expires_at && new Date(d.expires_at) < new Date()

  const isPromo = form.category === "promotion_password"

  const filtered = discounts.filter(d => {
    if (filterCategory === "discount") return d.category !== "promotion_password"
    if (filterCategory === "promotion_password") return d.category === "promotion_password"
    return true
  })

  return (
    <div style={{ maxWidth: 950 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Discounts & Promotion Passwords"
        subtitle="Create and manage public discount codes and private institutional promotion passwords (COAM, RIBA, Universities, etc.)."
        action={<button onClick={() => setShowModal(true)} style={s.btnPrimary}>+ Create Code / Password</button>}
      />

      {/* Category Filter Pills */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        {[
          { key: "all", label: `All (${discounts.length})` },
          { key: "discount", label: `🏷️ Discount Codes (${discounts.filter(d => d.category !== "promotion_password").length})` },
          { key: "promotion_password", label: `🛡️ Promotion Passwords (${discounts.filter(d => d.category === "promotion_password").length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilterCategory(tab.key)}
            style={{
              padding: "6px 14px",
              borderRadius: 20,
              border: filterCategory === tab.key ? "1px solid #2563EB" : "1px solid #E5E7EB",
              background: filterCategory === tab.key ? "#EFF6FF" : "#fff",
              color: filterCategory === tab.key ? "#1E40AF" : "#4B5563",
              fontWeight: 600,
              fontSize: "0.8rem",
              fontFamily: "inherit",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2 }}>TYPE & CODE</div>
          <div style={{ flex: 2 }}>ORGANIZATION / NOTE</div>
          <div style={{ flex: 1 }}>DISCOUNT</div>
          <div style={{ flex: 1 }}>USAGE</div>
          <div style={{ flex: 1.5 }}>EXPIRES</div>
          <div style={{ flex: 1 }}>STATUS</div>
          <div style={{ width: 44 }}></div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <EmptyState emoji={Ico.tag()} title="No codes yet" subtitle="Create your first discount code or promotion password." />
        ) : filtered.map(d => {
          const promo = d.category === "promotion_password"
          return (
            <div key={d.id} style={{ display: "flex", alignItems: "center", padding: "13px 20px", borderBottom: `1px solid ${C.bg}`, fontSize: "0.85rem" }}>
              <div style={{ flex: 2, display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  background: promo ? "#FEF3C7" : "#EFF6FF",
                  color: promo ? "#92400E" : "#1E40AF",
                  border: promo ? "1px solid #FDE68A" : "1px solid #DBEAFE",
                }}>
                  {promo ? "🛡️ Promo Password" : "🏷️ Discount Code"}
                </span>
                <span style={{ fontWeight: 700, color: C.dark, fontFamily: "monospace", letterSpacing: "0.05em" }}>{d.code}</span>
              </div>
              <div style={{ flex: 2, color: d.description ? C.dark : C.subtle, fontSize: "0.82rem" }}>
                {d.description || "—"}
              </div>
              <div style={{ flex: 1, fontWeight: 600, color: C.dark, fontFamily: "inherit" }}>
                {Number(d.value) > 0 ? (d.type === "percentage" || d.type === "percent" ? `${d.value}%` : `${d.value} EUR`) : "Access Only"}
              </div>
              <div style={{ flex: 1, color: C.muted, fontFamily: "inherit" }}>{d.used_count}/{d.max_uses ?? "∞"}</div>
              <div style={{ flex: 1.5, color: C.muted, fontFamily: "inherit" }}>{d.expires_at ? new Date(d.expires_at).toLocaleDateString() : "Never"}</div>
              <div style={{ flex: 1 }}><Badge label={isExpired(d) ? "Expired" : "Active"} color={isExpired(d) ? "red" : "green"} /></div>
              <button onClick={() => handleDelete(d)} style={{ ...s.btnIcon, color: C.red, width: 44 }}>{Ico.trash(C.red)}</button>
            </div>
          )
        })}
      </div>

      <Modal show={showModal} onClose={() => setShowModal(false)} title={isPromo ? "Create Promotion Password" : "Create Discount Code"}
        footer={<><button onClick={() => setShowModal(false)} style={s.btnGhost}>Cancel</button><button onClick={handleCreate} disabled={saving} style={s.btnPrimary}>{saving ? "Creating…" : isPromo ? "Create Password" : "Create Discount"}</button></>}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {/* Category selector */}
          <Field label="What would you like to create?">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, category: "discount" }))}
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: form.category === "discount" ? "2px solid #2563EB" : "1px solid #E5E7EB",
                  background: form.category === "discount" ? "#EFF6FF" : "#fff",
                  color: form.category === "discount" ? "#1E40AF" : "#4B5563",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  fontFamily: "inherit",
                  textAlign: "left",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2
                }}
              >
                <span>🏷️ Discount Code</span>
                <span style={{ fontSize: "0.7rem", fontWeight: 400, color: "#6B7280" }}>Public voucher / coupon</span>
              </button>

              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, category: "promotion_password" }))}
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: form.category === "promotion_password" ? "2px solid #D97706" : "1px solid #E5E7EB",
                  background: form.category === "promotion_password" ? "#FEF3C7" : "#fff",
                  color: form.category === "promotion_password" ? "#92400E" : "#4B5563",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  fontFamily: "inherit",
                  textAlign: "left",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2
                }}
              >
                <span>🛡️ Promotion Password</span>
                <span style={{ fontSize: "0.7rem", fontWeight: 400, color: "#6B7280" }}>Institutional / Partner access</span>
              </button>
            </div>
          </Field>

          <Field label={isPromo ? "Promotion Password / Code" : "Discount Code"}>
            <input
              type="text"
              style={{ ...s.input, textTransform: "uppercase", fontFamily: "monospace", letterSpacing: "0.05em", fontWeight: 700 }}
              value={form.code}
              onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
              placeholder={isPromo ? "e.g. COAM2026 or RIBA" : "e.g. SUMMER20"}
            />
          </Field>

          <Field label={isPromo ? "Organization / Partner / University (Optional Note)" : "Description / Campaign Note (Optional)"}>
            <input
              type="text"
              style={s.input}
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder={isPromo ? "e.g. Official College of Architects of Madrid (COAM)" : "e.g. Spring Campaign"}
            />
          </Field>

          <Field label={isPromo ? "Discount for this Partner (Set 0 for access only)" : "Type"}>
            <div style={{ display: "flex", gap: 20 }}>
              {["percentage", "amount"].map(t => (
                <label key={t} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.875rem", color: C.mid, cursor: "pointer", fontFamily: "inherit" }}>
                  <input type="radio" name="type" checked={form.type === t} onChange={() => setForm(f => ({ ...f, type: t }))} style={{ accentColor: C.primary }} />
                  {t === "percentage" ? "Percentage (%)" : "Fixed Amount (EUR)"}
                </label>
              ))}
            </div>
          </Field>
          <Field label={`Value ${form.type === "percentage" ? "(%)" : "(EUR)"}`}>
            <input type="number" min="0" style={{ ...s.input, width: 140 }} value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder="e.g. 10" />
          </Field>
          <Field label="Max Uses (leave empty for unlimited)">
            <input type="number" min="1" style={{ ...s.input, width: 140 }} value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))} placeholder="Unlimited" />
          </Field>
          <Field label="Expiry Date (optional)">
            <input type="datetime-local" style={s.input} value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}


// ════════════════════════════════════════
//  NOTIFICATIONS
// ════════════════════════════════════════
function NotificationsContent() {
  const [settings, setSettings] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  useEffect(() => { portalApi.getNotifications().then(setSettings).catch(() => { }) }, [])

  const toggle = (field) => {
    const next = !settings[field]
    setSettings(p => ({ ...p, [field]: next }))
    setSaving(true)
    portalApi.updateNotifications({ [field]: next })
      .then(d => { setSettings(d); showToast("Saved") })
      .catch(e => { setSettings(p => ({ ...p, [field]: !next })); showToast(e.message, false) })
      .finally(() => setSaving(false))
  }

  const groups = [
    {
      label: "Bookings", fields: [
        { key: "booking_confirmed", label: "New booking confirmed" },
        { key: "booking_cancelled", label: "Booking cancelled" },
      ]
    },
    {
      label: "Payments", fields: [
        { key: "payment_received", label: "Payment received" },
      ]
    },
    {
      label: "Customer Outreach", fields: [
        { key: "new_review", label: "New review received" },
        { key: "new_enquiry", label: "New enquiry received" },
      ]
    },
    {
      label: "Account Updates", fields: [
        { key: "team_updates", label: "Team member activity" },
        { key: "weekly_summary", label: "Weekly summary email" },
      ]
    },
    {
      label: "Marketing", fields: [
        { key: "marketing_emails", label: "Marketing & promotional emails" },
      ]
    },
  ]

  return (
    <div style={{ maxWidth: 700, paddingBottom: 40 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader title="Notification Settings" subtitle="Choose which emails and alerts you receive from Artchitectours." />

      {!settings ? (
        <div style={{ textAlign: "center", color: C.subtle, padding: 40 }}>Loading…</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {groups.map(g => (
            <div key={g.label} style={s.card}>
              <div style={{ fontSize: "0.78rem", fontWeight: 700, color: C.muted, letterSpacing: "0.07em", fontFamily: "inherit", marginBottom: 16 }}>{g.label.toUpperCase()}</div>
              {g.fields.map((f, i) => (
                <div key={f.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderTop: i === 0 ? "none" : `1px solid ${C.bg}` }}>
                  <div style={{ fontSize: "0.875rem", color: C.mid, fontFamily: "inherit" }}>{f.label}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: "0.8rem", color: settings[f.key] ? C.green : C.subtle, fontWeight: 600, fontFamily: "inherit", minWidth: 22 }}>{settings[f.key] ? "On" : "Off"}</span>
                    <Toggle checked={settings[f.key]} onChange={() => toggle(f.key)} disabled={saving} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}


// ════════════════════════════════════════
//  CRM EMAIL
// ════════════════════════════════════════
function CRMEmailContent() {
  // Platform tests 25/11 §3.3: connect a Gmail / Outlook mailbox (OAuth), see
  // its state, sync now, switch periodic sync on/off, disconnect. Tokens never
  // reach the browser; the server only accepts the sync preference here.
  const [ces, setCes] = useState(null)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [loadError, setLoadError] = useState("")
  const [toast, showToast, closeToast] = useToast()

  const load = () => portalApi.getCRMEmail().then(d => { setCes(d); setLoadError("") }).catch(e => setLoadError(e.message || "Could not load the CRM email settings"))

  useEffect(() => {
    // OAuth callback result (?crm=connected|error&provider=&reason=) or ?crm=1 (opened from the CRM)
    const params = new URLSearchParams(window.location.search)
    const crmStatus = params.get("crm")
    const provider = params.get("provider")
    if (crmStatus === "connected") {
      showToast(`${provider === "gmail" ? "Gmail" : "Outlook"} connected successfully!`)
    } else if (crmStatus === "error") {
      showToast(params.get("reason") || "The mailbox could not be connected. Please try again.", false)
    }
    if (crmStatus) window.history.replaceState({}, "", window.location.pathname)
    load()
  }, [])

  const handleConnectOAuth = async (provider) => {
    setSaving(true)
    try {
      const { auth_url } = await portalApi.getCRMOAuthUrl(provider)
      window.location.href = auth_url
    } catch (e) {
      showToast(e.message, false)
      setSaving(false)
    }
  }

  const handleDisconnect = () => {
    if (!window.confirm("Disconnect your email account? Emails already synced stay in the CRM.")) return
    portalApi.disconnectCRMEmail()
      .then(d => { setCes(d); showToast("Email disconnected") })
      .catch(e => showToast(e.message, false))
  }

  const handleToggleSync = () => {
    setSaving(true)
    portalApi.updateCRMEmail({ sync_enabled: !ces.sync_enabled })
      .then(d => { setCes(d); showToast("Sync settings updated") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleSyncNow = () => {
    setSyncing(true)
    portalApi.syncCRMEmail()
      .then(r => { if (r?.settings) setCes(r.settings); showToast(`Sync done — ${r?.new ?? 0} new message(s) with CRM contacts`) })
      .catch(e => { showToast(e.message, false); load() })
      .finally(() => setSyncing(false))
  }

  const providerIcon = (p) => p === "gmail"
    ? <div style={{ width: 44, height: 44, borderRadius: 10, background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem" }}>G</div>
    : <div style={{ width: 44, height: 44, borderRadius: 10, background: "#DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem" }}>O</div>

  const fmtWhen = (v) => {
    if (!v) return "never"
    const d = new Date(v)
    if (Number.isNaN(d.getTime())) return "never"
    const p = (n) => String(n).padStart(2, "0")
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`
  }

  const configured = { gmail: !!ces?.gmail_configured, outlook: !!ces?.outlook_configured }
  const code = (txt) => <code style={{ background: C.bg, padding: "2px 6px", borderRadius: 4, fontSize: "0.76rem" }}>{txt}</code>

  return (
    <div style={{ maxWidth: 720 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader title="CRM Email Settings" subtitle="Connect your Gmail or Outlook mailbox to send emails to contacts from the CRM and see the conversation in each contact's Messages tab." />
      {loadError && <div style={{ ...s.card, color: C.red }}>{loadError}</div>}

      {ces?.is_connected ? (
        <div style={s.card}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, paddingBottom: 20, borderBottom: `1px solid ${C.border}` }}>
            {ces.provider && providerIcon(ces.provider)}
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: C.dark, fontSize: "0.95rem", fontFamily: "inherit" }}>
                {ces.provider === "gmail" ? "Gmail" : "Outlook"} connected
              </div>
              <div style={{ fontSize: "0.83rem", color: C.muted, marginTop: 3, fontFamily: "inherit" }} data-testid="crm-mailbox-address">{ces.email_address}</div>
              <div style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 3, fontFamily: "inherit" }}>Last sync: {fmtWhen(ces.last_synced_at)}</div>
              {ces.last_error && <div style={{ fontSize: "0.78rem", color: C.red, marginTop: 3 }}>{ces.last_error}</div>}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Badge label="Connected" color="green" />
              <button onClick={handleSyncNow} disabled={syncing} style={{ ...s.btnGhost, opacity: syncing ? 0.6 : 1 }}>{syncing ? "Syncing…" : "Sync now"}</button>
              <button onClick={handleDisconnect} style={s.btnDanger}>Disconnect</button>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: 600, color: C.dark, fontSize: "0.88rem", fontFamily: "inherit" }}>Automatic sync</div>
              <div style={{ fontSize: "0.8rem", color: C.muted, marginTop: 3, fontFamily: "inherit" }}>Every few hours, copy recent emails exchanged with CRM contacts into the CRM. Opening a contact's Messages tab always syncs that contact.</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 600, color: ces.sync_enabled ? C.green : C.subtle, fontFamily: "inherit" }}>{ces.sync_enabled ? "On" : "Off"}</span>
              <Toggle checked={ces.sync_enabled} onChange={handleToggleSync} disabled={saving} />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div style={{ ...s.card, textAlign: "center", padding: "40px 32px" }}>
            {ces?.last_error && <div style={{ fontSize: "0.82rem", color: C.red, marginBottom: 16 }}>{ces.last_error}</div>}
            <div style={{ fontSize: "0.85rem", color: C.muted, fontFamily: "inherit", marginBottom: 28 }}>
              Select your email provider to connect your inbox
            </div>
            <div style={{ display: "flex", gap: 16, justifyContent: "center", marginBottom: 24, flexWrap: "wrap" }}>
              {[
                { id: "gmail", label: "Connect Gmail", bg: "#FEE2E2", col: "#DC2626", icon: "G" },
                { id: "outlook", label: "Connect Outlook", bg: "#DBEAFE", col: "#2563EB", icon: "O" },
              ].map(p => (
                <button key={p.id} onClick={() => handleConnectOAuth(p.id)} disabled={saving} title={configured[p.id] ? "" : "Not configured on the server yet"} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "24px 40px", border: `2px solid ${C.border}`, borderRadius: 14, background: C.white, cursor: "pointer", transition: "border-color 0.15s", opacity: configured[p.id] ? 1 : 0.7 }}>
                  <div style={{ width: 52, height: 52, borderRadius: 12, background: p.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem", fontWeight: 800, color: p.col, fontFamily: "inherit" }}>{p.icon}</div>
                  <div style={{ fontWeight: 700, color: C.dark, fontSize: "0.9rem", fontFamily: "inherit" }}>{p.label}</div>
                  {!configured[p.id] && ces && <div style={{ fontSize: "0.7rem", color: C.subtle }}>Not configured yet</div>}
                </button>
              ))}
            </div>
            <p style={{ fontSize: "0.8rem", color: C.subtle, fontFamily: "inherit", margin: 0, lineHeight: 1.6 }}>
              You will be sent to Google / Microsoft to allow the CRM to send and read emails, then brought back here.
            </p>
          </div>
          {ces && (!configured.gmail || !configured.outlook) && (
            <div style={{ ...s.card, fontSize: "0.8rem", color: C.muted, lineHeight: 1.6 }}>
              <div style={{ fontWeight: 700, color: C.dark, marginBottom: 6 }}>Server setup (one time, by the administrator)</div>
              Gmail: {code("GOOGLE_CLIENT_ID")} / {code("GOOGLE_CLIENT_SECRET")} (Google Cloud project with the Gmail API and an OAuth client).<br />
              Outlook: {code("MICROSOFT_CLIENT_ID")} / {code("MICROSOFT_CLIENT_SECRET")} and optionally {code("MICROSOFT_TENANT")} (Entra ID app registration).<br />
              Redirect URI to register: {code("<API base>/we-travel/api/v1/portal/crm-email/oauth/gmail/callback")} (and …/outlook/callback); the base comes from {code("CRM_OAUTH_REDIRECT_BASE")}.
            </div>
          )}
        </>
      )}
    </div>
  )
}


// ════════════════════════════════════════
//  WEBSITE WIDGETS
// ════════════════════════════════════════
const WIDGET_CDN = "https://cdn.artchitectours.com/widgets"

function WidgetsContent() {
  const [config, setConfig] = useState(null)
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState(null)
  const [copied, setCopied] = useState(null)
  const [toast, showToast, closeToast] = useToast()

  useEffect(() => { portalApi.getWidgetConfig().then(setConfig).catch(() => { }) }, [])

  const handleSave = () => {
    setSaving(true)
    portalApi.updateWidgetConfig(config)
      .then(d => { setConfig(d); showToast("Widget settings saved") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleRegenKey = () => {
    if (!window.confirm("Regenerate API key? The current key will stop working immediately.")) return
    portalApi.regenerateWidgetApiKey()
      .then(d => { setConfig(d); showToast("API key regenerated") })
      .catch(e => showToast(e.message, false))
  }

  const copyText = (text, id) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(id); setTimeout(() => setCopied(null), 2000); showToast("Copied!") })
  }

  const widgetDefs = [
    { id: "trips", key: "trips_widget_enabled", label: "Trips Widget", desc: "Displays your published trips with live pricing and booking links on your website." },
    { id: "reviews", key: "reviews_widget_enabled", label: "Reviews Widget", desc: "Shows verified traveller reviews for your trips with star ratings and testimonials." },
    { id: "contact", key: "contact_widget_enabled", label: "Contact Form", desc: "Embeds a contact form so visitors can send enquiries directly from your website." },
  ]

  const embedSnippet = (wid) =>
    `<script src="${WIDGET_CDN}/${wid}.js"\n  data-api-key="${config?.api_key || "YOUR_API_KEY"}"\n  data-theme="${config?.widget_theme || "light"}"\n  data-color="${config?.primary_color || "#2563EB"}"\n></script>`

  return (
    <div style={{ maxWidth: 860, paddingBottom: 60 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Website Widgets"
        subtitle="Embed live content from your Artchitectours account on any website."
        action={<button onClick={handleSave} disabled={saving || !config} style={s.btnPrimary}>{saving ? "Saving…" : "Save Settings"}</button>}
      />

      {/* Explainer */}
      {config && (
        <>
          {/* Appearance */}
          <div style={{ ...s.card, marginBottom: 20 }}>
            <div style={{ fontSize: "0.78rem", fontWeight: 700, color: C.muted, letterSpacing: "0.07em", fontFamily: "inherit", marginBottom: 18 }}>APPEARANCE</div>

            <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
              <div style={{ width: 160, fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>Theme</div>
              <div style={{ display: "flex", gap: 16 }}>
                {["light", "dark"].map(t => (
                  <label key={t} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.875rem", color: C.mid, fontFamily: "inherit" }}>
                    <input type="radio" name="theme" checked={config.widget_theme === t} onChange={() => setConfig(c => ({ ...c, widget_theme: t }))} style={{ accentColor: C.primary }} />
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
              <div style={{ width: 160, fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>Primary Colour</div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <input type="color" value={config.primary_color || "#2563EB"} onChange={e => setConfig(c => ({ ...c, primary_color: e.target.value }))} style={{ width: 40, height: 40, border: `1px solid ${C.border}`, borderRadius: 8, padding: 3, cursor: "pointer", background: "none" }} />
                <input type="text" value={config.primary_color || "#2563EB"} onChange={e => setConfig(c => ({ ...c, primary_color: e.target.value }))} style={{ ...s.input, width: 110, fontFamily: "monospace" }} />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center" }}>
              <div style={{ width: 160, fontSize: "0.83rem", color: C.mid, fontFamily: "inherit" }}>API Key</div>
              <div style={{ flex: 1, display: "flex", gap: 10, alignItems: "center" }}>
                <input type="text" readOnly value={config.api_key || "No key generated yet"} style={{ ...s.input, fontFamily: "monospace", fontSize: "0.78rem", background: C.bg, flex: 1 }} />
                {config.api_key && (
                  <button onClick={() => copyText(config.api_key, "apikey")} style={{ ...s.btnOutline, display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    {Ico.copy()} {copied === "apikey" ? "Copied!" : "Copy"}
                  </button>
                )}
                <button onClick={handleRegenKey} style={{ ...s.btnGhost, display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                  {Ico.refresh()} Regenerate
                </button>
              </div>
            </div>
          </div>

          {/* Widget modules */}
          <div style={{ fontSize: "0.78rem", fontWeight: 700, color: C.muted, letterSpacing: "0.07em", fontFamily: "inherit", marginBottom: 12 }}>WIDGET MODULES</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {widgetDefs.map(w => (
              <div key={w.id} style={{ ...s.cardFlat, border: expandedId === w.id ? `1.5px solid ${C.primary}` : `1px solid ${C.border}` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 22px", cursor: "pointer" }} onClick={() => setExpandedId(expandedId === w.id ? null : w.id)}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: C.dark, fontSize: "0.92rem", fontFamily: "inherit", marginBottom: 3 }}>{w.label}</div>
                    <div style={{ fontSize: "0.8rem", color: C.muted, fontFamily: "inherit" }}>{w.desc}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <Badge label={config[w.key] ? "Enabled" : "Disabled"} color={config[w.key] ? "green" : "gray"} />
                    <button
                      onClick={e => { e.stopPropagation(); setConfig(c => ({ ...c, [w.key]: !c[w.key] })) }}
                      style={config[w.key] ? { ...s.btnDanger, height: 32, fontSize: "0.78rem" } : { ...s.btnOutline, height: 32, fontSize: "0.78rem" }}
                    >
                      {config[w.key] ? "Disable" : "Enable"}
                    </button>
                    <span style={{ color: C.subtle }}>{expandedId === w.id ? Ico.chevUp() : Ico.chevDown()}</span>
                  </div>
                </div>

                {expandedId === w.id && (
                  <div style={{ padding: "16px 22px 20px", borderTop: `1px solid ${C.border}`, background: C.bg }}>
                    <div style={{ fontSize: "0.8rem", color: C.muted, fontFamily: "inherit", marginBottom: 10 }}>
                      Paste this snippet into your website HTML where you want the {w.label} to appear:
                    </div>
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <pre style={{ flex: 1, background: C.dark, color: "#86EFAC", padding: "14px 16px", borderRadius: 8, fontSize: "0.78rem", fontFamily: "monospace", margin: 0, overflowX: "auto", lineHeight: 1.6 }}>
                        {embedSnippet(w.id)}
                      </pre>
                      <button onClick={() => copyText(embedSnippet(w.id), w.id)} style={{ ...s.btnPrimary, display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                        {Ico.copy()} {copied === w.id ? "Copied!" : "Copy Code"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}


// ════════════════════════════════════════
//  MY BOOKINGS
// ════════════════════════════════════════
function BookingsContent() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [detailId, setDetailId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [participants, setParticipants] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [payAmount, setPayAmount] = useState("")
  const [paying, setPaying] = useState(false)
  const [pForm, setPForm] = useState({ first_name: "", last_name: "", passport_number: "", dob: "", nationality: "" })
  const [savingP, setSavingP] = useState(false)
  const [toast, showToast, closeToast] = useToast()

  const load = useCallback(() => {
    setLoading(true)
    portalApi.myBookings().then(setBookings).catch(() => setBookings([])).finally(() => setLoading(false))
  }, [])
  useEffect(() => { load() }, [load])

  const openDetail = (id) => {
    setDetailId(id)
    setDetail(null)
    setInvoice(null)
    setParticipants([])
    setPayAmount("")
    setPForm({ first_name: "", last_name: "", passport_number: "", dob: "", nationality: "" })
    setDetailLoading(true)
    Promise.all([
      portalApi.getBooking(id),
      portalApi.getInvoice(id).catch(() => null),
      bookingsApi.listParticipants(id).catch(() => []),
    ])
      .then(([b, inv, parts]) => { setDetail(b); setInvoice(inv); setParticipants(parts); setPayAmount(b.balance_due > 0 ? String(b.balance_due) : "") })
      .catch(e => showToast(e.message, false))
      .finally(() => setDetailLoading(false))
  }

  const closeDetail = () => { setDetailId(null); setDetail(null); setInvoice(null); setParticipants([]) }

  const handlePay = () => {
    const amount = Number(payAmount)
    if (!amount || amount <= 0) { showToast("Enter a valid amount", false); return }
    setPaying(true)
    portalApi.makePayment({ booking_id: detailId, amount, currency: "usd" })
      .then(() => { showToast("Payment initiated"); closeDetail(); load() })
      .catch(e => showToast(e.message, false))
      .finally(() => setPaying(false))
  }

  const handleAddParticipant = () => {
    if (!pForm.first_name || !pForm.last_name) { showToast("First and last name are required", false); return }
    setSavingP(true)
    bookingsApi.addParticipant(detailId, {
      first_name: pForm.first_name,
      last_name: pForm.last_name,
      passport_number: pForm.passport_number || null,
      dob: pForm.dob ? new Date(pForm.dob).toISOString() : null,
      nationality: pForm.nationality || null,
    })
      .then(p => { setParticipants(ps => [...ps, p]); setPForm({ first_name: "", last_name: "", passport_number: "", dob: "", nationality: "" }); showToast("Participant added") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSavingP(false))
  }

  const handleDownloadInvoice = (bookingId) => {
    paymentsApi.downloadInvoice(bookingId)
      .then(res => { if (!res.ok) throw new Error("Invoice not available yet"); return res.blob() })
      .then(blob => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `invoice-${bookingId}.pdf`
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
      })
      .catch(e => showToast(e.message, false))
  }

  const statusColor = { pending: "yellow", confirmed: "green", cancelled: "red", completed: "blue" }

  return (
    <div style={{ maxWidth: 900 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader title="My Bookings" subtitle="View your trip bookings, manage participants, invoices and outstanding balances." />

      <div style={s.cardFlat}>
        <div style={{ display: "flex", padding: "10px 20px", background: C.bg, borderBottom: `1px solid ${C.border}`, fontSize: "0.75rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", fontFamily: "inherit" }}>
          <div style={{ flex: 2 }}>BOOKING</div>
          <div style={{ flex: 1 }}>STATUS</div>
          <div style={{ flex: 1 }}>TOTAL</div>
          <div style={{ flex: 1 }}>BALANCE DUE</div>
          <div style={{ flex: 1.5 }}>DATE</div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle }}>Loading…</div>
        ) : bookings.length === 0 ? (
          <EmptyState emoji="🧳" title="No bookings yet" subtitle="Your trip bookings will appear here." />
        ) : bookings.map(b => (
          <div key={b.id} onClick={() => openDetail(b.id)} style={{ display: "flex", alignItems: "center", padding: "13px 20px", borderBottom: `1px solid ${C.bg}`, fontSize: "0.85rem", cursor: "pointer" }}>
            <div style={{ flex: 2, fontWeight: 700, color: C.dark, fontFamily: "monospace" }}>#{String(b.id).slice(0, 8)}</div>
            <div style={{ flex: 1 }}><Badge label={b.status} color={statusColor[b.status] || "gray"} /></div>
            <div style={{ flex: 1, color: C.dark, fontWeight: 600, fontFamily: "inherit" }}>{b.total_price}</div>
            <div style={{ flex: 1, color: b.balance_due > 0 ? C.red : C.muted, fontFamily: "inherit" }}>{b.balance_due}</div>
            <div style={{ flex: 1.5, color: C.muted, fontFamily: "inherit" }}>{new Date(b.created_at).toLocaleDateString()}</div>
          </div>
        ))}
      </div>

      <Modal show={!!detailId} onClose={closeDetail} title="Booking Details"
        footer={detail && detail.balance_due > 0 ? (
          <>
            <input type="number" min="0" step="0.01" style={{ ...s.input, width: 130 }} value={payAmount} onChange={e => setPayAmount(e.target.value)} />
            <button onClick={handlePay} disabled={paying} style={s.btnPrimary}>{paying ? "Processing…" : "Pay Balance"}</button>
          </>
        ) : <button onClick={closeDetail} style={s.btnGhost}>Close</button>}
      >
        {detailLoading ? (
          <div style={{ textAlign: "center", color: C.subtle, padding: 20 }}>Loading…</div>
        ) : detail && (
          <div>
            <InfoRow label="Booking ID" value={detail.id} />
            <InfoRow label="Status" value={<Badge label={detail.status} color={statusColor[detail.status] || "gray"} />} />
            <InfoRow label="Total Price" value={detail.total_price} />
            <InfoRow label="Deposit Paid" value={detail.deposit_paid} />
            <InfoRow label="Balance Due" value={detail.balance_due} />
            <InfoRow label="Notes" value={detail.notes} />
            <InfoRow label="Booked On" value={new Date(detail.created_at).toLocaleDateString()} />

            <div style={{ marginTop: 18, marginBottom: 8, fontSize: "0.78rem", fontWeight: 700, color: C.muted, letterSpacing: "0.06em", fontFamily: "inherit" }}>PARTICIPANTS</div>
            {participants.length === 0 ? (
              <div style={{ fontSize: "0.83rem", color: C.subtle, fontFamily: "inherit", marginBottom: 12 }}>No participants added yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                {participants.map(p => (
                  <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", background: C.bg, borderRadius: 6, fontSize: "0.83rem", fontFamily: "inherit" }}>
                    <span style={{ fontWeight: 600, color: C.dark }}>{p.first_name} {p.last_name}</span>
                    <span style={{ color: C.muted }}>{p.nationality || "—"}{p.passport_number ? ` · ${p.passport_number}` : ""}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input type="text" placeholder="First name" value={pForm.first_name} onChange={e => setPForm(f => ({ ...f, first_name: e.target.value }))} style={{ ...s.input, width: 120, height: 36 }} />
              <input type="text" placeholder="Last name" value={pForm.last_name} onChange={e => setPForm(f => ({ ...f, last_name: e.target.value }))} style={{ ...s.input, width: 120, height: 36 }} />
              <input type="text" placeholder="Passport #" value={pForm.passport_number} onChange={e => setPForm(f => ({ ...f, passport_number: e.target.value }))} style={{ ...s.input, width: 110, height: 36 }} />
              <input type="date" value={pForm.dob} onChange={e => setPForm(f => ({ ...f, dob: e.target.value }))} style={{ ...s.input, width: 130, height: 36 }} />
              <input type="text" placeholder="Nationality" value={pForm.nationality} onChange={e => setPForm(f => ({ ...f, nationality: e.target.value }))} style={{ ...s.input, width: 110, height: 36 }} />
              <button onClick={handleAddParticipant} disabled={savingP} style={{ ...s.btnPrimary, height: 36 }}>{savingP ? "Adding…" : "+ Add"}</button>
            </div>

            <div style={{ marginTop: 18, marginBottom: 8, fontSize: "0.78rem", fontWeight: 700, color: C.muted, letterSpacing: "0.06em", fontFamily: "inherit" }}>INVOICE</div>
            {invoice ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: "0.85rem", color: C.mid, fontFamily: "inherit" }}>
                  Invoice {invoice.number} · issued {new Date(invoice.issued_at).toLocaleDateString()}
                </div>
                <button onClick={() => handleDownloadInvoice(detail.id)} style={s.btnOutline}>Download PDF</button>
              </div>
            ) : (
              <div style={{ fontSize: "0.82rem", color: C.subtle, fontFamily: "inherit" }}>No invoice generated yet.</div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}


// ════════════════════════════════════════
//  MAIN PAGE
// ════════════════════════════════════════
export default function AccountPage() {
  const user = authApi.getUser()
  const userRole = (user?.role || "").toLowerCase()

  const isPermitted = (catId) => {
    const allowed = CATEGORY_ROLES[catId]
    return !allowed || userRole === "admin" || allowed.includes(userRole)
  }

  const permittedCategories = CATEGORIES.filter(cat => isPermitted(cat.id))

  const [activeCategory, setActiveCategory] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("crm") && isPermitted("crm-email")) return "crm-email"
    return permittedCategories[0]?.id || "profile"
  })

  const renderContent = () => {
    if (!isPermitted(activeCategory)) {
      const label = CATEGORIES.find(c => c.id === activeCategory)?.label || activeCategory
      return <AccessDeniedCard category={label} />
    }
    switch (activeCategory) {
      case "profile": return <ProfileContent />
      case "bookings": return <BookingsContent />
      case "partner-hub": return <PartnerHubContent />
      case "trust": return <TrustContent />
      case "reviews": return <ReviewsContent />
      case "references": return <ReferencesContent />
      case "team": return <TeamMembersContent />
      case "payment-settings": return <PaymentSettingsContent />
      case "discounts": return <DiscountsContent />
      case "notifications": return <NotificationsContent />
      case "crm-email": return <CRMEmailContent />
      case "widgets": return <WidgetsContent />
      default: return null
    }
  }

  return (
    <DashboardShell>
      <div style={{ width: '100%', height: '100%', overflowY: 'auto', background: C.white }}>
        <div className="account-container" style={{ maxWidth: 1160, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'flex-start', padding: '40px 20px 80px' }}>
          
          {/* Left Navigation */}
          <div style={{ width: 220, minWidth: 200, flexShrink: 0 }}>
            <div style={{ fontSize: "0.7rem", fontWeight: 700, color: C.subtle, letterSpacing: "0.08em", padding: "0 14px 12px", fontFamily: "inherit" }}>ACCOUNT</div>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 32 }}>
              {permittedCategories.map(cat => {
                const active = activeCategory === cat.id
                return (
                  <button key={cat.id} onClick={() => setActiveCategory(cat.id)} style={{
                    width: "100%", textAlign: "left", padding: "10px 14px",
                    background: active ? "#F0FDFA" : "transparent",
                    border: "none", borderRadius: 8,
                    cursor: "pointer", color: active ? C.primary : C.mid,
                    fontWeight: active ? 600 : 500, fontSize: "0.85rem", fontFamily: "inherit",
                    transition: "all 0.12s",
                  }}>
                    {cat.label}
                  </button>
                )
              })}
            </nav>

            <div style={{ padding: "0 14px" }}>
              <button onClick={() => window.open('/network', '_blank')} style={{ width: "100%", height: 38, border: `1.5px solid ${C.primary}`, borderRadius: 8, background: "transparent", color: C.primary, fontFamily: "inherit", fontSize: "0.84rem", fontWeight: 600, cursor: "pointer" }}>
                View Public Profile
              </button>
            </div>
          </div>

          {/* Main Content Area */}
          <div style={{ flex: 1, minWidth: 280, display: 'flex', flexDirection: 'column' }}>
            {renderContent()}
          </div>

        </div>
      </div>
    </DashboardShell>
  )
}
