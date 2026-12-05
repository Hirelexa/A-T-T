import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, RotateCcw, Crosshair } from 'lucide-react'
import { DEFAULT_FRAME, FRAME_PAPER, frameStyle, normalizeFrame } from '../../utils/tripUtils'

// "Adjust framing" for one trip photo (client feedback 05/12 #24).
// Click or drag on the photo to choose the point that must stay visible,
// zoom 1–3, Fill (crop to the frame) or Fit (whole photo, neutral bars).
// The previews use the same frame shapes and the same CSS (frameStyle) as the
// trips website. onSave(frame | null) — null = default framing (nothing stored).

const PREVIEWS = [
  { key: 'card', label: 'Trip card', ratio: '3 / 5', width: 96 },
  { key: 'hero', label: 'Trip page header', ratio: '16 / 9', width: 228 },
  { key: 'square', label: 'Square', ratio: '1 / 1', width: 120 },
]

function FramedPreview({ url, frame, ratio, width, label }) {
  const fit = frame.fit === 'contain'
  return (
    <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 6, width }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: ratio, overflow: 'hidden', borderRadius: 4, border: '1px solid #D1D5DB', background: fit ? FRAME_PAPER : '#F3F4F6' }}>
        <img src={url} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', ...frameStyle(frame) }} />
      </div>
      <figcaption style={{ fontSize: '0.66rem', color: '#6B7280', fontWeight: 600, textAlign: 'center' }}>{label}</figcaption>
    </figure>
  )
}

