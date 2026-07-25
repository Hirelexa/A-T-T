import { useEffect, useState, useCallback, useRef } from "react"
import { Plus, Send, Paperclip, X } from "lucide-react"
import { brevoCampaignsApi, brevoContactsApi, brevoTemplatesApi } from "../../lib/brevoApi"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  btnSend: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#DCFCE7", color: "#166534", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 460, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

const STATUS_COLORS = {
  draft: ["#F3F4F6", "#4B5563"],
  sending: ["#FEF9C3", "#78350F"],
  sent: ["#DCFCE7", "#166534"],
  failed: ["#FEE2E2", "#991B1B"],
}

function Badge({ status }) {
  const [bg, col] = STATUS_COLORS[status] || STATUS_COLORS.draft
  return <span style={{ background: bg, color: col, padding: "2px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize" }}>{status}</span>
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

export default function BrevoCampaignsPage() {
  const [campaigns, setCampaigns] = useState([])
  const [lists, setLists] = useState([])
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [sendingId, setSendingId] = useState(null)
  const fileInputRefs = useRef({})

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, l, t] = await Promise.all([brevoCampaignsApi.list(), brevoContactsApi.listLists(), brevoTemplatesApi.list()])
      setCampaigns(c); setLists(l); setTemplates(t)
    } catch (e) {
      showToast(e.message || "Failed to load campaigns", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const startCampaign = async (id) => {
    setSendingId(id)
    try {
      await brevoCampaignsApi.send(id)
      showToast("Campaign is sending…")
      load()
    } catch (e) {
      showToast(e.message || "Failed to send campaign", "error")
    } finally {
      setSendingId(null)
    }
  }

  const attachFiles = async (campaignId, fileList) => {
    if (!fileList || fileList.length === 0) return
    try {
      await brevoCampaignsApi.uploadAttachments(campaignId, Array.from(fileList))
      showToast("Attachments uploaded")
      load()
    } catch (e) {
      showToast(e.message || "Failed to upload attachments", "error")
    }
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Campaigns</h1>
        <button style={s.btn} onClick={() => setShowModal(true)}><Plus size={14} /> New Campaign</button>
      </div>

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={s.th}>Name</th>
              <th style={s.th}>List</th>
              <th style={s.th}>Status</th>
              <th style={s.th}>Sent</th>
              <th style={s.th}>Attachments</th>
              <th style={s.th}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={6}>Loading…</td></tr>
            ) : campaigns.length === 0 ? (
              <tr><td style={s.td} colSpan={6}>No campaigns yet.</td></tr>
            ) : campaigns.map(c => (
              <tr key={c.id}>
                <td style={s.td}>{c.name}</td>
                <td style={s.td}>{lists.find(l => l.id === c.list_id)?.name || "—"}</td>
                <td style={s.td}><Badge status={c.status} /></td>
                <td style={s.td}>{c.sent_count}</td>
                <td style={s.td}>{c.attachments?.length || 0}</td>
                <td style={s.td}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      type="file" multiple hidden
                      ref={el => { fileInputRefs.current[c.id] = el }}
                      onChange={e => attachFiles(c.id, e.target.files)}
                    />
                    <button title="Attach files" style={s.btnGhost} onClick={() => fileInputRefs.current[c.id]?.click()}><Paperclip size={13} /></button>
                    {c.status === "draft" && (
                      <button style={s.btnSend} disabled={sendingId === c.id} onClick={() => startCampaign(c.id)}>
                        <Send size={13} /> {sendingId === c.id ? "Starting…" : "Start"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <CampaignModal
          lists={lists} templates={templates}
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); showToast("Campaign created"); load() }}
          onError={m => showToast(m, "error")}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function CampaignModal({ lists, templates, onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [listId, setListId] = useState("")
  const [templateId, setTemplateId] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !listId) return
    setSaving(true)
    try {
      await brevoCampaignsApi.create({ name, list_id: listId, template_id: templateId || undefined })
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Campaign" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Campaign name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} autoFocus required />

        <label style={{ ...s.label, marginTop: 12 }}>List / Folder</label>
        <select style={s.input} value={listId} onChange={e => setListId(e.target.value)} required>
          <option value="">Select a list…</option>
          {lists.map(l => <option key={l.id} value={l.id}>{l.name} ({l.contact_count} contacts)</option>)}
        </select>

        <label style={{ ...s.label, marginTop: 12 }}>Template (optional)</label>
        <select style={s.input} value={templateId} onChange={e => setTemplateId(e.target.value)}>
          <option value="">Blank campaign</option>
          {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>
          {saving ? "Creating…" : "Create Campaign"}
        </button>
      </form>
    </Modal>
  )
}
