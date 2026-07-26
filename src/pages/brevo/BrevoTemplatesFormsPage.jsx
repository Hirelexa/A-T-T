import { useEffect, useState, useCallback, useRef } from "react"
import { Plus, Trash2, X, Link, Image, Eye, Copy, Edit } from "lucide-react"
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
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [viewingTemplate, setViewingTemplate] = useState(null)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const t = await brevoTemplatesApi.list()
      setTemplates(t)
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
            <div key={t.id} style={{ ...s.card, justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <h3 style={{ fontFamily: "inherit", fontSize: "0.92rem", fontWeight: 600, color: "#111", margin: 0 }}>{t.name}</h3>
                  {t.is_predefined && (
                    <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#0EA5B7", background: "#E0F2FE", padding: "2px 8px", borderRadius: 10 }}>BUILT-IN</span>
                  )}
                </div>
                {t.description && <p style={{ fontFamily: "inherit", fontSize: "0.74rem", color: "#0EA5B7", margin: "0 0 6px 0", fontWeight: 500 }}>{t.description}</p>}
                <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: "0 0 6px 0" }}><strong>Subject:</strong> {t.subject}</p>
                <div style={{ fontFamily: "inherit", fontSize: "0.74rem", color: "#9CA3AF", maxHeight: 60, overflow: "hidden", border: "1px solid #F3F4F6", padding: 6, borderRadius: 6, background: "#FAFAFA" }} dangerouslySetInnerHTML={{ __html: t.content }} />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 10, alignSelf: "flex-end" }}>
                <button onClick={() => setViewingTemplate(t)} title="View Preview" style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Eye size={14} /></button>
                <button onClick={async () => { try { await brevoTemplatesApi.duplicate(t.id); showToast("Template duplicated"); load() } catch(e) { showToast(e.message, "error") } }} title="Duplicate Template" style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Copy size={14} /></button>
                {!t.is_predefined && (
                  <>
                    <button onClick={() => { setEditingTemplate(t); setShowTemplateModal(true) }} title="Edit Template" style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Edit size={14} /></button>
                    <button onClick={async () => { try { await brevoTemplatesApi.remove(t.id); showToast("Template deleted"); load() } catch (e) { showToast(e.message, "error") } }} title="Delete Template" style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showTemplateModal && (
        <TemplateModal editingTemplate={editingTemplate} onClose={() => { setShowTemplateModal(false); setEditingTemplate(null) }} onCreated={() => { setShowTemplateModal(false); setEditingTemplate(null); showToast(editingTemplate ? "Template updated" : "Template created"); load() }} onError={m => showToast(m, "error")} />
      )}
      {viewingTemplate && (
        <TemplateViewModal template={viewingTemplate} onClose={() => setViewingTemplate(null)} />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function TemplateModal({ editingTemplate, onClose, onCreated, onError }) {
  const [name, setName] = useState(editingTemplate?.name || "")
  const [description, setDescription] = useState(editingTemplate?.description || "")
  const [subject, setSubject] = useState(editingTemplate?.subject || "")
  const [editorHtml, setEditorHtml] = useState(editingTemplate?.content || "")
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const fileInputRef = useRef(null)
  const pdfInputRef = useRef(null)

  const handleBold = () => document.execCommand("bold", false)
  const handleItalic = () => document.execCommand("italic", false)
  
  const handleLink = () => {
    const url = prompt("Enter link URL (e.g. https://example.com):")
    if (url) {
      document.execCommand("createLink", false, url)
    }
  }

  const handleImage = () => {
    const url = prompt("Enter image URL:")
    if (url) {
      document.execCommand("insertImage", false, url)
    }
  }

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await brevoTemplatesApi.uploadFile(file)
      if (res.url) {
        document.execCommand("insertHTML", false, `<img src="${res.url}" style="max-width:100%; height:auto; margin: 10px 0;" alt="${file.name}" />`)
      }
    } catch (err) {
      onError(err.message || "Failed to upload image")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  const handleUploadPdf = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await brevoTemplatesApi.uploadFile(file)
      if (res.url) {
        document.execCommand("insertHTML", false, `<a href="${res.url}" target="_blank" style="color:#0EA5B7; font-weight:bold; text-decoration:underline; display: inline-flex; align-items: center; gap: 4px; margin: 6px 0;">📎 Download PDF: ${file.name}</a>`)
      }
    } catch (err) {
      onError(err.message || "Failed to upload PDF")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  const insertPlaceholder = (ph) => {
    document.execCommand("insertText", false, ph)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const finalSubject = subject.trim() || name
      const payload = {
        name,
        description,
        subject: finalSubject,
        content: editorHtml || "<p></p>"
      }
      if (editingTemplate) {
        await brevoTemplatesApi.update(editingTemplate.id, payload)
      } else {
        await brevoTemplatesApi.create(payload)
      }
      onCreated()
    } catch (err) { onError(err.message) } finally { setSaving(false) }
  }

  return (
    <div style={{ ...s.modalOverlay, zIndex: 110 }} onClick={onClose}>
      <div style={{ ...s.modalCard, width: 750, maxWidth: "95vw" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 600, margin: 0 }}>
            {editingTemplate ? "Edit Scratch Pad Template" : "Create Scratch Pad Template"}
          </h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={s.label}>Template name</label>
              <input style={s.input} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Welcome Email" autoFocus required />
            </div>
            <div>
              <label style={s.label}>Description</label>
              <input style={s.input} value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Sent automatically to Spanish subscribers" />
            </div>
          </div>

          <div>
            <label style={s.label}>Email Subject</label>
            <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Welcome to Artchitectours!" required />
          </div>

          <div>
            <label style={s.label}>Document Content (Scratch Pad) {uploading && <span style={{ color: "#0EA5B7", fontSize: "0.75rem", marginLeft: 8 }}>Uploading file…</span>}</label>
            
            {/* Formatting Toolbar */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, padding: "8px 12px", background: "#F3F4F6", border: "1px solid #D1D5DB", borderBottom: "none", borderTopLeftRadius: 8, borderTopRightRadius: 8 }}>
              <button type="button" onClick={handleBold} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "4px 8px", borderRadius: 4, cursor: "pointer", fontWeight: "bold", fontSize: "0.8rem", width: 30 }}>B</button>
              <button type="button" onClick={handleItalic} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "4px 8px", borderRadius: 4, cursor: "pointer", fontStyle: "italic", fontSize: "0.8rem", width: 30 }}>I</button>
              <button type="button" onClick={handleLink} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "4px 8px", borderRadius: 4, cursor: "pointer", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 3 }}><Link size={11} /> Link</button>
              <button type="button" onClick={handleImage} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "4px 8px", borderRadius: 4, cursor: "pointer", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 3 }}><Image size={11} /> Insert URL</button>
              
              <button type="button" onClick={() => fileInputRef.current?.click()} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "4px 8px", borderRadius: 4, cursor: "pointer", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 3 }}><Image size={11} /> Upload Image</button>
              <button type="button" onClick={() => pdfInputRef.current?.click()} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "4px 8px", borderRadius: 4, cursor: "pointer", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 3 }}>📎 Upload PDF</button>

              <input type="file" ref={fileInputRef} onChange={handleUploadImage} accept="image/*" style={{ display: "none" }} />
              <input type="file" ref={pdfInputRef} onChange={handleUploadPdf} accept="application/pdf" style={{ display: "none" }} />

              <div style={{ width: 1, height: 16, background: "#D1D5DB", margin: "0 4px" }}></div>
              
              <span style={{ fontSize: "0.72rem", color: "#6B7280", fontWeight: 600 }}>Insert tag:</span>
              <button type="button" onClick={() => insertPlaceholder("{{first_name}}")} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "3px 6px", borderRadius: 4, fontSize: "0.7rem", cursor: "pointer" }}>First Name</button>
              <button type="button" onClick={() => insertPlaceholder("{{last_name}}")} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "3px 6px", borderRadius: 4, fontSize: "0.7rem", cursor: "pointer" }}>Last Name</button>
              <button type="button" onClick={() => insertPlaceholder("{{email}}")} style={{ background: "#fff", border: "1px solid #D1D5DB", padding: "3px 6px", borderRadius: 4, fontSize: "0.7rem", cursor: "pointer" }}>Email</button>
            </div>

            {/* Word Document Sheet */}
            <div 
              contentEditable
              onInput={e => setEditorHtml(e.currentTarget.innerHTML)}
              dangerouslySetInnerHTML={{ __html: editingTemplate?.content || "" }}
              style={{ 
                minHeight: 250, 
                maxHeight: 400,
                overflowY: "auto",
                background: "#fff", 
                border: "1px solid #D1D5DB", 
                borderBottomLeftRadius: 8, 
                borderBottomRightRadius: 8,
                padding: "20px 24px",
                fontFamily: "Georgia, serif",
                fontSize: "0.95rem",
                lineHeight: "1.6",
                boxShadow: "inset 0 1px 3px rgba(0,0,0,0.05)",
                outline: "none"
              }}
              placeholder="Start drafting your document template here..."
            />
          </div>

          <button type="submit" disabled={saving || uploading} style={{ ...s.btn, width: "100%", justifyContent: "center", padding: "10px" }}>{saving ? "Saving…" : "Save Template"}</button>
        </form>
      </div>
    </div>
  )
}

