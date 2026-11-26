import { X, XCircle, CheckCircle } from "lucide-react"

export function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div
        className={`bg-white rounded-xl shadow-2xl w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-300 ease-out scale-100`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1 text-sm text-gray-600">
          {children}
        </div>
      </div>
    </div>
  )
}

// Inline success/error line (replaces alert() calls, audit BUG-26).
export function InlineMessage({ message, onDismiss }) {
  if (!message) return null
  const isError = message.type === "error"
  return (
    <div className={`flex items-start gap-2 px-3 py-2 rounded-lg border text-xs font-semibold ${
      isError ? "bg-red-50 text-red-800 border-red-100" : "bg-green-50 text-green-800 border-green-100"
    }`}>
      {isError ? <XCircle size={14} className="text-red-500 shrink-0 mt-px" /> : <CheckCircle size={14} className="text-green-500 shrink-0 mt-px" />}
      <span className="flex-1 break-words">{message.text}</span>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="text-current opacity-60 hover:opacity-100 cursor-pointer">×</button>
      )}
    </div>
  )
}
