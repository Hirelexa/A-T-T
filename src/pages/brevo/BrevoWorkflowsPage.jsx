import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X, Power, Play } from "lucide-react"
import { brevoAutomationsApi, brevoContactsApi } from "../../lib/brevoApi"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 440, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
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

export default function BrevoWorkflowsPage() {
  const [workflows, setWorkflows] = useState([])
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [testingWorkflow, setTestingWorkflow] = useState(null)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [w, l] = await Promise.all([brevoAutomationsApi.list(), brevoContactsApi.listLists()])
      setWorkflows(w); setLists(l)
    } catch (e) {
      showToast(e.message || "Failed to load workflows", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const toggleStatus = async (wf) => {
    try {
      await brevoAutomationsApi.update(wf.id, { status: wf.status === "active" ? "inactive" : "active" })
      load()
    } catch (e) { showToast(e.message, "error") }
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Workflows</h1>
        <button style={s.btn} onClick={() => setShowModal(true)}><Plus size={14} /> New Workflow</button>
      </div>

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={s.th}>Name</th><th style={s.th}>Trigger</th><th style={s.th}>Steps</th><th style={s.th}>Status</th><th style={s.th}></th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={5}>Loading…</td></tr>
            ) : workflows.length === 0 ? (
              <tr><td style={s.td} colSpan={5}>No workflows yet.</td></tr>
            ) : workflows.map(wf => (
              <tr key={wf.id}>
                <td style={s.td}>{wf.name}</td>
                <td style={s.td}>
                  {wf.trigger_type === "contact_added_to_list" ? `Joins "${lists.find(l => l.id === wf.trigger_config?.list_id)?.name || "list"}"` : wf.trigger_type === "manual" ? "Manual" : wf.trigger_type}
                </td>
                <td style={s.td}>{wf.messages?.length || 0}</td>
                <td style={s.td}>
                  <span style={{ padding: "2px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, background: wf.status === "active" ? "#DCFCE7" : "#F3F4F6", color: wf.status === "active" ? "#166534" : "#6B7280" }}>{wf.status}</span>
                </td>
                <td style={s.td}>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    {wf.status === "active" && (
                      <button title="Run manual test" style={{ ...s.btnGhost, background: "#D1FAE5", color: "#065F46" }} onClick={() => setTestingWorkflow(wf)}>
                        <Play size={11} /> Test
                      </button>
                    )}
                    <button title={wf.status === "active" ? "Deactivate" : "Activate"} style={s.btnGhost} onClick={() => toggleStatus(wf)}><Power size={13} /></button>
                    <button onClick={async () => { try { await brevoAutomationsApi.remove(wf.id); showToast("Workflow deleted"); load() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <WorkflowModal lists={lists} onClose={() => setShowModal(false)} onCreated={() => { setShowModal(false); showToast("Workflow created"); load() }} onError={m => showToast(m, "error")} />
      )}
      {testingWorkflow && (
        <TestWorkflowModal
          workflow={testingWorkflow}
          onClose={() => setTestingWorkflow(null)}
          onTriggered={() => {
            setTestingWorkflow(null)
            showToast("Workflow manually triggered! Check Logs tab.")
          }}
          onError={m => showToast(m, "error")}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function WorkflowModal({ lists, onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [triggerType, setTriggerType] = useState("manual")
  const [listId, setListId] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const trigger_config = triggerType === "contact_added_to_list" && listId ? { list_id: listId } : {}
      await brevoAutomationsApi.create({ name, trigger_type: triggerType, trigger_config })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Workflow" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Workflow name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />

        <label style={{ ...s.label, marginTop: 12 }}>Trigger</label>
        <select style={s.input} value={triggerType} onChange={e => setTriggerType(e.target.value)}>
          <option value="manual">Manual (trigger from a contact)</option>
          <option value="contact_added_to_list">When a contact joins a list</option>
          <option value="contact_created">When a contact is created</option>
        </select>

        {triggerType === "contact_added_to_list" && (
          <>
            <label style={{ ...s.label, marginTop: 12 }}>List</label>
            <select style={s.input} value={listId} onChange={e => setListId(e.target.value)}>
              <option value="">Select a list…</option>
              {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </>
        )}

        <p style={{ fontFamily: "inherit", fontSize: "0.76rem", color: "#9CA3AF", marginTop: 10 }}>
          New workflows start inactive. Add messages, then activate it from the table.
        </p>

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 8, width: "100%", justifyContent: "center" }}>{saving ? "Creating…" : "Create Workflow"}</button>
      </form>
    </Modal>
  )
}

function TestWorkflowModal({ workflow, onClose, onTriggered, onError }) {
  const [contacts, setContacts] = useState([])
  const [selectedContactId, setSelectedContactId] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    brevoContactsApi.list({ skip: 0, limit: 100 })
      .then(res => {
        const items = res?.items || []
        setContacts(items)
        if (items.length > 0) {
          setSelectedContactId(items[0].id)
        }
      })
      .catch(e => onError(e.message || "Failed to load contacts"))
      .finally(() => setLoading(false))
  }, [onError])

  const submit = async (e) => {
    e.preventDefault()
    if (!selectedContactId) return
    setSaving(true)
    try {
      await brevoAutomationsApi.trigger(workflow.id, selectedContactId)
      onTriggered()
    } catch (e) {
      onError(e.message || "Failed to trigger workflow")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Test Workflow: ${workflow.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: "0 0 16px", lineHeight: "1.4" }}>
          Manually trigger this workflow's message steps for a specific contact profile. The system will send out the personalized sequence immediately.
        </p>

        <label style={s.label}>Choose Contact</label>
        {loading ? (
          <span style={{ fontSize: "0.8rem", color: "#6B7280" }}>Loading contacts...</span>
        ) : contacts.length === 0 ? (
          <span style={{ fontSize: "0.8rem", color: "#EF4444" }}>No contacts found. Create a contact first!</span>
        ) : (
          <select style={s.input} value={selectedContactId} onChange={e => setSelectedContactId(e.target.value)} required>
            {contacts.map(c => (
              <option key={c.id} value={c.id}>
                {[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"} ({c.email})
              </option>
            ))}
          </select>
        )}

        <button 
          type="submit" 
          disabled={saving || contacts.length === 0} 
          style={{ ...s.btn, marginTop: 20, width: "100%", justifyContent: "center", background: "#10B981" }}
        >
          {saving ? "Triggering..." : "Run Test Run"}
        </button>
      </form>
    </Modal>
  )
}
