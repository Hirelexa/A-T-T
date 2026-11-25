import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X, Send } from "lucide-react"
import { brevoTransactionalApi } from "../../lib/brevoApi"
import { formatDateTime } from "../../utils/dates"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#2563EB", color: "#fff", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box", minHeight: 90, resize: "vertical" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  tab: (active) => ({ padding: "6px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: active ? 600 : 500, color: active ? "#fff" : "#4B5563", background: active ? "#111" : "#F3F4F6", border: "none", cursor: "pointer" }),
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 6 },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 460, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

const STATUS_COLORS = { delivered: ["#DCFCE7", "#166534"], failed: ["#FEE2E2", "#991B1B"], bounced: ["#FEE2E2", "#991B1B"] }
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
  { id: "templates", label: "Templates" },
]

export default function BrevoTransactionalEmailPage() {
  const [inner, setInner] = useState("realtime")
  const [toast, setToast] = useState(null)
  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  return (
    <div>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: "0 0 16px" }}>Transactional Email</h1>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {INNER_TABS.map(t => <button key={t.id} style={s.tab(inner === t.id)} onClick={() => setInner(t.id)}>{t.label}</button>)}
      </div>

      {inner === "realtime" && <EmailLogsPanel fetcher={brevoTransactionalApi.emailRealtime} title="Most recent sends" />}
      {inner === "statistics" && <EmailStatsPanel showToast={showToast} />}
      {inner === "logs" && <EmailLogsPanel fetcher={brevoTransactionalApi.emailLogs} title="All logs" showSend showToast={showToast} />}
      {inner === "templates" && <EmailTemplatesPanel showToast={showToast} />}

      <Toast toast={toast} />
    </div>
  )
}

function EmailLogsPanel({ fetcher, title, showSend, showToast }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setLogs(await fetcher()) } catch (e) { showToast?.(e.message || "Failed to load", "error") } finally { setLoading(false) }
  }, [fetcher])

  useEffect(() => { load() }, [load])

  return (
    <div style={s.panel}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ fontFamily: "inherit", fontSize: "0.95rem", fontWeight: 600, margin: 0 }}>{title}</h2>
        {showSend && <button style={s.btn} onClick={() => setShowModal(true)}><Send size={13} /> Send Email</button>}
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr><th style={s.th}>To</th><th style={s.th}>Subject</th><th style={s.th}>Status</th><th style={s.th}>Sent</th></tr></thead>
        <tbody>
          {loading ? (
            <tr><td style={s.td} colSpan={4}>Loading…</td></tr>
          ) : logs.length === 0 ? (
            <tr><td style={s.td} colSpan={4}>No transactional emails yet.</td></tr>
          ) : logs.map(l => (
            <tr key={l.id}>
              <td style={s.td}>{l.to_email}</td>
              <td style={s.td}>{l.subject}</td>
              <td style={s.td}><Badge status={l.status} /></td>
              <td style={s.td}>{fmt(l.sent_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {showModal && (
        <SendEmailModal onClose={() => setShowModal(false)} onSent={() => { setShowModal(false); showToast("Email sent"); load() }} onError={m => showToast(m, "error")} />
      )}
    </div>
  )
}

function SendEmailModal({ onClose, onSent, onError }) {
  const [toEmail, setToEmail] = useState("")
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!toEmail.trim() || !subject.trim() || !content.trim()) return
    setSaving(true)
    try { await brevoTransactionalApi.sendEmail({ to_email: toEmail, subject, content }); onSent() } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="Send Transactional Email" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>To</label>
        <input type="email" style={s.input} value={toEmail} onChange={e => setToEmail(e.target.value)} autoFocus required />
        <label style={{ ...s.label, marginTop: 12 }}>Subject</label>
        <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} required />
        <label style={{ ...s.label, marginTop: 12 }}>Content (HTML)</label>
        <textarea style={s.textarea} value={content} onChange={e => setContent(e.target.value)} required />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Sending…" : "Send"}</button>
      </form>
    </Modal>
  )
}

function EmailStatsPanel({ showToast }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    brevoTransactionalApi.emailStatistics().then(setStats).catch(e => showToast(e.message || "Failed to load statistics", "error"))
  }, [])
  if (!stats) return <p style={{ fontFamily: "inherit", color: "#6B7280" }}>Loading…</p>
  const items = [
    { label: "Total Sent", value: stats.total_sent },
    { label: "Delivered", value: stats.delivered },
    { label: "Bounced / Failed", value: stats.bounced_or_failed },
    { label: "Opened", value: stats.opened },
    { label: "Clicked", value: stats.clicked },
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

function EmailTemplatesPanel({ showToast }) {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { setTemplates(await brevoTransactionalApi.emailTemplates()) } catch (e) { showToast(e.message || "Failed to load templates", "error") } finally { setLoading(false) }
  }, [showToast])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", marginBottom: 12 }}>
        <button style={s.btn} onClick={() => setShowModal(true)}><Plus size={14} /> New Template</button>
      </div>
      {loading ? <p style={{ fontFamily: "inherit", color: "#6B7280" }}>Loading…</p> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
          {templates.length === 0 && <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#9CA3AF" }}>No transactional templates yet.</p>}
          {templates.map(t => (
            <div key={t.id} style={s.card}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h3 style={{ fontFamily: "inherit", fontSize: "0.92rem", fontWeight: 600, color: "#111", margin: 0 }}>{t.name}</h3>
                <button onClick={async () => { try { await brevoTransactionalApi.deleteEmailTemplate(t.id); showToast("Template deleted"); load() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
              </div>
              <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: 0 }}>{t.subject}</p>
            </div>
          ))}
        </div>
      )}
      {showModal && (
        <TransactionalTemplateModal onClose={() => setShowModal(false)} onCreated={() => { setShowModal(false); showToast("Template created"); load() }} onError={m => showToast(m, "error")} />
      )}
    </div>
  )
}

function TransactionalTemplateModal({ onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !subject.trim() || !content.trim()) return
    setSaving(true)
    try { await brevoTransactionalApi.createEmailTemplate({ name, subject, content }); onCreated() } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Transactional Template" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Template name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />
        <label style={{ ...s.label, marginTop: 12 }}>Subject</label>
        <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} required />
        <label style={{ ...s.label, marginTop: 12 }}>Content (HTML)</label>
        <textarea style={s.textarea} value={content} onChange={e => setContent(e.target.value)} required />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Template"}</button>
      </form>
    </Modal>
  )
}
