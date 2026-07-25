import { useState, useEffect, useCallback } from "react"
import { brevoApi } from "../../lib/api"
import { s, Modal, fmtDate } from "./shared"

const emptyAutomation = { name: "", trigger: "contact_created", list_id: "", channel: "email", content: "" }

function WorkflowsTab({ lists }) {
  const [automations, setAutomations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(emptyAutomation)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setAutomations(await brevoApi.automations.list())
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async () => {
    if (!form.name.trim()) {
      setSaveError("Workflow name is required.")
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      await brevoApi.automations.create({
        name: form.name,
        trigger: form.trigger,
        list_id: form.trigger === "list_joined" ? (form.list_id || undefined) : undefined,
        status: "active",
        messages: [{ channel: form.channel, content: form.content, order_index: 0 }],
      })
      setShowCreate(false)
      setForm(emptyAutomation)
      load()
    } catch (e) {
      setSaveError(e.message || "Failed to create workflow")
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (automation) => {
    const next = automation.status === "active" ? "paused" : "active"
    await brevoApi.automations.update(automation.id, { status: next })
    load()
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Workflows</h3>
        <button style={s.btnPrimary} onClick={() => setShowCreate(true)}>Create workflow</button>
      </div>
      {loading ? (
        <div style={{ color: "#6B7280" }}>Loading…</div>
      ) : (
        <div style={s.panel}>
          <table style={s.table}>
            <thead>
              <tr><th style={s.th}>Name</th><th style={s.th}>Trigger</th><th style={s.th}>Status</th><th style={s.th}>Created</th><th style={s.th}></th></tr>
            </thead>
            <tbody>
              {automations.length === 0 ? (
                <tr><td style={s.td} colSpan={5}>No workflows yet.</td></tr>
              ) : automations.map(a => (
                <tr key={a.id}>
                  <td style={s.td}>{a.name}</td>
                  <td style={{ ...s.td, textTransform: "capitalize" }}>{a.trigger.replace("_", " ")}</td>
                  <td style={{ ...s.td, textTransform: "capitalize" }}>{a.status}</td>
                  <td style={s.td}>{fmtDate(a.created_at)}</td>
                  <td style={s.td}>
                    <button style={s.btnSecondary} onClick={() => toggleStatus(a)}>
                      {a.status === "active" ? "Pause" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <Modal title="Create a workflow" onClose={() => setShowCreate(false)}>
          {saveError && <div style={{ color: "#B91C1C", fontSize: "0.82rem", marginBottom: 10 }}>{saveError}</div>}
          <div style={s.formRow}>
            <label style={s.label}>Workflow name *</label>
            <input style={s.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Trigger</label>
            <select style={s.input} value={form.trigger} onChange={e => setForm({ ...form, trigger: e.target.value })}>
              <option value="contact_created">A contact is created</option>
              <option value="list_joined">A contact joins a list</option>
            </select>
          </div>
          {form.trigger === "list_joined" && (
            <div style={s.formRow}>
              <label style={s.label}>List</label>
              <select style={s.input} value={form.list_id} onChange={e => setForm({ ...form, list_id: e.target.value })}>
                <option value="">Select a list…</option>
                {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          )}
          <div style={s.formRow}>
            <label style={s.label}>Message channel</label>
            <select style={s.input} value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })}>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
            </select>
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Message content</label>
            <textarea style={{ ...s.input, minHeight: 80 }} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Use {{FIRSTNAME}} to personalize." />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button style={s.btnSecondary} onClick={() => setShowCreate(false)}>Cancel</button>
            <button style={s.btnPrimary} onClick={handleCreate} disabled={saving}>{saving ? "Saving…" : "Create"}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function MessagesTab() {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    brevoApi.automations.allMessages().then(setMessages).finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ color: "#6B7280" }}>Loading…</div>

  return (
    <div style={s.panel}>
      <table style={s.table}>
        <thead><tr><th style={s.th}>Order</th><th style={s.th}>Channel</th><th style={s.th}>Subject</th><th style={s.th}>Content</th></tr></thead>
        <tbody>
          {messages.length === 0 ? (
            <tr><td style={s.td} colSpan={4}>No messages yet.</td></tr>
          ) : messages.map(m => (
            <tr key={m.id}>
              <td style={s.td}>{m.order_index}</td>
              <td style={{ ...s.td, textTransform: "capitalize" }}>{m.channel}</td>
              <td style={s.td}>{m.subject || "—"}</td>
              <td style={{ ...s.td, maxWidth: 320, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.content}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LogsTab({ automations }) {
  const [automationId, setAutomationId] = useState("")
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (id) => {
    if (!id) { setLogs([]); return }
    setLoading(true)
    try { setLogs(await brevoApi.automations.logs(id)) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (automations.length > 0 && !automationId) {
      setAutomationId(automations[0].id)
      load(automations[0].id)
    }
  }, [automations])

  return (
    <div>
      <div style={{ marginBottom: 14, maxWidth: 320 }}>
        <select style={s.input} value={automationId} onChange={e => { setAutomationId(e.target.value); load(e.target.value) }}>
          <option value="">Select a workflow…</option>
          {automations.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div style={{ color: "#6B7280" }}>Loading…</div>
      ) : (
        <div style={s.panel}>
          <table style={s.table}>
            <thead><tr><th style={s.th}>Contact</th><th style={s.th}>Status</th><th style={s.th}>Executed</th></tr></thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td style={s.td} colSpan={3}>No log entries yet.</td></tr>
              ) : logs.map(l => (
                <tr key={l.id}>
                  <td style={s.td}>{l.contact_id}</td>
                  <td style={{ ...s.td, textTransform: "capitalize" }}>{l.status}</td>
                  <td style={s.td}>{fmtDate(l.executed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const AUTOMATION_SUBTABS = [
  { id: "workflows", label: "Workflows" },
  { id: "messages", label: "Messages" },
  { id: "logs", label: "Logs" },
]

export default function AutomationsTab({ subsection, navigate }) {
  const active = subsection || "workflows"
  const [lists, setLists] = useState([])
  const [automations, setAutomations] = useState([])

  useEffect(() => {
    brevoApi.lists.list().then(setLists)
    brevoApi.automations.list().then(setAutomations)
  }, [active])

  return (
    <div>
      <h2 style={s.sectionTitle}>Automations</h2>
      <div style={s.subTabs}>
        {AUTOMATION_SUBTABS.map(t => (
          <button key={t.id} style={s.subTabBtn(active === t.id)} onClick={() => navigate(`/brevo/automations/${t.id}`)}>
            {t.label}
          </button>
        ))}
      </div>
      {active === "workflows" && <WorkflowsTab lists={lists} />}
      {active === "messages" && <MessagesTab />}
      {active === "logs" && <LogsTab automations={automations} />}
    </div>
  )
}
