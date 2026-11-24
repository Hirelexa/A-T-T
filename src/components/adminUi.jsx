// Small shared UI kit for the newer admin screens (Leads, Email templates,
// Participant tasks, Trips reviews, Catalogue PDFs). Tokens and primitives
// mirror the ones defined locally in ContentPage.jsx so these screens look the
// same as the rest of the Content / Brevo admin.
import { useState, useEffect, useCallback } from "react"
import { Check, X } from "lucide-react"

export const C = {
  primary: "#2563EB", primaryHover: "#1D4ED8",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#22C55E", greenBg: "#DCFCE7", greenText: "#166534",
  red: "#EF4444", redBg: "#FEE2E2", redText: "#991B1B",
  yellow: "#F59E0B", yellowBg: "#FEF9C3", yellowText: "#78350F",
  blueBg: "#E0F2FE", blueText: "#075985",
}

export const s = {
  card:     { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: 24, marginBottom: 24 },
  cardFlat: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" },
  pageTitle:    { fontSize: "1.35rem", fontWeight: 700, color: C.dark, margin: "0 0 4px", fontFamily: "inherit" },
  pageSubtitle: { fontSize: "0.85rem", color: C.muted, margin: 0, fontFamily: "inherit", lineHeight: 1.5 },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: 12, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  btnPrimary: { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, height: 40, padding: "0 18px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost:   { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, height: 36, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnIcon:    { background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 6, display: "inline-flex", alignItems: "center", justifyContent: "center", color: C.muted },
  th: { padding: "10px 14px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: C.muted, letterSpacing: "0.05em", textTransform: "uppercase", background: C.bg, borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" },
  td: { padding: "11px 14px", fontSize: "0.8rem", color: C.mid, borderBottom: `1px solid ${C.bg}`, verticalAlign: "top" },
  toast: (ok) => ({ position: "fixed", bottom: 24, right: 24, zIndex: 9999, background: ok ? C.green : C.red, color: "#fff", padding: "12px 20px", borderRadius: 10, fontWeight: 600, fontSize: "0.85rem", fontFamily: "inherit", boxShadow: "0 4px 20px rgba(0,0,0,0.18)", display: "flex", alignItems: "center", gap: 8, maxWidth: 460 }),
}

export function Toast({ msg, ok, onClose }) {
  useEffect(() => {
    if (!msg) return undefined
    const timer = setTimeout(onClose, 3500)
    return () => clearTimeout(timer)
  }, [msg, onClose])
  if (!msg) return null
  return <div role="status" style={s.toast(ok)}>{ok ? <Check size={15} /> : <X size={15} />}{msg}</div>
}

export function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, ok = true) => setToast({ msg, ok }), [])
  const close = useCallback(() => setToast(null), [])
  return [toast, show, close]
}

const BADGE_COLORS = {
  gray: [C.bg, C.mid],
  green: [C.greenBg, C.greenText],
  red: [C.redBg, C.redText],
  yellow: [C.yellowBg, C.yellowText],
  blue: [C.blueBg, C.blueText],
  purple: ["#EDE9FE", "#6D28D9"],
}

export function Badge({ children, color = "gray", title, style }) {
  const [bg, col] = BADGE_COLORS[color] || BADGE_COLORS.gray
  return (
    <span title={title} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: bg, color: col, padding: "2px 9px", borderRadius: 20, fontSize: "0.7rem", fontWeight: 600, fontFamily: "inherit", whiteSpace: "nowrap", ...style }}>
      {children}
    </span>
  )
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
      <div style={{ minWidth: 0, flex: "1 1 320px" }}>
        <h1 style={s.pageTitle}>{title}</h1>
        {subtitle && <p style={s.pageSubtitle}>{subtitle}</p>}
      </div>
      {action && <div style={{ flexShrink: 0, display: "flex", gap: 8, flexWrap: "wrap" }}>{action}</div>}
    </div>
  )
}

export function Modal({ show, onClose, title, children, footer, width = 560 }) {
  useEffect(() => {
    if (!show) return undefined
    const onKey = (e) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [show, onClose])
  if (!show) return null
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} style={{ background: "#fff", borderRadius: 14, width, maxWidth: "94vw", maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 24px 64px rgba(0,0,0,0.2)" }}>
        <div style={{ padding: "16px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          <button type="button" onClick={onClose} style={s.btnIcon} aria-label="Close"><X size={18} /></button>
        </div>
        <div style={{ padding: 24, overflowY: "auto", flex: 1, minHeight: 0 }}>{children}</div>
        {footer && <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10, justifyContent: "flex-end", alignItems: "center", flexShrink: 0 }}>{footer}</div>}
      </div>
    </div>
  )
}

export function FormRow({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={s.label}>{label}</label>
      {children}
      {hint && <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 4, lineHeight: 1.4 }}>{hint}</div>}
    </div>
  )
}

export function Notice({ tone = "info", children, action }) {
  const tones = {
    info: { bg: "#EEF6FF", border: "#CCE3FF", color: "#1D5BB9" },
    warn: { bg: "#FBF7EE", border: "#FAE6B8", color: "#875F10" },
    error: { bg: C.redBg, border: "#FCA5A5", color: C.redText },
  }
  const tn = tones[tone] || tones.info
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 14px", borderRadius: 6, fontSize: "0.78rem", lineHeight: 1.45, background: tn.bg, border: `1px solid ${tn.border}`, color: tn.color, marginBottom: 16 }}>
      <div style={{ minWidth: 0 }}>{children}</div>
      {action}
    </div>
  )
}

export function Switch({ checked, onChange, disabled, label, title }) {
  return (
    <label title={title} style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: disabled ? "not-allowed" : "pointer", fontSize: "0.78rem", fontWeight: 600, color: C.mid, opacity: disabled ? 0.6 : 1, userSelect: "none" }}>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        disabled={disabled}
        onClick={(e) => { e.stopPropagation(); onChange(!checked) }}
        style={{ position: "relative", width: 34, height: 20, borderRadius: 20, border: "none", padding: 0, cursor: "inherit", background: checked ? C.green : "#D1D5DB", transition: "background 0.15s", flexShrink: 0 }}
      >
        <span style={{ position: "absolute", top: 2, left: checked ? 16 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,0.2)", transition: "left 0.15s" }} />
      </button>
      {label}
    </label>
  )
}

export function fmtDateTime(d) {
  if (!d) return "—"
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return "—"
  return dt.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

export function fmtDay(d) {
  if (!d) return "—"
  // A bare "YYYY-MM-DD" is a calendar date: read it in local time so it never
  // shifts a day in timezones behind UTC.
  const m = typeof d === "string" && d.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const dt = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(d)
  if (Number.isNaN(dt.getTime())) return String(d)
  return dt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
}

// Copy text to the clipboard, with a fallback for non-secure (http) origins.
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const ta = document.createElement("textarea")
    ta.value = text
    ta.setAttribute("readonly", "")
    ta.style.position = "fixed"
    ta.style.opacity = "0"
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand("copy")
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