function TemplateViewModal({ template, onClose }) {
  return (
    <div style={{ ...s.modalOverlay, zIndex: 110 }} onClick={onClose}>
      <div style={{ ...s.modalCard, width: 750, maxWidth: "95vw" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 600, margin: 0 }}>{template.name}</h3>
            {template.description && <p style={{ fontFamily: "inherit", fontSize: "0.8rem", color: "#6B7280", margin: "2px 0 0 0" }}>{template.description}</p>}
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>Email Subject:</span>
            <div style={{ fontSize: "0.88rem", padding: "6px 10px", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, marginTop: 4 }}>
              {template.subject}
            </div>
          </div>

          <div>
            <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>Document Preview:</span>
            <div 
              style={{ 
                minHeight: 250, 
                maxHeight: 400,
                overflowY: "auto",
                background: "#fff", 
                border: "1px solid #D1D5DB", 
                borderRadius: 8,
                padding: "20px 24px",
                fontFamily: "Georgia, serif",
                fontSize: "0.95rem",
                lineHeight: "1.6",
                boxShadow: "inset 0 1px 3px rgba(0,0,0,0.05)",
                marginTop: 4
              }}
              dangerouslySetInnerHTML={{ __html: template.content }}
            />
          </div>

          <button onClick={onClose} style={{ ...s.btn, width: "100%", justifyContent: "center", padding: "10px", background: "#6B7280" }}>Close Preview</button>
        </div>
      </div>
    </div>
  )
}

