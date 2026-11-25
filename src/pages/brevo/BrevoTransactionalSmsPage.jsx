import { useEffect, useState, useCallback } from "react"
import { Send, X } from "lucide-react"
import { brevoTransactionalApi } from "../../lib/brevoApi"
import { formatDateTime } from "../../utils/dates"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#2563EB", color: "#fff", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box", minHeight: 80, resize: "vertical" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  tab: (active) => ({ padding: "6px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: active ? 600 : 500, color: active ? "#fff" : "#4B5563", background: active ? "#111" : "#F3F4F6", border: "none", cursor: "pointer" }),
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 6 },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 420, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

const STATUS_COLORS = { delivered: ["#DCFCE7", "#166534"], failed: ["#FEE2E2", "#991B1B"] }
function Badge({ status }) {
  const [bg, col] = STATUS_COLORS[status] || ["#F3F4F6", "#4B5563"]
  return <span style={{ background: bg, color: col, padding: "2px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize" }}>{status}</span>
}
const fmt = (d) => { if (!d) return "—"; return formatDateTime(d, "—") }

function Modal({ title, onClose, children }) {
  return (
    <div style={s.modalOverlay} onClick={onClose}>
      <div style={s.modalCard} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
function Toast({ toast }) {
  if (!toast) return null
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? "#FEE2E2" : "#DCFCE7", color: toast.type === "error" ? "#991B1B" : "#166534", padding: "10px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, zIndex: 200 }}>
      {toast.message}
    </div>
  )
}

const INNER_TABS = [
  { id: "realtime", label: "Real-time" },
  { id: "statistics", label: "Statistics" },
  { id: "logs", label: "Logs" },
]

export default function BrevoTransactionalSmsPage() {
  const [inner, setInner] = useState("realtime")
  const [toast, setToast] = useState(null)
  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  return (
    <div>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: "0 0 16px" }}>Transactional SMS</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {INNER_TABS.map(t => <button key={t.id} style={s.tab(inner === t.id)} onClick={() => setInner(t.id)}>{t.label}</button>)}
      </div>

      {inner === "realtime" && <SmsLogsPanel fetcher={brevoTransactionalApi.smsRealtime} title="Most recent sends" showToast={showToast} />}
      {inner === "statistics" && <SmsStatsPanel showToast={showToast} />}
      {inner === "logs" && <SmsLogsPanel fetcher={brevoTransactionalApi.smsLogs} title="All logs" showSend showToast={showToast} />}

      <Toast toast={toast} />
    </div>
  )
}

function SmsLogsPanel({ fetcher, title, showSend, showToast }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setLogs(await fetcher()) } catch (e) { showToast(e.message || "Failed to load", "error") } finally { setLoading(false) }
  }, [fetcher, showToast])

  useEffect(() => { load() }, [load])

  return (
    <div style={s.panel}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ fontFamily: "inherit", fontSize: "0.95rem", fontWeight: 600, margin: 0 }}>{title}</h2>
        {showSend && <button style={s.btn} onClick={() => setShowModal(true)}><Send size={13} /> Send SMS</button>}
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={s.th}>To</th><th style={s.th}>Message</th><th style={s.th}>Status</th><th style={s.th}>Sent</th></tr></thead>
        <tbody>
          {loading ? (
            <tr><td style={s.td} colSpan={4}>Loading…</td></tr>
          ) : logs.length === 0 ? (
            <tr><td style={s.td} colSpan={4}>No transactional SMS yet.</td></tr>
          ) : logs.map(l => (
            <tr key={l.id}>
              <td style={s.td}>{l.to_phone}</td>
              <td style={s.td}>{l.message}</td>
              <td style={s.td}><Badge status={l.status} /></td>
              <td style={s.td}>{fmt(l.sent_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {showModal && (
        <SendSmsModal onClose={() => setShowModal(false)} onSent={() => { setShowModal(false); showToast("SMS sent"); load() }} onError={m => showToast(m, "error")} />
      )}
    </div>
  )
}

function SendSmsModal({ onClose, onSent, onError }) {
  const [toPhone, setToPhone] = useState("")
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!toPhone.trim() || !message.trim()) return
    setSaving(true)
    try { await brevoTransactionalApi.sendSms({ to_phone: toPhone, message }); onSent() } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="Send Transactional SMS" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>To (phone number)</label>
        <input style={s.input} value={toPhone} onChange={e => setToPhone(e.target.value)} placeholder="+15551234567" autoFocus required />
        <label style={{ ...s.label, marginTop: 12 }}>Message</label>
        <textarea style={s.textarea} value={message} onChange={e => setMessage(e.target.value)} required />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Sending…" : "Send"}</button>
      </form>
    </Modal>
  )
}

function SmsStatsPanel({ showToast }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    brevoTransactionalApi.smsStatistics().then(setStats).catch(e => showToast(e.message || "Failed to load statistics", "error"))
  }, [])
  if (!stats) return <p style={{ fontFamily: "inherit", color: "#6B7280" }}>Loading…</p>
  const items = [
    { label: "Total Sent", value: stats.total_sent },
    { label: "Delivered", value: stats.delivered },
    { label: "Bounced / Failed", value: stats.bounced_or_failed },
    { label: "Last 24h", value: stats.last_24h },
  ]
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 16 }}>
      {items.map(it => (
        <div key={it.label} style={s.card}>
          <span style={{ fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#6B7280", textTransform: "uppercase" }}>{it.label}</span>
          <span style={{ fontFamily: "inherit", fontSize: "1.6rem", fontWeight: 700, color: "#111" }}>{it.value}</span>
        </div>
      ))}
    </div>
  )
}
