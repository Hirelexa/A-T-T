import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from '../store/useTripsStore'

const TOAST_STYLES = {
  success: { bg: '#DCFCE7', border: '#86EFAC', color: '#166534', icon: '✓' },
  error:   { bg: '#FEE2E2', border: '#FCA5A5', color: '#991B1B', icon: '✕' },
  warning: { bg: '#FEF3C7', border: '#FCD34D', color: '#92400E', icon: '⚠' },
  info:    { bg: '#DBEAFE', border: '#93C5FD', color: '#1E40AF', icon: 'ℹ' },
}

export default function ToastProvider() {
  const { toasts, removeToast } = useTripsStore()

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      <AnimatePresence>
        {toasts.map(toast => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px 16px', borderRadius: 10, minWidth: 260, maxWidth: 360,
                background: style.bg, border: `1.5px solid ${style.border}`,
                boxShadow: '0 4px 16px rgba(0,0,0,0.1)', fontFamily: "'Space Mono','Courier New',monospace",
              }}
            >
              <span style={{ fontSize: '0.9rem', color: style.color, flexShrink: 0 }}>{style.icon}</span>
              <span style={{ flex: 1, fontSize: '0.72rem', fontWeight: 600, color: style.color, lineHeight: 1.4 }}>
                {toast.message}
              </span>
              <button
                onClick={() => removeToast(toast.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: style.color, padding: '0 2px', opacity: 0.7, flexShrink: 0 }}
              >
                ✕
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
