import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X } from "lucide-react"
import { brevoTemplatesApi, brevoFormsApi, brevoContactsApi } from "../../lib/brevoApi"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  h2: { fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, color: "#111", margin: "0 0 12px" },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box", minHeight: 90, resize: "vertical" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 8 },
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

export default function BrevoTemplatesFormsPage() {
  const [templates, setTemplates] = useState([])
  const [forms, setForms] = useState([])
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [showFormModal, setShowFormModal] = useState(false)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [t, f, l] = await Promise.all([brevoTemplatesApi.list(), brevoFormsApi.list(), brevoContactsApi.listLists()])
      setTemplates(t); setForms(f); setLists(l)
    } catch (e) {
      showToast(e.message || "Failed to load", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ ...s.h2, margin: 0, fontSize: "1.2rem" }}>Templates</h2>
        <button style={s.btn} onClick={() => setShowTemplateModal(true)}><Plus size={14} /> New Template</button>
      </div>
      {loading ? <p style={{ fontFamily: "inherit", color: "#6B7280" }}>Loading…</p> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16, marginBottom: 28 }}>
          {templates.map(t => (
            <div key={t.id} style={s.card}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h3 style={{ fontFamily: "inherit", fontSize: "0.92rem", fontWeight: 600, color: "#111", margin: 0 }}>{t.name}</h3>
                {t.is_predefined ? (
                  <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#0EA5B7", background: "#E0F2FE", padding: "2px 8px", borderRadius: 10 }}>BUILT-IN</span>
                ) : (
                  <button onClick={async () => { try { await brevoTemplatesApi.remove(t.id); showToast("Template deleted"); load() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                )}
              </div>
              <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: 0 }}>{t.subject}</p>
              <div style={{ fontFamily: "inherit", fontSize: "0.74rem", color: "#9CA3AF", maxHeight: 60, overflow: "hidden" }} dangerouslySetInnerHTML={{ __html: t.content }} />
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ ...s.h2, margin: 0, fontSize: "1.2rem" }}>Forms</h2>
        <button style={s.btn} onClick={() => setShowFormModal(true)}><Plus size={14} /> New Form</button>
      </div>
      <div style={s.panel}>
        {forms.length === 0 ? <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#9CA3AF", margin: 0 }}>No forms yet.</p> : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
            {forms.map(f => (
              <li key={f.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "inherit", fontSize: "0.85rem", color: "#374151", paddingBottom: 10, borderBottom: "1px solid #F3F4F6" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{f.name}</div>
                  <div style={{ fontSize: "0.76rem", color: "#9CA3AF" }}>{f.fields.length} field(s) · List: {lists.find(l => l.id === f.list_id)?.name || "—"}</div>
                </div>
                <button onClick={async () => { try { await brevoFormsApi.remove(f.id); showToast("Form deleted"); load() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showTemplateModal && (
        <TemplateModal onClose={() => setShowTemplateModal(false)} onCreated={() => { setShowTemplateModal(false); showToast("Template created"); load() }} onError={m => showToast(m, "error")} />
      )}
      {showFormModal && (
        <FormModal lists={lists} onClose={() => setShowFormModal(false)} onCreated={() => { setShowFormModal(false); showToast("Form created"); load() }} onError={m => showToast(m, "error")} />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function TemplateModal({ onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !subject.trim() || !content.trim()) return
    setSaving(true)
    try { await brevoTemplatesApi.create({ name, subject, content }); onCreated() } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Template" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Template name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />
        <label style={{ ...s.label, marginTop: 12 }}>Subject</label>
        <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} required />
        <label style={{ ...s.label, marginTop: 12 }}>Content (HTML)</label>
        <textarea style={s.textarea} value={content} onChange={e => setContent(e.target.value)} placeholder="<p>Hi {{first_name}}, ...</p>" required />
        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Template"}</button>
      </form>
    </Modal>
  )
}

function FormModal({ lists, onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [listId, setListId] = useState("")
  const [fields, setFields] = useState([{ name: "email", type: "email", required: true }])
  const [saving, setSaving] = useState(false)

  const updateField = (idx, patch) => setFields(prev => prev.map((f, i) => i === idx ? { ...f, ...patch } : f))
  const addField = () => setFields(prev => [...prev, { name: "", type: "text", required: false }])
  const removeField = (idx) => setFields(prev => prev.filter((_, i) => i !== idx))

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      await brevoFormsApi.create({ name, list_id: listId || undefined, fields: fields.filter(f => f.name.trim()) })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Form" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Form name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />

        <label style={{ ...s.label, marginTop: 12 }}>Add signups to list</label>
        <select style={s.input} value={listId} onChange={e => setListId(e.target.value)}>
          <option value="">No list</option>
          {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>

        <label style={{ ...s.label, marginTop: 12 }}>Fields</label>
        {fields.map((f, idx) => (
          <div key={idx} style={{ display: "flex", gap: 6, marginBottom: 6, alignItems: "center" }}>
            <input style={s.input} placeholder="Field name" value={f.name} onChange={e => updateField(idx, { name: e.target.value })} />
            <select style={{ ...s.input, maxWidth: 110 }} value={f.type} onChange={e => updateField(idx, { type: e.target.value })}>
              <option value="text">Text</option>
              <option value="email">Email</option>
              <option value="phone">Phone</option>
            </select>
            <label style={{ display: "flex", alignItems: "center", gap: 4, fontFamily: "inherit", fontSize: "0.76rem", color: "#4B5563", whiteSpace: "nowrap" }}>
              <input type="checkbox" checked={f.required} onChange={e => updateField(idx, { required: e.target.checked })} /> req
            </label>
            <button type="button" onClick={() => removeField(idx)} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><X size={16} /></button>
          </div>
        ))}
        <button type="button" onClick={addField} style={{ ...s.btnGhost, marginBottom: 12 }}><Plus size={12} /> Add Field</button>

        <button type="submit" disabled={saving} style={{ ...s.btn, width: "100%", justifyContent: "center" }}>{saving ? "Saving…" : "Create Form"}</button>
      </form>
    </Modal>
  )
}
