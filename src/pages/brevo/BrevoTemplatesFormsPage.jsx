import { useEffect, useState, useCallback, useRef } from "react"
import { 
  Plus, 
  Trash2, 
  X, 
  Link, 
  Image as ImageIcon, 
  Eye, 
  Copy, 
  Edit, 
  FileText, 
  Bold, 
  Italic, 
  FileUp, 
  Paperclip,
  CheckCircle,
  XCircle,
  Inbox
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoTemplatesApi } from "../../lib/brevoApi"
import BrevoTemplateEditor from "./BrevoTemplateEditor"

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-305 scale-100" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 text-sm text-gray-600">
          {children}
        </div>
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  const isError = toast.type === "error"
  return (
    <div className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold z-50 animate-slide-up ${
      isError 
        ? "bg-red-50 text-red-800 border-red-100" 
        : "bg-green-50 text-green-800 border-green-100"
    }`}>
      {isError ? <XCircle size={18} className="text-red-500" /> : <CheckCircle size={18} className="text-green-500" />}
      {toast.message}
    </div>
  )
}

export default function BrevoTemplatesFormsPage() {
  const { t } = useLanguage()
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showFullEditor, setShowFullEditor] = useState(false)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [viewingTemplate, setViewingTemplate] = useState(null)

  const showToast = (message, type = "success") => { 
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) 
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const t = await brevoTemplatesApi.list()
      setTemplates(t)
    } catch (e) {
      showToast(e.message || "Failed to load templates", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleDuplicate = async (id) => {
    try {
      await brevoTemplatesApi.duplicate(id)
      showToast("Template duplicated successfully")
      load()
    } catch (e) {
      showToast(e.message || "Failed to duplicate template", "error")
    }
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete template "${name}"?`)) return
    try {
      await brevoTemplatesApi.remove(id)
      showToast("Template deleted successfully")
      load()
    } catch (e) {
      showToast(e.message || "Failed to delete template", "error")
    }
  }

  if (showFullEditor) {
    return (
      <BrevoTemplateEditor
        template={editingTemplate}
        onBack={() => {
          setShowFullEditor(false)
          setEditingTemplate(null)
        }}
        onSaved={() => {
          setShowFullEditor(false)
          setEditingTemplate(null)
          showToast("Template saved successfully")
          load()
        }}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("nav.templates", "Templates")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("templates.subtitle", "Create global email layout templates sent to multiple members across lists.")}
          </p>
        </div>
        <button 
          onClick={() => { setEditingTemplate(null); setShowFullEditor(true); }}
          className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-all hover:shadow-md cursor-pointer self-start sm:self-auto"
        >
          <Plus size={16} /> 
          <span>{t("actions.new_template", "New Template")}</span>
        </button>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-gray-400">
          <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2"></div>
          <span>{t("templates.loading_templates", "Loading email templates...")}</span>
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200/80 p-12 text-center text-gray-400 shadow-sm max-w-xl mx-auto">
          <Inbox size={32} className="mx-auto text-gray-300 mb-2.5" />
          <h3 className="font-semibold text-gray-950">{t("templates.no_templates", "No templates yet")}</h3>
          <p className="text-xs text-gray-500 mt-1">{t("templates.no_templates_desc", "Click \"New Template\" above to start drafting your first one.")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map(tpl => (
            <div key={tpl.id} className="bg-white border border-gray-200/80 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-gray-300 transition-all flex flex-col justify-between min-h-[220px]">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h3 className="font-bold text-gray-950 text-base truncate flex-1">{tpl.name}</h3>
                  {tpl.is_predefined && (
                    <span className="bg-sky-50 border border-sky-100 text-sky-700 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                      {t("templates.built_in", "Built-in")}
                    </span>
                  )}
                </div>
                {tpl.description && (
                  <p className="text-xs font-semibold text-[#2563EB] mb-2 leading-relaxed truncate">{tpl.description}</p>
                )}
                <p className="text-xs text-gray-500 mb-3 truncate leading-relaxed">
                  <strong className="text-gray-700 font-bold">{t("campaigns.subject_line", "Subject:")}</strong> {tpl.subject}
                </p>
                {/* HTML content preview block */}
                <div
                  className="text-[11px] text-gray-400 h-16 overflow-hidden border border-gray-100 p-2.5 rounded-lg bg-gray-55/70 leading-relaxed pointer-events-none select-none"
                  dangerouslySetInnerHTML={{ __html: tpl.content }}
                />
              </div>

              {/* Actions Footer */}
              <div className="flex justify-end gap-1.5 mt-4 pt-3 border-t border-gray-55">
                <button
                  onClick={() => setViewingTemplate(tpl)}
                  className="p-1.5 rounded text-gray-400 hover:text-[#2563EB] hover:bg-teal-50 transition-colors cursor-pointer"
                  title="View Preview"
                >
                  <Eye size={15} />
                </button>
                <button
                  onClick={() => handleDuplicate(tpl.id)}
                  className="p-1.5 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                  title="Duplicate Template"
                >
                  <Copy size={15} />
                </button>
                {!tpl.is_predefined && (
                  <>
                    <button
                      onClick={() => { setEditingTemplate(tpl); setShowFullEditor(true); }}
                      className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                      title="Edit Template"
                    >
                      <Edit size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(tpl.id, tpl.name)}
                      className="p-1.5 rounded text-gray-400 hover:text-red-650 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete Template"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Creation/Edition Modal */}
      {showTemplateModal && (
        <TemplateModal 
          editingTemplate={editingTemplate} 
          onClose={() => { setShowTemplateModal(false); setEditingTemplate(null); }} 
          onCreated={() => { 
            setShowTemplateModal(false); 
            setEditingTemplate(null); 
            showToast(editingTemplate ? "Template updated successfully" : "Template created successfully"); 
            load(); 
          }} 
          onError={m => showToast(m, "error")} 
        />
      )}
      
      {/* View Preview Modal */}
      {viewingTemplate && (
        <TemplateViewModal template={viewingTemplate} onClose={() => setViewingTemplate(null)} />
      )}
      
      <Toast toast={toast} />
    </div>
  )
}

function TemplateModal({ editingTemplate, onClose, onCreated, onError }) {
  const { t } = useLanguage()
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
        document.execCommand("insertHTML", false, `<img src="${res.url}" style="max-width:100%; height:auto; margin: 10px 0; border-radius: 8px;" alt="${file.name}" />`)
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
        document.execCommand("insertHTML", false, `<a href="${res.url}" target="_blank" style="color:#2563EB; font-weight:bold; text-decoration:underline; display: inline-flex; align-items: center; gap: 4px; margin: 6px 0;">📎 Download PDF: ${file.name}</a>`)
      }
    } catch (err) {
      onError(err.message || "Failed to upload PDF")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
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
    } catch (err) { 
      onError(err.message) 
    } finally { 
      setSaving(false) 
    }
  }

  return (
    <Modal title={editingTemplate ? t("actions.edit_template", "Edit Template") : t("actions.create_template", "Create Template")} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {/* Name and Description */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("templates.name_label", "Template name *")}</label>
            <input 
              type="text"
              placeholder="e.g. Autumn Tour Newsletter"
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-800 font-semibold"
              autoFocus 
              required 
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.description", "Description")}</label>
            <input 
              type="text"
              placeholder="List segment category targeted"
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-855"
            />
          </div>
        </div>

        {/* Email Subject */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("campaigns.email_subject", "Email Subject *")}</label>
          <input 
            type="text"
            placeholder="e.g. New architectural tours departing this October!"
            value={subject} 
            onChange={e => setSubject(e.target.value)} 
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-800 font-semibold"
            required 
          />
        </div>

        {/* Editor Body */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2 flex items-center justify-between">
            <span>{t("templates.content_label", "Template Content (Global Document Sheet)")}</span>
            {uploading && (
              <span className="text-teal-600 text-[10px] lowercase animate-pulse">{t("templates.uploading_attachment", "Uploading file attachment...")}</span>
            )}
          </label>
          
          {/* Formatting Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-gray-50 border border-gray-250 border-b-0 rounded-t-xl">
            <button 
              type="button" 
              onClick={handleBold} 
              className="p-1.5 border border-gray-200 rounded bg-white font-bold hover:bg-gray-100 transition-colors cursor-pointer"
              title={t("toolbar.bold", "Bold")}
            >
              <Bold size={13} />
            </button>
            <button 
              type="button" 
              onClick={handleItalic} 
              className="p-1.5 border border-gray-200 rounded bg-white italic hover:bg-gray-100 transition-colors cursor-pointer"
              title={t("toolbar.italic", "Italic")}
            >
              <Italic size={13} />
            </button>
            
            <div className="w-[1px] h-5 bg-gray-200 mx-1"></div>
            
            <button 
              type="button" 
              onClick={handleLink} 
              className="inline-flex items-center gap-1 py-1 px-2 border border-gray-200 rounded bg-white text-xs font-semibold hover:bg-gray-100 transition-colors cursor-pointer"
              title={t("toolbar.link", "Link")}
            >
              <Link size={12} />
              <span>{t("toolbar.link", "Link")}</span>
            </button>
            <button 
              type="button" 
              onClick={handleImage} 
              className="inline-flex items-center gap-1 py-1 px-2 border border-gray-200 rounded bg-white text-xs font-semibold hover:bg-gray-100 transition-colors cursor-pointer"
              title={t("toolbar.image_url", "Image URL")}
            >
              <ImageIcon size={12} />
              <span>{t("toolbar.image_url", "Image URL")}</span>
            </button>
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()} 
              className="inline-flex items-center gap-1 py-1 px-2 border border-gray-200 rounded bg-white text-xs font-semibold hover:bg-gray-100 transition-colors cursor-pointer"
              title={t("toolbar.upload_image", "Upload Image")}
            >
              <FileUp size={12} />
              <span>{t("toolbar.upload_image", "Upload Image")}</span>
            </button>
            <button 
              type="button" 
              onClick={() => pdfInputRef.current?.click()} 
              className="inline-flex items-center gap-1 py-1 px-2 border border-gray-200 rounded bg-white text-xs font-semibold hover:bg-gray-100 transition-colors cursor-pointer"
              title={t("toolbar.upload_pdf", "Upload PDF")}
            >
              <Paperclip size={12} />
              <span>{t("toolbar.upload_pdf", "Upload PDF")}</span>
            </button>

            <input type="file" ref={fileInputRef} onChange={handleUploadImage} accept="image/*" className="hidden" />
            <input type="file" ref={pdfInputRef} onChange={handleUploadPdf} accept="application/pdf" className="hidden" />
          </div>

          {/* Text Editor sheet */}
          <div 
            contentEditable
            onInput={e => setEditorHtml(e.currentTarget.innerHTML)}
            dangerouslySetInnerHTML={{ __html: editingTemplate?.content || "" }}
            className="min-h-[250px] max-h-[350px] overflow-y-auto bg-white border border-gray-250 rounded-b-xl p-5 outline-none font-medium leading-relaxed text-sm select-text prose prose-sm focus:ring-1 focus:ring-teal-500/10"
            placeholder="Start drafting your document template here..."
          />
        </div>

        {/* Submit action */}
        <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border border-gray-205 text-gray-700 font-semibold hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            {t("actions.cancel", "Cancel")}
          </button>
          <button 
            type="submit" 
            disabled={saving || uploading} 
            className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {saving ? t("actions.saving", "Saving…") : t("actions.save_template", "Save Template")}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function TemplateViewModal({ template, onClose }) {
  const { t } = useLanguage()
  return (
    <Modal title={t("templates.preview_title", "Template Preview")} onClose={onClose}>
      <div className="space-y-4 text-sm">
        <div>
          <h3 className="font-bold text-gray-900 text-lg leading-tight">{template.name}</h3>
          {template.description && (
            <p className="text-xs text-gray-550 mt-1 font-semibold text-[#2563EB]">{template.description}</p>
          )}
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("campaigns.email_subject", "Email Subject")}</span>
          <div className="text-gray-800 bg-gray-50 border border-gray-150 p-2.5 rounded-lg font-semibold">
            {template.subject}
          </div>
        </div>

        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1.5">{t("templates.content_preview", "Document Content Preview")}</span>
          <div 
            className="min-h-[220px] max-h-[320px] overflow-y-auto bg-white border border-gray-200 rounded-xl p-5 leading-relaxed text-sm prose prose-sm select-text shadow-inner"
            dangerouslySetInnerHTML={{ __html: template.content }}
          />
        </div>

        <div className="pt-3 border-t border-gray-100 flex justify-end">
          <button 
            onClick={onClose} 
            className="px-5 py-2 bg-gray-800 hover:bg-gray-750 text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {t("actions.close_preview", "Close Preview")}
          </button>
        </div>
      </div>
    </Modal>
  )
}
