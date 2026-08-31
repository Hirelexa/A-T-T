import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X, Activity, CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react"
import { brevoAutomationsApi } from "../../lib/brevoApi"

const STEP_TYPES = [
  { value: "send_email", label: "Send email" },
  { value: "wait", label: "Time delay" },
  { value: "wait_until_event", label: "Wait until event" },
  { value: "condition", label: "Condition split" },
  { value: "percentage_split", label: "Percentage split" },
  { value: "add_to_list", label: "Add to list" },
  { value: "remove_from_list", label: "Remove from list" },
  { value: "add_tag", label: "Add tag" },
  { value: "remove_tag", label: "Remove tag" },
  { value: "change_status", label: "Change status" },
  { value: "create_crm_task", label: "Create CRM task" },
  { value: "create_deal", label: "Create deal" },
  { value: "update_deal", label: "Update deal" },
  { value: "update_contact", label: "Update contact" },
  { value: "start_automation", label: "Start automation" },
  { value: "end_automation", label: "End automation" },
]

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box", minHeight: 90, resize: "vertical" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 480, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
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
  const [stats, setStats] = useState({})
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

  const loadMessagesAndStats = useCallback(async () => {
    if (!selectedId) { setMessages([]); setStats({}); return }
    try {
      const [mList, sData] = await Promise.all([
        brevoAutomationsApi.listMessages(selectedId),
        brevoAutomationsApi.stepStats(selectedId).catch(() => ({})),
      ])
      setMessages(mList)
      setStats(sData || {})
    } catch (e) {
      showToast(e.message || "Failed to load messages", "error")
    }
  }, [selectedId])

  useEffect(() => { loadMessagesAndStats() }, [loadMessagesAndStats])

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Automation Steps & Execution State</h1>
          <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#6B7280", margin: "4px 0 0" }}>
            Real-time step performance aggregated directly from execution logs
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select style={{ ...s.input, width: 260 }} value={selectedId} onChange={e => setSelectedId(e.target.value)}>
            {workflows.length === 0 && <option value="">No workflows</option>}
            {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <button style={s.btn} disabled={!selectedId} onClick={() => setShowModal(true)}><Plus size={14} /> New Step</button>
        </div>
      </div>

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={s.th}>Step #</th>
              <th style={s.th}>Type</th>
              <th style={s.th}>Subject / Config</th>
              <th style={s.th}>Delay</th>
              <th style={s.th}>Real Execution State</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={6}>Loading steps…</td></tr>
            ) : messages.length === 0 ? (
              <tr><td style={s.td} colSpan={6}>{selectedId ? "No steps configured in this workflow yet." : "Create a workflow first."}</td></tr>
            ) : messages.map(m => {
              const stepType = m.step_type || "send_email"
              const typeLabel = STEP_TYPES.find(t => t.value === stepType)?.label || stepType
              const stepStat = stats[m.id] || { sent: 0, failed: 0, skipped: 0 }

              return (
                <tr key={m.id}>
                  <td style={s.td}>
                    <span style={{ fontWeight: 700, color: "#4B5563" }}>Step {m.step_order + 1}</span>
                  </td>
                  <td style={s.td}>
                    <span style={{
                      padding: "3px 8px", borderRadius: 6, fontSize: "0.75rem", fontWeight: 600,
                      background: stepType.includes("wait") || stepType === "condition" ? "#EFF6FF" : "#ECFDF5",
                      color: stepType.includes("wait") || stepType === "condition" ? "#2563EB" : "#059669"
                    }}>
                      {typeLabel}
                    </span>
                  </td>
                  <td style={s.td}>
                    {stepType === "send_email" ? (
                      <span style={{ fontWeight: 600 }}>{m.subject || "No Subject"}</span>
                    ) : (
                      <span style={{ fontSize: "0.78rem", color: "#4B5563", fontFamily: "monospace" }}>
                        {JSON.stringify(m.config || {})}
                      </span>
                    )}
                  </td>
                  <td style={s.td}>
                    {stepType === "wait" ? `${m.config?.minutes ?? m.delay_minutes} min` : "—"}
                  </td>
                  <td style={s.td}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#166534", fontSize: "0.78rem", fontWeight: 600 }}>
                        <CheckCircle2 size={13} /> {stepStat.sent} executed
                      </span>
                      {stepStat.failed > 0 && (
                        <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#991B1B", fontSize: "0.78rem", fontWeight: 600 }}>
                          <AlertTriangle size={13} /> {stepStat.failed} failed
                        </span>
                      )}
                      {stepStat.skipped > 0 && (
                        <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#6B7280", fontSize: "0.78rem" }}>
                          <HelpCircle size={13} /> {stepStat.skipped} skipped
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={s.td}>
                    <button
                      onClick={async () => {
                        if (confirm("Delete this step?")) {
                          try {
                            await brevoAutomationsApi.deleteMessage(m.id)
                            showToast("Step deleted")
                            loadMessagesAndStats()
                          } catch (e) { showToast(e.message, "error") }
                        }
                      }}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <NewStepModal
          workflowId={selectedId}
          nextOrder={messages.length}
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); showToast("Step added"); loadMessagesAndStats() }}
          onError={m => showToast(m, "error")}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function NewStepModal({ workflowId, nextOrder, onClose, onCreated, onError }) {
  const [stepType, setStepType] = useState("send_email")
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [waitMinutes, setWaitMinutes] = useState(60)
  const [configText, setConfigText] = useState("{}")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      let config = {}
      if (stepType === "wait") {
        config = { minutes: Number(waitMinutes) }
      } else if (stepType !== "send_email") {
        try { config = JSON.parse(configText || "{}") } catch { onError("Config must be valid JSON"); setSaving(false); return }
      }

      await brevoAutomationsApi.createMessage(workflowId, {
        step_type: stepType,
        subject: stepType === "send_email" ? subject : (subject || null),
        content: stepType === "send_email" ? content : null,
        step_order: Number(nextOrder),
        delay_minutes: stepType === "wait" ? Number(waitMinutes) : 0,
        config,
      })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="Add Workflow Step" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Step Type</label>
        <select style={s.input} value={stepType} onChange={e => setStepType(e.target.value)}>
          {STEP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>

        {stepType === "send_email" ? (
          <>
            <label style={{ ...s.label, marginTop: 12 }}>Email Subject</label>
            <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} autoFocus required />
            <label style={{ ...s.label, marginTop: 12 }}>Content (HTML)</label>
            <textarea style={s.textarea} value={content} onChange={e => setContent(e.target.value)} placeholder="<p>Hi {{first_name}}, ...</p>" required />
          </>
        ) : stepType === "wait" ? (
          <>
            <label style={{ ...s.label, marginTop: 12 }}>Wait for (minutes)</label>
            <input type="number" style={s.input} value={waitMinutes} onChange={e => setWaitMinutes(e.target.value)} min={1} />
          </>
        ) : (
          <>
            <label style={{ ...s.label, marginTop: 12 }}>Subject / Label</label>
            <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Step label" />
            <label style={{ ...s.label, marginTop: 12 }}>Config (JSON)</label>
            <textarea style={{ ...s.textarea, fontFamily: "monospace" }} value={configText} onChange={e => setConfigText(e.target.value)} placeholder="{}" />
          </>
        )}

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>
          {saving ? "Saving..." : "Add Step"}
        </button>
      </form>
    </Modal>
  )
}
