import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X } from "lucide-react"
import { brevoAutomationsApi } from "../../lib/brevoApi"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box", minHeight: 90, resize: "vertical" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 460, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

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

export default function BrevoMessagesPage() {
  const [workflows, setWorkflows] = useState([])
  const [selectedId, setSelectedId] = useState("")
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showModal, setShowModal] = useState(false)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  useEffect(() => {
    brevoAutomationsApi.list()
      .then(w => { setWorkflows(w); if (w.length > 0) setSelectedId(w[0].id) })
      .catch(e => showToast(e.message || "Failed to load workflows", "error"))
      .finally(() => setLoading(false))
  }, [])

  const loadMessages = useCallback(async () => {
    if (!selectedId) { setMessages([]); return }
    try {
      const m = await brevoAutomationsApi.listMessages(selectedId)
      setMessages(m)
    } catch (e) {
      showToast(e.message || "Failed to load messages", "error")
    }
  }, [selectedId])

  useEffect(() => { loadMessages() }, [loadMessages])

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Messages</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <select style={{ ...s.input, width: 240 }} value={selectedId} onChange={e => setSelectedId(e.target.value)}>
            {workflows.length === 0 && <option value="">No workflows</option>}
            {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <button style={s.btn} disabled={!selectedId} onClick={() => setShowModal(true)}><Plus size={14} /> New Message</button>
        </div>
      </div>

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={s.th}>Step</th><th style={s.th}>Subject</th><th style={s.th}>Delay</th><th style={s.th}></th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={4}>Loading…</td></tr>
            ) : messages.length === 0 ? (
              <tr><td style={s.td} colSpan={4}>{selectedId ? "No messages in this workflow yet." : "Create a workflow first."}</td></tr>
            ) : messages.map(m => (
              <tr key={m.id}>
                <td style={s.td}>{m.step_order}</td>
                <td style={s.td}>{m.subject}</td>
                <td style={s.td}>{m.delay_minutes} min</td>
                <td style={s.td}>
                  <button onClick={async () => { try { await brevoAutomationsApi.deleteMessage(m.id); showToast("Message deleted"); loadMessages() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <MessageModal
          nextStep={messages.length}
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); showToast("Message added"); loadMessages() }}
          onError={m => showToast(m, "error")}
          workflowId={selectedId}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function MessageModal({ workflowId, nextStep, onClose, onCreated, onError }) {
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [stepOrder, setStepOrder] = useState(nextStep)
  const [delayMinutes, setDelayMinutes] = useState(0)
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!subject.trim() || !content.trim()) return
    setSaving(true)
    try {
      await brevoAutomationsApi.createMessage(workflowId, { subject, content, step_order: Number(stepOrder), delay_minutes: Number(delayMinutes) })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Message" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Subject</label>
        <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} autoFocus required />
        <label style={{ ...s.label, marginTop: 12 }}>Content (HTML)</label>
        <textarea style={s.textarea} value={content} onChange={e => setContent(e.target.value)} placeholder="<p>Hi {{first_name}}, ...</p>" required />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}>
          <div><label style={s.label}>Step order</label><input type="number" style={s.input} value={stepOrder} onChange={e => setStepOrder(e.target.value)} min={0} /></div>
          <div><label style={s.label}>Delay (minutes)</label><input type="number" style={s.input} value={delayMinutes} onChange={e => setDelayMinutes(e.target.value)} min={0} /></div>
        </div>
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Add Message"}</button>
      </form>
    </Modal>
  )
}
