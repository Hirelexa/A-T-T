import { useState, useEffect, useCallback, useRef } from "react"
import { brevoApi } from "../../lib/api"
import { s, Modal } from "./shared"

function TemplateGallery() {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [preview, setPreview] = useState(null)

  useEffect(() => {
    brevoApi.templates.list().then(setTemplates).finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ color: "#6B7280" }}>Loading…</div>

  return (
    <div>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 12 }}>Templates</h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 28 }}>
        {templates.map(t => (
          <div key={t.id} style={{ ...s.card, width: 220, cursor: "pointer" }} onClick={() => setPreview(t)}>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: 6 }}>{t.name}</div>
            <div style={{ fontSize: "0.75rem", color: "#6B7280" }}>{t.subject}</div>
          </div>
        ))}
      </div>

      {preview && (
        <Modal title={preview.name} onClose={() => setPreview(null)}>
          <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 10 }}>Subject: {preview.subject}</div>
          <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12 }}
               dangerouslySetInnerHTML={{ __html: preview.html_content }} />
        </Modal>
      )}
    </div>
  )
}

function ImageUploadWidget() {
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState([])
  const [error, setError] = useState(null)

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    setUploading(true)
    setError(null)
    try {
      const results = await brevoApi.uploads.upload(files)
      setUploaded(prev => [...prev, ...results])
    } catch (err) {
      setError(err.message || "Upload failed")
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  return (
    <div style={{ ...s.panel, marginBottom: 28 }}>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 12 }}>Upload images</h3>
      <p style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 12 }}>
        Select multiple images to attach to a campaign — copy the returned URLs into your campaign content.
      </p>
      <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFiles} disabled={uploading} />
      {uploading && <div style={{ fontSize: "0.8rem", color: "#6B7280", marginTop: 8 }}>Uploading…</div>}
      {error && <div style={{ fontSize: "0.8rem", color: "#B91C1C", marginTop: 8 }}>{error}</div>}
      {uploaded.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
          {uploaded.map((f, i) => (
            <div key={i} style={{ fontSize: "0.75rem" }}>
              <img src={`http://localhost:8000${f.url}`} alt={f.filename} style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 6, border: "1px solid #E5E7EB" }} />
              <div style={{ color: "#6B7280", marginTop: 4, wordBreak: "break-all" }}>{f.url}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const emptyForm = { name: "", list_id: "" }

function FormsList() {
  const [forms, setForms] = useState([])
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [formsData, listsData] = await Promise.all([brevoApi.forms.list(), brevoApi.lists.list()])
    setForms(formsData)
    setLists(listsData)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    try {
      await brevoApi.forms.create({
        name: form.name,
        list_id: form.list_id || undefined,
        fields: [{ name: "email", label: "Email", type: "email", required: true }],
      })
      setShowCreate(false)
      setForm(emptyForm)
      load()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ fontSize: "0.95rem", fontWeight: 700 }}>Sign-up forms</h3>
        <button style={s.btnPrimary} onClick={() => setShowCreate(true)}>Create form</button>
      </div>
      {loading ? (
        <div style={{ color: "#6B7280" }}>Loading…</div>
      ) : (
        <div style={s.panel}>
          <table style={s.table}>
            <thead><tr><th style={s.th}>Form</th><th style={s.th}>Target list</th><th style={s.th}>Submissions</th></tr></thead>
            <tbody>
              {forms.length === 0 ? (
                <tr><td style={s.td} colSpan={3}>No forms yet.</td></tr>
              ) : forms.map(f => (
                <tr key={f.id}>
                  <td style={s.td}>{f.name}</td>
                  <td style={s.td}>{lists.find(l => l.id === f.list_id)?.name || "—"}</td>
                  <td style={s.td}>{f.submissions_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <Modal title="Create a sign-up form" onClose={() => setShowCreate(false)}>
          <div style={s.formRow}>
            <label style={s.label}>Form name *</label>
            <input style={s.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Target list</label>
            <select style={s.input} value={form.list_id} onChange={e => setForm({ ...form, list_id: e.target.value })}>
              <option value="">No list</option>
              {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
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

export default function FormsTemplatesTab() {
  return (
    <div>
      <h2 style={s.sectionTitle}>Forms &amp; Templates</h2>
      <TemplateGallery />
      <ImageUploadWidget />
      <FormsList />
    </div>
  )
}
