import { useEffect, useState, useCallback, useRef } from "react"
import { 
  Plus, 
  Trash2, 
  X, 
  Eye, 
  Copy, 
  Edit, 
  CheckCircle, 
  XCircle, 
  Inbox,
  Sparkles,
  Layout,
  Monitor,
  Smartphone
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoTemplatesApi } from "../../lib/brevoApi"
import BrevoTemplateEditor from "./BrevoTemplateEditor"
import TemplateGalleryModal from "./newsletter/TemplateGalleryModal"
import { generateEmailHtml } from "./newsletter/emailHtmlGenerator"

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-300 scale-100" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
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
  const [showGalleryModal, setShowGalleryModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [viewingTemplate, setViewingTemplate] = useState(null)

  const showToast = (message, type = "success") => { 
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) 
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const tData = await brevoTemplatesApi.list()
      setTemplates(tData)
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
      showToast(t("templates.duplicated_success", "Template duplicated successfully"))
      load()
    } catch (e) {
      showToast(e.message || t("templates.duplicate_error", "Failed to duplicate template"), "error")
    }
  }

  const handleDelete = async (id, name) => {
    if (!window.confirm(t("templates.confirm_delete", "Are you sure you want to delete this template?"))) return
    try {
      await brevoTemplatesApi.remove(id)
      showToast(t("templates.deleted_success", "Template deleted successfully"))
      load()
    } catch (e) {
      showToast(e.message || t("templates.delete_error", "Failed to delete template"), "error")
    }
  }

  const handleSelectPredefinedTemplate = (selectedTmpl) => {
    const html = generateEmailHtml(selectedTmpl.blocks, selectedTmpl.globalStyles)
    setEditingTemplate({
      name: selectedTmpl.name,
      subject: selectedTmpl.subject,
      preview_text: selectedTmpl.previewText,
      content: html,
      sender_name: "Artchitectours",
      sender_email: "info@artchitectours.com"
    })
    setShowGalleryModal(false)
    setShowFullEditor(true)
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
          showToast(t("templates.saved_success", "Template saved successfully"))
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
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("nav.newsletters", "Newsletters & Templates")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("templates.subtitle", "Create and customize Brevo-like visual newsletters and email templates for your campaigns.")}
          </p>
        </div>
        
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowGalleryModal(true)}
            className="inline-flex items-center gap-2 bg-white border border-gray-250 hover:bg-gray-50 text-gray-700 px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <Sparkles size={16} className="text-[#2563EB]" />
            <span>{t("templates.browse_gallery", "Browse Template Gallery")}</span>
          </button>

          <button 
            onClick={() => { setEditingTemplate(null); setShowFullEditor(true); }}
            className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all hover:shadow-md cursor-pointer"
          >
            <Plus size={16} /> 
            <span>{t("actions.new_template", "Design Newsletter")}</span>
          </button>
        </div>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-gray-400">
          <div className="w-5 h-5 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2.5"></div>
          <span>{t("templates.loading_templates", "Loading newsletter templates...")}</span>
        </div>
      ) : templates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200/80 p-12 text-center text-gray-400 shadow-sm max-w-xl mx-auto">
          <Inbox size={36} className="mx-auto text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-950 text-base">{t("templates.no_templates", "No templates yet")}</h3>
          <p className="text-xs text-gray-500 mt-1 mb-5">{t("templates.no_templates_desc", "Click \"Design Newsletter\" above to launch the Brevo visual builder.")}</p>
          <button
            type="button"
            onClick={() => setShowGalleryModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
          >
            <Sparkles size={14} />
            <span>{t("templates.choose_gallery", "Choose from Template Gallery")}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map(tpl => (
            <div key={tpl.id} className="group bg-white border border-gray-200/80 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between min-h-[260px]">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <h3 className="font-bold text-gray-950 text-base truncate flex-1 group-hover:text-[#2563EB] transition-colors">{tpl.name}</h3>
                  {tpl.is_predefined && (
                    <span className="bg-sky-50 border border-sky-100 text-sky-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0">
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

                {/* HTML Content Preview Frame */}
                <div className="h-28 overflow-hidden rounded-xl border border-gray-150 bg-gray-50 relative pointer-events-none select-none">
                  <iframe
                    srcDoc={tpl.content}
                    title={tpl.name}
                    className="w-[200%] h-[200%] transform scale-50 origin-top-left border-0 bg-white"
                  />
                  <div className="absolute inset-0 bg-transparent" />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => { setEditingTemplate(tpl); setShowFullEditor(true); }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  <Layout size={14} />
                  <span>{t("templates.open_builder", "Open Builder")}</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setViewingTemplate(tpl)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-[#2563EB] hover:bg-blue-50 transition-colors cursor-pointer"
                    title={t("templates.view_preview", "View Preview")}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => handleDuplicate(tpl.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                    title={t("templates.duplicate_template", "Duplicate Template")}
                  >
                    <Copy size={16} />
                  </button>
                  {!tpl.is_predefined && (
                    <>
                      <button
                        onClick={() => { setEditingTemplate(tpl); setShowFullEditor(true); }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                        title="Edit Template"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(tpl.id, tpl.name)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title={t("templates.delete_template", "Delete Template")}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Template Gallery Modal */}
      <TemplateGalleryModal
        isOpen={showGalleryModal}
        onClose={() => setShowGalleryModal(false)}
        onSelectTemplate={handleSelectPredefinedTemplate}
      />
      
      {/* View Preview Modal */}
      {viewingTemplate && (
        <TemplateViewModal template={viewingTemplate} onClose={() => setViewingTemplate(null)} />
      )}
      
      <Toast toast={toast} />
    </div>
  )
}

function TemplateViewModal({ template, onClose }) {
  const { t } = useLanguage()
  const [device, setDevice] = useState("desktop")

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-150 bg-gray-50/80">
          <div>
            <h3 className="text-base font-bold text-gray-900">{template.name}</h3>
            <p className="text-xs text-gray-500">{template.subject}</p>
          </div>
          
          {/* Device Toggles & Close */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-gray-200/80 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  device === "desktop" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                }`}
                title={t("templates.desktop_view", "Desktop View")}
              >
                <Monitor size={15} />
              </button>
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  device === "mobile" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900"
                }`}
                title={t("templates.mobile_view", "Mobile View")}
              >
                <Smartphone size={15} />
              </button>
            </div>

            <button 
              onClick={onClose} 
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Iframe Preview Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-gray-100 flex justify-center items-start">
          <div className={`transition-all duration-300 rounded-xl overflow-hidden shadow-md bg-white ${
            device === "mobile" ? "w-[375px]" : "w-full max-w-[620px]"
          }`}>
            <iframe
              srcDoc={template.content}
              title={template.name}
              className="w-full min-h-[580px] border-0"
            />
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-gray-150 bg-white flex justify-end">
          <button 
            onClick={onClose} 
            className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            {t("actions.close_preview", "Close Preview")}
          </button>
        </div>
      </div>
    </div>
  )
}
