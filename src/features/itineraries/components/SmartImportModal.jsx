import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"

export default function SmartImportModal({ isOpen, onClose }) {
  const [importType, setImportType] = useState('pdf')

  if (!isOpen) return null

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={onClose} />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        style={{ position: 'relative', width: '100%', maxWidth: 500, background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', color: '#4B5563', fontFamily: 'inherit', fontWeight: 600 }}>Smart Import</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', color: '#9CA3AF', cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>

        <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
          <button 
            onClick={() => setImportType('pdf')}
            style={{ flex: 1, height: 50, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', border: importType === 'pdf' ? '1.5px solid #0EA5B7' : '1.5px solid #E5E7EB', color: importType === 'pdf' ? '#4B5563' : '#6B7280', background: '#fff' }}
          >
            <span style={{ color: importType === 'pdf' ? '#0EA5B7' : '#9CA3AF' }}>📄</span> PDF to itinerary
          </button>
          <button 
            onClick={() => setImportType('url')}
            style={{ flex: 1, height: 50, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', border: importType === 'url' ? '1.5px solid #0EA5B7' : '1.5px solid #E5E7EB', color: importType === 'url' ? '#4B5563' : '#6B7280', background: '#fff' }}
          >
            <span style={{ color: importType === 'url' ? '#0EA5B7' : '#9CA3AF' }}>🔗</span> URL to itinerary
          </button>
        </div>

        <div style={{ minHeight: 100, marginBottom: 24 }}>
          {importType === 'pdf' ? (
            <div>
              <button style={{ height: 44, padding: '0 24px', borderRadius: 8, border: '1.5px solid #0EA5B7', background: '#fff', color: '#0EA5B7', fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span>↑</span> Upload PDF file
              </button>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit' }}>PDF only. Up to 32MB.</p>
            </div>
          ) : (
            <div>
              <label style={{ display: 'block', fontSize: '0.9rem', color: '#4B5563', fontWeight: 500, fontFamily: 'inherit', marginBottom: 8 }}>Paste URL link</label>
              <input 
                placeholder="e.g. https://travelcompany.wetravel.to/trips/new-trip"
                style={{ width: '100%', height: 44, padding: '0 16px', border: '1.5px solid #E5E7EB', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.9rem', outline: 'none', color: '#4B5563', boxSizing: 'border-box' }}
              />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: '#fff', marginBottom: 32 }}>
          <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 700, flexShrink: 0 }}>i</div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.5 }}>
            For best results, use PDF or URL with clear day-by-day sections.<br/>
            <a href="#" style={{ color: '#0EA5B7', textDecoration: 'none' }}>See how it works?</a>
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button onClick={onClose} style={{ height: 44, padding: '0 24px', borderRadius: 8, border: '1.5px solid #0EA5B7', background: '#fff', color: '#4B5563', fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}>
            Cancel
          </button>
          <button style={{ height: 44, padding: '0 24px', borderRadius: 8, border: 'none', background: '#22C55E', color: '#fff', fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}>
            Create Itinerary
          </button>
        </div>
      </motion.div>
    </div>
  )
}
