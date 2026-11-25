import { useEffect, useState } from "react"
import { 
  ArrowLeft, 
  Eye, 
  ChevronDown, 
  HelpCircle, 
  Smile, 
  Code, 
  Edit3,
  CheckCircle,
  XCircle,
  Layout,
  Sparkles,
  Palette,
  ExternalLink
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoTemplatesApi, brevoCampaignsApi } from "../../lib/brevoApi"
import NewsletterBuilder from "./newsletter/NewsletterBuilder"
import TemplateGalleryModal from "./newsletter/TemplateGalleryModal"
import { generateEmailHtml } from "./newsletter/emailHtmlGenerator"
import { PREDEFINED_TEMPLATES } from "./newsletter/newsletterTemplates"

export default function BrevoTemplateEditor({ template, onBack, onSaved }) {
  const { t } = useLanguage()

  // Form states
  const [templateName, setTemplateName] = useState(template?.name || "New Newsletter Template")
  const [editingName, setEditingName] = useState(false)

  // Empty = use the server's default sender (shown as the placeholder).
  const [senderEmail, setSenderEmail] = useState(template?.sender_email || "")
  const [senderName, setSenderName] = useState(template?.sender_name || "")
  const [defaults, setDefaults] = useState(null)
  const [subjectLine, setSubjectLine] = useState(template?.subject || "")
  const [previewText, setPreviewText] = useState(template?.preview_text || "")

  const defaultHtmlContent = template?.content || generateEmailHtml(PREDEFINED_TEMPLATES[0].blocks, PREDEFINED_TEMPLATES[0].globalStyles)

  const [emailHtml, setEmailHtml] = useState(defaultHtmlContent)
  const [viewMode, setViewMode] = useState(template ? "settings" : "builder") // "settings" | "builder"
  const [showGalleryModal, setShowGalleryModal] = useState(false)
  const [showCodeView, setShowCodeView] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [replyTo, setReplyTo] = useState(template?.reply_to_email || "")

  useEffect(() => {
    let cancelled = false
    brevoCampaignsApi.settings()
      .then(d => { if (!cancelled) setDefaults(d) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleSave = async () => {
    if (!templateName.trim()) {
      showToast("Template name is required", "error")
      return
    }
    setSaving(true)
    try {
      // Saved with the template and used as the defaults of campaigns that
      // use it (empty = the server's default sender).
      const payload = {
        name: templateName,
        subject: subjectLine || templateName,
        sender_name: senderName.trim() || null,
        sender_email: senderEmail.trim() || null,
        preview_text: previewText.trim() || null,
        reply_to_email: replyTo.trim() || null,
        content: emailHtml
      }

      if (template?.id) {
        await brevoTemplatesApi.update(template.id, payload)
      } else {
        await brevoTemplatesApi.create(payload)
      }

      showToast("Template saved successfully")
      if (onSaved) onSaved()
    } catch (e) {
      showToast(e.message || "Failed to save template", "error")
    } finally {
      setSaving(false)
    }
  }

  const insertEmoji = (field, emojiStr) => {
    if (field === "subject") setSubjectLine(prev => prev + emojiStr)
    if (field === "preview") setPreviewText(prev => prev + emojiStr)
  }

  const insertTag = (field, tagStr) => {
    if (field === "subject") setSubjectLine(prev => prev + ` {{ ${tagStr} }}`)
    if (field === "preview") setPreviewText(prev => prev + ` {{ ${tagStr} }}`)
  }

  const handleSelectPredefinedTemplate = (selectedTmpl) => {
    const html = generateEmailHtml(selectedTmpl.blocks, selectedTmpl.globalStyles)
    setEmailHtml(html)
    if (!template) {
      setTemplateName(selectedTmpl.name)
      if (selectedTmpl.subject) setSubjectLine(selectedTmpl.subject)
      if (selectedTmpl.previewText) setPreviewText(selectedTmpl.previewText)
    }
    setShowGalleryModal(false)
    showToast(`Loaded template "${selectedTmpl.name}"`)
  }

  // If in visual builder mode, render the full visual newsletter builder
  if (viewMode === "builder") {
    return (
      <NewsletterBuilder
        initialHtml={emailHtml}
        title={templateName || "Design Newsletter"}
        subtitle="Visual drag-and-drop newsletter and email template designer"
        onBack={() => setViewMode("settings")}
        onSave={(updatedHtml) => {
          setEmailHtml(updatedHtml)
          setViewMode("settings")
          showToast("Newsletter layout updated")
        }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gray-50/60 font-sans text-gray-900 flex flex-col -m-6 p-6">
      
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between bg-white border border-gray-200 px-6 py-3.5 mb-6 rounded-2xl shadow-sm">
        {/* Left Section: Back, Title, Active Badge */}
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
            title="Back to Templates"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="flex items-center gap-2.5">
            {editingName ? (
              <input
                type="text"
                value={templateName}
                onChange={e => setTemplateName(e.target.value)}
                onBlur={() => setEditingName(false)}
                onKeyDown={e => e.key === "Enter" && setEditingName(false)}
                className="text-base font-extrabold text-gray-900 px-2 py-1 border border-blue-400 rounded-lg outline-none focus:ring-2 focus:ring-blue-200"
                autoFocus
              />
            ) : (
              <div
                onClick={() => setEditingName(true)}
                className="flex items-center gap-1.5 cursor-pointer group"
              >
                <h1 className="text-base font-extrabold text-gray-900 tracking-tight group-hover:text-[#2563EB] transition-colors">
                  {templateName}
                </h1>
                <Edit3 size={13} className="text-gray-400 group-hover:text-[#2563EB]" />
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-150">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span>Ready</span>
            </span>
          </div>
        </div>

        {/* Right Section: Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode("builder")}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-[#2563EB] text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <Layout size={14} />
            <span>Design Newsletter (Visual Builder)</span>
          </button>

          <div className="relative inline-flex">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{saving ? "Saving..." : "Save Template"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-start">

        {/* LEFT PANEL: Live Email Preview Box (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 flex flex-col h-[calc(100vh-140px)]">
          {/* Header */}
          <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                Email Design Preview
              </h2>
              <span className="text-[11px] text-gray-400">
                (Standard 600px Container)
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGalleryModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-50 border border-gray-250 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <Sparkles size={13} className="text-[#2563EB]" />
                <span>Templates</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("builder")}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#2563EB] text-white rounded-lg text-xs font-bold hover:bg-[#1D4ED8] transition-colors cursor-pointer shadow-sm"
              >
                <Layout size={13} />
                <span>Edit in Builder</span>
              </button>
            </div>
          </div>

          {/* Scrollable Live Preview Box */}
          <div className="flex-1 overflow-y-auto bg-gray-100/70 border border-gray-200 rounded-xl p-4 shadow-inner flex justify-center">
            {emailHtml.trim() ? (
              <div className="w-full max-w-[600px] bg-white rounded-xl shadow-md overflow-hidden border border-gray-200">
                <iframe
                  srcDoc={emailHtml}
                  title="Template Preview"
                  className="w-full min-h-[620px] border-0"
                />
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-250 p-10 max-w-xl mx-auto text-center text-sm text-gray-400 self-center">
                No content yet — click <strong>Edit in Builder</strong> above to design this email.
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Email Configuration Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 space-y-5">
          
          <div className="border-b border-gray-100 pb-3">
            <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
              Campaign & Sender Settings
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Set default envelope credentials and inbox preview copy
            </p>
          </div>

          {/* Sender email */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>{t("templates.sender_email", "Sender email")}</span>
              <span title={t("templates.sender_email_help", "Must be an address your email account is allowed to send from. Leave empty to use the default sender.")}>
                <HelpCircle size={13} className="text-gray-400" />
              </span>
            </label>
            <input
              type="email"
              value={senderEmail}
              onChange={e => setSenderEmail(e.target.value)}
              placeholder={defaults?.default_sender_email ? `${t("templates.default_prefix", "Default:")} ${defaults.default_sender_email}` : "e.g. info@artchitectours.com"}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 transition-colors"
            />
          </div>

          {/* Sender name */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>{t("templates.sender_name", "Sender name")}</span>
              <HelpCircle size={13} className="text-gray-400" />
            </label>
            <input
              type="text"
              value={senderName}
              onChange={e => setSenderName(e.target.value)}
              placeholder={defaults?.default_sender_name ? `${t("templates.default_prefix", "Default:")} ${defaults.default_sender_name}` : "e.g. Artchitectours Travel"}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 transition-colors"
            />
          </div>

          {/* Subject line */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>Subject line *</span>
              <HelpCircle size={13} className="text-gray-400" />
            </label>
            <div className="relative border border-gray-200 rounded-xl focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-blue-100 transition-colors bg-white">
              <textarea
                rows={3}
                value={subjectLine}
                onChange={e => setSubjectLine(e.target.value)}
                placeholder="Architectural discovery and curated journeys..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-800 outline-none resize-none bg-transparent"
              />
              <div className="flex items-center gap-2 px-3 pb-2 justify-start">
                <button
                  type="button"
                  onClick={() => insertEmoji("subject", "✨")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add emoji"
                >
                  <Smile size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => insertTag("subject", "first_name")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add placeholder attribute tag"
                >
                  <Code size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Preview text */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>Preview text</span>
              <HelpCircle size={13} className="text-gray-400" />
            </label>
            <div className="relative border border-gray-200 rounded-xl focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-blue-100 transition-colors bg-white">
              <textarea
                rows={3}
                value={previewText}
                onChange={e => setPreviewText(e.target.value)}
                placeholder="Brief summary text shown in inbox preview before opening..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-800 outline-none resize-none bg-transparent"
              />
              <div className="flex items-center gap-2 px-3 pb-2 justify-start">
                <button
                  type="button"
                  onClick={() => insertEmoji("preview", "🏛️")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add emoji"
                >
                  <Smile size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => insertTag("preview", "first_name")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add placeholder attribute tag"
                >
                  <Code size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Advanced Settings */}
          <div className="pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1.5 text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              <span>{showAdvanced ? "Hide advanced settings" : "Show advanced settings"}</span>
              <ChevronDown size={14} className={`transition-transform duration-200 ${showAdvanced ? "rotate-180" : ""}`} />
            </button>

            {showAdvanced && (
              <div className="mt-4 space-y-4 animate-fade-in bg-gray-50/70 p-4 rounded-xl border border-gray-150">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1">Reply-to email</label>
                  <input
                    type="email"
                    value={replyTo}
                    onChange={e => setReplyTo(e.target.value)}
                    placeholder={t("templates.reply_to_placeholder", "Replies go to the sender email if empty")}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium outline-none focus:border-[#2563EB] bg-white"
                  />
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Template Gallery Modal */}
      <TemplateGalleryModal
        isOpen={showGalleryModal}
        onClose={() => setShowGalleryModal(false)}
        onSelectTemplate={handleSelectPredefinedTemplate}
      />

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold z-50 animate-slide-up ${
          toast.type === "error" ? "bg-red-50 text-red-800 border-red-100" : "bg-green-50 text-green-800 border-green-100"
        }`}>
          {toast.type === "error" ? <XCircle size={18} className="text-red-500" /> : <CheckCircle size={18} className="text-green-500" />}
          {toast.message}
        </div>
      )}

    </div>
  )
}
