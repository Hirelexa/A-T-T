import { AnimatePresence, motion } from 'framer-motion'
import { CircleCheck, CircleX, TriangleAlert, Info, X } from 'lucide-react'
import useTripsStore from '../store/useTripsStore'

const TOAST_STYLES = {
  success: { bg: '#DCFCE7', border: '#86EFAC', color: '#166534', Icon: CircleCheck },
  error:   { bg: '#FEE2E2', border: '#FCA5A5', color: '#991B1B', Icon: CircleX },
  warning: { bg: '#FEF3C7', border: '#FCD34D', color: '#92400E', Icon: TriangleAlert },
  info:    { bg: '#DBEAFE', border: '#93C5FD', color: '#1E40AF', Icon: Info },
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
                boxShadow: '0 4px 16px rgba(0,0,0,0.1)', fontFamily: "inherit",
              }}
            >
              <style.Icon size={16} color={style.color} style={{ flexShrink: 0 }} />
              <span style={{ flex: 1, fontSize: '0.72rem', fontWeight: 600, color: style.color, lineHeight: 1.4 }}>
                {toast.message}
              </span>
              <button
                onClick={() => removeToast(toast.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: style.color, padding: '0 2px', opacity: 0.7, flexShrink: 0, display: 'flex' }}
                aria-label="Dismiss"
              >
                <X size={14} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
