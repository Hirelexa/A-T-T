import { useState, useRef } from "react"
import { 
  ArrowLeft, 
  Eye, 
  ChevronDown, 
  HelpCircle, 
  Smile, 
  Code, 
  MoreVertical, 
  Edit3,
  CheckCircle,
  XCircle,
  X,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Link as LinkIcon,
  Image as ImageIcon,
  FileUp,
  Palette,
  FileText
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoTemplatesApi } from "../../lib/brevoApi"

export default function BrevoTemplateEditor({ template, onBack, onSaved }) {
  const { t } = useLanguage()

  // Form states
  const [templateName, setTemplateName] = useState(template?.name || "NL_EN")
  const [editingName, setEditingName] = useState(false)

  const [senderEmail, setSenderEmail] = useState(template?.sender_email || "info@news.artchitectours.com")
  const [senderName, setSenderName] = useState(template?.sender_name || "Artchitectours")
  const [subjectLine, setSubjectLine] = useState(
    template?.subject || "We're starting the year with plenty of activity.... and many architecture trips!"
  )
  const [previewText, setPreviewText] = useState(template?.preview_text || "")
  
  const defaultHtmlContent = template?.content || `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
      <div style="text-align: center; margin-bottom: 20px;">
        <a href="#" style="color: #b91c1c; font-size: 11px; text-decoration: underline;">View this email in your browser</a>
      </div>
      <div style="text-align: center; margin-bottom: 24px;">
        <img src="https://images.unsplash.com/photo-1513694203232-719a280e022f?w=200&auto=format&fit=crop&q=80" alt="Artchitectours 20 Years" style="height: 48px; width: auto; display: block; margin: 0 auto;" />
        <h2 style="font-size: 18px; font-weight: bold; color: #111; margin-top: 8px;">artchitectours</h2>
      </div>
      <h1 style="font-size: 20px; font-weight: 800; color: #111; text-align: center; line-height: 1.3; margin-bottom: 24px;">
        An architectural journey: South Africa, Japan, Milan... and the latest update for our tours in Barcelona!
      </h1>
      <div style="margin-bottom: 24px; border-radius: 12px; overflow: hidden;">
        <img src="https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80" alt="Japan Architecture" style="width: 100%; height: auto; display: block; border-radius: 8px;" />
      </div>
      <h3 style="font-size: 16px; font-weight: 700; color: #111; margin-bottom: 12px;">
        Discover Japan through its architecture: a trip between tradition and modernity
      </h3>
      <p style="font-size: 13px; color: #555; line-height: 1.6; margin-bottom: 20px;">
        If you're looking for an exclusive trip that combines the best of traditional Japanese architecture and contemporary innovations, an architectural journey to Japan is the perfect choice. Discover the must-visit places with Artchitectours!
      </p>
    </div>
  `

  const [emailHtml, setEmailHtml] = useState(defaultHtmlContent)
  const [showContentModal, setShowContentModal] = useState(false)
  const [showCodeView, setShowCodeView] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [replyTo, setReplyTo] = useState(template?.reply_to || "info@news.artchitectours.com")
  
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [toast, setToast] = useState(null)

  const fileInputRef = useRef(null)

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
      const payload = {
        name: templateName,
        subject: subjectLine,
        sender_name: senderName,
        sender_email: senderEmail,
        preview_text: previewText,
        reply_to: replyTo,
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

  // WordPad Format Actions
  const execCmd = (command, value = null) => {
    document.execCommand(command, false, value)
  }

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await brevoTemplatesApi.uploadFile(file)
      if (res.url) {
        execCmd("insertHTML", `<img src="${res.url}" style="max-width:100%; height:auto; margin: 12px 0; border-radius: 8px;" alt="${file.name}" />`)
      }
    } catch (err) {
      // Fallback local Object URL if API upload fails in offline test mode
      const localUrl = URL.createObjectURL(file)
      execCmd("insertHTML", `<img src="${localUrl}" style="max-width:100%; height:auto; margin: 12px 0; border-radius: 8px;" alt="${file.name}" />`)
    } finally {
      setUploading(false)
      e.target.value = ""
    }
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
                className="text-base font-extrabold text-gray-900 px-2 py-1 border border-purple-300 rounded-lg outline-none focus:ring-2 focus:ring-purple-200"
                autoFocus
              />
            ) : (
              <div
                onClick={() => setEditingName(true)}
                className="flex items-center gap-1.5 cursor-pointer group"
              >
                <h1 className="text-base font-extrabold text-gray-900 tracking-tight group-hover:text-purple-600 transition-colors">
                  {templateName}
                </h1>
                <Edit3 size={13} className="text-gray-400 group-hover:text-purple-600" />
              </div>
            )}

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-150">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span>Active</span>
            </span>
          </div>
        </div>

        {/* Right Section: Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowContentModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-250 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <Eye size={14} className="text-gray-500" />
            <span>Preview & test</span>
          </button>

          <div className="relative inline-flex">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{saving ? "Saving..." : "Save"}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Grid Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-start">

        {/* LEFT PANEL: Content Live Email Preview Box (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 flex flex-col h-[calc(100vh-140px)]">
          {/* Header */}
          <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Content</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
                title="Options"
              >
                <MoreVertical size={16} />
              </button>
              <button
                type="button"
                onClick={() => setShowContentModal(true)}
                className="px-3 py-1 bg-white border border-gray-250 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Scrollable Live Preview Card Canvas */}
          <div className="flex-1 overflow-y-auto bg-gray-50/50 border border-gray-200/60 rounded-xl p-4 sm:p-6 shadow-inner">
            <div 
              className="bg-white rounded-xl shadow-sm border border-gray-150 p-6 max-w-xl mx-auto prose prose-sm leading-relaxed text-gray-800"
              dangerouslySetInnerHTML={{ __html: emailHtml }}
            />
          </div>
        </div>

        {/* RIGHT PANEL: Email Configuration Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 space-y-5">
          
          {/* Sender email */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>Sender email *</span>
              <HelpCircle size={13} className="text-gray-400 cursor-pointer" />
            </label>
            <div className="relative">
              <select
                value={senderEmail}
                onChange={e => setSenderEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-800 outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100 bg-white appearance-none cursor-pointer pr-10"
              >
                <option value="info@news.artchitectours.com">info@news.artchitectours.com</option>
                <option value="tours@artchitectours.com">tours@artchitectours.com</option>
                <option value="contact@artchitectours.com">contact@artchitectours.com</option>
              </select>
              <ChevronDown size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Sender name */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>Sender name *</span>
              <HelpCircle size={13} className="text-gray-400 cursor-pointer" />
            </label>
            <input
              type="text"
              value={senderName}
              onChange={e => setSenderName(e.target.value)}
              placeholder="e.g. Artchitectours"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium text-gray-800 outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100 transition-colors"
            />
          </div>

          {/* Subject line */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              <span>Subject line *</span>
              <HelpCircle size={13} className="text-gray-400 cursor-pointer" />
            </label>
            <div className="relative border border-gray-200 rounded-xl focus-within:border-purple-600 focus-within:ring-2 focus-within:ring-purple-100 transition-colors bg-white">
              <textarea
                rows={3}
                value={subjectLine}
                onChange={e => setSubjectLine(e.target.value)}
                placeholder="We're starting the year with plenty of activity..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-800 outline-none resize-none bg-transparent"
              />
              <div className="flex items-center gap-2 px-3 pb-2 justify-start">
                <button
                  type="button"
                  onClick={() => insertEmoji("subject", "😊")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add emoji"
                >
                  <Smile size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => insertTag("subject", "FIRSTNAME")}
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
              <HelpCircle size={13} className="text-gray-400 cursor-pointer" />
            </label>
            <div className="relative border border-gray-200 rounded-xl focus-within:border-purple-600 focus-within:ring-2 focus-within:ring-purple-100 transition-colors bg-white">
              <textarea
                rows={3}
                value={previewText}
                onChange={e => setPreviewText(e.target.value)}
                placeholder="Enter summary preview text shown in email inbox list..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-medium text-gray-800 outline-none resize-none bg-transparent"
              />
              <div className="flex items-center gap-2 px-3 pb-2 justify-start">
                <button
                  type="button"
                  onClick={() => insertEmoji("preview", "✨")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add emoji"
                >
                  <Smile size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => insertTag("preview", "FIRSTNAME")}
                  className="p-1 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer"
                  title="Add placeholder attribute tag"
                >
                  <Code size={16} />
                </button>
              </div>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-gray-500 font-medium mt-2">
              <span className="text-amber-500">💡</span>
              <span>Keep it under 35 characters to make sure it is not truncated.</span>
            </p>
          </div>

          {/* Advanced Settings Collapsible */}
          <div className="pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-800 transition-colors cursor-pointer"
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
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium outline-none focus:border-purple-600 bg-white"
                  />
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* WORDPAD RICH TEXT EDITOR MODAL */}
      {showContentModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowContentModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-purple-600" />
                <h3 className="text-base font-bold text-gray-900">WordPad Template Content Editor</h3>
              </div>
              <button 
                onClick={() => setShowContentModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 flex-1 overflow-y-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Visual Rich Text & Layout Editor</span>
                
                {/* HTML View Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setShowCodeView(!showCodeView)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    showCodeView ? "bg-purple-50 text-purple-700 border-purple-200" : "bg-white text-gray-700 border-gray-250 hover:bg-gray-50"
                  }`}
                >
                  <Code size={13} />
                  <span>{showCodeView ? "Switch to WordPad Visual" : "Switch to HTML Code View"}</span>
                </button>
              </div>

              {showCodeView ? (
                /* Raw HTML Code Editor */
                <textarea
                  rows={14}
                  value={emailHtml}
                  onChange={e => setEmailHtml(e.target.value)}
                  className="w-full p-4 font-mono text-xs border border-gray-200 rounded-xl outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100 bg-gray-900 text-gray-100 leading-relaxed"
                />
              ) : (
                /* WordPad Visual WYSIWYG Editor */
                <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm flex flex-col bg-white">
                  
                  {/* WORDPAD TOOLBAR */}
                  <div className="flex flex-wrap items-center gap-1.5 p-3 bg-gray-50/90 border-b border-gray-200 text-gray-700">
                    
                    {/* Headings Dropdown */}
                    <select
                      onChange={e => {
                        const val = e.target.value
                        if (val) execCmd("formatBlock", `<${val}>`)
                      }}
                      className="px-2.5 py-1.5 bg-white border border-gray-250 rounded-lg text-xs font-semibold text-gray-800 outline-none cursor-pointer"
                      defaultValue=""
                    >
                      <option value="" disabled>Format / Heading</option>
                      <option value="p">Paragraph</option>
                      <option value="h1">Heading 1 (Large)</option>
                      <option value="h2">Heading 2 (Medium)</option>
                      <option value="h3">Heading 3 (Small)</option>
                    </select>

                    <div className="w-[1px] h-5 bg-gray-300 mx-1" />

                    {/* Text Styling (Bold, Italic, Underline, Strikethrough) */}
                    <button
                      type="button"
                      onClick={() => execCmd("bold")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 font-bold transition-colors cursor-pointer"
                      title="Bold (Ctrl+B)"
                    >
                      <Bold size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("italic")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 italic transition-colors cursor-pointer"
                      title="Italic (Ctrl+I)"
                    >
                      <Italic size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("underline")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 underline transition-colors cursor-pointer"
                      title="Underline (Ctrl+U)"
                    >
                      <Underline size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("strikeThrough")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 line-through transition-colors cursor-pointer"
                      title="Strikethrough"
                    >
                      <Strikethrough size={14} />
                    </button>

                    <div className="w-[1px] h-5 bg-gray-300 mx-1" />

                    {/* Alignments (Left, Center, Right, Justify/Stretch) */}
                    <button
                      type="button"
                      onClick={() => execCmd("justifyLeft")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Align Left"
                    >
                      <AlignLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("justifyCenter")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Align Center"
                    >
                      <AlignCenter size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("justifyRight")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Align Right"
                    >
                      <AlignRight size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("justifyFull")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Stretch / Justify"
                    >
                      <AlignJustify size={14} />
                    </button>

                    <div className="w-[1px] h-5 bg-gray-300 mx-1" />

                    {/* Lists (Points & Numbering) */}
                    <button
                      type="button"
                      onClick={() => execCmd("insertUnorderedList")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Bullet Points List"
                    >
                      <List size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => execCmd("insertOrderedList")}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Numbered List"
                    >
                      <ListOrdered size={14} />
                    </button>

                    <div className="w-[1px] h-5 bg-gray-300 mx-1" />

                    {/* Media Inserts & Attachments */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                      title="Upload Image from Computer"
                    >
                      <FileUp size={13} className="text-purple-600" />
                      <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const url = prompt("Enter image URL:")
                        if (url) execCmd("insertImage", url)
                      }}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Insert Image URL"
                    >
                      <ImageIcon size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const url = prompt("Enter link URL (e.g. https://example.com):")
                        if (url) execCmd("createLink", url)
                      }}
                      className="p-1.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-purple-700 transition-colors cursor-pointer"
                      title="Insert Hyperlink"
                    >
                      <LinkIcon size={14} />
                    </button>

                    {/* Text Color Picker */}
                    <label className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer" title="Text Color">
                      <Palette size={13} className="text-purple-600" />
                      <input
                        type="color"
                        onChange={e => execCmd("foreColor", e.target.value)}
                        className="w-4 h-4 rounded border-0 p-0 cursor-pointer bg-transparent"
                      />
                    </label>

                    <input type="file" ref={fileInputRef} onChange={handleUploadImage} accept="image/*" className="hidden" />
                  </div>

                  {/* WORDPAD CONTENT EDITABLE SHEET */}
                  <div
                    contentEditable
                    onInput={e => setEmailHtml(e.currentTarget.innerHTML)}
                    dangerouslySetInnerHTML={{ __html: emailHtml }}
                    className="min-h-[300px] max-h-[450px] overflow-y-auto bg-white p-6 outline-none font-sans text-sm leading-relaxed text-gray-900 select-text prose prose-sm max-w-none focus:ring-1 focus:ring-purple-200"
                    placeholder="Type template content here..."
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
              <button
                type="button"
                onClick={() => setShowContentModal(false)}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-md"
              >
                Done Editing
              </button>
            </div>
          </div>
        </div>
      )}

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