export default function PhotoFrameEditor({ item, position = '', onSave, onClose }) {
  const [frame, setFrame] = useState(() => ({ ...DEFAULT_FRAME, ...(normalizeFrame(item?.frame) || {}) }))
  const areaRef = useRef(null)
  const draggingRef = useRef(false)
  const dialogRef = useRef(null)
  const backdropDownRef = useRef(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Esc closes without saving; focus starts in the dialog.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current?.() }
    window.addEventListener('keydown', onKey)
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const patch = (p) => setFrame(f => ({ ...f, ...p }))

  const pointFromEvent = (e) => {
    const rect = areaRef.current?.getBoundingClientRect()
    if (!rect || !rect.width || !rect.height) return null
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100))
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 }
  }

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    e.preventDefault()
    draggingRef.current = true
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* old browsers */ }
    const p = pointFromEvent(e)
    if (p) patch(p)
  }
  const onPointerMove = (e) => {
    if (!draggingRef.current) return
    const p = pointFromEvent(e)
    if (p) patch(p)
  }
  const endDrag = () => { draggingRef.current = false }

  // Arrow keys move the focal point (Shift = bigger steps).
  const onAreaKeyDown = (e) => {
    const step = e.shiftKey ? 5 : 1
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const mv = moves[e.key]
    if (!mv) return
    e.preventDefault()
    setFrame(f => ({
      ...f,
      x: Math.min(100, Math.max(0, Math.round((f.x + mv[0]) * 10) / 10)),
      y: Math.min(100, Math.max(0, Math.round((f.y + mv[1]) * 10) / 10)),
    }))
  }

  const isDefault = normalizeFrame(frame) === null
  const save = () => onSave?.(normalizeFrame(frame))

  const segBtn = (active) => ({
    height: 32, padding: '0 14px', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.74rem', fontWeight: 600,
    background: active ? '#2563EB' : '#fff', color: active ? '#fff' : '#374151',
  })

  // The backdrop closes only on a click that starts and ends on it (a drag on
  // the photo released outside the dialog must not close it).
  const dialog = (
    <div
      onMouseDown={e => { backdropDownRef.current = e.target === e.currentTarget }}
      onClick={e => { if (backdropDownRef.current && e.target === e.currentTarget) onClose?.() }}
      style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(17,24,39,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-frame-title"
        tabIndex={-1}
        style={{ background: '#fff', borderRadius: 12, width: 860, maxWidth: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,0.25)', fontFamily: 'inherit', outline: 'none', overflow: 'hidden' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 20px', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
          <div>
            <h3 id="photo-frame-title" style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#111' }}>Adjust framing{position ? ` — ${position}` : ''}</h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#6B7280' }}>Click or drag on the photo to choose the point that must always stay visible.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close without saving" style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', padding: 4 }}><X size={18} /></button>
        </div>

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 20, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          {/* Focal point picker: the whole photo */}
          <div style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: '#111827', borderRadius: 8, padding: 10, display: 'flex', justifyContent: 'center' }}>
              <div
                ref={areaRef}
                role="application"
                tabIndex={0}
                aria-label={`Focal point ${Math.round(frame.x)}% from the left, ${Math.round(frame.y)}% from the top. Use the arrow keys to move it.`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onKeyDown={onAreaKeyDown}
                style={{ position: 'relative', display: 'inline-block', lineHeight: 0, cursor: 'crosshair', touchAction: 'none', userSelect: 'none', outlineOffset: 3 }}
              >
                <img src={item?.url} alt={item?.alt || ''} draggable={false} style={{ display: 'block', maxWidth: '100%', maxHeight: 'min(46vh, 380px)', width: 'auto', height: 'auto' }} />
                <span
                  aria-hidden="true"
                  style={{ position: 'absolute', left: `${frame.x}%`, top: `${frame.y}%`, width: 26, height: 26, marginLeft: -13, marginTop: -13, borderRadius: '50%', border: '2px solid #fff', boxShadow: '0 0 0 2px rgba(37,99,235,0.9), 0 2px 8px rgba(0,0,0,0.45)', background: 'rgba(37,99,235,0.25)', pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}
                >
                  <Crosshair size={14} />
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <label htmlFor="photo-frame-zoom" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#4B5563' }}>Zoom</label>
              <input
                id="photo-frame-zoom"
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={frame.zoom}
                onChange={e => patch({ zoom: Number(e.target.value) })}
                style={{ flex: 1, minWidth: 140, accentColor: '#2563EB' }}
              />
              <span style={{ fontSize: '0.75rem', color: '#374151', fontVariantNumeric: 'tabular-nums', width: 44, textAlign: 'right' }}>{frame.zoom.toFixed(2)}×</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#4B5563' }}>Photo in the frame</span>
              <div role="group" aria-label="Photo in the frame" style={{ display: 'inline-flex', border: '1px solid #D1D5DB', borderRadius: 6, overflow: 'hidden' }}>
                <button type="button" aria-pressed={frame.fit === 'cover'} onClick={() => patch({ fit: 'cover' })} style={{ ...segBtn(frame.fit === 'cover'), borderRight: '1px solid #D1D5DB' }}>Fill</button>
                <button type="button" aria-pressed={frame.fit === 'contain'} onClick={() => patch({ fit: 'contain' })} style={segBtn(frame.fit === 'contain')}>Fit</button>
              </div>
              <span style={{ fontSize: '0.7rem', color: '#6B7280', flex: '1 1 200px' }}>
                {frame.fit === 'cover' ? 'Fill: the photo covers the whole frame; the edges may be cropped.' : 'Fit: the whole photo is shown; empty space gets a light background.'}
              </span>
            </div>

            <div style={{ fontSize: '0.7rem', color: '#6B7280' }}>
              Focal point: {Math.round(frame.x)}% from the left, {Math.round(frame.y)}% from the top{isDefault ? ' (default: centred)' : ''}.
            </div>
          </div>

          {/* Live previews in the website's frame shapes */}
          <div style={{ flex: '1 1 300px', minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 10 }}>How it looks on the website</div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {PREVIEWS.map(p => (
                <FramedPreview key={p.key} url={item?.url} frame={frame} ratio={p.ratio} width={p.width} label={p.label} />
              ))}
            </div>
            <p style={{ margin: '12px 0 0', fontSize: '0.7rem', color: '#6B7280', lineHeight: 1.5 }}>
              The same framing is used everywhere this photo appears in a fixed frame (trip cards, Next departures, the trip page slideshow, thumbnails). For the cover (first photo) it also frames the trip&apos;s main image.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 20px', borderTop: '1px solid #E5E7EB', flexShrink: 0, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setFrame({ ...DEFAULT_FRAME })}
            disabled={isDefault}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 36, padding: '0 14px', borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', color: isDefault ? '#9CA3AF' : '#374151', cursor: isDefault ? 'default' : 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600 }}
          >
            <RotateCcw size={13} /> Reset
          </button>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={onClose} style={{ height: 36, padding: '0 18px', borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff', color: '#374151', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700 }}>Cancel</button>
            <button type="button" onClick={save} style={{ height: 36, padding: '0 18px', borderRadius: 8, border: 'none', background: '#2563EB', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700 }}>Save framing</button>
          </div>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog
}
