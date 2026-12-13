import { useRef, useState } from 'react'
import { Upload, ChevronLeft, ChevronRight, Trash2, GripVertical, Crop } from 'lucide-react'
import { uploadsApi } from '../../../../lib/api'
import { frameStyle, normalizeFrame, FRAME_PAPER } from '../../utils/tripUtils'
import PhotoFrameEditor from './PhotoFrameEditor'

// Trip Basics → Photos. Manages trip_metadata.galleryItems
// ([{ url, caption, alt, day, frame? }] in display order; day = 0-based
// itinerary day index or null; frame = framing set with "Adjust framing",
// omitted when default). The first photo is the cover. Reordering works with native
// HTML5 drag-and-drop (drag the picture) and with the ← / → buttons for
// keyboard and screen-reader users.

const MAX_FILE_BYTES = 20 * 1024 * 1024
const UPLOAD_CONCURRENCY = 3
const PHOTO_DRAG_TYPE = 'application/x-trip-photo'

const smallInput = { height: 32, padding: '0 10px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.72rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff', width: '100%' }

function isImageFile(file) {
  return /^image\//.test(file.type || '') || /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name || '')
}

function hasFiles(e) {
  return Array.from(e.dataTransfer?.types || []).includes('Files')
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

export default function PhotoManager({ items = [], setItems, dayOptions = null, fallbackDayCount = 60 }) {
  const fileRef = useRef(null)
  const dragUrlRef = useRef(null)
  const [dragUrl, setDragUrl] = useState(null)
  const [overUrl, setOverUrl] = useState(null)
  const [fileDragActive, setFileDragActive] = useState(false)
  const [progress, setProgress] = useState(null) // { done, total }
  const [message, setMessage] = useState('')
  const [announce, setAnnounce] = useState('')
  const [framingUrl, setFramingUrl] = useState(null)

  const options = dayOptions && dayOptions.length
    ? dayOptions
    : Array.from({ length: fallbackDayCount }, (_, i) => ({ value: i, label: `Day ${i + 1}` }))

  const updateItem = (url, patch) => setItems(prev => prev.map(it => (it.url === url ? { ...it, ...patch } : it)))
  // Default framing is stored as "no frame" (the key is removed).
  const setItemFrame = (url, frame) => {
    const clean = normalizeFrame(frame)
    setItems(prev => prev.map(it => {
      if (it.url !== url) return it
      const next = { ...it }
      delete next.frame
      return clean ? { ...next, frame: clean } : next
    }))
    setAnnounce(clean ? 'Photo framing saved.' : 'Photo framing reset to the default.')
  }
  const removeItem = (url) => {
    setItems(prev => prev.filter(it => it.url !== url))
    setAnnounce('Photo removed.')
  }
  const moveItem = (url, toIndex) => {
    const from = items.findIndex(it => it.url === url)
    const to = Math.max(0, Math.min(items.length - 1, toIndex))
    if (from < 0 || from === to) return
    setItems(prev => {
      const idx = prev.findIndex(it => it.url === url)
      if (idx < 0) return prev
      const next = [...prev]
      const [moved] = next.splice(idx, 1)
      next.splice(Math.min(to, next.length), 0, moved)
      return next
    })
    setAnnounce(`Photo moved to position ${to + 1} of ${items.length}${to === 0 ? ' — it is now the cover' : ''}.`)
  }

  async function uploadFiles(fileList) {
    const files = Array.from(fileList || [])
    if (!files.length) return
    const images = files.filter(isImageFile)
    const accepted = images.filter(f => f.size <= MAX_FILE_BYTES)
    const notImages = files.length - images.length
    const tooBig = images.length - accepted.length
    const notes = []
    if (notImages) notes.push(`${plural(notImages, 'file')} skipped (not an image).`)
    if (tooBig) notes.push(`${plural(tooBig, 'photo')} larger than 20MB skipped.`)
    if (!accepted.length) {
      setMessage(notes.join(' '))
      return
    }
    setMessage('')
    setProgress({ done: 0, total: accepted.length })
    const urls = new Array(accepted.length).fill(null)
    let cursor = 0
    let failed = 0
    let reason = ''
    const worker = async () => {
      while (cursor < accepted.length) {
        const idx = cursor++
        try {
          const res = await uploadsApi.upload(accepted[idx])
          urls[idx] = res?.url || null
          if (!urls[idx]) failed++
        } catch (err) {
          console.error('Photo upload failed:', err)
          failed++
          reason = reason || `${accepted[idx]?.name ? `${accepted[idx].name}: ` : ''}${err?.message || 'upload failed'}`
        }
        setProgress(p => (p ? { ...p, done: p.done + 1 } : p))
      }
    }
    try {
      await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, accepted.length) }, worker))
    } finally {
      setProgress(null)
    }
    const added = urls.filter(Boolean)
    if (added.length) {
      // Appended in the order the files were selected.
      setItems(prev => [
        ...prev,
        ...added.filter(url => !prev.some(it => it.url === url)).map(url => ({ url, caption: '', alt: '', day: null })),
      ])
      setAnnounce(`${plural(added.length, 'photo')} added.`)
    }
    if (failed) notes.unshift(`${plural(failed, 'photo')} could not be uploaded${reason ? ` (${reason})` : ''} — please try again.`)
    setMessage(notes.join(' '))
  }

  const handleFileInput = (e) => {
    const files = e.target.files
    uploadFiles(files).finally(() => { e.target.value = '' })
  }

  const resetDrag = () => {
    dragUrlRef.current = null
    setDragUrl(null)
    setOverUrl(null)
    setFileDragActive(false)
  }

  // Whole-area handlers: dropping image files anywhere on the manager uploads them.
  const onAreaDragOver = (e) => {
    if (dragUrlRef.current || !hasFiles(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    if (!fileDragActive) setFileDragActive(true)
  }
  const onAreaDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setFileDragActive(false)
      setOverUrl(null)
    }
  }
  const onAreaDrop = (e) => {
    if (dragUrlRef.current) {
      // Dropped next to a card, not on one: keep the order.
      resetDrag()
      return
    }
    if (!hasFiles(e)) return
    e.preventDefault()
    setFileDragActive(false)
    if (!progress) uploadFiles(e.dataTransfer.files)
  }

  const uploading = !!progress
  const framingIndex = framingUrl ? items.findIndex(it => it.url === framingUrl) : -1
  const framingItem = framingIndex >= 0 ? items[framingIndex] : null

  return (
    <div onDragOver={onAreaDragOver} onDragLeave={onAreaDragLeave} onDrop={onAreaDrop}>
      <input ref={fileRef} type="file" multiple accept="image/*" style={{ display: 'none' }} onChange={handleFileInput} />

      {items.length === 0 ? (
        <div style={{ width: '100%', minHeight: 130, borderRadius: 8, background: fileDragActive ? '#EFF6FF' : '#F9FAFB', border: `1.5px dashed ${fileDragActive ? '#2563EB' : '#D1D5DB'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, marginBottom: 10, padding: 16, boxSizing: 'border-box' }}>
          <span style={{ color: '#6B7280', fontSize: '0.78rem', fontWeight: 600 }}>No photos yet</span>
          <span style={{ color: '#9CA3AF', fontSize: '0.72rem' }}>Upload photos or drop image files here.</span>
        </div>
      ) : (
        <div
          role="list"
          aria-label="Trip photos (the first one is the cover)"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 12, padding: fileDragActive ? 6 : 0, borderRadius: 8, outline: fileDragActive ? '1.5px dashed #2563EB' : 'none', background: fileDragActive ? '#EFF6FF' : 'transparent' }}
        >
          {items.map((item, i) => {
            const isCover = i === 0
            const isDragging = dragUrl === item.url
            const isOver = overUrl === item.url && dragUrl && dragUrl !== item.url
            const dayKnown = item.day === null || options.some(o => o.value === item.day)
            const position = `photo ${i + 1} of ${items.length}`
            return (
              <div
                key={item.url}
                role="listitem"
                onDragOver={(e) => {
                  if (!dragUrlRef.current) return
                  e.preventDefault()
                  e.stopPropagation()
                  e.dataTransfer.dropEffect = 'move'
                  if (overUrl !== item.url) setOverUrl(item.url)
                }}
                onDrop={(e) => {
                  if (!dragUrlRef.current) return
                  e.preventDefault()
                  e.stopPropagation()
                  moveItem(dragUrlRef.current, i)
                  resetDrag()
                }}
                style={{ border: isOver ? '2px dashed #2563EB' : isCover ? '1.5px solid #2563EB' : '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', background: '#fff', display: 'flex', flexDirection: 'column', opacity: isDragging ? 0.4 : 1, transition: 'opacity 0.15s, border-color 0.15s' }}
              >
                <div
                  draggable
                  onDragStart={(e) => {
                    dragUrlRef.current = item.url
                    setDragUrl(item.url)
                    e.dataTransfer.effectAllowed = 'move'
                    try { e.dataTransfer.setData(PHOTO_DRAG_TYPE, item.url) } catch { /* old browsers */ }
                  }}
                  onDragEnd={resetDrag}
                  title="Drag to change the order"
                  style={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', overflow: 'hidden', background: item.frame?.fit === 'contain' ? FRAME_PAPER : '#F3F4F6', cursor: 'grab' }}
                >
                  <img src={item.url} alt={item.alt || ''} draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', ...frameStyle(item.frame) }} />
                  <span style={{ position: 'absolute', top: 6, left: 6, background: isCover ? '#2563EB' : 'rgba(0,0,0,0.55)', color: '#fff', fontSize: '0.62rem', fontWeight: 700, padding: '2px 8px', borderRadius: 4, letterSpacing: 0.2 }}>
                    {isCover ? 'Cover' : `#${i + 1}`}
                  </span>
                  <span aria-hidden="true" style={{ position: 'absolute', bottom: 6, left: 6, display: 'flex', background: 'rgba(0,0,0,0.45)', color: '#fff', borderRadius: 4, padding: 2 }}>
                    <GripVertical size={13} />
                  </span>
                  {item.frame && (
                    <span title="This photo has its own framing" style={{ position: 'absolute', bottom: 6, right: 6, display: 'inline-flex', alignItems: 'center', gap: 3, background: 'rgba(37,99,235,0.85)', color: '#fff', fontSize: '0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>
                      <Crop size={10} /> Framed
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(item.url)}
                    aria-label={`Delete ${position}`}
                    title="Delete photo"
                    style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    value={item.caption || ''}
                    onChange={e => updateItem(item.url, { caption: e.target.value })}
                    placeholder="Caption (optional)"
                    aria-label={`Caption for ${position}`}
                    maxLength={200}
                    style={smallInput}
                  />
                  <input
                    value={item.alt || ''}
                    onChange={e => updateItem(item.url, { alt: e.target.value })}
                    placeholder="Alt text (optional)"
                    aria-label={`Alt text for ${position}`}
                    title="Describes the photo for search engines and screen readers"
                    maxLength={200}
                    style={smallInput}
                  />
                  <select
                    value={item.day === null || item.day === undefined ? '' : String(item.day)}
                    onChange={e => updateItem(item.url, { day: e.target.value === '' ? null : Number(e.target.value) })}
                    aria-label={`Itinerary day for ${position}`}
                    title="Itinerary day"
                    style={{ ...smallInput, cursor: 'pointer' }}
                  >
                    <option value="">Itinerary day: — none —</option>
                    {options.map(o => (
                      <option key={o.value} value={String(o.value)}>{o.label}</option>
                    ))}
                    {!dayKnown && (
                      <option value={String(item.day)}>Day {item.day + 1} (not in the itinerary)</option>
                    )}
                  </select>
                  <button
                    type="button"
                    onClick={() => setFramingUrl(item.url)}
                    aria-label={`Adjust framing of ${position}`}
                    title="Choose which part of the photo stays visible in the website's frames (cards, header, thumbnails)"
                    style={{ height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, border: `1px solid ${item.frame ? '#BFDBFE' : '#E5E7EB'}`, borderRadius: 6, background: item.frame ? '#EFF6FF' : '#fff', color: item.frame ? '#1D4ED8' : '#4B5563', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 600 }}
                  >
                    <Crop size={12} /> Adjust framing
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => moveItem(item.url, i - 1)}
                      disabled={i === 0}
                      aria-label={`Move ${position} left`}
                      title="Move left (earlier)"
                      style={{ flex: 1, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E5E7EB', borderRadius: 6, background: i === 0 ? '#F9FAFB' : '#fff', color: i === 0 ? '#D1D5DB' : '#4B5563', cursor: i === 0 ? 'not-allowed' : 'pointer' }}
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(item.url, i + 1)}
                      disabled={i === items.length - 1}
                      aria-label={`Move ${position} right`}
                      title="Move right (later)"
                      style={{ flex: 1, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E5E7EB', borderRadius: 6, background: i === items.length - 1 ? '#F9FAFB' : '#fff', color: i === items.length - 1 ? '#D1D5DB' : '#4B5563', cursor: i === items.length - 1 ? 'not-allowed' : 'pointer' }}
                    >
                      <ChevronRight size={14} />
                    </button>
                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => moveItem(item.url, 0)}
                        aria-label={`Make ${position} the cover`}
                        title="Make this the cover (move to first place)"
                        style={{ height: 28, padding: '0 8px', border: '1px solid #BFDBFE', borderRadius: 6, background: '#EFF6FF', color: '#2563EB', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.65rem', fontWeight: 700, whiteSpace: 'nowrap' }}
                      >
                        Cover
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 40, padding: '0 20px', border: '1.5px dashed #2563EB', borderRadius: 8, background: uploading ? '#F9FAFB' : '#fff', color: uploading ? '#9CA3AF' : '#2563EB', cursor: uploading ? 'wait' : 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600 }}
        >
          <Upload size={15} />
          {uploading ? `Uploading ${progress.done} / ${progress.total}…` : items.length ? 'Upload more photos' : 'Upload photos'}
        </button>
        {items.length > 0 && (
          <span style={{ fontSize: '0.72rem', color: '#6B7280' }}>{plural(items.length, 'photo')}</span>
        )}
      </div>
      {message && <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#EF4444', fontWeight: 600 }}>{message}</p>}
      <span aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>{announce}</span>
      {framingItem && (
        <PhotoFrameEditor
          key={framingItem.url}
          item={framingItem}
          position={framingIndex === 0 ? 'cover photo' : `photo ${framingIndex + 1} of ${items.length}`}
          onClose={() => setFramingUrl(null)}
          onSave={(frame) => { setItemFrame(framingItem.url, frame); setFramingUrl(null) }}
        />
      )}
    </div>
  )
}
