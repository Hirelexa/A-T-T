import { useState, useRef } from "react"
import { UploadCloud, FileText, X, CheckCircle, AlertCircle, Trash2, ArrowUpRight } from "lucide-react"
import { useLanguage } from "../../i18n"

export default function PdfImportModal({ isOpen, onClose, title, subtitle, onImportSuccess, targetType = "items" }) {
  const { t } = useLanguage()
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [errorMsg, setErrorMsg] = useState("")
  const [uploading, setUploading] = useState(false)
  const [successMsg, setSuccessMsg] = useState("")
  const fileInputRef = useRef(null)

  if (!isOpen) return null

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0])
    }
  }

  const validateAndSetFile = (file) => {
    setErrorMsg("")
    setSuccessMsg("")
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setSelectedFile(file)
    } else {
      setErrorMsg(t("import.error_pdf_only", "Please select a valid PDF file (.pdf)"))
    }
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 B"
    const k = 1024
    const sizes = ["B", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i]
  }

  const handleImportSubmit = async () => {
    if (!selectedFile) return
    setUploading(true)
    setErrorMsg("")
    try {
      // Simulate file parsing and processing
      await new Promise(resolve => setTimeout(resolve, 1200))
      setSuccessMsg(t("import.success_msg", `Successfully imported ${targetType} from "${selectedFile.name}"!`))
      if (onImportSuccess) {
        onImportSuccess(selectedFile)
      }
      setTimeout(() => {
        handleCloseModal()
      }, 1500)
    } catch (err) {
      setErrorMsg(err.message || t("import.error_generic", "Failed to import PDF. Please try again."))
    } finally {
      setUploading(false)
    }
  }

  const handleCloseModal = () => {
    setSelectedFile(null)
    setErrorMsg("")
    setSuccessMsg("")
    setUploading(false)
    onClose()
  }

  return (
    <div 
      className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
      onClick={handleCloseModal}
    >
      <div 
        className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col transform transition-all duration-300 scale-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div>
            <h3 className="text-base font-bold text-gray-900">{title || t("import.title", "Import from PDF")}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {subtitle || t("import.subtitle", "Upload or drag and drop a PDF file to import data.")}
            </p>
          </div>
          <button 
            onClick={handleCloseModal}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 text-sm text-gray-600">
          {successMsg ? (
            <div className="bg-green-50 border border-green-150 rounded-xl p-5 text-center space-y-2">
              <CheckCircle size={36} className="text-green-500 mx-auto" />
              <h4 className="font-bold text-green-900 text-base">{t("import.completed", "Import Completed")}</h4>
              <p className="text-xs text-green-700">{successMsg}</p>
            </div>
          ) : (
            <>
              {/* Drag & Drop Area */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3 ${
                  dragActive 
                    ? "border-[#2563EB] bg-teal-50/60 scale-[1.01]" 
                    : selectedFile 
                    ? "border-green-300 bg-green-50/20" 
                    : "border-gray-250 bg-gray-50/50 hover:bg-gray-100/50 hover:border-gray-300"
                }`}
              >
                <input 
                  ref={fileInputRef}
                  type="file" 
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                  dragActive ? "bg-[#2563EB] text-white" : "bg-teal-50 text-[#2563EB] border border-teal-100"
                }`}>
                  <UploadCloud size={28} />
                </div>

                <div>
                  <p className="font-semibold text-gray-800 text-sm">
                    {dragActive 
                      ? t("import.drop_here", "Drop your PDF file here...") 
                      : t("import.drag_prompt", "Drag & drop your PDF file here")}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {t("import.support_note", "Supports standard .pdf documents")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    fileInputRef.current?.click()
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 bg-white border border-gray-250 text-gray-700 hover:border-[#2563EB] hover:text-[#2563EB] px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
                >
                  <FileText size={14} />
                  <span>{t("import.browse_btn", "Import from Computer")}</span>
                </button>
              </div>

              {/* Selected File Card */}
              {selectedFile && (
                <div className="flex items-center justify-between bg-teal-50/40 border border-teal-150 rounded-xl p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 font-bold text-xs flex items-center justify-center shrink-0 border border-red-200">
                      PDF
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 text-xs sm:text-sm truncate">{selectedFile.name}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">{formatFileSize(selectedFile.size)}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title={t("actions.remove", "Remove file")}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}

              {/* Error Message */}
              {errorMsg && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-150 text-red-700 rounded-xl text-xs font-semibold">
                  <AlertCircle size={16} className="shrink-0 text-red-500" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        {!successMsg && (
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
            <button
              type="button"
              onClick={handleCloseModal}
              disabled={uploading}
              className="px-4 py-2 border border-gray-200 text-gray-700 font-semibold hover:bg-gray-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {t("actions.cancel", "Cancel")}
            </button>
            <button
              type="button"
              onClick={handleImportSubmit}
              disabled={!selectedFile || uploading}
              className="inline-flex items-center gap-2 px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{t("import.processing", "Importing PDF...")}</span>
                </>
              ) : (
                <span>{t("import.submit_btn", "Import PDF")}</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
