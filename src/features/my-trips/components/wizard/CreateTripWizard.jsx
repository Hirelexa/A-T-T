import { useState, useRef, useEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Lightbulb, Pencil, Trash2, Bell,
  GripVertical, List, ListOrdered, Link as LinkIcon, Smile,
  Clock, ChevronUp, ChevronDown, BellOff, Upload, Lock, Unlock, Sparkles, ArrowUpDown,
  Folder, FolderOpen, ChevronRight, Activity, CreditCard, UserCheck, Plane, CheckCircle, AlertCircle,
  ExternalLink, Info, X, Check, Circle, FileDown,
} from 'lucide-react'
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, KeyboardSensor,
  useSensor, useSensors, closestCenter, closestCorners, pointerWithin, useDroppable,
} from '@dnd-kit/core'
import { SortableContext, useSortable, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import useTripsStore, { validateTripBasics, DEFAULT_WELCOME_MESSAGE, normalizeProgramPdfs, DEFAULT_BOOKING_SETTINGS, DEFAULT_CHECKOUT_QUESTIONS, DEFAULT_POST_BOOKING_TASKS } from '../../store/useTripsStore'
import { slugify, extractSlug, getTripOrigin, configuredTripOrigin, loadSiteOrigins, getPublishedTripUrl, normalizeGalleryItems, isPastTrip, normalizePriceDisplay, packagePriceSummary, publishedPrices, formatSitePrice, priceNumber } from '../../utils/tripUtils'
import { plainTextToRichHtml, richHtmlToPlainText } from '../../utils/richText'
import { uploadsApi, resourcesApi, toursApi, paymentsApi, itineraryDocsApi, tripsApi, siteSettingsApi } from '../../../../lib/api'
import Logo from '../../../../components/Logo'
import DateInput from '../../../../components/DateInput'
import CancellationTermsEditor from '../../../../components/CancellationTermsEditor'
import { formatDate, formatDateRange, addDaysISO, isoDateOnly, isoDateToUtcMidnight } from '../../../../utils/dates'
import { PaymentPlanModal } from './PaymentPlanModal'
import PhotoManager from './PhotoManager'
import RichTextEditor from '../RichTextEditor'
import AutoGrowTextarea from '../../../../components/AutoGrowTextarea'

// ─── Drag & drop (platform tests 25/11 #2.1) ─────────────
// @dnd-kit: mouse, touch (handle has touch-action: none) and keyboard
// (focus the grip, Space to pick up, arrows to move, Space to drop).
function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

// Several lists in one drag area: what is under the pointer wins (an item
// before its list), so a drop lands exactly where the pointer is — also on an
// empty list. Keyboard drags have no pointer: nearest corners then.
function pointerFirstCollision(isContainer) {
  return (args) => {
    if (args.pointerCoordinates) {
      const hits = pointerWithin(args)
      if (hits.length) {
        const items = hits.filter(h => !isContainer(h.id))
        return items.length ? items : hits
      }
    }
    return closestCorners(args)
  }
}

function dragHandleStyle(isDragging, extra) {
  return {
    cursor: isDragging ? 'grabbing' : 'grab',
    touchAction: 'none',
    display: 'flex',
    alignItems: 'center',
    padding: '4px 2px',
    color: isDragging ? '#2563EB' : '#9CA3AF',
    background: 'none',
    border: 'none',
    borderRadius: 4,
    outlineOffset: 2,
    ...extra,
  }
}

// One sortable row; `children({ handle, isDragging })` renders it and spreads
// `handle` on the grip (only the grip starts a drag, inputs stay typeable).
function SortableRow({ id, data, disabled, children, style }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, data, disabled })
  const rowStyle = {
    transform: CSS.Transform.toString(transform),
    transition: transition || 'transform 200ms ease',
    position: 'relative',
    zIndex: isDragging ? 3 : undefined,
    opacity: isDragging ? 0.45 : 1,
    ...style,
  }
  const handle = { ref: setActivatorNodeRef, ...attributes, ...listeners }
  return <div ref={setNodeRef} style={rowStyle} data-sortable-id={id}>{children({ handle, isDragging })}</div>
}

function DragHandle({ handle, isDragging, label = 'Drag to reorder', size = 16 }) {
  return (
    <button type="button" {...handle} aria-label={label} title={`${label} (or focus and press Space, then the arrow keys)`} style={dragHandleStyle(isDragging)}>
      <GripVertical size={size} />
    </button>
  )
}

// Simple one-list sortable (checkout questions, post-booking task blocks, add-ons).
function SortableList({ items, getId = (it) => it.id, onReorder, children }) {
  const sensors = useDndSensors()
  const [activeId, setActiveId] = useState(null)
  const ids = items.map(getId)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setActiveId(active.id)}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={({ active, over }) => {
        setActiveId(null)
        if (!over || active.id === over.id) return
        const from = ids.indexOf(active.id)
        const to = ids.indexOf(over.id)
        if (from < 0 || to < 0) return
        onReorder(arrayMove(items, from, to))
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.map((item, index) => (
          <SortableRow key={ids[index]} id={ids[index]}>
            {(row) => children(item, index, { ...row, dragActive: activeId !== null })}
          </SortableRow>
        ))}
      </SortableContext>
    </DndContext>
  )
}

// Gives every list item a stable, unique id (older trips may lack one).
function ensureItemIds(list, prefix, taken = new Set()) {
  let changed = false
  const out = (list || []).map((it, i) => {
    const item = it && typeof it === 'object' ? it : { label: String(it || ''), description: '' }
    let id = item.id ? String(item.id) : ''
    if (!id || taken.has(id)) {
      id = `${prefix}-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 6)}`
      changed = true
    }
    taken.add(id)
    return item.id === id && item === it ? it : { ...item, id }
  })
  return { list: out, changed }
}

// ─── Shared helpers ──────────────────────────────────────
function RichToolbar({ btns = ['B', 'I', 'U', 'S', '≡', <LinkIcon key="link" size={14} />] }) {
  return (
    <div style={{ display: 'flex', gap: 8, padding: '10px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
      {btns.map((b, i) => (
        <button key={i} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.9rem', color: '#9CA3AF', fontFamily: 'inherit' }}>{b}</button>
      ))}
    </div>
  )
}
function InfoLabel({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', margin: 0 }}>{text}</label>
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700, cursor: 'help' }}>i</span>
    </div>
  )
}
function YesNo({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
      {['Yes', 'No'].map(opt => {
        const active = opt === 'Yes' ? value : !value
        return (
          <button key={opt} onClick={() => onChange(opt === 'Yes')} style={{ height: 36, padding: '0 18px', border: 'none', cursor: 'pointer', background: active ? '#2563EB' : '#fff', color: active ? '#fff' : '#374151', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' }}>
            {opt}
          </button>
        )
      })}
    </div>
  )
}
function RadioOpt({ label, checked, onClick, info }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, cursor: 'pointer' }} onClick={onClick}>
      <div style={{ width: 16, height: 16, borderRadius: '50%', boxSizing: 'border-box', border: checked ? '5px solid #2563EB' : '2px solid #D1D5DB', flexShrink: 0 }} />
      <span style={{ fontSize: '0.8rem', color: '#4B5563', fontFamily: 'inherit' }}>{label}</span>
      {info && <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700 }}>i</span>}
    </div>
  )
}
function SideCard({ title, children }) {
  return (
    <div style={{ width: 280, flexShrink: 0 }}>
      <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 24, background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>{title}</h4>
          <Lightbulb size={20} color="#2563EB" />
        </div>
        <div style={{ fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6 }}>{children}</div>
      </div>
    </div>
  )
}

const baseInput = { height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff' }
const baseSelect = { ...baseInput, appearance: 'none', cursor: 'pointer' }

function FieldError({ msg }) {
  if (!msg) return null
  return <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#EF4444', fontWeight: 600 }}>{msg}</p>
}

function HelpText({ children, style }) {
  return <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#6B7280', lineHeight: 1.5, ...style }}>{children}</p>
}

function ToggleSwitch({ id, checked, onChange, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{ position: 'relative', width: 38, height: 22, flexShrink: 0, borderRadius: 11, border: 'none', cursor: 'pointer', background: checked ? '#2563EB' : '#D1D5DB', transition: 'background 0.15s', padding: 0 }}
    >
      <span style={{ position: 'absolute', top: 3, left: checked ? 19 : 3, width: 16, height: 16, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,0.2)', transition: 'left 0.15s' }} />
    </button>
  )
}

// Photos of the trip being edited, as galleryItems — trips saved before the
// photo manager only have `gallery` / `coverImage`.
function galleryItemsOf(data = {}) {
  const legacy = data.gallery?.length ? data.gallery : (data.coverImage ? [data.coverImage] : [])
  return normalizeGalleryItems(data.galleryItems, legacy)
}

const PROGRAM_PDF_SLOTS = [
  { lang: 'en', label: 'English' },
  { lang: 'es', label: 'Spanish' },
  { lang: 'fr', label: 'French' },
]

// ═══════════════════════════════════════════════════
// STEP 1 — TRIP BASICS
// ═══════════════════════════════════════════════════
function Step1Basics({ basicsErrors = {} }) {
  const { wizardData, updateWizardData, editingTripId, tripItinerary, tripItineraryTripId, fetchTripItinerary, tripRefError, addToast } = useTripsStore()
  const d = wizardData
  const pdfRef = useRef(null)
  const pdfLangRef = useRef('en')
  const [pdfUploading, setPdfUploading] = useState({})
  const [pdfErrors, setPdfErrors] = useState({})
  const [destinations, setDestinations] = useState([])
  const [departures, setDepartures] = useState([])

  // QA 12/12 #7: the Trip URL prefix shows the configured website domain
  // (VITE_TRIPS_SITE_URL, else the server's TRIPS_SITE_URL), never a guessed
  // preview host; just "/trips/" until one is known.
  const [tripOriginPrefix, setTripOriginPrefix] = useState(() => configuredTripOrigin() || '')
  useEffect(() => {
    let alive = true
    loadSiteOrigins().then(() => { if (alive) setTripOriginPrefix(configuredTripOrigin() || '') })
    return () => { alive = false }
  }, [])

  // Itinerary days (Step 3) feed the photo manager's "Itinerary day" select.
  useEffect(() => {
    if (editingTripId) fetchTripItinerary(editingTripId)
  }, [editingTripId, fetchTripItinerary])

  // Departures decide the automatic "Past trip" badge (all dates passed) and
  // the warning when the trip is switched to Catalogue (no dates).
  const [departuresVersion, setDeparturesVersion] = useState(0)
  const [cancellingDepartures, setCancellingDepartures] = useState(false)
  useEffect(() => {
    if (!editingTripId) { setDepartures([]); return }
    let cancelled = false
    toursApi.list(0, 100, editingTripId)
      .then(list => { if (!cancelled) setDepartures(Array.isArray(list) ? list : []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [editingTripId, departuresVersion])

  // Platform tests 25/11 #1.2: a trip switched to "Catalogue — no dates" must
  // not keep live departures (the site would still treat it as dated). Offer
  // to cancel them — departures with bookings are never touched here.
  const liveDepartures = departures.filter(dep => dep && dep.departure_date && String(dep.status || 'scheduled').toLowerCase() !== 'cancelled')
  const cancellableDepartures = liveDepartures.filter(dep => !(Number(dep.booked_slots) > 0))
  async function cancelDepartures() {
    if (!cancellableDepartures.length) return
    if (!window.confirm(`Cancel ${cancellableDepartures.length} departure${cancellableDepartures.length === 1 ? '' : 's'} of this trip? They stay in Manage dates as "cancelled" (nothing is deleted).`)) return
    setCancellingDepartures(true)
    let done = 0
    for (const dep of cancellableDepartures) {
      try {
        await toursApi.update(dep.id, { status: 'cancelled' })
        done++
      } catch (err) {
        console.error('cancel departure failed', dep.id, err)
      }
    }
    setCancellingDepartures(false)
    setDeparturesVersion(v => v + 1)
    updateWizardData({ scheduledDepartures: Math.max(0, liveDepartures.length - done) })
    addToast?.({ type: done === cancellableDepartures.length ? 'success' : 'error', message: `${done} of ${cancellableDepartures.length} departure${cancellableDepartures.length === 1 ? '' : 's'} cancelled.` })
  }

  useEffect(() => {
    toursApi.listDestinations()
      .then(list => {
        // filter destinations to keep only those related to trips (trips or both)
        const tripList = (list || []).filter(dest => dest.destination_type === "trips" || dest.destination_type === "both")
        setDestinations(tripList)
      })
      .catch(() => setDestinations([]))

    // Default show on to 'trip'
    if (d.tripType !== "trip") {
      updateWizardData({ tripType: "trip" })
    }
  }, [])

  function set(key, val) { updateWizardData({ [key]: val }) }

  // ── Photos ──
  const galleryItems = galleryItemsOf(d)
  // Reads the latest store state so uploads finishing later never drop edits
  // made meanwhile (captions, order…). `gallery` + `coverImage` stay in sync
  // for the parts of the admin that still read them.
  function setGalleryItems(updater) {
    const current = galleryItemsOf(useTripsStore.getState().wizardData)
    const next = typeof updater === 'function' ? updater(current) : updater
    updateWizardData({ galleryItems: next, gallery: next.map(p => p.url), coverImage: next[0]?.url || '' })
  }
  const itineraryDays = editingTripId && tripItineraryTripId === editingTripId ? (tripItinerary || []) : []
  const dayOptions = (() => {
    const byIndex = new Map()
    for (const day of itineraryDays) {
      const n = Number(day?.day_number)
      if (!Number.isInteger(n) || n < 1 || byIndex.has(n - 1)) continue
      byIndex.set(n - 1, { value: n - 1, label: `Day ${n}${day.title ? ` — ${day.title}` : ''}` })
    }
    const list = Array.from(byIndex.values()).sort((a, b) => a.value - b.value)
    return list.length ? list : null
  })()

  // ── Programme PDFs (one per language) ──
  const programPdfs = normalizeProgramPdfs(d.programPdfs, d.programPdf)
  function setProgramPdf(lang, url) {
    const cur = useTripsStore.getState().wizardData
    const next = { ...normalizeProgramPdfs(cur.programPdfs, cur.programPdf), [lang]: url || null }
    updateWizardData({ programPdfs: next, programPdf: next.en || next.es || next.fr || '' })
  }

  async function handlePdfChange(e) {
    const file = e.target.files?.[0]
    const lang = pdfLangRef.current
    e.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setPdfErrors(prev => ({ ...prev, [lang]: 'Please choose a PDF file.' }))
      return
    }
    setPdfErrors(prev => ({ ...prev, [lang]: '' }))
    setPdfUploading(prev => ({ ...prev, [lang]: true }))
    try {
      const res = await itineraryDocsApi.upload(file)
      if (!res?.url) throw new Error('No URL returned')
      setProgramPdf(lang, res.url)
    } catch (err) {
      console.error('Programme PDF upload failed:', err)
      setPdfErrors(prev => ({ ...prev, [lang]: 'Upload failed — please try again.' }))
    } finally {
      setPdfUploading(prev => ({ ...prev, [lang]: false }))
    }
  }

  function choosePdf(lang) {
    pdfLangRef.current = lang
    pdfRef.current?.click()
  }

  const pastTrip = isPastTrip(d, departures)
  const rowStyle = { display: 'flex', alignItems: 'center', marginBottom: 20 }
  const labelStyle = { width: 150, flexShrink: 0, fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }

  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {/* Source itinerary (Itineraries → "Convert or connect to a trip") */}
        {d.sourceItineraryId && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, marginBottom: 24, fontSize: '0.75rem', color: '#1E40AF' }}>
            <Info size={15} style={{ flexShrink: 0 }} />
            <span style={{ minWidth: 0 }}>
              Created from itinerary:{' '}
              <a
                href={`/i/editor/itinerary/${encodeURIComponent(d.sourceItineraryId)}`}
                target="_blank"
                rel="noreferrer"
                style={{ fontWeight: 700, color: '#1D4ED8', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                {d.sourceItineraryName || 'Open itinerary'} <ExternalLink size={12} />
              </a>
            </span>
          </div>
        )}
        {/* Trip Title */}
        <div style={{ ...rowStyle, alignItems: 'flex-start' }}>
          <div style={{ ...labelStyle, paddingTop: 12 }}>Trip Title <span style={{ color: '#EF4444' }}>*</span></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ position: 'relative' }}>
              <input style={{ ...baseInput, width: '100%', paddingRight: 50, borderColor: basicsErrors.title ? '#EF4444' : '#E5E7EB' }} value={d.title || ''} onChange={e => set('title', e.target.value)} placeholder="e.g. Epic Japan Trip!" maxLength={70} />
              <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.7rem' }}>{(d.title || '').length}/70</span>
            </div>
            <FieldError msg={basicsErrors.title} />
          </div>
        </div>
        {/* Trip ID — free text, unique (platform tests 25/11 #1.4) */}
        <div style={{ ...rowStyle, alignItems: 'flex-start' }}>
          <div style={{ ...labelStyle, paddingTop: 12 }}>Trip ID</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, maxWidth: 420 }}>
              <input
                id="trip-ref-input"
                aria-label="Trip ID"
                aria-invalid={tripRefError ? true : undefined}
                aria-describedby="trip-ref-help"
                style={{ ...baseInput, width: '100%', background: '#fff', color: '#111', borderColor: tripRefError ? '#EF4444' : '#E5E7EB' }}
                value={d.tripRef || ''}
                onChange={e => set('tripRef', e.target.value)}
                placeholder={editingTripId ? 'e.g. T2610_China Trip' : 'e.g. T2610_China Trip — or leave empty'}
              />
            </div>
            <FieldError msg={tripRefError} />
            <span id="trip-ref-help" style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: 4, display: 'block' }}>
              {editingTripId
                ? 'Your own reference for this trip — any text. It must not be used by another trip. It is not part of the web address, so changing it breaks no link.'
                : 'Your own reference for this trip — any text, it must not be used by another trip. Leave it empty to get the next number automatically (e.g. TRIP 000402).'}
            </span>
          </div>
        </div>
        {/* Trip URL / Slug — QA 12/12 #7: the prefix (the configured website
            domain, without "https://") shrinks with the ellipsis at its START,
            so "/trips/" and the editable slug always stay visible; on very
            narrow widths the slug input wraps below it. */}
        <div style={{ ...rowStyle, alignItems: 'flex-start' }}>
          <div style={{ ...labelStyle, paddingTop: 10 }}>Trip URL</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
              <span
                data-testid="trip-url-prefix"
                title={`${tripOriginPrefix}/trips/`}
                style={{ flex: '0 1 auto', minWidth: 56, maxWidth: '45%', padding: '8px 10px', fontSize: '0.72rem', lineHeight: '1.6', color: '#6B7280', background: '#F3F4F6', borderRight: '1px solid #E5E7EB', userSelect: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', direction: 'rtl', textAlign: 'left', fontFamily: 'monospace' }}
              >
                {/* RTL + left-to-right marks: the ellipsis goes at the start. */}
                {'\u200E' + tripOriginPrefix.replace(/^https?:\/\//, '') + '/trips/\u200E'}
              </span>
              <input
                aria-label="Trip URL slug"
                style={{ flex: '1 1 0', minWidth: 96, border: 'none', outline: 'none', padding: '8px 10px', fontSize: '0.75rem', fontFamily: 'monospace', background: '#fff', color: '#111' }}
                value={d.slug !== undefined && d.slug !== '' ? d.slug : slugify(d.title || '')}
                onChange={e => {
                  const cleaned = extractSlug(e.target.value)
                  set('slug', cleaned)
                }}
                placeholder="e.g. hello"
              />
            </div>
            <span style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: 4, display: 'block' }}>
              Customize the public URL slug for this trip. Participants will access the trip at this URL.
            </span>
          </div>
        </div>
        {/* Destination */}
        <div style={{ ...rowStyle, alignItems: 'flex-start' }}>
          <div style={{ ...labelStyle, paddingTop: 12 }}>Destination <span style={{ color: '#EF4444' }}>*</span></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ position: 'relative' }}>
            <select
              style={{ ...baseSelect, width: '100%', paddingRight: 40, borderColor: basicsErrors.destination ? '#EF4444' : '#E5E7EB' }}
              value={d.destination || ''}
              onChange={e => {
                const name = e.target.value
                const match = destinations.find(dest => dest.name === name)
                updateWizardData({ destination: name, destinationId: match ? match.id : null })
              }}
            >
              <option value="">-- Select Destination --</option>
              {destinations.map(dest => (
                <option key={dest.id} value={dest.name}>{dest.name} ({dest.country})</option>
              ))}
            </select>
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', display: 'flex', pointerEvents: 'none' }}><MapPin size={16} /></span>
            </div>
            <FieldError msg={basicsErrors.destination} />
          </div>
        </div>
        {/* Show on (which public site lists this trip) */}
        <div style={rowStyle}>
          <div style={labelStyle}>Show on</div>
          <div style={{ position: 'relative', width: 200 }}>
            <select value="trip" disabled style={{ ...baseSelect, width: '100%', background: '#F3F4F6', color: '#4B5563', cursor: 'not-allowed' }}>
              <option value="trip">Trips site only</option>
            </select>
          </div>
        </div>
        {/* Trip type (stored as trip_metadata.tripOffered) */}
        <div style={{ ...rowStyle, alignItems: 'flex-start' }}>
          <div style={{ ...labelStyle, paddingTop: 11 }}>Trip type</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', width: 280, maxWidth: '100%', flexShrink: 0 }}>
                <select aria-label="Trip type" value={d.tripOffered || 'oneTime'} onChange={e => set('tripOffered', e.target.value)} style={{ ...baseSelect, width: '100%', paddingRight: 30 }}>
                  <option value="oneTime">Open trip — one-time dates</option>
                  <option value="recurring">Open trip — recurring dates</option>
                  <option value="catalogue">Catalogue — no dates</option>
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
              </div>
              {pastTrip && (
                <span
                  title="Set automatically: all of this trip's dates have passed. It cannot be changed here."
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.7rem', fontWeight: 700, color: '#1D4ED8', background: '#DBEAFE', border: '1px solid #BFDBFE', padding: '4px 10px', borderRadius: 12, cursor: 'default' }}
                >
                  <Clock size={12} /> Past trip (automatic)
                </span>
              )}
            </div>
            <HelpText>
              Open trips show their dates and appear in the homepage calendar. When all dates have passed the trip automatically becomes a Past trip. Catalogue trips never show dates.
            </HelpText>
          </div>
        </div>

        {/* Dates / Duration */}
        {(() => {
          const handleDateChange = (key, val) => {
            if (!val) {
              updateWizardData({ [key]: val })
              return
            }
            const nextData = { [key]: val }
            // Whole days between two "YYYY-MM-DD" (UTC, no DST / timezone drift).
            const dayNumber = (iso) => {
              const [y, m, dd] = isoDateOnly(iso).split('-').map(Number)
              return Date.UTC(y, m - 1, dd) / 86400000
            }
            if (key === 'startDate') {
              const curEnd = d.endDate
              if (curEnd) {
                if (isoDateOnly(curEnd) >= isoDateOnly(val)) {
                  nextData.duration = dayNumber(curEnd) - dayNumber(val) + 1
                } else {
                  // Admin picked a new start date later than current end date:
                  // Automatically adjust end date forward preserving duration (or default to 1 day)
                  const dur = (d.duration && d.duration > 0) ? d.duration : 1
                  nextData.endDate = addDaysISO(val, dur - 1)
                  nextData.duration = dur
                }
              }
            } else if (key === 'endDate') {
              const curStart = d.startDate
              if (curStart) {
                if (isoDateOnly(val) >= isoDateOnly(curStart)) {
                  nextData.duration = dayNumber(val) - dayNumber(curStart) + 1
                } else {
                  // Admin picked an end date earlier than start date:
                  // Move start date to match end date so duration is 1 day
                  nextData.startDate = val
                  nextData.duration = 1
                }
              }
            }
            updateWizardData(nextData)
          }

          if (d.tripOffered === 'catalogue') {
            return (
              <div style={{ ...rowStyle, alignItems: 'flex-start' }}>
                <div style={{ ...labelStyle, paddingTop: 11 }}>Duration (Days)</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <input
                    type="number"
                    min={1}
                    value={d.duration || ''}
                    onChange={e => set('duration', e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Optional, e.g. 7"
                    style={{ ...baseInput, width: 120 }}
                  />
                  <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>
                    Catalogue trip — kept in the inventory without dates. It is listed on the trips site as a Catalogue trip and never shows dates. Switch to "Open trip — one-time dates" when a departure is confirmed.
                  </p>
                  {liveDepartures.length > 0 && (
                    <div role="alert" data-testid="catalogue-departures-warning" style={{ marginTop: 10, padding: '10px 12px', border: '1px solid #FCD34D', background: '#FFFBEB', borderRadius: 8, fontSize: '0.72rem', color: '#92400E', lineHeight: 1.5 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 6 }}>
                        <AlertCircle size={14} /> This trip still has {liveDepartures.length} departure{liveDepartures.length === 1 ? '' : 's'} with dates
                      </div>
                      <p style={{ margin: '0 0 6px' }}>
                        A Catalogue trip shows no dates and cannot be booked online, so these departures should be cancelled:
                      </p>
                      <ul style={{ margin: '0 0 8px', paddingLeft: 18 }}>
                        {liveDepartures.map(dep => (
                          <li key={dep.id}>
                            {formatDateRange(dep.departure_date, dep.return_date, '—')}
                            {Number(dep.booked_slots) > 0
                              ? <strong> — {dep.booked_slots} booked: kept (handle the bookings in Manage dates first)</strong>
                              : ` — ${dep.status || 'scheduled'}, no bookings`}
                          </li>
                        ))}
                      </ul>
                      {cancellableDepartures.length > 0 && (
                        <button
                          type="button"
                          onClick={cancelDepartures}
                          disabled={cancellingDepartures}
                          style={{ height: 30, padding: '0 12px', borderRadius: 6, border: '1px solid #B45309', background: '#fff', color: '#92400E', fontFamily: 'inherit', fontSize: '0.72rem', fontWeight: 700, cursor: cancellingDepartures ? 'wait' : 'pointer' }}
                        >
                          {cancellingDepartures ? 'Cancelling…' : `Cancel ${cancellableDepartures.length} departure${cancellableDepartures.length === 1 ? '' : 's'} without bookings`}
                        </button>
                      )}
                    </div>
                  )}
                  <FieldError msg={basicsErrors.duration} />
                </div>
              </div>
            )
          }

          return d.tripOffered === 'oneTime' ? (
            <div style={rowStyle}>
              <div style={labelStyle}>Dates <span style={{ color: '#EF4444' }}>*</span></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <DateInput
                    aria-label="Start date"
                    value={d.startDate || ''}
                    onChange={e => handleDateChange('startDate', e.target.value)}
                    style={{ ...baseInput, flex: 1, minWidth: 130 }}
                  />
                  <span style={{ color: '#9CA3AF' }}>→</span>
                  <DateInput
                    aria-label="End date"
                    value={d.endDate || ''}
                    min={d.startDate || undefined}
                    onChange={e => handleDateChange('endDate', e.target.value)}
                    style={{ ...baseInput, flex: 1, minWidth: 130 }}
                  />
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>
                  {d.startDate && d.endDate
                    ? `${d.duration || 1} Day${(d.duration || 1) === 1 ? '' : 's'} duration — Calculated automatically.`
                    : 'Select start and end dates to calculate the trip duration.'}
                </p>
                <FieldError msg={basicsErrors.dates} />
              </div>
            </div>
          ) : (
            <div style={rowStyle}>
              <div style={labelStyle}>Duration (Days) <span style={{ color: '#EF4444' }}>*</span></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <input
                  type="number"
                  min={1}
                  value={d.duration || ''}
                  onChange={e => set('duration', Number(e.target.value))}
                  placeholder="e.g. 5"
                  style={{ ...baseInput, width: 120 }}
                />
                <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>
                  Specify how many days this recurring itinerary spans.
                </p>
                <FieldError msg={basicsErrors.duration} />
              </div>
            </div>
          )
        })()}
        {/* Photos (trip_metadata.galleryItems) */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 10 }}>Photos</label>
          <PhotoManager items={galleryItems} setItems={setGalleryItems} dayOptions={dayOptions} fallbackDayCount={60} />
          <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>
            JPG, PNG, WEBP up to 20MB — select or drop several photos at once. Drag a photo (or use the arrows) to change the order.
          </p>
          <HelpText style={{ marginTop: 4 }}>
            The cover is the first photo. All photos play as a slideshow at the top of the trip page (arrows, swipe, auto-advance). A photo linked to an itinerary day is shown when the visitor scrolls to that day; days without a linked photo use the gallery in order.
          </HelpText>
          {!dayOptions && galleryItems.length > 0 && (
            <HelpText style={{ marginTop: 4, color: '#9CA3AF' }}>
              {editingTripId
                ? 'This trip has no itinerary days yet (step 3), so Day 1–60 are offered.'
                : 'Itinerary days are added in step 3 after the first save, so Day 1–60 are offered for now.'}
            </HelpText>
          )}
        </div>
        {/* Programme PDF — one per language (trip_metadata.programPdfs) */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 10 }}>Programme (PDF)</label>
          <input ref={pdfRef} type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={handlePdfChange} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PROGRAM_PDF_SLOTS.map(({ lang, label }) => {
              const url = programPdfs[lang]
              const busy = !!pdfUploading[lang]
              return (
                <div key={lang}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', border: '1px solid #E5E7EB', borderRadius: 8, background: url ? '#F9FAFB' : '#fff' }}>
                    <span style={{ width: 64, flexShrink: 0, fontSize: '0.72rem', fontWeight: 700, color: '#374151' }}>{label}</span>
                    {url ? (
                      <>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#B91C1C' }}>PDF</span>
                        <a href={url} target="_blank" rel="noreferrer" style={{ flex: 1, minWidth: 0, fontSize: '0.75rem', color: '#2563EB', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {(() => { try { return decodeURIComponent(url.split('/').pop() || 'programme.pdf') } catch { return url.split('/').pop() || 'programme.pdf' } })()}
                        </a>
                      </>
                    ) : (
                      <span style={{ flex: 1, minWidth: 0, fontSize: '0.72rem', color: '#9CA3AF' }}>No PDF — generated automatically from the trip page</span>
                    )}
                    <button
                      type="button"
                      onClick={() => choosePdf(lang)}
                      disabled={busy}
                      aria-label={`${url ? 'Replace' : 'Upload'} the ${label} programme PDF`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px', border: '1.5px dashed #2563EB', borderRadius: 6, background: busy ? '#F9FAFB' : '#fff', color: busy ? '#9CA3AF' : '#2563EB', cursor: busy ? 'wait' : 'pointer', fontFamily: 'inherit', fontSize: '0.7rem', fontWeight: 600, flexShrink: 0 }}
                    >
                      <Upload size={13} />
                      {busy ? 'Uploading…' : url ? 'Replace' : 'Upload'}
                    </button>
                    {url && (
                      <button
                        type="button"
                        onClick={() => setProgramPdf(lang, null)}
                        aria-label={`Remove the ${label} programme PDF`}
                        style={{ border: 'none', background: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '0.72rem', flexShrink: 0 }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {pdfErrors[lang] && <p style={{ margin: '4px 0 0', fontSize: '0.7rem', color: '#EF4444', fontWeight: 600 }}>{pdfErrors[lang]}</p>}
                </div>
              )
            })}
          </div>
          <HelpText>
            Visitors download it from the 'Download the program' button on Open trips after leaving their email. If no PDF is uploaded for a language, a PDF is generated automatically from the trip page content.
          </HelpText>
        </div>
        {/* Group Size */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 10 }}>Group Size</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative', width: 110 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.75rem' }}>Min:</span>
              <input style={{ ...baseInput, width: '100%', paddingLeft: 42 }} type="number" min={1} value={d.groupSize?.min || 1} onChange={e => set('groupSize', { ...d.groupSize, min: Number(e.target.value) })} />
            </div>
            <div style={{ position: 'relative', width: 110 }}>
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.75rem' }}>Max:</span>
              <input style={{ ...baseInput, width: '100%', paddingLeft: 46 }} type="number" min={1} value={d.groupSize?.max || 20} onChange={e => set('groupSize', { ...d.groupSize, max: Number(e.target.value) })} />
            </div>
          </div>
        </div>
        {/* Waitlist when sold out */}
        <div style={rowStyle}>
          <div style={labelStyle}>Enable waitlist when sold out?</div>
          <YesNo value={d.waitlistEnabled || false} onChange={v => set('waitlistEnabled', v)} />
        </div>
        {/* Visibility */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 12 }}>Who can see your trip?</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {[
              { value: 'private', icon: <Lock size={18} />, title: 'Private', desc: 'Only people you invite via the private link' },
              { value: 'public', icon: <Unlock size={18} />, title: 'Public', desc: 'Indexed by search engines and shown on your profile' },
            ].map(opt => {
              const active = (d.visibility || 'public') === opt.value
              return (
                <button key={opt.value} onClick={() => set('visibility', opt.value)} style={{ padding: 20, borderRadius: 8, textAlign: 'left', cursor: 'pointer', border: active ? '1.5px solid #2563EB' : '1px solid #E5E7EB', background: '#fff', fontFamily: 'inherit' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: active ? '#2563EB' : '#374151' }}>{opt.title}</span>
                    <span style={{ color: active ? '#2563EB' : '#D1D5DB' }}>{opt.icon}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: active ? '#2563EB' : '#6B7280', lineHeight: 1.5 }}>{opt.desc}</p>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      <SideCard title="Create Your Booking Page">
        <p style={{ margin: '0 0 12px' }}>We will give you tips along the way. Use the preview button to see what your booking page looks like.</p>
        <p style={{ margin: 0 }}>Fields marked <span style={{ color: '#EF4444' }}>*</span> are required to publish.</p>
      </SideCard>
    </div>
  )
}

// ═══════════════════════════════════════════════════
// STEP 2 — TRIP PAGE
// ═══════════════════════════════════════════════════
// Items converted from itineraries are longer than the old 24 characters and
// could not be edited (platform tests 25/11 #2.3) — the counter stays.
const ITEM_TITLE_MAX = 120
const ITEM_DESCRIPTION_MAX = 200

const smallMoveBtn = (disabled) => ({
  border: '1px solid #E5E7EB',
  background: disabled ? '#F9FAFB' : '#fff',
  color: disabled ? '#D1D5DB' : '#4B5563',
  cursor: disabled ? 'not-allowed' : 'pointer',
  borderRadius: 3,
  padding: '2px 4px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  lineHeight: 1,
})

// Title + description as auto-growing text boxes (client feedback 05/12 #5):
// long texts wrap instead of being cut off by a one-line input.
const itemTextStyle = { width: '100%', minHeight: 42, padding: '10px 64px 10px 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', background: '#fff', overflowWrap: 'anywhere' }
const itemCounterStyle = { position: 'absolute', right: 10, bottom: 7, color: '#9CA3AF', fontSize: '0.68rem', pointerEvents: 'none', background: 'rgba(255,255,255,0.9)', paddingLeft: 4 }

function ItemRow({ item, index, count, handle, isDragging, onChange, onDelete, onMove, transferLabel, onTransfer, listLabel }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        padding: '10px 8px',
        borderRadius: 6,
        background: isDragging ? '#EFF6FF' : '#fff',
        borderBottom: '1px solid #F3F4F6',
        boxShadow: isDragging ? '0 4px 14px rgba(37,99,235,0.18)' : 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, paddingTop: 4 }}>
        <DragHandle handle={handle} isDragging={isDragging} label={`Drag "${item.label || 'item'}" to reorder${transferLabel ? ' or move it to another list' : ''}`} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <button type="button" title="Move up" aria-label={`Move "${item.label || 'item'}" up in ${listLabel}`} disabled={index === 0} onClick={() => onMove(index, index - 1)} style={smallMoveBtn(index === 0)}>
            <ChevronUp size={11} />
          </button>
          <button type="button" title="Move down" aria-label={`Move "${item.label || 'item'}" down in ${listLabel}`} disabled={index === count - 1} onClick={() => onMove(index, index + 1)} style={smallMoveBtn(index === count - 1)}>
            <ChevronDown size={11} />
          </button>
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ position: 'relative' }}>
          <AutoGrowTextarea
            singleLine
            value={item.label || ''}
            onChange={e => onChange({ label: e.target.value })}
            placeholder="Item title"
            aria-label={`${listLabel} item title`}
            maxLength={ITEM_TITLE_MAX}
            style={{ ...itemTextStyle, fontWeight: 600 }}
          />
          <span aria-hidden="true" style={itemCounterStyle}>
            {(item.label || '').length}/{ITEM_TITLE_MAX}
          </span>
        </div>
        <div style={{ position: 'relative' }}>
          <AutoGrowTextarea
            value={item.description || ''}
            onChange={e => onChange({ description: e.target.value })}
            placeholder="Item description (optional)"
            aria-label={`${listLabel} item description`}
            maxLength={ITEM_DESCRIPTION_MAX}
            style={{ ...itemTextStyle, fontSize: '0.78rem', color: '#4B5563' }}
          />
          <span aria-hidden="true" style={itemCounterStyle}>
            {(item.description || '').length}/{ITEM_DESCRIPTION_MAX}
          </span>
        </div>
        {onTransfer && transferLabel && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onTransfer}
              title={`Move to ${transferLabel}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#F0FDFA', border: '1px solid #CCFBF1', color: '#0D9488', borderRadius: 6, padding: '4px 9px', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}
            >
              <ArrowUpDown size={12} />
              To {transferLabel}
            </button>
          </div>
        )}
      </div>
      <button type="button" onClick={onDelete} title="Delete item" aria-label={`Delete "${item.label || 'item'}"`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', display: 'flex', flexShrink: 0, padding: 4, marginTop: 8 }}>
        <Trash2 size={16} />
      </button>
    </div>
  )
}

function ItemContainer({ id, items, emptyText, children }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      data-item-list={id}
      style={{
        borderRadius: 8,
        padding: isOver ? '8px 10px' : '2px 0',
        background: isOver ? '#F0F7FF' : 'transparent',
        border: isOver ? '1.5px dashed #2563EB' : '1.5px dashed transparent',
        transition: 'background 0.15s, border-color 0.15s, padding 0.15s',
        minHeight: 56,
      }}
    >
      {items.length === 0 && (
        <div style={{ padding: '16px 12px', textAlign: 'center', color: '#9CA3AF', fontSize: '0.78rem', background: '#F9FAFB', borderRadius: 6, border: '1px dashed #E5E7EB', marginBottom: 10 }}>
          {emptyText}
        </div>
      )}
      <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </div>
  )
}

/**
 * Several item lists sharing one drag & drop area: items can be reordered in
 * a list and dragged between the lists of the same board (Included ⇄ Not
 * included). Lists on another board (Highlights) can never receive them.
 * `lists` = { [listId]: items }, `onChange(nextLists)` gets every list.
 */
function SortableItemBoard({ sections, lists, onChange }) {
  const sensors = useDndSensors()
  const [activeId, setActiveId] = useState(null)
  const snapshot = useRef(null)
  const listIds = sections.map(s => s.id)
  const collision = pointerFirstCollision(id => listIds.includes(id))

  const findList = (id) => {
    if (listIds.includes(id)) return id
    return listIds.find(key => (lists[key] || []).some(it => it.id === id))
  }
  const update = (key, items) => onChange({ ...lists, [key]: items })
  const moveWithin = (key, from, to) => {
    const items = lists[key] || []
    if (to < 0 || to >= items.length) return
    update(key, arrayMove(items, from, to))
  }
  const transfer = (fromKey, index, toKey) => {
    const src = [...(lists[fromKey] || [])]
    const [moved] = src.splice(index, 1)
    if (!moved) return
    onChange({ ...lists, [fromKey]: src, [toKey]: [...(lists[toKey] || []), moved] })
  }

  const handleDragOver = ({ active, over }) => {
    if (!over) return
    const fromKey = findList(active.id)
    const toKey = findList(over.id)
    if (!fromKey || !toKey || fromKey === toKey) return
    const fromItems = lists[fromKey] || []
    const toItems = lists[toKey] || []
    const moving = fromItems.find(it => it.id === active.id)
    if (!moving) return
    let index = toItems.length
    if (!listIds.includes(over.id)) {
      const overIndex = toItems.findIndex(it => it.id === over.id)
      const translated = active.rect.current.translated
      const below = translated && over.rect ? translated.top > over.rect.top + over.rect.height / 2 : false
      index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : toItems.length
    }
    onChange({
      ...lists,
      [fromKey]: fromItems.filter(it => it.id !== active.id),
      [toKey]: [...toItems.slice(0, index), moving, ...toItems.slice(index)],
    })
  }

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null)
    snapshot.current = null
    if (!over) return
    const fromKey = findList(active.id)
    const toKey = findList(over.id)
    if (!fromKey || fromKey !== toKey) return
    const items = lists[fromKey] || []
    const oldIndex = items.findIndex(it => it.id === active.id)
    const newIndex = listIds.includes(over.id) ? items.length - 1 : items.findIndex(it => it.id === over.id)
    if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) update(fromKey, arrayMove(items, oldIndex, newIndex))
  }

  const activeItem = activeId ? listIds.map(k => (lists[k] || []).find(it => it.id === activeId)).find(Boolean) : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={({ active }) => { setActiveId(active.id); snapshot.current = lists }}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => { setActiveId(null); if (snapshot.current) onChange(snapshot.current); snapshot.current = null }}
    >
      {sections.map(section => {
        const items = lists[section.id] || []
        return (
          <div key={section.id} style={{ marginBottom: 32, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 12 }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', margin: 0 }}>{section.title}</label>
              {section.hint && <span style={{ fontSize: '0.72rem', color: '#6B7280' }}>{section.hint}</span>}
            </div>
            <ItemContainer id={section.id} items={items} emptyText={section.emptyText}>
              {items.map((item, i) => (
                <SortableRow key={item.id} id={item.id} data={{ list: section.id }}>
                  {({ handle, isDragging }) => (
                    <ItemRow
                      item={item}
                      index={i}
                      count={items.length}
                      handle={handle}
                      isDragging={isDragging}
                      listLabel={section.title}
                      onChange={patch => update(section.id, items.map((it, idx) => idx === i ? { ...it, ...patch } : it))}
                      onDelete={() => update(section.id, items.filter((_, idx) => idx !== i))}
                      onMove={(from, to) => moveWithin(section.id, from, to)}
                      transferLabel={section.transferLabel}
                      onTransfer={section.transferTo ? () => transfer(section.id, i, section.transferTo) : undefined}
                    />
                  )}
                </SortableRow>
              ))}
            </ItemContainer>
            <button
              type="button"
              onClick={() => update(section.id, [...items, { id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: '', description: '' }])}
              style={{ marginTop: 14, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}
            >
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
              <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>{section.addLabel}</span>
            </button>
          </div>
        )
      })}
      <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
        {activeItem ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 6, background: '#fff', border: '1px solid #BFDBFE', boxShadow: '0 10px 24px rgba(15,23,42,0.18)', cursor: 'grabbing', fontSize: '0.8rem', color: '#111' }}>
            <GripVertical size={16} color="#2563EB" />
            <strong style={{ fontWeight: 600 }}>{activeItem.label || 'Item'}</strong>
            {activeItem.description && <span style={{ color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeItem.description}</span>}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function HotelCard({ hotel, onChange, onDelete }) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const addToast = useTripsStore(st => st.addToast)

  async function handleImage(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadsApi.upload(file)
      onChange({ ...hotel, image: res.url })
    } catch (err) {
      console.error('Hotel image upload failed:', err)
      // It failed silently (QA 12/12 batch 2 #1): say why.
      addToast?.({ type: 'error', message: `Hotel image upload failed: ${err?.message || 'unknown error'}` })
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div style={{ display: 'flex', gap: 14, padding: 14, border: '1px solid #E5E7EB', borderRadius: 8, marginBottom: 12 }}>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImage} />
      <div
        onClick={() => fileRef.current?.click()}
        style={{ width: 96, height: 96, flexShrink: 0, borderRadius: 8, overflow: 'hidden', cursor: 'pointer', position: 'relative', background: '#F9FAFB', border: '1.5px dashed #D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        {hotel.image ? (
          <img src={hotel.image} alt={hotel.title || 'Hotel'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span style={{ fontSize: '0.65rem', color: '#9CA3AF', textAlign: 'center', padding: 4 }}>{uploading ? 'Uploading…' : 'Add photo'}</span>
        )}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input value={hotel.title || ''} onChange={e => onChange({ ...hotel, title: e.target.value })} placeholder="Hotel name" style={{ ...baseInput, width: '100%' }} />
        <input value={hotel.location || ''} onChange={e => onChange({ ...hotel, location: e.target.value })} placeholder="Location (e.g. Alfama, Lisbon)" style={{ ...baseInput, width: '100%' }} />
        <input value={hotel.price || ''} onChange={e => onChange({ ...hotel, price: e.target.value })} placeholder="Price (e.g. € 180 / night)" style={{ ...baseInput, width: '100%' }} />
        <select value={hotel.rating || ''} onChange={e => onChange({ ...hotel, rating: e.target.value })} style={{ ...baseInput, width: '100%' }}>
          <option value="">Rating (select star tier)</option>
          <option value="3*">3* — Comfort</option>
          <option value="4*">4* — Superior</option>
          <option value="5*">5* — Luxury</option>
        </select>
      </div>
      <button onClick={onDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignSelf: 'flex-start' }}><Trash2 size={15} /></button>
    </div>
  )
}

function HotelList({ hotels, setHotels }) {
  return (
    <div>
      {hotels.map((hotel, i) => (
        <HotelCard
          key={hotel.id || i}
          hotel={hotel}
          onChange={h => setHotels(hotels.map((x, idx) => idx === i ? h : x))}
          onDelete={() => setHotels(hotels.filter((_, idx) => idx !== i))}
        />
      ))}
      <button onClick={() => setHotels([...hotels, { id: `hotel-${Date.now()}`, image: '', title: '', location: '', price: '', rating: '' }])} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
        <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>Add hotel</span>
      </button>
    </div>
  )
}

const TRANSPORT_MODES = ['FLIGHTS', 'TRAIN', 'CAR']

function TransportOptionRow({ option, onChange, onDelete }) {
  return (
    <div style={{ display: 'flex', gap: 10, padding: 14, border: '1px solid #E5E7EB', borderRadius: 8, marginBottom: 12, alignItems: 'center' }}>
      <select value={option.mode || 'FLIGHTS'} onChange={e => onChange({ ...option, mode: e.target.value })} style={{ ...baseInput, width: 120, flexShrink: 0 }}>
        {TRANSPORT_MODES.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <input value={option.departureCity || ''} onChange={e => onChange({ ...option, departureCity: e.target.value })} placeholder="Departure city (e.g. London)" style={{ ...baseInput, flex: 1 }} />
      <input value={option.price || ''} onChange={e => onChange({ ...option, price: e.target.value })} placeholder="Price (e.g. € 220)" style={{ ...baseInput, width: 160 }} />
      <button onClick={onDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', flexShrink: 0 }}><Trash2 size={15} /></button>
    </div>
  )
}

function TransportList({ transport, setTransport }) {
  return (
    <div>
      {transport.map((option, i) => (
        <TransportOptionRow
          key={option.id || i}
          option={option}
          onChange={o => setTransport(transport.map((x, idx) => idx === i ? o : x))}
          onDelete={() => setTransport(transport.filter((_, idx) => idx !== i))}
        />
      ))}
      <button onClick={() => setTransport([...transport, { id: `transport-${Date.now()}`, mode: 'FLIGHTS', departureCity: '', price: '' }])} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
        <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>Add transport option</span>
      </button>
    </div>
  )
}

function CustomParagraph({ para, index, total, updatePara, deletePara, onMoveUp, onMoveDown }) {
  const [open, setOpen] = useState(true)
  const moveBtn = (disabled) => ({ border: '1px solid #E5E7EB', background: disabled ? '#F9FAFB' : '#fff', color: disabled ? '#D1D5DB' : '#4B5563', cursor: disabled ? 'not-allowed' : 'pointer', borderRadius: 4, width: 24, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 })
  const name = `Paragraph ${index + 1}`
  return (
    <div style={{ paddingBottom: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" onClick={onMoveUp} disabled={index === 0} aria-label={`Move ${name} up`} title="Move up" style={moveBtn(index === 0)}>
              <ChevronUp size={13} />
            </button>
            <button type="button" onClick={onMoveDown} disabled={index === total - 1} aria-label={`Move ${name} down`} title="Move down" style={moveBtn(index === total - 1)}>
              <ChevronDown size={13} />
            </button>
          </div>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {name}{para.title ? ` — ${para.title}` : ''}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          <button type="button" onClick={() => setOpen(!open)} aria-label={open ? `Collapse ${name}` : `Expand ${name}`} aria-expanded={open} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}>{open ? '∧' : '∨'}</button>
          <button type="button" onClick={deletePara} aria-label={`Delete ${name}`} title="Delete paragraph" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex' }}><Trash2 size={14} /></button>
        </div>
      </div>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input value={para.title || ''} onChange={e => updatePara({ ...para, title: e.target.value })} placeholder="Paragraph title (e.g. Food)" aria-label={`${name} title`} style={{ ...baseInput, width: '100%' }} />
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <RichTextEditor
              value={para.contentHtml || plainTextToRichHtml(para.content || '')}
              onChange={html => updatePara({ ...para, contentHtml: html, content: richHtmlToPlainText(html) })}
              placeholder="Enter your custom paragraph here"
              minHeight={100}
              ariaLabel={`${name} text`}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// "About this trip" (QA 12/12 #8): the phrase the trips website turns into the
// programme download link (artchitectours-grid-journey src/lib/richText.ts
// PROGRAMME_PHRASE — keep the two in step), and the toolbar button inserting it.
const PROGRAMME_LINK_TEXT = 'Click to download the Programme'
const PROGRAMME_PHRASE = /(click (?:here )?to download (?:the )?(?:updated )?program(?:me)?(?: of the trip)?|haz clic (?:aquí )?para descargar el programa(?: del viaje)?|pulsa (?:aquí )?para descargar el programa(?: del viaje)?|descarga(?:r)? el programa(?: del viaje)?|cliquez (?:ici )?pour télécharger le programme(?: du voyage)?|télécharge(?:z|r) le programme(?: du voyage)?|clica (?:aquí )?per descarregar el programa(?: del viatge)?)/i
const PROGRAMME_LINK_TOOL = {
  key: 'programme-link',
  label: 'Insert programme download link',
  text: 'Programme link',
  icon: FileDown,
  insertText: PROGRAMME_LINK_TEXT,
}

function Step2TripPage() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const set = (key, val) => updateWizardData({ [key]: val })
  const includedItems = d.includedItems || []
  const notIncludedItems = d.notIncludedItems || []
  const highlights = d.highlights || []
  const hotels = d.hotels || []
  const transport = d.transport || []
  const customParagraphs = d.customParagraphs || []
  // QA 12/12 #8: the programme phrase is used (About or a custom paragraph)
  // but no programme PDF is uploaded in any language.
  const hasProgrammePdf = Object.values(normalizeProgramPdfs(d.programPdfs, d.programPdf)).some(Boolean)
  const programmeLinkWithoutPdf = !hasProgrammePdf && [
    d.aboutHtml ? richHtmlToPlainText(d.aboutHtml) : d.about,
    ...customParagraphs.map(p => (p.contentHtml ? richHtmlToPlainText(p.contentHtml) : p.content)),
  ].some(text => PROGRAMME_PHRASE.test(String(text || '')))

  // Every item needs a unique id for drag & drop (older trips may lack one).
  useEffect(() => {
    const taken = new Set()
    const inc = ensureItemIds(includedItems, 'inc', taken)
    const exc = ensureItemIds(notIncludedItems, 'exc', taken)
    const hig = ensureItemIds(highlights, 'hl', new Set())
    if (inc.changed || exc.changed || hig.changed) {
      updateWizardData({ includedItems: inc.list, notIncludedItems: exc.list, highlights: hig.list })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Custom paragraphs — always edit the latest list in the store (the rich
  // text editors report changes from DOM events).
  const latestParagraphs = () => useTripsStore.getState().wizardData.customParagraphs || []
  const updateParagraph = (index, para) => set('customParagraphs', latestParagraphs().map((it, idx) => idx === index ? para : it))
  const deleteParagraph = (index) => set('customParagraphs', latestParagraphs().filter((_, idx) => idx !== index))
  const moveParagraph = (from, to) => {
    const list = [...latestParagraphs()]
    if (to < 0 || to >= list.length) return
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
    set('customParagraphs', list.map((p, i) => (p.id ? p : { ...p, id: `para-${Date.now()}-${i}` })))
  }

  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {/* Banner */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: '#F0FDFA', border: '1px solid #CCFBF1', borderRadius: 8, marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.65rem', fontWeight: 700, color: '#0D9488', background: '#CCFBF1', padding: '3px 8px', borderRadius: 4 }}>New <Sparkles size={11} style={{ marginLeft: 4 }} /></span>
            <span style={{ fontSize: '0.75rem', color: '#111', fontWeight: 500 }}>Build stunning trip pages in minutes</span>
          </div>
        </div>
        {/* About (trip_metadata.aboutHtml + plain-text about/description) */}
        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151' }}>About this trip</span>
          </div>
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <RichTextEditor
              value={d.aboutHtml || plainTextToRichHtml(d.about || '')}
              onChange={html => updateWizardData({ aboutHtml: html, about: richHtmlToPlainText(html) })}
              placeholder="Enter a short overview of the trip"
              minHeight={130}
              ariaLabel="About this trip"
              extraTools={[PROGRAMME_LINK_TOOL]}
            />
          </div>
          <HelpText>
            Shown under the trip title on the website. “{PROGRAMME_LINK_TEXT}” becomes the programme download link — use the “Programme link” button to insert it.
          </HelpText>
          {programmeLinkWithoutPdf && (
            <div role="alert" data-testid="programme-link-no-pdf" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 10, padding: '10px 12px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 6, fontSize: '0.75rem', color: '#92400E', lineHeight: 1.5 }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                The text links to the programme download, but no programme PDF is uploaded for this trip (Basics → Programme PDF). Visitors will receive a programme generated automatically from the itinerary.
              </span>
            </div>
          )}
        </div>
        {/* Custom paragraphs (trip_metadata.customParagraphs) */}
        <HelpText style={{ margin: '0 0 16px' }}>Custom paragraphs appear under 'About this trip', in this order.</HelpText>
        {customParagraphs.map((para, i) => (
          <CustomParagraph
            key={para.id || i}
            para={para}
            index={i}
            total={customParagraphs.length}
            updatePara={p => updateParagraph(i, p)}
            deletePara={() => deleteParagraph(i)}
            onMoveUp={() => moveParagraph(i, i - 1)}
            onMoveDown={() => moveParagraph(i, i + 1)}
          />
        ))}
        <button onClick={() => set('customParagraphs', [...latestParagraphs(), { id: `para-${Date.now()}`, title: '', content: '', contentHtml: '' }])} style={{ marginBottom: 32, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
          <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>Add custom paragraph</span>
        </button>
        {/* What's Included / Not included: one drag & drop board, items can
            move between the two lists (platform tests 25/11 #2.1). */}
        <SortableItemBoard
          lists={{ included: includedItems, notIncluded: notIncludedItems }}
          onChange={next => updateWizardData({ includedItems: next.included, notIncludedItems: next.notIncluded })}
          sections={[
            { id: 'included', title: "What's Included?", addLabel: 'Add included item', transferTo: 'notIncluded', transferLabel: 'Not Included', hint: 'Drag the grip to reorder or to move an item to "not included"', emptyText: 'No items yet. Drag items here from "not included" or click "Add included item".' },
            { id: 'notIncluded', title: "What's not included?", addLabel: 'Add not included item', transferTo: 'included', transferLabel: 'Included', hint: 'Drag the grip to reorder or to move an item to "included"', emptyText: 'No items yet. Drag items here from "included" or click "Add not included item".' },
          ]}
        />
        {/* Highlights: its own board — never mixes with Included / Not included. */}
        <SortableItemBoard
          lists={{ highlights }}
          onChange={next => set('highlights', next.highlights)}
          sections={[
            { id: 'highlights', title: 'Highlights', addLabel: 'Add highlight', hint: 'Drag the grip to reorder', emptyText: 'No highlights yet. Click "Add highlight".' },
          ]}
        />
        {/* Hotels */}
        <div style={{ marginBottom: 32, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 14 }}>Hotels</label>
          <HotelList hotels={hotels} setHotels={items => set('hotels', items)} />
          {/* trip_metadata.allowOwnAccommodation */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: 18, padding: '12px 14px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#F9FAFB' }}>
            <ToggleSwitch
              id="allow-own-accommodation"
              checked={!!d.allowOwnAccommodation}
              onChange={v => set('allowOwnAccommodation', v)}
              label="Show the 'arrange your own hotel' note on the trip page"
            />
            <label htmlFor="allow-own-accommodation" style={{ fontSize: '0.75rem', color: '#374151', lineHeight: 1.5, cursor: 'pointer' }}>
              Show the 'arrange your own hotel' note on the trip page (Catalogue / tailor-made trips only — never shown on Open trips)
            </label>
          </div>
          {d.allowOwnAccommodation && d.tripOffered !== 'catalogue' && (
            <HelpText style={{ color: '#B45309' }}>
              This trip's type is an Open trip (Trip Basics → Trip type), so the note is not shown on its page.
            </HelpText>
          )}
        </div>
        {/* Transport */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 14 }}>Transport</label>
          <TransportList transport={transport} setTransport={items => set('transport', items)} />
        </div>
      </div>
      <SideCard title="Included Items">
        <p>Add any included items (e.g. Accommodation, Food, Drinks, Internal Flights, Classes, Attractions).</p>
        <p style={{ marginTop: 12 }}>Highlights, hotels and transport options show up on the public trip page's Highlights, Hotels and Transport tabs.</p>
      </SideCard>
    </div>
  )
}

// ═══════════════════════════════════════════════════
// STEP 3 — PACKAGES
// ═══════════════════════════════════════════════════
function PackageForm({ pkg, onChange, onDelete, isLast, resources = [], tripId }) {
  const { wizardData } = useTripsStore()
  const [open, setOpen] = useState(true)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const fieldId = useId()
  const up = (field, val) => onChange({ ...pkg, [field]: val })

  const depositLabel = pkg.depositAmount && pkg.installmentCount
    ? `${pkg.currency || 'USD'} ${pkg.depositAmount} Deposit / ${pkg.installmentCount} Payments`
    : null

  // Real / reduced / club prices (client feedback 05/12 #2, #4).
  const currency = pkg.currency || 'USD'
  const fullNum = priceNumber(pkg.fullPrice)
  const reducedNum = priceNumber(pkg.reducedPrice)
  const clubNum = priceNumber(pkg.clubPrice)
  const reducedInvalid = reducedNum !== null && fullNum !== null && reducedNum >= fullNum
  const reducedWithoutFull = reducedNum !== null && fullNum === null
  const clubNotLower = clubNum !== null && fullNum !== null && clubNum >= fullNum
  // What a booking is charged: the reduced price when it is published.
  const priceDisplay = normalizePriceDisplay(wizardData.priceDisplay)
  const chargedPrice = (priceDisplay === 'reduced' || priceDisplay === 'all') && reducedNum !== null && fullNum !== null && reducedNum < fullNum
    ? reducedNum
    : Number(pkg.fullPrice || pkg.price || 0)
  const optionalPriceValue = (v) => (v === null || v === undefined ? '' : v)
  const smallLabel = { display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }
  const reducedWarnId = `${fieldId}-reduced-warn`

  return (
    <div style={{ paddingBottom: isLast ? 0 : 28, borderBottom: isLast ? 'none' : '1px solid #E5E7EB', marginBottom: isLast ? 0 : 28 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151' }}>{pkg.name || 'Package name'}</span>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}>{open ? '∧' : '∨'}</button>
          {onDelete && <button onClick={onDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex' }}><Trash2 size={14} /></button>}
        </div>
      </div>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* Name */}
          <div style={{ position: 'relative' }}>
            <input value={pkg.name || ''} onChange={e => up('name', e.target.value)} placeholder="Enter package name (e.g. Single Room)" style={{ ...baseInput, width: '100%', paddingRight: 40 }} maxLength={40} />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.7rem' }}>{(pkg.name || '').length}/40</span>
          </div>
          {/* Description */}
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <RichToolbar />
            <textarea value={pkg.description || ''} onChange={e => up('description', e.target.value)} placeholder="Package description (optional)" rows={3} style={{ width: '100%', padding: 14, border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
          </div>
          {/* Prices per person: real (full) + optional reduced / club */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Prices per person</label>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 6 }}>
              <div>
                <label htmlFor={`${fieldId}-full`} style={smallLabel}>Full price (real price)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input id={`${fieldId}-full`} type="number" value={pkg.fullPrice || ''} onChange={e => up('fullPrice', e.target.value)} placeholder="0" style={{ ...baseInput, width: 130 }} min={0} />
                  <div style={{ position: 'relative', width: 90 }}>
                    <select value={currency} onChange={e => up('currency', e.target.value)} aria-label="Currency" style={{ ...baseSelect, width: '100%' }}>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                    <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
                  </div>
                </div>
              </div>
              <div>
                <label htmlFor={`${fieldId}-reduced`} style={smallLabel}>Reduced price <span style={{ fontWeight: 400, color: '#9CA3AF' }}>(optional)</span></label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    id={`${fieldId}-reduced`}
                    type="number"
                    min={0}
                    value={optionalPriceValue(pkg.reducedPrice)}
                    onChange={e => up('reducedPrice', e.target.value)}
                    placeholder="-"
                    aria-invalid={reducedInvalid || reducedWithoutFull}
                    aria-describedby={reducedInvalid || reducedWithoutFull ? reducedWarnId : undefined}
                    style={{ ...baseInput, width: 120, borderColor: reducedInvalid || reducedWithoutFull ? '#F59E0B' : '#E5E7EB' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6B7280' }}>{currency}</span>
                </div>
              </div>
              <div>
                <label htmlFor={`${fieldId}-club`} style={smallLabel}>Club price <span style={{ fontWeight: 400, color: '#9CA3AF' }}>(optional)</span></label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    id={`${fieldId}-club`}
                    type="number"
                    min={0}
                    value={optionalPriceValue(pkg.clubPrice)}
                    onChange={e => up('clubPrice', e.target.value)}
                    placeholder="-"
                    style={{ ...baseInput, width: 120 }}
                  />
                  <span style={{ fontSize: '0.72rem', color: '#6B7280' }}>{currency}</span>
                </div>
              </div>
            </div>
            {reducedInvalid && (
              <p id={reducedWarnId} role="alert" style={{ margin: '4px 0 0', fontSize: '0.7rem', color: '#B45309', fontWeight: 600 }}>
                The reduced price must be lower than the full price ({currency} {fullNum}). Until it is, the website ignores it.
              </p>
            )}
            {reducedWithoutFull && (
              <p id={reducedWarnId} role="alert" style={{ margin: '4px 0 0', fontSize: '0.7rem', color: '#B45309', fontWeight: 600 }}>
                Enter the full price too: a reduced price is shown next to the crossed-out full price.
              </p>
            )}
            {clubNotLower && (
              <p style={{ margin: '4px 0 0', fontSize: '0.7rem', color: '#6B7280' }}>
                Note: this Club price is not lower than the full price.
              </p>
            )}
            <HelpText style={{ margin: '4px 0 12px' }}>
              Which of these prices the website shows is chosen under "Published price" below the packages. When the reduced price is published, bookings are charged the reduced price; the Club price is shown for information only.
            </HelpText>
            {/* Package type & min/max pax */}
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>Room Type / Style</label>
                <div style={{ position: 'relative', width: 140 }}>
                  <select value={pkg.type || 'Shared'} onChange={e => up('type', e.target.value)} style={{ ...baseSelect, width: '100%' }}>
                    <option value="Shared">Shared</option>
                    <option value="Private">Private</option>
                  </select>
                  <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>Min Pax</label>
                <input type="number" min={1} value={pkg.min_pax || ''} onChange={e => {
                  const val = e.target.value === '' ? '' : Number(e.target.value);
                  onChange({ ...pkg, min_pax: val, participantsMin: val });
                }} placeholder="e.g. 2" style={{ ...baseInput, width: 90 }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>Max Pax</label>
                <input type="number" min={1} value={pkg.max_pax || ''} onChange={e => up('max_pax', e.target.value === '' ? '' : Number(e.target.value))} placeholder="e.g. 2" style={{ ...baseInput, width: 90 }} />
              </div>
            </div>
          </div>
          {/* Deposit / Payment Plan */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Add Deposit / Payment Plan</label>
            <YesNo
              value={pkg.installmentEnabled || false}
              onChange={v => {
                if (v) {
                  onChange({ ...pkg, installmentEnabled: true })
                  setShowPaymentModal(true)
                } else {
                  onChange({
                    ...pkg,
                    installmentEnabled: false,
                    depositAmount: '',
                    installmentCount: '',
                    paymentPlan: null,
                  })
                }
              }}
            />
            {pkg.installmentEnabled && (
              <div style={{ marginTop: 12 }}>
                {pkg.depositAmount || pkg.paymentPlan ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#F9FAFB' }}>
                    <span style={{ fontSize: '0.8rem', color: '#374151', fontWeight: 600 }}>
                      {depositLabel || `${pkg.currency || 'USD'} ${pkg.depositAmount || 0} Deposit / ${pkg.installmentCount || 1} Payments`}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button
                        type="button"
                        title="Edit Payment Plan"
                        onClick={() => setShowPaymentModal(true)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2563EB', display: 'flex', padding: 4 }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title="Delete Payment Plan"
                        onClick={() => {
                          onChange({
                            ...pkg,
                            installmentEnabled: false,
                            depositAmount: '',
                            installmentCount: '',
                            paymentPlan: null,
                          })
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', display: 'flex', padding: 4 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    style={{ height: 36, padding: '0 16px', borderRadius: 6, border: '1px solid #2563EB', background: '#FFF', color: '#2563EB', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}
                  >
                    Configure Payment Plan
                  </button>
                )}
              </div>
            )}

            <PaymentPlanModal
              isOpen={showPaymentModal}
              onClose={() => {
                setShowPaymentModal(false)
                if (!pkg.depositAmount && !pkg.paymentPlan) {
                  onChange({ ...pkg, installmentEnabled: false })
                }
              }}
              initialPlan={pkg.paymentPlan || { depositAmount: pkg.depositAmount, numberOfPayments: pkg.installmentCount }}
              packagePrice={chargedPrice}
              currency={pkg.currency || 'USD'}
              onSave={(planData) => {
                onChange({
                  ...pkg,
                  installmentEnabled: true,
                  depositAmount: planData.depositAmount,
                  installmentCount: planData.numberOfPayments,
                  paymentPlan: planData,
                })
                setShowPaymentModal(false)
              }}
            />
          </div>
          {/* Connect resources */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Connect resources to a package?</label>
            <YesNo value={pkg.connectResources || false} onChange={v => up('connectResources', v)} />
            {pkg.connectResources && (
              <div style={{ marginTop: 10 }}>
                {resources.length > 0 ? (
                  <div style={{ position: 'relative', width: '100%' }}>
                    <select
                      value={pkg.resourceId || ''}
                      onChange={e => {
                        const r = resources.find(x => x.id === e.target.value)
                        onChange({ ...pkg, resourceId: r?.id || '', resourceName: r?.name || '' })
                      }}
                      style={{ ...baseSelect, width: '100%' }}
                    >
                      <option value="">Select a resource…</option>
                      {resources.map(r => (
                        <option key={r.id} value={r.id}>{r.name} ({r.resource_type})</option>
                      ))}
                    </select>
                    <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
                  </div>
                ) : (
                  <>
                    <input value={pkg.resourceName || ''} onChange={e => up('resourceName', e.target.value)} placeholder="Resource name (e.g. Hotel Barcelona, Guide Name)" style={{ ...baseInput, width: '100%' }} />
                    <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>
                      {tripId ? 'No resources in your inventory yet — add them under Resources, or leave this as a plain label.' : 'Save this trip as a draft to link real resources from your inventory instead of a plain label.'}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
          {/* Availability */}
          <div>
            <InfoLabel text="Availability" />
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 160 }}>
                <select value={pkg.availability || 'Unlimited'} onChange={e => up('availability', e.target.value)} style={{ ...baseSelect, width: '100%' }}>
                  <option value="Unlimited">Unlimited</option>
                  <option value="Limited">Limited</option>
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
              </div>
              {pkg.availability === 'Limited' && (
                <input type="number" value={pkg.availabilityCount || ''} onChange={e => up('availabilityCount', Number(e.target.value))} placeholder="Max spots" min={0} style={{ ...baseInput, width: 110 }} />
              )}
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>{pkg.sold || 0} sold</span>
            </div>
          </div>
          {/* Participants per booking */}
          <div>
            <InfoLabel text="Participants per booking" />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 90 }}>
                <select value={pkg.participantsMin || 1} onChange={e => up('participantsMin', Number(e.target.value))} style={{ ...baseSelect, width: '100%' }}>
                  {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>min per booking</span>
            </div>
          </div>
          {/* Booking deadline */}
        <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Is there a booking deadline?</label>
            <YesNo value={pkg.hasBookingDeadline || false} onChange={v => up('hasBookingDeadline', v)} />
            {pkg.hasBookingDeadline && (
              <div style={{ marginTop: 10 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', color: '#6B7280', marginBottom: 4 }}>Deadline date</label>
                <DateInput
                  aria-label="Booking deadline"
                  value={pkg.bookingDeadlineDate || ''}
                  max={wizardData.startDate || undefined}
                  onChange={e => up('bookingDeadlineDate', e.target.value)}
                  style={{ ...baseInput, width: 200 }}
                />
                {wizardData.startDate && (
                  <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>Must be on or before the trip start date ({formatDate(wizardData.startDate)}).</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function AddonRow({ addon, onChange, onDelete, handle, isDragging }) {
  const { wizardData } = useTripsStore()
  const [expanded, setExpanded] = useState(true)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const up = (field, val) => onChange({ ...addon, [field]: val })

  const depositLabel = addon.depositAmount && addon.installmentCount
    ? `${addon.depositAmount} Deposit / ${addon.installmentCount} Payments`
    : null

  return (
    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', cursor: 'pointer', borderBottom: expanded ? '1px solid #E5E7EB' : 'none' }} onClick={() => setExpanded(v => !v)}>
        {handle ? (
          <span onClick={e => e.stopPropagation()} style={{ display: 'flex' }}>
            <DragHandle handle={handle} isDragging={isDragging} size={15} label={`Drag the add-on "${addon.name || 'add-on'}" to reorder`} />
          </span>
        ) : <GripVertical size={15} color="#9CA3AF" />}
        <span style={{ flex: 1, fontSize: '0.8rem', fontWeight: 600, color: '#374151' }}>{addon.name || 'New Add-on'}</span>
        <span style={{ color: '#9CA3AF', display: 'flex' }}>{expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
        <button onClick={e => { e.stopPropagation(); onDelete() }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex' }}><Trash2 size={14} /></button>
      </div>
      {expanded && (
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Name */}
          <div style={{ position: 'relative' }}>
            <input value={addon.name || ''} onChange={e => up('name', e.target.value)} placeholder="Enter add-on name" style={{ ...baseInput, width: '100%', paddingRight: 40 }} />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.7rem' }}>{addon.name?.length || 0}</span>
          </div>
          {/* Description */}
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
            <div style={{ display: 'flex', gap: 10, padding: '8px 14px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
              {['B', 'I', 'U'].map((b, i) => <button key={i} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', color: '#6B7280' }}>{b}</button>)}
              <List size={13} color="#6B7280" style={{ cursor: 'pointer' }} />
              <ListOrdered size={13} color="#6B7280" style={{ cursor: 'pointer' }} />
              <LinkIcon size={13} color="#6B7280" style={{ cursor: 'pointer' }} />
              <Smile size={13} color="#6B7280" style={{ cursor: 'pointer' }} />
            </div>
            <textarea value={addon.description || ''} onChange={e => up('description', e.target.value)} placeholder="Description (optional)" rows={3} style={{ width: '100%', padding: 12, border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: '0.8rem', resize: 'vertical', boxSizing: 'border-box' }} />
          </div>
          {/* Price + Type + Policy */}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 100 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 6 }}>Price</label>
              <input type="number" min="0" value={addon.price || ''} onChange={e => up('price', e.target.value)} placeholder="0" style={{ ...baseInput, width: '100%' }} />
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 6 }}>Add-on type</label>
              <div style={{ position: 'relative' }}>
                <select value={addon.type || 'priced_per_booking'} onChange={e => up('type', e.target.value)} style={{ ...baseSelect, width: '100%' }}>
                  <option value="priced_per_booking">Per booking</option>
                  <option value="priced_per_participant">Per participant</option>
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 6 }}>Policy</label>
              <div style={{ position: 'relative' }}>
                <select value={addon.requirement || 'optional'} onChange={e => up('requirement', e.target.value)} style={{ ...baseSelect, width: '100%' }}>
                  <option value="optional">Optional add-on</option>
                  <option value="mandatory">Mandatory add-on</option>
                </select>
                <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
              </div>
            </div>
          </div>
          {/* Quantity limit */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 8 }}>Quantity limit per participant</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="number" min="1" value={addon.limit || ''} onChange={e => up('limit', e.target.value === '' ? '' : Number(e.target.value))} placeholder="No limit" style={{ ...baseInput, width: 120 }} />
              <span style={{ fontSize: '0.8rem', color: '#6B7280' }}>leave blank for unlimited</span>
            </div>
          </div>
          {/* Deposit */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 8 }}>Add Deposit / Payment Plan</label>
            <YesNo
              value={addon.hasDeposit || false}
              onChange={v => {
                if (v) {
                  onChange({ ...addon, hasDeposit: true })
                  setShowPaymentModal(true)
                } else {
                  onChange({
                    ...addon,
                    hasDeposit: false,
                    depositAmount: '',
                    installmentCount: '',
                    paymentPlan: null,
                  })
                }
              }}
            />
            {addon.hasDeposit && (
              <div style={{ marginTop: 10 }}>
                {addon.depositAmount || addon.paymentPlan ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#F9FAFB' }}>
                    <span style={{ fontSize: '0.8rem', color: '#374151', fontWeight: 600 }}>
                      {depositLabel || `${addon.depositAmount || 0} Deposit / ${addon.installmentCount || 1} Payments`}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button
                        type="button"
                        title="Edit Payment Plan"
                        onClick={() => setShowPaymentModal(true)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2563EB', display: 'flex', padding: 4 }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title="Delete Payment Plan"
                        onClick={() => {
                          onChange({
                            ...addon,
                            hasDeposit: false,
                            depositAmount: '',
                            installmentCount: '',
                            paymentPlan: null,
                          })
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', display: 'flex', padding: 4 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    style={{ height: 36, padding: '0 16px', borderRadius: 6, border: '1px solid #2563EB', background: '#FFF', color: '#2563EB', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}
                  >
                    Configure Payment Plan
                  </button>
                )}
              </div>
            )}

            <PaymentPlanModal
              isOpen={showPaymentModal}
              onClose={() => {
                setShowPaymentModal(false)
                if (!addon.depositAmount && !addon.paymentPlan) {
                  onChange({ ...addon, hasDeposit: false })
                }
              }}
              initialPlan={addon.paymentPlan || { depositAmount: addon.depositAmount, numberOfPayments: addon.installmentCount }}
              packagePrice={Number(addon.price || 0)}
              currency="USD"
              onSave={(planData) => {
                onChange({
                  ...addon,
                  hasDeposit: true,
                  depositAmount: planData.depositAmount,
                  installmentCount: planData.numberOfPayments,
                  paymentPlan: planData,
                })
                setShowPaymentModal(false)
              }}
            />
          </div>
          {/* Availability */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 8 }}>Availability (total spots)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input type="number" min="0" value={addon.availabilityCount ?? ''} onChange={e => up('availabilityCount', e.target.value === '' ? '' : Number(e.target.value))} placeholder="Leave blank for unlimited" style={{ ...baseInput, width: 180 }} />
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>{addon.sold || 0} sold</span>
            </div>
          </div>
          {/* Booking deadline */}
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, marginBottom: 8 }}>Is there a booking deadline?</label>
            <YesNo value={addon.hasDeadline || false} onChange={v => up('hasDeadline', v)} />
            {addon.hasDeadline && (
              <div style={{ marginTop: 10 }}>
                <DateInput
                  aria-label="Add-on booking deadline"
                  value={addon.deadlineDate || ''}
                  max={wizardData.startDate || undefined}
                  onChange={e => up('deadlineDate', e.target.value)}
                  style={{ ...baseInput, width: 200 }}
                />
                {wizardData.startDate && (
                  <p style={{ margin: '6px 0 0', fontSize: '0.7rem', color: '#9CA3AF' }}>Must be on or before the trip start date ({formatDate(wizardData.startDate)}).</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function TripPackagesSection({ tripId }) {
  const { wizardData, addTripPackage } = useTripsStore()
  const [items, setItems] = useState([])
  const [draft, setDraft] = useState({ name: '', price: '', type: 'Shared', min_pax: '', max_pax: '', description: '' })
  const [saving, setSaving] = useState(false)
  const up = (field, val) => setDraft(d => ({ ...d, [field]: val }))

  useEffect(() => {
    if (wizardData.packages) {
      setItems(wizardData.packages)
    }
  }, [wizardData.packages])

  const handleAdd = async () => {
    if (!draft.name.trim() || draft.price === '') return
    setSaving(true)
    const created = await addTripPackage(tripId, {
      name: draft.name,
      price: Number(draft.price),
      type: draft.type,
      min_pax: draft.min_pax === '' ? null : Number(draft.min_pax),
      max_pax: draft.max_pax === '' ? null : Number(draft.max_pax),
      description: draft.description || null,
    })
    if (created) {
      setItems([...items, created])
      setDraft({ name: '', price: '', type: 'Shared', min_pax: '', max_pax: '', description: '' })
    }
    setSaving(false)
  }

  return (
    <div style={{ marginBottom: 32, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 14 }}>Packages</label>
      {items.map((pkg, i) => (
        <div key={pkg.id || i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F3F4F6' }}>
          <GripVertical size={15} color="#9CA3AF" style={{ cursor: 'grab' }} />
          <span style={{ flex: 1, fontSize: '0.8rem', color: '#374151' }}>{pkg.name} <span style={{ color: '#9CA3AF' }}>· {pkg.type} · {pkg.price}</span></span>
        </div>
      ))}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: items.length ? 16 : 0 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <input value={draft.name} onChange={e => up('name', e.target.value)} placeholder="Package name" style={{ ...baseInput, flex: 1 }} maxLength={40} />
          <input type="number" min={0} value={draft.price} onChange={e => up('price', e.target.value)} placeholder="Price" style={{ ...baseInput, width: 120 }} />
          <div style={{ position: 'relative', width: 130 }}>
            <select value={draft.type} onChange={e => up('type', e.target.value)} style={{ ...baseSelect, width: '100%' }}>
              <option value="Shared">Shared</option>
              <option value="Private">Private</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input type="number" min={0} value={draft.min_pax} onChange={e => up('min_pax', e.target.value)} placeholder="Min pax" style={{ ...baseInput, width: 120 }} />
          <input type="number" min={0} value={draft.max_pax} onChange={e => up('max_pax', e.target.value)} placeholder="Max pax" style={{ ...baseInput, width: 120 }} />
        </div>
        <textarea value={draft.description} onChange={e => up('description', e.target.value)} placeholder="Package description (optional)" rows={2} style={{ width: '100%', padding: 14, border: '1px solid #E5E7EB', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
        <button onClick={handleAdd} disabled={saving || !draft.name.trim() || draft.price === ''} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', cursor: saving ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
          <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>{saving ? 'Adding...' : 'Add package'}</span>
        </button>
      </div>
    </div>
  )
}

const TASK_SUBFOLDERS = [
  {
    key: 'registration',
    title: 'Registration Stage',
    badge: 'Registration',
    color: '#2563EB',
    bgColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    unlock: 'At booking',
    description: 'Unlocks as soon as the booking is made (e.g. passport details, emergency contact).',
  },
  {
    key: 'post_deposit',
    title: 'Post-Deposit Stage',
    badge: 'After Deposit',
    color: '#16A34A',
    bgColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    unlock: 'Deposit received',
    description: 'Unlocks when the deposit is received (e.g. room preference, flight details).',
  },
  {
    key: 'health_medical',
    title: 'Health & Medical Stage',
    badge: 'Health & Safety',
    color: '#D97706',
    bgColor: '#FFFBEB',
    borderColor: '#FDE68A',
    unlock: 'Deposit received',
    description: 'Unlocks when the deposit is received (e.g. medical questionnaire, dietary needs, insurance/vaccination proof).',
  },
  {
    key: 'pre_departure',
    title: 'Pre-Departure Stage',
    badge: 'Pre-Departure',
    color: '#7C3AED',
    bgColor: '#FAF5FF',
    borderColor: '#E9D5FF',
    unlock: '30 days before departure',
    description: 'Unlocks 30 days before departure (e.g. final documents, packing checklist).',
  },
]

// What the participant is asked to give for a task (ParticipantTask.task_type).
const TASK_TYPES = [
  { value: 'text', label: 'Short answer' },
  { value: 'textarea', label: 'Long answer' },
  { value: 'file', label: 'File upload' },
  { value: 'checkbox', label: 'Checkbox (confirm)' },
  { value: 'select', label: 'Choice list' },
  { value: 'date', label: 'Date' },
]

function taskTypeLabel(value) {
  return (TASK_TYPES.find(t => t.value === value) || TASK_TYPES[0]).label
}

function parseTaskOptions(text) {
  return String(text || '').split('\n').map(s => s.trim()).filter(Boolean)
}

// "Add example tasks": one per stage, to show the admin how the flow works.
const EXAMPLE_TASKS = [
  { stage: 'registration', title: 'Passport details', description: 'Full name as written in your passport, passport number, nationality and expiry date.', task_type: 'text', options: [], is_mandatory: false },
  { stage: 'post_deposit', title: 'Room preference', description: 'Which room type would you like?', task_type: 'select', options: ['Single', 'Double', 'Twin'], is_mandatory: false },
  { stage: 'health_medical', title: 'Dietary requirements', description: 'Tell us about any allergies, intolerances or dietary preferences.', task_type: 'textarea', options: [], is_mandatory: false },
  { stage: 'pre_departure', title: 'Upload your flight tickets', description: 'Upload your flight tickets or e-ticket receipt (PDF or image).', task_type: 'file', options: [], is_mandatory: false },
]

function TaskTypeFields({ taskType, optionsText, onChange, idPrefix }) {
  const type = taskType || 'text'
  const missingOptions = type === 'select' && parseTaskOptions(optionsText).length === 0
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label htmlFor={`${idPrefix}-type`} style={{ fontSize: '0.7rem', fontWeight: 600, color: '#4B5563' }}>Answer type</label>
        <select
          id={`${idPrefix}-type`}
          value={type}
          onChange={e => onChange({ task_type: e.target.value })}
          style={{ ...baseSelect, height: 34, padding: '0 10px', fontSize: '0.75rem', width: 190, appearance: 'auto' }}
        >
          {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      {type === 'select' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 200 }}>
          <label htmlFor={`${idPrefix}-options`} style={{ fontSize: '0.7rem', fontWeight: 600, color: '#4B5563' }}>Choices (one per line)</label>
          <textarea
            id={`${idPrefix}-options`}
            value={optionsText || ''}
            onChange={e => onChange({ optionsText: e.target.value })}
            placeholder={'Single\nDouble\nTwin'}
            rows={3}
            style={{ width: '100%', padding: 8, border: `1px solid ${missingOptions ? '#FCA5A5' : '#E5E7EB'}`, borderRadius: 6, fontFamily: 'inherit', fontSize: '0.75rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
          />
          {missingOptions && <span style={{ fontSize: '0.68rem', color: '#B91C1C' }}>Add at least one choice.</span>}
        </div>
      )}
    </div>
  )
}

function taskPayloadFrom(draft, fallbackStage = 'registration') {
  const taskType = TASK_TYPES.some(t => t.value === draft.task_type) ? draft.task_type : 'text'
  return {
    title: draft.title.trim(),
    description: draft.description ? draft.description.trim() : null,
    is_mandatory: !!draft.is_mandatory,
    stage: draft.stage || fallbackStage,
    task_type: taskType,
    options: taskType === 'select' ? parseTaskOptions(draft.optionsText) : [],
  }
}

function canSaveTask(draft) {
  if (!draft || !draft.title || !draft.title.trim()) return false
  if (draft.task_type === 'select' && parseTaskOptions(draft.optionsText).length === 0) return false
  return true
}

const EMPTY_TASK_DRAFT = { title: '', description: '', is_mandatory: false, stage: 'registration', task_type: 'text', optionsText: '' }

function TripTasksSection({ tripId }) {
  const { wizardData, addTripTask, addTripTasks, updateTripTask, deleteTripTask, updateWizardData, reorderTripTasks } = useTripsStore()
  const items = wizardData.tasks || []

  const [openFolders, setOpenFolders] = useState({
    registration: true,
    post_deposit: true,
    health_medical: true,
    pre_departure: true,
  })
  const [activeAddStage, setActiveAddStage] = useState(null)
  const [addDraft, setAddDraft] = useState(EMPTY_TASK_DRAFT)
  const [editingTask, setEditingTask] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [showExample, setShowExample] = useState(false)
  const [addingExamples, setAddingExamples] = useState(false)

  const toggleFolder = (key) => {
    setOpenFolders(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleCreateTask = async (stageKey) => {
    if (!canSaveTask(addDraft)) return
    setSaving(true)
    const payload = taskPayloadFrom({ ...addDraft, stage: stageKey || addDraft.stage })
    const created = await addTripTask(tripId, payload)
    if (created) {
      updateWizardData({ tasks: [...(useTripsStore.getState().wizardData.tasks || []), { ...payload, ...created }] })
      setAddDraft(EMPTY_TASK_DRAFT)
      setActiveAddStage(null)
    }
    setSaving(false)
  }

  const handleAddExamples = async () => {
    if (!window.confirm('Add 4 example tasks, one per stage (Passport details, Room preference, Dietary requirements, Upload your flight tickets)?\n\nThey are real tasks: participants who book will receive them. Edit or delete them as needed.')) return
    setAddingExamples(true)
    const created = await addTripTasks(tripId, EXAMPLE_TASKS)
    if (created.length) {
      updateWizardData({ tasks: [...(useTripsStore.getState().wizardData.tasks || []), ...created] })
      setOpenFolders({ registration: true, post_deposit: true, health_medical: true, pre_departure: true })
    }
    setAddingExamples(false)
  }

  const handleSaveEdit = async () => {
    if (!canSaveTask(editingTask)) return
    setSaving(true)
    const payload = taskPayloadFrom(editingTask)
    const updated = await updateTripTask(tripId, editingTask.id, payload)
    if (updated) {
      updateWizardData({
        tasks: items.map(t => t.id === editingTask.id ? { ...t, ...payload } : t),
      })
      setEditingTask(null)
    }
    setSaving(false)
  }

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task? This cannot be undone.')) return
    setDeletingId(taskId)
    const ok = await deleteTripTask(tripId, taskId)
    if (ok) {
      updateWizardData({
        tasks: items.filter(t => t.id !== taskId),
      })
    }
    setDeletingId(null)
  }

  // ── Drag & drop (platform tests 25/11 #2.1): within a stage and between
  // stages; the new order is saved with PUT /trips/{id}/tasks/reorder.
  const taskSensors = useDndSensors()
  const taskCollision = pointerFirstCollision(id => typeof id === 'string' && id.startsWith('stage:'))
  const [activeTaskId, setActiveTaskId] = useState(null)
  const dragStart = useRef(null)
  const activeTask = activeTaskId ? items.find(t => t.id === activeTaskId) : null
  const stageOfTask = (t) => (t && t.stage) || 'registration'
  const stageOfId = (id, list = items) => {
    if (typeof id === 'string' && id.startsWith('stage:')) return id.slice(6)
    const t = list.find(x => x.id === id)
    return t ? stageOfTask(t) : null
  }
  const setTasksLocal = (list) => updateWizardData({ tasks: list })

  const handleTaskDragStart = ({ active }) => {
    setActiveTaskId(active.id)
    dragStart.current = { tasks: items, stage: stageOfId(active.id) }
  }
  const handleTaskDragOver = ({ active, over }) => {
    if (!over) return
    const current = useTripsStore.getState().wizardData.tasks || []
    const fromStage = stageOfId(active.id, current)
    const toStage = stageOfId(over.id, current)
    if (!fromStage || !toStage || fromStage === toStage) return
    const moving = current.find(t => t.id === active.id)
    if (!moving) return
    const rest = current.filter(t => t.id !== active.id)
    let insertAt
    if (typeof over.id === 'string' && over.id.startsWith('stage:')) {
      const lastOfStage = rest.map(stageOfTask).lastIndexOf(toStage)
      insertAt = lastOfStage >= 0 ? lastOfStage + 1 : rest.length
    } else {
      const overIndex = rest.findIndex(t => t.id === over.id)
      const translated = active.rect.current.translated
      const below = translated && over.rect ? translated.top > over.rect.top + over.rect.height / 2 : false
      insertAt = overIndex >= 0 ? overIndex + (below ? 1 : 0) : rest.length
    }
    setTasksLocal([...rest.slice(0, insertAt), { ...moving, stage: toStage }, ...rest.slice(insertAt)])
  }
  const handleTaskDragCancel = () => {
    setActiveTaskId(null)
    if (dragStart.current) setTasksLocal(dragStart.current.tasks)
    dragStart.current = null
  }
  const handleTaskDragEnd = async ({ active, over }) => {
    setActiveTaskId(null)
    const start = dragStart.current
    dragStart.current = null
    if (!start) return
    if (!over) { setTasksLocal(start.tasks); return }
    let list = useTripsStore.getState().wizardData.tasks || []
    const toStage = stageOfId(active.id, list)
    const overStage = stageOfId(over.id, list)
    if (toStage && overStage === toStage && over.id !== active.id && !(typeof over.id === 'string' && over.id.startsWith('stage:'))) {
      const from = list.findIndex(t => t.id === active.id)
      const to = list.findIndex(t => t.id === over.id)
      if (from >= 0 && to >= 0) list = arrayMove(list, from, to)
    }
    if (list === start.tasks) return
    setTasksLocal(list)
    const idsOf = (stage) => list.filter(t => stageOfTask(t) === stage).map(t => t.id)
    const saved = await reorderTripTasks(tripId, idsOf(toStage), toStage)
    if (saved && start.stage && start.stage !== toStage) await reorderTripTasks(tripId, idsOf(start.stage))
    if (!saved) { setTasksLocal(start.tasks); return }
    const fresh = await tripsApi.listTasks(tripId).catch(() => null)
    if (Array.isArray(fresh)) setTasksLocal(fresh)
  }

  const handleQuickMoveStage = async (task, newStage) => {
    if ((task.stage || 'registration') === newStage) return
    const updatedTask = { ...task, stage: newStage }
    updateWizardData({
      tasks: items.map(t => t.id === task.id ? updatedTask : t),
    })
    await updateTripTask(tripId, task.id, { stage: newStage })
  }

  // Count by stage
  const countByStage = items.reduce((acc, t) => {
    const st = t.stage || 'registration'
    acc[st] = (acc[st] || 0) + 1
    return acc
  }, {})

  return (
    <div style={{ marginBottom: 36, paddingBottom: 28, borderBottom: '1px solid #E5E7EB' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            Participant Tasks & Subfolders
          </label>
          <span style={{ fontSize: '0.74rem', color: '#6B7280', marginTop: 2, display: 'block' }}>
            Organized into subfolders based on registration & payment status stages.
          </span>
          <span style={{ fontSize: '0.72rem', color: '#1E40AF', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 6, padding: '8px 10px', marginTop: 8, display: 'flex', gap: 8, lineHeight: 1.5, maxWidth: 560 }}>
            <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Each task is a question or document request sent to participants after they book. When a stage unlocks, the booking contact receives an email with a private link to the 'My trip tasks' page, where participants answer or upload files. Answers appear in Manage trip → Participant tasks. Mandatory tasks must be completed before the next stage.
            </span>
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TASK_SUBFOLDERS.map(f => (
            <span
              key={f.key}
              style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: 12,
                background: f.bgColor,
                color: f.color,
                border: `1px solid ${f.borderColor}`,
              }}
            >
              {f.badge}: {countByStage[f.key] || 0}
            </span>
          ))}
        </div>
      </div>

      {/* How it works + example tasks */}
      <div style={{ marginBottom: 16, border: '1px solid #E5E7EB', borderRadius: 8, background: '#FAFAFA' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowExample(v => !v)}
            aria-expanded={showExample}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit', fontSize: '0.76rem', fontWeight: 600, color: '#2563EB' }}
          >
            <ChevronRight size={14} style={{ transform: showExample ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }} />
            How this works — example
          </button>
          <button
            type="button"
            onClick={handleAddExamples}
            disabled={addingExamples}
            title="Creates one example task in each stage"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 30, padding: '0 12px', borderRadius: 6, border: '1px solid #BFDBFE', background: '#EFF6FF', color: '#2563EB', cursor: addingExamples ? 'wait' : 'pointer', fontFamily: 'inherit', fontSize: '0.72rem', fontWeight: 600 }}
          >
            <Sparkles size={13} />
            {addingExamples ? 'Adding…' : 'Add example tasks'}
          </button>
        </div>
        {showExample && (
          <div style={{ padding: '4px 14px 14px 32px', fontSize: '0.74rem', color: '#4B5563', lineHeight: 1.6 }}>
            <p style={{ margin: '0 0 6px' }}>Anna books this trip on 1 March:</p>
            <ol style={{ margin: 0, paddingLeft: 18, listStyle: 'decimal' }}>
              <li><strong>Registration</strong> unlocks right away — Anna gets an email with her private 'My trip tasks' link and enters her <em>Passport details</em> (short answer).</li>
              <li>Her deposit arrives on 5 March — <strong>Post-deposit</strong> and <strong>Health &amp; Medical</strong> unlock: she picks “Double” for <em>Room preference</em> (choice list) and writes her <em>Dietary requirements</em> (long answer).</li>
              <li>30 days before departure, <strong>Pre-departure</strong> unlocks: she uses <em>Upload your flight tickets</em> (file upload).</li>
            </ol>
            <p style={{ margin: '6px 0 0' }}>You follow her answers in Manage trip → Participant tasks. A task marked Mandatory must be done before the next stage. “Add example tasks” creates exactly these four tasks so you can edit them.</p>
          </div>
        )}
      </div>

      <DndContext
        sensors={taskSensors}
        collisionDetection={taskCollision}
        onDragStart={handleTaskDragStart}
        onDragOver={handleTaskDragOver}
        onDragEnd={handleTaskDragEnd}
        onDragCancel={handleTaskDragCancel}
      >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {TASK_SUBFOLDERS.map(folder => {
          const isOpen = !!openFolders[folder.key]
          const folderTasks = items.filter(t => (t.stage || 'registration') === folder.key)
          const isAddingHere = activeAddStage === folder.key

          return (
            <div
              key={folder.key}
              style={{
                border: `1px solid ${isOpen ? folder.borderColor : '#E5E7EB'}`,
                borderRadius: 10,
                background: '#fff',
                overflow: 'hidden',
                boxShadow: isOpen ? '0 1px 3px rgba(0,0,0,0.03)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              {/* Folder Header */}
              <div
                onClick={() => toggleFolder(folder.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 18px',
                  background: isOpen ? folder.bgColor : '#F9FAFB',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                  <div style={{ color: folder.color, display: 'flex', alignItems: 'center' }}>
                    {isOpen ? <FolderOpen size={18} /> : <Folder size={18} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#1F2937' }} title={folder.description}>
                        {folder.title}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: folder.color, background: '#fff', padding: '1px 7px', borderRadius: 10, border: `1px solid ${folder.borderColor}` }}>
                        {folderTasks.length} {folderTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                      <span title={folder.description} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.66rem', fontWeight: 600, color: '#4B5563', background: '#fff', padding: '1px 7px', borderRadius: 10, border: '1px solid #E5E7EB' }}>
                        <Clock size={10} /> Unlocks: {folder.unlock}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#6B7280', marginTop: 1, display: 'block' }}>
                      {folder.description}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, marginLeft: 10 }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (!isOpen) toggleFolder(folder.key)
                      setActiveAddStage(isAddingHere ? null : folder.key)
                      setAddDraft({ ...EMPTY_TASK_DRAFT, stage: folder.key })
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      whiteSpace: 'nowrap',
                      padding: '4px 10px',
                      borderRadius: 6,
                      background: '#fff',
                      border: `1px solid ${folder.borderColor}`,
                      color: folder.color,
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + Add Task
                  </button>
                  <span style={{ color: '#9CA3AF', display: 'flex' }}>
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </span>
                </div>
              </div>

              {/* Folder Content */}
              {isOpen && (
                <div style={{ padding: '14px 18px' }}>
                  <TaskStageDrop id={`stage:${folder.key}`} color={folder.color}>
                  {folderTasks.length === 0 && !isAddingHere && (
                    <div style={{ padding: '14px', textAlign: 'center', color: '#9CA3AF', fontSize: '0.78rem', background: '#FAFAFA', borderRadius: 6, border: '1px dashed #E5E7EB' }}>
                      No tasks in this subfolder yet. Click "+ Add Task" to create one, or drag a task here from another stage.
                    </div>
                  )}

                  {/* Tasks List — drag the grip to reorder, or into another stage (#2.1) */}
                  <SortableContext items={folderTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {folderTasks.map(task => {
                      const isEditingThis = editingTask?.id === task.id

                      if (isEditingThis) {
                        return (
                          <SortableRow key={task.id} id={task.id} disabled>{() => (
                          <div
                            style={{
                              padding: 14,
                              background: '#F9FAFB',
                              border: `1.5px solid ${folder.color}`,
                              borderRadius: 8,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: folder.color }}>Edit Task</span>
                              <select
                                style={{ ...baseSelect, height: 32, padding: '0 8px', fontSize: '0.74rem', width: 170 }}
                                value={editingTask.stage || folder.key}
                                onChange={e => setEditingTask(prev => ({ ...prev, stage: e.target.value }))}
                              >
                                {TASK_SUBFOLDERS.map(sf => (
                                  <option key={sf.key} value={sf.key}>{sf.title}</option>
                                ))}
                              </select>
                            </div>
                            <input
                              value={editingTask.title}
                              onChange={e => setEditingTask(prev => ({ ...prev, title: e.target.value }))}
                              placeholder="Task title"
                              style={{ ...baseInput, width: '100%' }}
                            />
                            <textarea
                              value={editingTask.description || ''}
                              onChange={e => setEditingTask(prev => ({ ...prev, description: e.target.value }))}
                              placeholder="Task description (optional)"
                              rows={2}
                              style={{ width: '100%', padding: 10, border: '1px solid #E5E7EB', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.78rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                            />
                            <TaskTypeFields
                              idPrefix={`edit-task-${task.id}`}
                              taskType={editingTask.task_type}
                              optionsText={editingTask.optionsText}
                              onChange={patch => setEditingTask(prev => ({ ...prev, ...patch }))}
                            />
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', fontWeight: 600, color: '#4B5563', cursor: 'pointer' }}>
                                <input
                                  type="checkbox"
                                  checked={!!editingTask.is_mandatory}
                                  onChange={e => setEditingTask(prev => ({ ...prev, is_mandatory: e.target.checked }))}
                                />
                                Mandatory (required before next stage)
                              </label>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                  type="button"
                                  onClick={() => setEditingTask(null)}
                                  style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', cursor: 'pointer' }}
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={handleSaveEdit}
                                  disabled={saving || !canSaveTask(editingTask)}
                                  style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: folder.color, fontSize: '0.75rem', fontWeight: 600, color: '#fff', cursor: 'pointer' }}
                                >
                                  {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                              </div>
                            </div>
                          </div>
                          )}</SortableRow>
                        )
                      }

                      return (
                        <SortableRow key={task.id} id={task.id} data={{ stage: folder.key }}>{({ handle, isDragging }) => (
                        <div
                          data-task-title={task.title}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            background: '#fff',
                            border: '1px solid #E5E7EB',
                            borderRadius: 8,
                            gap: 12,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                            <DragHandle handle={handle} isDragging={isDragging} size={15} label={`Drag the task "${task.title}" to reorder or into another stage`} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1F2937' }}>
                                  {task.title}
                                </span>
                                <span title="Answer type" style={{ fontSize: '0.65rem', fontWeight: 600, color: '#4B5563', background: '#F3F4F6', padding: '1px 6px', borderRadius: 4 }}>
                                  {taskTypeLabel(task.task_type)}
                                </span>
                                {task.is_mandatory && (
                                  <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#DC2626', background: '#FEE2E2', padding: '1px 6px', borderRadius: 4 }}>
                                    Mandatory
                                  </span>
                                )}
                              </div>
                              {task.description && (
                                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#6B7280', lineHeight: 1.3 }}>
                                  {task.description}
                                </p>
                              )}
                              {task.task_type === 'select' && Array.isArray(task.options) && task.options.length > 0 && (
                                <p style={{ margin: '2px 0 0', fontSize: '0.7rem', color: '#9CA3AF', lineHeight: 1.3 }}>
                                  Choices: {task.options.join(' · ')}
                                </p>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            {/* Move to another stage selector */}
                            <select
                              value={task.stage || folder.key}
                              onChange={e => handleQuickMoveStage(task, e.target.value)}
                              title="Move task to another subfolder"
                              style={{
                                height: 28,
                                padding: '0 6px',
                                fontSize: '0.7rem',
                                color: '#4B5563',
                                border: '1px solid #E5E7EB',
                                borderRadius: 6,
                                background: '#F9FAFB',
                                cursor: 'pointer',
                              }}
                            >
                              {TASK_SUBFOLDERS.map(sf => (
                                <option key={sf.key} value={sf.key}>Move to: {sf.badge}</option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setEditingTask({
                                ...task,
                                stage: task.stage || folder.key,
                                task_type: task.task_type || 'text',
                                optionsText: Array.isArray(task.options) ? task.options.join('\n') : '',
                              })}
                              title="Edit task"
                              style={{ background: 'none', border: 'none', color: '#2563EB', cursor: 'pointer', padding: 4 }}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task.id)}
                              disabled={deletingId === task.id}
                              title="Delete task"
                              style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 4, opacity: deletingId === task.id ? 0.5 : 1 }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        )}</SortableRow>
                      )
                    })}
                  </div>
                  </SortableContext>
                  </TaskStageDrop>

                  {/* Inline Add Task Form under this folder */}
                  {isAddingHere && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 14,
                        background: '#F9FAFB',
                        border: `1.5px dashed ${folder.borderColor}`,
                        borderRadius: 8,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: folder.color }}>
                          New Task for {folder.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveAddStage(null)}
                          style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}
                          aria-label="Close"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <input
                        value={addDraft.title}
                        onChange={e => setAddDraft(prev => ({ ...prev, title: e.target.value }))}
                        placeholder="Task title (e.g. Upload Passport Copy, Emergency Contact Details)"
                        style={{ ...baseInput, width: '100%' }}
                        autoFocus
                      />
                      <textarea
                        value={addDraft.description}
                        onChange={e => setAddDraft(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Task instructions or details for participant (optional)"
                        rows={2}
                        style={{ width: '100%', padding: 10, border: '1px solid #E5E7EB', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.78rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                      />
                      <TaskTypeFields
                        idPrefix={`new-task-${folder.key}`}
                        taskType={addDraft.task_type}
                        optionsText={addDraft.optionsText}
                        onChange={patch => setAddDraft(prev => ({ ...prev, ...patch }))}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', fontWeight: 600, color: '#4B5563', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={addDraft.is_mandatory}
                            onChange={e => setAddDraft(prev => ({ ...prev, is_mandatory: e.target.checked }))}
                          />
                          Mandatory (required before next stage)
                        </label>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => setActiveAddStage(null)}
                            style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', cursor: 'pointer' }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCreateTask(folder.key)}
                            disabled={saving || !canSaveTask(addDraft)}
                            style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: folder.color, fontSize: '0.75rem', fontWeight: 600, color: '#fff', cursor: 'pointer' }}
                          >
                            {saving ? 'Adding...' : 'Add to ' + folder.badge}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <DragOverlay dropAnimation={{ duration: 180, easing: 'ease' }}>
        {activeTask ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#fff', border: '1px solid #BFDBFE', borderRadius: 8, boxShadow: '0 10px 24px rgba(15,23,42,0.18)', cursor: 'grabbing', fontSize: '0.82rem', fontWeight: 600, color: '#1F2937' }}>
            <GripVertical size={15} color="#2563EB" /> {activeTask.title}
          </div>
        ) : null}
      </DragOverlay>
      </DndContext>
    </div>
  )
}

// Drop area of one task stage (also accepts drops when the stage is empty).
function TaskStageDrop({ id, color, children }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div
      ref={setNodeRef}
      data-task-stage={id}
      style={{ borderRadius: 8, minHeight: 44, outline: isOver ? `2px dashed ${color || '#2563EB'}` : '2px dashed transparent', outlineOffset: 4, transition: 'outline-color 0.15s' }}
    >
      {children}
    </div>
  )
}

function TripItinerarySection({ tripId }) {
  const { tripItinerary, fetchTripItinerary, addTripItineraryDay, updateTripItineraryDay, deleteTripItineraryDay, reorderTripItineraryDays } = useTripsStore()
  const [draft, setDraft] = useState({ day_number: '', title: '', description: '', overnight_city: '' })
  const [saving, setSaving] = useState(false)
  const [editingDayId, setEditingDayId] = useState(null)
  const [editDraft, setEditDraft] = useState({ day_number: '', title: '', description: '', overnight_city: '' })
  const [updating, setUpdating] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [reordering, setReordering] = useState(false)

  const up = (field, val) => setDraft(d => ({ ...d, [field]: val }))
  const upEdit = (field, val) => setEditDraft(d => ({ ...d, [field]: val }))

  useEffect(() => {
    if (tripId) fetchTripItinerary(tripId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId])

  const handleAdd = async () => {
    if (draft.day_number === '' || !draft.title.trim()) return
    setSaving(true)
    const created = await addTripItineraryDay(tripId, {
      day_number: Number(draft.day_number),
      title: draft.title.trim(),
      description: draft.description?.trim() || null,
      overnight_city: draft.overnight_city?.trim() || null,
    })
    if (created) setDraft({ day_number: '', title: '', description: '', overnight_city: '' })
    setSaving(false)
  }

  const startEdit = (day) => {
    setEditingDayId(day.id)
    setEditDraft({
      day_number: day.day_number ?? '',
      title: day.title || '',
      description: day.description || '',
      overnight_city: day.overnight_city || '',
    })
  }

  const cancelEdit = () => {
    setEditingDayId(null)
    setEditDraft({ day_number: '', title: '', description: '', overnight_city: '' })
  }

  const handleSaveEdit = async () => {
    if (!editingDayId || editDraft.day_number === '' || !editDraft.title.trim()) return
    setUpdating(true)
    const updated = await updateTripItineraryDay(tripId, editingDayId, {
      day_number: Number(editDraft.day_number),
      title: editDraft.title.trim(),
      description: editDraft.description?.trim() || null,
      overnight_city: editDraft.overnight_city?.trim() || null,
    })
    setUpdating(false)
    if (updated) {
      setEditingDayId(null)
    }
  }

  const handleDelete = async (dayId) => {
    if (!window.confirm('Are you sure you want to delete this itinerary day?')) return
    setDeletingId(dayId)
    await deleteTripItineraryDay(tripId, dayId)
    setDeletingId(null)
  }

  const days = [...(tripItinerary || [])].sort((a, b) => (a.day_number || 0) - (b.day_number || 0))

  // New order (drag & drop or ↑/↓, Agathe feedback 05/12): saved at once, the
  // days keep their content and are renumbered in the new order.
  const saveOrder = async (ordered) => {
    if (reordering) return
    setReordering(true)
    await reorderTripItineraryDays(tripId, ordered.map(d => d.id))
    setReordering(false)
  }
  const moveDay = (index, dir) => {
    const to = index + dir
    if (to < 0 || to >= days.length) return
    const next = [...days]
    ;[next[index], next[to]] = [next[to], next[index]]
    saveOrder(next)
  }
  const arrowStyle = (off) => ({
    background: 'none', border: 'none', padding: 4, display: 'flex', alignItems: 'center', borderRadius: 4,
    cursor: off ? 'default' : 'pointer', color: off ? '#D1D5DB' : '#6B7280',
  })

  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 4 }}>Itinerary Days</label>
      {days.length > 1 && (
        <p style={{ margin: '0 0 4px', fontSize: '0.72rem', color: '#6B7280' }}>
          Drag a day by its handle, or use the arrows, to change the order. The days are renumbered automatically and keep their texts.
        </p>
      )}
      <SortableList items={days} onReorder={saveOrder}>
      {(day, i, { handle, isDragging }) => (
        editingDayId === day.id ? (
          <div style={{ padding: 14, background: '#F9FAFB', border: '1.5px solid #2563EB', borderRadius: 8, margin: '8px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <input type="number" min={1} value={editDraft.day_number} onChange={e => upEdit('day_number', e.target.value)} placeholder="Day #" style={{ ...baseInput, width: 90 }} />
              <input value={editDraft.title} onChange={e => upEdit('title', e.target.value)} placeholder="Day title" style={{ ...baseInput, flex: 1 }} />
              <input value={editDraft.overnight_city} onChange={e => upEdit('overnight_city', e.target.value)} placeholder="Overnight city (optional)" style={{ ...baseInput, width: 200 }} />
            </div>
            <textarea value={editDraft.description} onChange={e => upEdit('description', e.target.value)} placeholder="Description (optional)" rows={2} style={{ width: '100%', padding: 10, border: '1px solid #E5E7EB', borderRadius: 6, fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={cancelEdit} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', color: '#374151', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleSaveEdit} disabled={updating || editDraft.day_number === '' || !editDraft.title.trim()} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#2563EB', color: '#fff', fontSize: '0.75rem', fontWeight: 600, cursor: updating ? 'wait' : 'pointer' }}>
                {updating ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        ) : (
          <div data-testid="itinerary-day" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #F3F4F6', background: '#fff' }}>
            <DragHandle handle={handle} isDragging={isDragging} label={`Drag Day ${day.day_number} to reorder`} size={15} />
            <span style={{ width: 56, flexShrink: 0, fontSize: '0.75rem', fontWeight: 700, color: '#2563EB' }}>Day {day.day_number}</span>
            <span style={{ flex: 1, fontSize: '0.8rem', color: '#374151' }}>
              {day.title}{day.overnight_city ? ` — overnight in ${day.overnight_city}` : ''}
              {day.description && <span style={{ display: 'block', fontSize: '0.72rem', color: '#6B7280', marginTop: 2 }}>{day.description}</span>}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button type="button" onClick={() => moveDay(i, -1)} disabled={i === 0 || reordering} title="Move up" aria-label={`Move Day ${day.day_number} up`} style={arrowStyle(i === 0 || reordering)}>
                <ChevronUp size={15} />
              </button>
              <button type="button" onClick={() => moveDay(i, 1)} disabled={i === days.length - 1 || reordering} title="Move down" aria-label={`Move Day ${day.day_number} down`} style={arrowStyle(i === days.length - 1 || reordering)}>
                <ChevronDown size={15} />
              </button>
              <button onClick={() => startEdit(day)} title="Edit day" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: 4, marginLeft: 6, display: 'flex', alignItems: 'center' }}>
                <Pencil size={14} />
              </button>
              <button onClick={() => handleDelete(day.id)} disabled={deletingId === day.id} title="Delete day" style={{ background: 'none', border: 'none', cursor: deletingId === day.id ? 'wait' : 'pointer', color: '#EF4444', padding: 4, display: 'flex', alignItems: 'center' }}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        )
      )}
      </SortableList>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: days.length ? 16 : 0 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <input type="number" min={1} value={draft.day_number} onChange={e => up('day_number', e.target.value)} placeholder="Day #" style={{ ...baseInput, width: 90 }} />
          <input value={draft.title} onChange={e => up('title', e.target.value)} placeholder="Day title" style={{ ...baseInput, flex: 1 }} />
          <input value={draft.overnight_city} onChange={e => up('overnight_city', e.target.value)} placeholder="Overnight city (optional)" style={{ ...baseInput, width: 200 }} />
        </div>
        <textarea value={draft.description} onChange={e => up('description', e.target.value)} placeholder="Description (optional)" rows={2} style={{ width: '100%', padding: 14, border: '1px solid #E5E7EB', borderRadius: 8, fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
        <button onClick={handleAdd} disabled={saving || draft.day_number === '' || !draft.title.trim()} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', cursor: saving ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
          <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>{saving ? 'Adding...' : 'Add itinerary day'}</span>
        </button>
      </div>
    </div>
  )
}

function Step4AddonsContent() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const addons = d.addons || []
  const set = (key, val) => updateWizardData({ [key]: val })
  const setAddons = a => set('addons', a)
  const offeringAddons = d.offeringAddons !== false

  useEffect(() => {
    const fixed = ensureItemIds(addons, 'addon')
    if (fixed.changed) updateWizardData({ addons: fixed.list })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div>
      {/* Add-ons section */}
      <div style={{ marginBottom: 32 }}>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 12 }}>Are you offering add-ons?</label>
        <YesNo value={offeringAddons} onChange={v => set('offeringAddons', v)} />
        {offeringAddons && (
          <div style={{ marginTop: 20 }}>
            <SortableList items={addons} getId={(a) => a.id} onReorder={setAddons}>
              {(addon, i, { handle, isDragging }) => (
                <AddonRow addon={addon} handle={handle} isDragging={isDragging} onChange={a => setAddons(addons.map((x, idx) => idx === i ? a : x))} onDelete={() => setAddons(addons.filter((_, idx) => idx !== i))} />
              )}
            </SortableList>
            <button onClick={() => setAddons([...addons, { id: `addon-${Date.now()}`, name: '', price: '', enabled: true }])} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
              <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>Add add-on</span>
            </button>
          </div>
        )}
      </div>
      <div style={{ height: 1, background: '#E5E7EB', margin: '32px 0' }} />
      {/* Carbon offset */}
      <div>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 12 }}>Are you offering a carbon offset?</label>
        <YesNo value={d.carbonOffset || false} onChange={v => set('carbonOffset', v)} />
        {d.carbonOffset && (
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <RadioOpt label="Contribution is paid by participant" checked={(d.carbonPayer || 'participant') === 'participant'} onClick={() => set('carbonPayer', 'participant')} />
            <RadioOpt label="Contribution is paid by organizer" checked={d.carbonPayer === 'organizer'} onClick={() => set('carbonPayer', 'organizer')} info />
            <div style={{ marginTop: 8 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#4B5563', fontWeight: 600, marginBottom: 8 }}>Percentage of trip total</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ position: 'relative', width: 70 }}>
                  <select value={d.carbonPercentage || 1} onChange={e => set('carbonPercentage', Number(e.target.value))} style={{ ...baseSelect, width: '100%' }}>
                    {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
                </div>
                <span style={{ fontSize: '0.8rem', color: '#6B7280' }}>% of the trip total</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Client item T4: questions for participants are collected ONLY through
// Participant Tasks (step 3 → ParticipantTask rows; when a stage unlocks the
// booking contact gets a private "My trip tasks" link by email). The former
// "Checkout Info" / post-booking blocks editor (trip_metadata.checkoutQuestions
// and .postBookingTasks) was never rendered or collected by the websites, so it
// is gone. The stored lists are left untouched; custom entries (anything that is
// not a built-in default) are listed read-only and can be moved into
// Registration-stage participant tasks in one click.
const normLabel = (s) => String(s || '').trim().toLowerCase()

function isDefaultQuestion(q, defaults) {
  return defaults.some(d => d.id === q?.id || (normLabel(d.label) !== '' && normLabel(d.label) === normLabel(q?.label)))
}

function defaultBlockFor(block) {
  return DEFAULT_POST_BOOKING_TASKS.find(d => d.id === block?.id || normLabel(d.title) === normLabel(block?.title)) || null
}

// Custom (non-default) checkout questions, and post-booking blocks that are
// custom or have custom questions added to a built-in block.
function legacyCustomEntries(checkoutQuestions, postBookingTasks) {
  const checkout = (checkoutQuestions || []).filter(q => q && !isDefaultQuestion(q, DEFAULT_CHECKOUT_QUESTIONS))
  const blocks = []
  for (const block of postBookingTasks || []) {
    if (!block) continue
    const def = defaultBlockFor(block)
    const questions = (block.questions || []).filter(q => q && !(def && isDefaultQuestion(q, def.questions || [])))
    if (!def || questions.length) blocks.push({ block, isDefault: !!def, questions })
  }
  return { checkout, blocks, questionCount: checkout.length + blocks.reduce((n, b) => n + b.questions.length, 0) }
}

const LEGACY_QUESTION_TYPES = { text: 'Text answer', textarea: 'Long text', radio: 'Single choice', checkbox: 'Multi choice', dropdown: 'Dropdown', file: 'File upload' }

// Old checkout question → ParticipantTask payload (POST /trips/{id}/tasks).
function legacyQuestionToTask(q, blockTitle) {
  const options = Array.isArray(q.options) ? q.options.map(o => String(o).trim()).filter(Boolean) : []
  let taskType = 'text'
  let description = blockTitle ? String(blockTitle).trim() : ''
  if (q.type === 'textarea') taskType = 'textarea'
  else if (q.type === 'file') taskType = 'file'
  else if ((q.type === 'radio' || q.type === 'dropdown') && options.length) taskType = 'select'
  else if (q.type === 'checkbox' && options.length) {
    // Participant tasks have no multi-choice type: ask for a written answer listing the choices.
    taskType = 'textarea'
    description = [description, `Choose one or more: ${options.join(', ')}`].filter(Boolean).join(' — ')
  }
  return {
    title: String(q.label || '').trim() || 'Question',
    description: description || null,
    is_mandatory: !!q.required,
    stage: 'registration',
    task_type: taskType,
    options: taskType === 'select' ? options : [],
  }
}

function Step5ParticipantInfoContent() {
  const { wizardData, updateWizardData, editingTripId, setWizardStep, addToast, isWizardDirty, markWizardClean } = useTripsStore()
  const [moving, setMoving] = useState(false)
  const custom = legacyCustomEntries(wizardData.checkoutQuestions, wizardData.postBookingTasks)
  const hasCustom = custom.checkout.length > 0 || custom.blocks.length > 0

  const handleMove = async () => {
    if (!editingTripId || moving) return
    const items = [
      ...custom.checkout.map(q => ({ q, task: legacyQuestionToTask(q, null) })),
      ...custom.blocks.flatMap(({ block, questions }) => questions.map(q => ({ q, task: legacyQuestionToTask(q, block.title) }))),
    ]
    const question = items.length
      ? `Create ${items.length} participant task${items.length === 1 ? '' : 's'} in the Registration stage from these questions, and remove them from this trip's old checkout settings?\n\nParticipants who book will receive the new tasks.`
      : "Remove the empty old post-booking blocks from this trip's checkout settings?"
    if (!window.confirm(question)) return
    setMoving(true)
    const wasDirty = isWizardDirty()
    const moved = new Set()
    const created = []
    for (const it of items) {
      try {
        const task = await tripsApi.addTask(editingTripId, it.task)
        if (task) { moved.add(it.q); created.push({ ...it.task, ...task }) }
      } catch (err) {
        console.warn('Move to participant tasks: task not added', it.task.title, err)
      }
    }
    // Remove what was moved (and custom blocks left without questions); a
    // question whose task could not be created stays listed here.
    const latest = useTripsStore.getState().wizardData
    const checkoutQuestions = (latest.checkoutQuestions || []).filter(q => !moved.has(q))
    const postBookingTasks = (latest.postBookingTasks || [])
      .map(b => (b && (b.questions || []).some(q => moved.has(q)) ? { ...b, questions: b.questions.filter(q => !moved.has(q)) } : b))
      .filter(b => !b || defaultBlockFor(b) || (b.questions || []).length > 0)
    try {
      const fresh = await tripsApi.get(editingTripId)
      const meta = typeof fresh?.trip_metadata === 'string' ? JSON.parse(fresh.trip_metadata || '{}') : (fresh?.trip_metadata || {})
      await tripsApi.update(editingTripId, { trip_metadata: JSON.stringify({ ...meta, checkoutQuestions, postBookingTasks }) })
      updateWizardData({ checkoutQuestions, postBookingTasks, tasks: [...(latest.tasks || []), ...created] })
      if (!wasDirty) markWizardClean()
    } catch (err) {
      updateWizardData({ tasks: [...(latest.tasks || []), ...created] })
      addToast({ type: 'error', message: `${created.length} task${created.length === 1 ? '' : 's'} created, but the old checkout questions could not be removed: ${err?.message || 'save failed'}. Delete them before moving again.` })
      setMoving(false)
      return
    }
    addToast(created.length === items.length
      ? { type: 'success', message: `${created.length} participant task${created.length === 1 ? '' : 's'} created in the Registration stage.` }
      : { type: 'error', message: `Only ${created.length} of ${items.length} questions could be moved; the others are still listed here.` })
    setMoving(false)
  }

  const questionLine = (q) => (
    <li key={q.id || q.label} style={{ fontSize: '0.78rem', color: '#374151', lineHeight: 1.6 }}>
      {q.label || 'Untitled question'}{q.required && <span style={{ color: '#F97316' }}> *</span>}
      <span style={{ color: '#9CA3AF' }}> · {LEGACY_QUESTION_TYPES[q.type] || 'Text answer'}{Array.isArray(q.options) && q.options.length ? `: ${q.options.join(', ')}` : ''}</span>
    </li>
  )

  return (
    <div>
      <h4 style={{ margin: '0 0 8px', fontSize: '1rem', fontWeight: 600, color: '#374151' }}>Questions for participants</h4>
      <div style={{ fontSize: '0.78rem', color: '#1E40AF', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8, padding: '12px 14px', display: 'flex', gap: 10, lineHeight: 1.6 }}>
        <Info size={15} style={{ flexShrink: 0, marginTop: 3 }} />
        <div>
          <p style={{ margin: '0 0 6px' }}>
            Passport details, health, dietary needs, documents and any other question for participants are set up as <strong>Participant Tasks</strong> in step 3 (Itinerary &amp; Tasks). Each task belongs to a stage, which unlocks:
          </p>
          <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
            {TASK_SUBFOLDERS.map(f => <li key={f.key}><strong>{f.title}</strong>: {f.unlock.toLowerCase()}</li>)}
          </ul>
          <p style={{ margin: 0 }}>
            When a stage unlocks, the booking contact receives an email with a private link to the &apos;My trip tasks&apos; page, where participants answer or upload files. Answers appear in <strong>Manage trip → Participant tasks</strong>.
          </p>
          <button type="button" onClick={() => setWizardStep(3)} style={{ marginTop: 10, background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#2563EB', fontFamily: 'inherit', fontSize: '0.78rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            Go to Participant Tasks <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {hasCustom && (
        <div style={{ marginTop: 20, padding: '14px 16px', border: '1px solid #FDE68A', background: '#FFFBEB', borderRadius: 8 }}>
          <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: '#92400E', lineHeight: 1.6 }}>
            <strong>Old checkout questions on this trip.</strong> They were added in a previous version of this step and are <strong>not shown to participants</strong> on the website. Move them to Participant tasks (Registration stage) so participants receive them.
          </p>
          {custom.checkout.length > 0 && (
            <div style={{ marginBottom: 8 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>At checkout</span>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{custom.checkout.map(questionLine)}</ul>
            </div>
          )}
          {custom.blocks.map(({ block, questions }, i) => (
            <div key={block.id || i} style={{ marginBottom: 8 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>{block.title || 'Untitled block'} (after checkout)</span>
              {questions.length > 0
                ? <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{questions.map(questionLine)}</ul>
                : <p style={{ margin: '4px 0 0', fontSize: '0.75rem', color: '#9CA3AF' }}>No questions — removed when the others are moved.</p>}
            </div>
          ))}
          <button
            type="button"
            onClick={handleMove}
            disabled={moving || !editingTripId}
            style={{ marginTop: 6, height: 36, padding: '0 16px', borderRadius: 6, border: 'none', background: moving ? '#9CA3AF' : '#2563EB', color: '#fff', cursor: moving ? 'default' : 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}
          >
            {moving ? 'Moving…' : 'Move to Participant tasks'}
          </button>
        </div>
      )}
    </div>
  )
}

function Step6ESignatureContent() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const set = (key, val) => updateWizardData({ [key]: val })
  const eSign = d.eSignature || {}
  const setESig = updates => set('eSignature', { ...eSign, ...updates })
  const enabled = eSign.enabled !== false

  return (
    <div>
      {/* Enable toggle */}
      <div style={{ marginBottom: 28 }}>
        <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>
          Would you like to collect an eSignature?
        </span>
        <p style={{ margin: '0 0 14px', fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6 }}>
          Require participants to confirm with their full name before or after checkout.
        </p>
        <YesNo value={enabled} onChange={v => setESig({ enabled: v })} />
      </div>

      {enabled && (
        <>
          {/* Organizer full name */}
          <div style={{ marginBottom: 32 }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>
              Your Full Name (as organizer)
            </label>
            <p style={{ margin: '0 0 12px', fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6 }}>
              This name will appear on the eSignature agreement as the organizer signing off.
            </p>
            <input
              value={eSign.signerName || ''}
              onChange={e => setESig({ signerName: e.target.value })}
              placeholder="Enter your full legal name"
              style={{ ...baseInput, width: '100%', maxWidth: 400 }}
            />
          </div>

          {/* Who should sign */}
          <div style={{ marginBottom: 32 }}>
            <InfoLabel text="Who should sign:" />
            <div style={{ marginTop: 4 }}>
              <RadioOpt label="Everyone (all participants)" checked={(eSign.whoSigns || 'everyone') === 'everyone'} onClick={() => setESig({ whoSigns: 'everyone' })} />
              <RadioOpt label="Buyer only" checked={eSign.whoSigns === 'buyer_only'} onClick={() => setESig({ whoSigns: 'buyer_only' })} />
            </div>
          </div>

          {/* When due */}
          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 12 }}>When the signature is due:</label>
            <RadioOpt label="Mandatory before checkout" checked={eSign.timing === 'before_checkout'} onClick={() => setESig({ timing: 'before_checkout' })} />
            <RadioOpt label="Right after checkout" checked={(eSign.timing || 'after_checkout') === 'after_checkout'} onClick={() => setESig({ timing: 'after_checkout' })} />
            {(eSign.timing || 'after_checkout') === 'after_checkout' && (
              <div style={{ marginTop: 12, padding: 16, background: '#F0FDFA', borderRadius: 8, border: '1.5px solid #2563EB', display: 'flex', gap: 12 }}>
                <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>i</div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#4B5563', lineHeight: 1.6 }}>
                  After checkout, the buyer receives a prompt to sign. All participants receive an email with a link to add their name.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function DiscountModal({ onClose, onSave }) {
  const [code, setCode] = useState('')
  const [amountType, setAmountType] = useState('percent') // 'percent' | 'amount'
  const [value, setValue] = useState('')
  const [maxUses, setMaxUses] = useState('') // '' = unlimited
  const [validityType, setValidityType] = useState('always') // 'always' | 'dates' | 'trip_start'
  const [validFrom, setValidFrom] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [daysBeforeStart, setDaysBeforeStart] = useState('')
  const [saving, setSaving] = useState(false)

  const canSave = code.trim().length > 0 && value !== '' && Number(value) > 0

  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    await onSave({
      code: code.trim().toUpperCase(),
      type: amountType,
      value: Number(value),
      max_uses: maxUses === '' ? null : Number(maxUses),
      validity_type: validityType,
      valid_from: validityType === 'dates' && validFrom ? isoDateToUtcMidnight(validFrom) : null,
      expires_at: validityType === 'dates' && expiresAt ? isoDateToUtcMidnight(expiresAt) : null,
      valid_before_days_from_trip_start: validityType === 'trip_start' && daysBeforeStart !== '' ? Number(daysBeforeStart) : null,
    })
    setSaving(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17,24,39,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={onClose}>
      <div style={{ background: '#fff', borderRadius: 12, width: 460, maxWidth: '92vw', maxHeight: '88vh', overflowY: 'auto', padding: 28, boxSizing: 'border-box' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#111' }}>Create discount</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#9CA3AF', lineHeight: 1 }}>×</button>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Code</label>
          <input value={code} onChange={e => setCode(e.target.value.slice(0, 24))} placeholder="e.g. ARCHIHUNTER" style={{ ...baseInput, width: '100%', boxSizing: 'border-box' }} maxLength={24} />
          <span style={{ display: 'block', fontSize: '0.7rem', color: '#9CA3AF', marginTop: 4, textAlign: 'right' }}>{code.length}/24</span>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Discount</label>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ display: 'flex', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
              <button type="button" onClick={() => setAmountType('percent')} style={{ padding: '10px 14px', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, background: amountType === 'percent' ? '#2563EB' : '#fff', color: amountType === 'percent' ? '#fff' : '#4B5563' }}>%</button>
              <button type="button" onClick={() => setAmountType('amount')} style={{ padding: '10px 14px', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, background: amountType === 'amount' ? '#2563EB' : '#fff', color: amountType === 'amount' ? '#fff' : '#4B5563' }}>$</button>
            </div>
            <input type="number" min={0} value={value} onChange={e => setValue(e.target.value)} placeholder={amountType === 'percent' ? '% off' : 'Amount off'} style={{ ...baseInput, flex: 1 }} />
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>How often can this code be used?</label>
          <div style={{ position: 'relative' }}>
            <select value={maxUses === '' ? 'unlimited' : 'limited'} onChange={e => setMaxUses(e.target.value === 'unlimited' ? '' : '1')} style={{ ...baseSelect, width: '100%' }}>
              <option value="unlimited">Unlimited</option>
              <option value="limited">Limited number of uses</option>
            </select>
            <span style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: '#2563EB', pointerEvents: 'none', display: 'flex' }}><ChevronDown size={14} /></span>
          </div>
          {maxUses !== '' && (
            <input type="number" min={1} value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="Max uses" style={{ ...baseInput, width: 140, marginTop: 10 }} />
          )}
        </div>

        <div style={{ marginBottom: 22 }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>When is the code valid?</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <RadioOpt label="Always valid" checked={validityType === 'always'} onClick={() => setValidityType('always')} />
            <RadioOpt label="Specific dates" checked={validityType === 'dates'} onClick={() => setValidityType('dates')} />
            <RadioOpt label="Based on trip start date" checked={validityType === 'trip_start'} onClick={() => setValidityType('trip_start')} />
          </div>
          {validityType === 'dates' && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '0.7rem', color: '#9CA3AF', marginBottom: 4 }}>From</span>
                <DateInput aria-label="Valid from" value={validFrom} onChange={e => setValidFrom(e.target.value)} style={{ ...baseInput, width: '100%', boxSizing: 'border-box' }} />
              </div>
              <div style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: '0.7rem', color: '#9CA3AF', marginBottom: 4 }}>Until</span>
                <DateInput aria-label="Valid until" value={expiresAt} min={validFrom || undefined} onChange={e => setExpiresAt(e.target.value)} style={{ ...baseInput, width: '100%', boxSizing: 'border-box' }} />
              </div>
            </div>
          )}
          {validityType === 'trip_start' && (
            <div style={{ marginTop: 12 }}>
              <span style={{ display: 'block', fontSize: '0.7rem', color: '#9CA3AF', marginBottom: 4 }}>Must be used at least this many days before departure</span>
              <input type="number" min={0} value={daysBeforeStart} onChange={e => setDaysBeforeStart(e.target.value)} placeholder="Days before trip start" style={{ ...baseInput, width: 200 }} />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button onClick={onClose} style={{ padding: '10px 18px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', color: '#4B5563', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
          <button onClick={handleSave} disabled={!canSave || saving} style={{ padding: '10px 18px', border: 'none', borderRadius: 8, background: '#2563EB', color: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: canSave && !saving ? 'pointer' : 'not-allowed', opacity: canSave && !saving ? 1 : 0.6 }}>
            {saving ? 'Saving...' : 'Create discount'}
          </button>
        </div>
      </div>
    </div>
  )
}

function TripDiscountsSection({ tripId }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    paymentsApi.listTripDiscounts(tripId).then(data => {
      if (!cancelled) setItems(Array.isArray(data) ? data : [])
    }).catch(() => {}).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [tripId])

  const handleCreate = async (payload) => {
    const created = await paymentsApi.createDiscount({ ...payload, trip_id: tripId })
    if (created) setItems(prev => [created, ...prev])
    setModalOpen(false)
  }

  const handleDelete = async (id) => {
    await paymentsApi.deleteDiscount(id)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  const describeValidity = (d) => {
    if (d.validity_type === 'dates') {
      const from = formatDate(d.valid_from, '—')
      const to = formatDate(d.expires_at, '—')
      return `${from} – ${to}`
    }
    if (d.validity_type === 'trip_start') {
      return d.valid_before_days_from_trip_start != null ? `${d.valid_before_days_from_trip_start}d before departure` : 'Before trip start'
    }
    return 'Always valid'
  }

  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 12 }}>Are you offering discount codes that apply only to this trip?</label>

      {!loading && items.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {items.map(d => (
            <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #F3F4F6' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', minWidth: 120 }}>{d.code}</span>
              <span style={{ fontSize: '0.8rem', color: '#4B5563', minWidth: 60 }}>{d.type === 'percent' ? `${d.value}%` : `$${d.value}`}</span>
              <span style={{ fontSize: '0.75rem', color: '#9CA3AF', minWidth: 110 }}>{d.used_count}/{d.max_uses ?? 'Unlimited'} used</span>
              <span style={{ fontSize: '0.75rem', color: '#9CA3AF', flex: 1 }}>{describeValidity(d)}</span>
              <button onClick={() => handleDelete(d.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', fontSize: '0.75rem', fontWeight: 600 }}>Delete</button>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => setModalOpen(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
        <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>Add a trip specific discount</span>
      </button>

      <div style={{ padding: '14px 18px', background: '#F0FDFA', borderRadius: 8, border: '1.5px solid #2563EB', display: 'flex', gap: 12, marginTop: 20 }}>
        <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>i</div>
        <p style={{ margin: 0, fontSize: '0.8rem', color: '#4B5563', lineHeight: 1.6 }}>
          To create global discount codes that work across all your trips, go to <strong>Settings → Discounts</strong>.
        </p>
      </div>

      {modalOpen && <DiscountModal onClose={() => setModalOpen(false)} onSave={handleCreate} />}
    </div>
  )
}

function Step7SettingsContent() {
  const { wizardData, updateWizardData, editingTripId } = useTripsStore()
  const d = wizardData
  const settings = d.settings || {}
  const welcomeMessage = settings.welcomeMessage ?? DEFAULT_WELCOME_MESSAGE
  const setSetting = (key, val) => updateWizardData({ settings: { ...settings, [key]: val } })

  return (
    <div>
      {/* Welcome message */}
      <div style={{ marginBottom: 32 }}>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 14 }}>Welcome Message</label>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
          <RichToolbar />
          <textarea value={welcomeMessage} onChange={e => setSetting('welcomeMessage', e.target.value)} placeholder='Add a custom "Welcome" message when people book this trip' rows={8} style={{ width: '100%', padding: 16, border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', resize: 'vertical', boxSizing: 'border-box', lineHeight: 1.6 }} />
        </div>
      </div>
      <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
      {/* Who pays fees */}
      <div style={{ marginBottom: 32 }}>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 16 }}>Who pays the fees?</label>
        <div>
          <span style={{ display: 'block', fontSize: '0.8rem', color: '#6B7280', marginBottom: 10 }}>Payment fees are paid by:</span>
          <div style={{ display: 'flex', gap: 24 }}>
            <RadioOpt label="Organizer" checked={settings.whoPays === 'organizer'} onClick={() => setSetting('whoPays', 'organizer')} />
            <RadioOpt label="Participant" checked={(settings.whoPays || 'participant') === 'participant'} onClick={() => setSetting('whoPays', 'participant')} info />
          </div>
        </div>
      </div>
      <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
      {/* Contributions */}
      <div style={{ marginBottom: 32 }}>
        <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: 8 }}>Allow participants to add contributions?</label>
        <p style={{ margin: '0 0 12px', fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6 }}>
          Lets participants voluntarily pay extra on top of the package price — useful for tips, a shared group gift, or topping up a partial payment.
        </p>
        <YesNo value={settings.allowContributions || false} onChange={v => setSetting('allowContributions', v)} />
      </div>
      <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
      {/* Discount codes */}
      {editingTripId ? (
        <TripDiscountsSection tripId={editingTripId} />
      ) : (
        <div style={{ padding: 24, border: '1px solid #E5E7EB', borderRadius: 8, textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#6B7280' }}>Save this trip as a draft first to add trip-specific discount codes.</p>
        </div>
      )}
    </div>
  )
}

function Step3ItineraryTasks() {
  const { editingTripId } = useTripsStore()

  if (!editingTripId) {
    return (
      <div style={{ maxWidth: 940, margin: '0 auto', width: '100%' }}>
        <div style={{ padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#6B7280' }}>Save this trip as a draft first to manage itinerary days and participant tasks.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        <TripItinerarySection tripId={editingTripId} />
        <div style={{ height: 1, background: '#E5E7EB', margin: '32px 0' }} />
        <TripTasksSection tripId={editingTripId} />
      </div>
      <SideCard title="Itinerary & Tasks">
        <p style={{ marginBottom: 12 }}>Build a day-by-day itinerary and add participant tasks for this trip.</p>
        <p>These are saved immediately when you click Add — no need to wait for Save Draft.</p>
      </SideCard>
    </div>
  )
}

// Booking lead time + cancellation policy of this trip (platform tests 25/11
// #2.15). Starts from Site settings → Booking defaults; editing any value makes
// it this trip's own policy (trip_metadata.bookingPolicy), shown on the trip
// page's Price / Terms tab. "Use the defaults" goes back to the central one.
function BookingPolicySection() {
  const { wizardData, updateWizardData } = useTripsStore()
  const [defaults, setDefaults] = useState(DEFAULT_BOOKING_SETTINGS)
  useEffect(() => {
    let cancelled = false
    siteSettingsApi.get('booking')
      .then(res => { if (!cancelled && res?.value) setDefaults({ ...DEFAULT_BOOKING_SETTINGS, ...res.value }) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  const own = wizardData.bookingPolicy
  const policy = own || defaults
  const setPolicy = (patch) => updateWizardData({ bookingPolicy: { ...policy, ...patch } })
  return (
    <div data-testid="trip-booking-policy">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#374151' }}>Booking policy</h4>
        <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: own ? '#FEF3C7' : '#EFF6FF', color: own ? '#92400E' : '#1D4ED8' }}>
          {own ? 'Custom for this trip' : 'Site settings defaults'}
        </span>
      </div>
      <HelpText style={{ margin: '0 0 16px' }}>
        Shown on the trip page (Price / Terms). The defaults come from Settings → Site settings → Booking defaults; change any value to set a policy for this trip only.
      </HelpText>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
        <label htmlFor="trip-lead-days" style={{ fontSize: '0.78rem', fontWeight: 600, color: '#4B5563' }}>Booking lead time (days)</label>
        <input
          id="trip-lead-days"
          type="number"
          min={0}
          max={730}
          value={policy.leadDays ?? ''}
          onChange={e => setPolicy({ leadDays: e.target.value === '' ? 0 : Number(e.target.value) })}
          style={{ ...baseInput, width: 100 }}
        />
        <span style={{ fontSize: '0.72rem', color: '#6B7280' }}>Bookings close this many days before departure.</span>
      </div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Cancellation policy</label>
      <CancellationTermsEditor
        idPrefix="trip-cancel"
        terms={policy.cancellationTerms || []}
        note={policy.cancellationNote || ''}
        onChange={patch => setPolicy(patch)}
      />
      {own && (
        <button
          type="button"
          onClick={() => updateWizardData({ bookingPolicy: null })}
          style={{ marginTop: 10, background: 'none', border: 'none', padding: 0, color: '#2563EB', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.74rem' }}
        >
          Use the Site settings defaults again
        </button>
      )}
    </div>
  )
}

// "Published price" (client feedback 05/12 #2, #4): which of the package
// prices the websites show — trip_metadata.priceDisplay. The backend applies
// the same rules (publishedPrices) to the public API.
const PRICE_DISPLAY_OPTIONS = [
  { value: 'real', title: 'Real price only', help: 'Shows the full price, e.g. "From € 2,650".' },
  { value: 'reduced', title: 'Reduced price', help: 'Shows the reduced price, with the real price crossed out. Bookings are charged the reduced price.' },
  { value: 'club', title: 'Real price + Club price', help: 'Shows the real price and, under it, the price for Club members (information only: bookings are charged the real price).' },
  { value: 'all', title: 'All prices', help: 'Shows the reduced price with the real price crossed out, plus the Club price.' },
]

function PricePreviewBox({ prices }) {
  return (
    <div data-testid="price-preview" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, minWidth: 150, padding: '10px 14px', background: '#FAF9F5', border: '1.5px solid #111', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: '#111' }}>
      <span style={{ fontSize: '0.6rem', letterSpacing: 1, textTransform: 'uppercase', color: '#6B7280' }}>From</span>
      {prices.originalPrice !== null && (
        <span style={{ fontSize: '0.75rem', color: '#6B7280', textDecoration: 'line-through' }}>{formatSitePrice(prices.originalPrice)}</span>
      )}
      <span style={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.2 }}>{formatSitePrice(prices.price)}</span>
      {prices.clubPrice !== null && (
        <span style={{ fontSize: '0.7rem', color: '#111', marginTop: 2 }}>Club: {formatSitePrice(prices.clubPrice)}</span>
      )}
    </div>
  )
}

function PublishedPriceSection({ packages }) {
  const { wizardData, updateWizardData } = useTripsStore()
  const display = normalizePriceDisplay(wizardData.priceDisplay)
  const summary = packagePriceSummary(packages)
  const isCatalogue = wizardData.tripOffered === 'catalogue'
  const hasReduced = summary.reducedFrom !== null
  const hasClub = summary.clubFrom !== null
  const availability = {
    real: { ok: true },
    reduced: { ok: hasReduced, missing: 'Add a reduced price (lower than the full price) to at least one package to use this option.' },
    club: { ok: hasClub, missing: 'Add a Club price to at least one package to use this option.' },
    all: {
      ok: hasReduced || hasClub,
      missing: 'Add a reduced price and/or a Club price to a package to use this option.',
      partial: hasReduced && !hasClub ? 'No Club price yet: shows like "Reduced price" for now.' : (!hasReduced && hasClub ? 'No reduced price yet: shows like "Real price + Club price" for now.' : ''),
    },
  }
  const selectedUnavailable = !availability[display].ok
  const prices = publishedPrices(display, summary)
  const groupLabelId = 'price-display-label'

  return (
    <div data-testid="published-price" style={{ marginTop: 28, padding: 20, border: '1px solid #E5E7EB', borderRadius: 8, background: '#F9FAFB' }}>
      <h5 id={groupLabelId} style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: '#374151' }}>Published price</h5>
      <HelpText style={{ margin: '4px 0 14px' }}>
        Which price the website shows on the trip cards, Next departures and the trip page. The lowest price of all packages is shown ("From").
      </HelpText>
      {isCatalogue && (
        <div role="note" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '10px 12px', marginBottom: 14, borderRadius: 6, background: '#EFF6FF', border: '1px solid #BFDBFE', fontSize: '0.74rem', color: '#1E3A8A', lineHeight: 1.5 }}>
          <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>This is a Catalogue trip: the website never shows a price for Catalogue trips, whatever is chosen here. The choice applies if the trip gets dates (Open trip).</span>
        </div>
      )}
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div role="radiogroup" aria-labelledby={groupLabelId} style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {PRICE_DISPLAY_OPTIONS.map(opt => {
            const avail = availability[opt.value]
            const checked = display === opt.value
            const disabled = !avail.ok && !checked
            const inputId = `price-display-${opt.value}`
            return (
              <label
                key={opt.value}
                htmlFor={inputId}
                style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 8, border: `1.5px solid ${checked ? '#2563EB' : '#E5E7EB'}`, background: checked ? '#EFF6FF' : '#fff', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1 }}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="price-display"
                  value={opt.value}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => updateWizardData({ priceDisplay: opt.value })}
                  style={{ marginTop: 2, accentColor: '#2563EB', flexShrink: 0 }}
                />
                <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#111' }}>{opt.title}</span>
                  <span style={{ fontSize: '0.72rem', color: '#6B7280', lineHeight: 1.45 }}>{opt.help}</span>
                  {!avail.ok && <span style={{ fontSize: '0.7rem', color: '#B45309', lineHeight: 1.45 }}>{avail.missing}</span>}
                  {avail.ok && avail.partial && <span style={{ fontSize: '0.7rem', color: '#6B7280', fontStyle: 'italic', lineHeight: 1.45 }}>{avail.partial}</span>}
                </span>
              </label>
            )
          })}
          {selectedUnavailable && (
            <p role="alert" style={{ margin: '2px 0 0', fontSize: '0.72rem', color: '#B45309', fontWeight: 600, lineHeight: 1.5 }}>
              The selected option has no price to show yet, so the website shows the real price only until you add one (or choose another option).
            </p>
          )}
        </div>
        <div style={{ flex: '0 0 auto' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#4B5563', marginBottom: 8 }}>Preview on the website</div>
          {isCatalogue ? (
            <div style={{ fontSize: '0.74rem', color: '#6B7280', maxWidth: 200, lineHeight: 1.5 }}>No price shown (Catalogue trip).</div>
          ) : summary.realFrom === null ? (
            <div style={{ fontSize: '0.74rem', color: '#6B7280', maxWidth: 200, lineHeight: 1.5 }}>Enter a full price in a package to see the price box.</div>
          ) : (
            <PricePreviewBox prices={prices} />
          )}
        </div>
      </div>
    </div>
  )
}

function Step4PricingPackagesAddons() {
  const { wizardData, updateWizardData, editingTripId } = useTripsStore()
  const packages = wizardData.packages?.length ? wizardData.packages : [{ id: `pkg-${Date.now()}`, availability: 'Unlimited' }]
  const setPkgs = pkgs => updateWizardData({ packages: pkgs })
  const [resources, setResources] = useState([])

  useEffect(() => {
    if (!editingTripId) { setResources([]); return }
    resourcesApi.list(editingTripId).then(list => setResources(Array.isArray(list) ? list : [])).catch(() => setResources([]))
  }, [editingTripId])

  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        <h4 style={{ margin: '0 0 20px', fontSize: '1rem', fontWeight: 600, color: '#374151' }}>Trip Packages</h4>
        {packages.map((pkg, i) => (
          <PackageForm key={pkg.id || i} pkg={pkg} onChange={p => setPkgs(packages.map((x, idx) => idx === i ? p : x))} onDelete={packages.length > 1 ? () => setPkgs(packages.filter((_, idx) => idx !== i)) : undefined} isLast={i === packages.length - 1} resources={resources} tripId={editingTripId} />
        ))}
        <button onClick={() => setPkgs([...packages, { id: `pkg-${Date.now()}`, availability: 'Unlimited' }])} style={{ marginTop: 24, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#2563EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', lineHeight: 1 }}>+</span>
          <span style={{ fontSize: '0.8rem', color: '#2563EB', fontWeight: 600 }}>Add another package</span>
        </button>
        <PublishedPriceSection packages={packages} />
        <div style={{ height: 1, background: '#E5E7EB', margin: '32px 0' }} />
        <h4 style={{ margin: '0 0 20px', fontSize: '1rem', fontWeight: 600, color: '#374151' }}>Add-ons & Carbon Offsets</h4>
        <Step4AddonsContent />
        <div style={{ height: 1, background: '#E5E7EB', margin: '32px 0' }} />
        <BookingPolicySection />
      </div>
      <SideCard title="Pricing & Add-ons">
        <p style={{ marginBottom: 12 }}>Configure bookable packages, optional add-ons, and carbon offset contributions for participants.</p>
      </SideCard>
    </div>
  )
}

function Step5CheckoutSettings() {
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div style={{ padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
          <Step5ParticipantInfoContent />
        </div>
        <div style={{ padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
          <Step6ESignatureContent />
        </div>
        <div style={{ padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
          <Step7SettingsContent />
        </div>
      </div>
      <SideCard title="Checkout & Settings">
        <p style={{ marginBottom: 12 }}>Finalize the booking page: digital sign-offs, welcome messages, fee structures, and discount codes. Questions for participants are Participant Tasks (step 3).</p>
      </SideCard>
    </div>
  )
}

// ════════════════════════════════════════
//  WIZARD SHELL
// ════════════════════════════════════════
const WIZARD_STEPS = [
  { label: 'Trip Basics',         component: Step1Basics },
  { label: 'Trip Page',           component: Step2TripPage },
  { label: 'Itinerary & Tasks',   component: Step3ItineraryTasks, requiresTripId: true },
  { label: 'Pricing & Add-ons',   component: Step4PricingPackagesAddons, requiresTripId: true },
  { label: 'Checkout & Settings', component: Step5CheckoutSettings, requiresTripId: true },
]

function StepCircle({ number, status }) {
  const done = status === 'completed'
  const active = status === 'active'
  return (
    <div style={{ width: 26, height: 26, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, background: done ? '#16A34A' : active ? '#000' : '#E5E7EB', color: done || active ? '#fff' : '#9CA3AF', border: active ? '2px solid #000' : 'none' }}>
      {done ? <Check size={13} strokeWidth={3} /> : number}
    </div>
  )
}

// Centred dialog (client feedback 05/12 #20). A full-screen flex backdrop does
// the centring; framer-motion only animates opacity / scale of the box (an
// inline translate(-50%,-50%) was overwritten by the scale animation, so the
// dialog sat off-centre and "Publish Now" fell off-screen). Rendered on
// <body> so no transformed ancestor can offset it. The body scrolls inside
// the box (max 90% of the screen height); `footer` (the action buttons) is
// always visible below it.
function ConfirmModal({ title, onClose, children, footer, width = 440 }) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const backdropDownRef = useRef(false)
  const boxRef = useRef(null)
  const titleId = useRef(`wizard-dialog-${Math.random().toString(36).slice(2, 8)}`).current

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current?.() }
    window.addEventListener('keydown', onKey)
    boxRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const dialog = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onMouseDown={e => { backdropDownRef.current = e.target === e.currentTarget }}
      onClick={e => { if (backdropDownRef.current && e.target === e.currentTarget) onClose?.() }}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' }}
    >
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.15 }}
        style={{ background: '#fff', borderRadius: 12, width, maxWidth: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'inherit', boxShadow: '0 16px 48px rgba(0,0,0,0.15)', boxSizing: 'border-box', outline: 'none' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 20px 10px', flexShrink: 0 }}>
          <h3 id={titleId} style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', padding: 0 }}><X size={18} /></button>
        </div>
        <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: footer ? '0 20px 12px' : '0 20px 18px' }}>
          {children}
        </div>
        {footer && (
          <div style={{ flexShrink: 0, padding: '12px 20px 16px', borderTop: '1px solid #F3F4F6', background: '#fff' }}>
            {footer}
          </div>
        )}
      </motion.div>
    </motion.div>
  )
  return typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog
}

// (slugify and getPublishedTripUrl imported from tripUtils)

export default function CreateTripWizard({ onRouteBack }) {
  const {
    isWizardOpen, wizardStep, setWizardStep, closeWizard,
    saveDraft, autoSaveDraft, publishFromWizard, finishWizardPublish,
    editingTripId, wizardData, updateWizardData, openPreview, addToast,
    isWizardDirty, wizardBaseline,
  } = useTripsStore()
  // Re-render on every change so the unsaved-changes state is current.
  const dirty = isWizardDirty()
  const [openingPreview, setOpeningPreview] = useState(false)

  // Platform tests 25/11 #2.13: warn before the tab/window is closed or
  // reloaded while the wizard has unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
      return ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty, wizardBaseline])

  // Public page of this trip: published → its page; not published (draft,
  // deactivated, private) → a signed preview link (#1.5).
  const rawStatus = String(wizardData?.rawStatus || '').toLowerCase()
  const isLive = Boolean(editingTripId) && rawStatus && !['draft', 'daft', 'archived', 'cancelled', 'deactivated'].includes(rawStatus) && (wizardData?.visibility || 'public') !== 'private'
  const openTripPreview = async () => {
    const tab = window.open('about:blank', '_blank')
    setOpeningPreview(true)
    try {
      let tripId = editingTripId
      if (!tripId || dirty) tripId = await saveDraft(true)
      if (!tripId) { tab?.close(); return }
      const link = await tripsApi.previewLink(tripId)
      const url = `${getTripOrigin()}${link.path}`
      if (tab) tab.location.href = url
      else window.open(url, '_blank', 'noopener')
    } catch (err) {
      tab?.close()
      addToast?.({ type: 'error', message: err?.message || 'Could not create the preview link.' })
    } finally {
      setOpeningPreview(false)
    }
  }

  const [autoSaveMsg, setAutoSaveMsg] = useState('')
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [showPublishConfirm, setShowPublishConfirm] = useState(false)
  const [isPublishedSuccess, setIsPublishedSuccess] = useState(false)
  const [publishedUrl, setPublishedUrl] = useState('')
  const [customUrlInput, setCustomUrlInput] = useState('')
  const [copied, setCopied] = useState(false)
  const [prevStep, setPrevStep] = useState(wizardStep)
  const [basicsErrors, setBasicsErrors] = useState({})

  const currentTripUrl = getPublishedTripUrl(wizardData)

  const handleCopyLink = (urlToCopy) => {
    const text = urlToCopy || publishedUrl || currentTripUrl
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      }).catch(() => {})
    } else {
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  const isDir = wizardStep > prevStep
  const wizardTopRef = useRef(null)

  const scrollToTop = () => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
      const scrollable = document.querySelectorAll('div[style*="overflow"], main')
      scrollable.forEach(el => {
        if (el.scrollHeight > el.clientHeight) {
          el.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
        }
      })
      if (wizardTopRef.current) {
        wizardTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    } catch {}
  }

  useEffect(() => {
    scrollToTop()
  }, [wizardStep])

  const goToStep = n => {
    if (n < 1 || n > WIZARD_STEPS.length) return
    if (WIZARD_STEPS[n - 1]?.requiresTripId && !editingTripId) return
    setWizardStep(n)
    scrollToTop()
  }

  // "← Back": ask first when there are unsaved changes (the modal existed but
  // was never opened — platform tests 25/11 #2.13).
  const handleClose = () => {
    if (isWizardDirty()) {
      setConfirmClose(true)
      return
    }
    closeWizard()
    if (onRouteBack) onRouteBack()
  }

  // "Save Draft" keeps the form filled and open (platform tests 25/11 #1.2).
  const handleSaveDraft = async () => {
    setSaving(true)
    const id = await saveDraft(true)
    setSaving(false)
    return id
  }

  const handleNextWithSave = async () => {
    // Step 1 carries every "required to publish" field — gate leaving it.
    if (wizardStep === 1) {
      const errs = validateTripBasics(wizardData)
      if (Object.keys(errs).length) {
        setBasicsErrors(errs)
        addToast?.({ type: 'error', message: 'Please complete the required fields before continuing.' })
        return
      }
      setBasicsErrors({})
    }
    const nextStep = wizardStep + 1
    const nextDef = WIZARD_STEPS[nextStep - 1]
    if (nextDef?.requiresTripId && !editingTripId) {
      // Trip doesn't exist yet — save it first so the gated step has an id to work with.
      try {
        setAutoSaveMsg('Saving draft...')
        const trip = await autoSaveDraft()
        if (trip?.id) {
          setAutoSaveMsg('Draft saved')
          setTimeout(() => setAutoSaveMsg(''), 3000)
          setWizardStep(nextStep)
          scrollToTop()
        }
      } catch (err) {
        setAutoSaveMsg(err?.message ? `Save failed: ${err.message}` : 'Save failed')
        setTimeout(() => setAutoSaveMsg(''), 5000)
      }
      return
    }
    goToStep(nextStep)
    scrollToTop()
    autoSaveDraft().then(() => {
      setAutoSaveMsg('Auto-saved')
      setTimeout(() => setAutoSaveMsg(''), 3000)
    }).catch(() => {})
  }

  // Validate the required Step 1 fields before opening the publish confirmation.
  // Jumps back to Step 1 with inline errors if anything's missing.
  const attemptPublish = () => {
    const errs = validateTripBasics(wizardData)
    if (Object.keys(errs).length) {
      setBasicsErrors(errs)
      if (wizardStep !== 1) setWizardStep(1)
      addToast?.({ type: 'error', message: 'Please complete the required fields before publishing.' })
      return
    }
    setBasicsErrors({})
    const currentSlug = wizardData.slug ? slugify(wizardData.slug) : slugify(wizardData.title || '')
    setCustomUrlInput(currentSlug ? `${getTripOrigin()}/trips/${currentSlug}` : `${getTripOrigin()}/trips/`)
    setShowPublishConfirm(true)
  }

  const handlePreview = async () => {
    if (!editingTripId) {
      const id = await saveDraft(true)
      if (id) openPreview(id)
    } else {
      await saveDraft(true)
      openPreview(editingTripId)
    }
  }

  const StepComponent = WIZARD_STEPS[wizardStep - 1]?.component
  const stepsLeft = WIZARD_STEPS.length - wizardStep

  if (!wizardData || Object.keys(wizardData).length === 0) return null

  return (
    <>
      <div
        ref={wizardTopRef}
        style={{ fontFamily: 'inherit', paddingBottom: 40 }}
      >
        <div style={{ marginBottom: 20 }}>
          <button onClick={handleClose} style={{ background: "none", border: "none", color: "#2563EB", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", padding: 0 }}>
            ← Back
          </button>
        </div>

        <div style={{ display: 'flex', gap: 40, alignItems: 'flex-start' }}>
          {/* Left sidebar */}
          <div style={{ width: 220, flexShrink: 0 }}>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 32 }}>
              {WIZARD_STEPS.map((step, idx) => {
                const n = idx + 1
                const isActive = n === wizardStep
                const isDone = n < wizardStep
                const status = isDone ? 'completed' : isActive ? 'active' : 'pending'
                const disabled = step.requiresTripId && !editingTripId
                return (
                  <button key={n} onClick={() => goToStep(n)} disabled={disabled} title={disabled ? 'Save this trip as a draft first' : undefined} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', border: 'none', background: isActive ? '#F0FDFA' : 'none', borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer', textAlign: 'left', fontFamily: 'inherit', opacity: disabled ? 0.5 : 1 }}>
                    <StepCircle number={n} status={status} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: isActive ? '#2563EB' : isDone ? '#16A34A' : '#9CA3AF', flex: 1 }}>{step.label}</span>
                    {isActive && <span style={{ color: '#2563EB', fontSize: '1rem' }}>›</span>}
                  </button>
                )
              })}
            </nav>

            <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button onClick={handlePreview} style={{ width: '100%', height: 42, borderRadius: 8, border: '1px solid #2563EB', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, color: '#2563EB' }}>
                Preview
              </button>
              {/* The trip on the public trips site (VITE_TRIPS_SITE_URL, #1.5) */}
              {isLive ? (
                <a
                  href={currentTripUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="wizard-open-page"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%', height: 36, borderRadius: 8, border: '1px dashed #93C5FD', background: '#F8FAFF', color: '#1D4ED8', textDecoration: 'none', fontSize: '0.72rem', fontWeight: 600, boxSizing: 'border-box' }}
                >
                  Open page <ExternalLink size={12} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={openTripPreview}
                  disabled={openingPreview}
                  data-testid="wizard-open-preview"
                  title="Opens this unpublished trip on the trips site with a private link (valid 7 days). Search engines never index it."
                  style={{ width: '100%', height: 36, borderRadius: 8, border: '1px dashed #93C5FD', background: '#F8FAFF', cursor: openingPreview ? 'wait' : 'pointer', fontFamily: 'inherit', fontSize: '0.72rem', fontWeight: 600, color: '#1D4ED8' }}
                >
                  {openingPreview ? 'Opening…' : <>Open preview <ExternalLink size={12} style={{ verticalAlign: '-1px' }} /></>}
                </button>
              )}
              <button onClick={attemptPublish} style={{ width: '100%', height: 42, borderRadius: 8, border: 'none', background: '#2563EB', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, color: '#fff' }}>
                Publish
              </button>
              {stepsLeft > 0 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#FEF9C3', color: '#CA8A04', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>!</div>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#6B7280', lineHeight: 1.4 }}>
                    {stepsLeft} step{stepsLeft > 1 ? 's' : ''} left
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Step content */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={wizardStep}
                initial={{ opacity: 0, x: isDir ? 16 : -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isDir ? -16 : 16 }}
                transition={{ duration: 0.2 }}
                onAnimationComplete={() => setPrevStep(wizardStep)}
                style={{ width: '100%' }}
              >
                {StepComponent && <StepComponent basicsErrors={basicsErrors} />}
              </motion.div>
            </AnimatePresence>

            {/* Bottom nav */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, paddingTop: 20, borderTop: '1px solid #F3F4F6' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                {wizardStep > 1 && (
                  <button onClick={() => goToStep(wizardStep - 1)} style={{ height: 42, padding: '0 20px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', color: '#374151', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}>
                    ← Back
                  </button>
                )}
                <button onClick={handleSaveDraft} disabled={saving} style={{ height: 42, padding: '0 20px', borderRadius: 6, border: '1.5px solid #6B7280', background: '#fff', color: saving ? '#9CA3AF' : '#374151', cursor: saving ? 'wait' : 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}>
                  {saving ? 'Saving...' : 'Save Draft'}
                </button>
                {wizardStep < WIZARD_STEPS.length ? (
                  <button onClick={handleNextWithSave} style={{ height: 42, padding: '0 32px', borderRadius: 6, border: 'none', background: '#16A34A', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}>
                    Next →
                  </button>
                ) : (
                  <button onClick={attemptPublish} style={{ height: 42, padding: '0 32px', borderRadius: 6, border: 'none', background: '#16A34A', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}>
                    Publish Trip
                  </button>
                )}
              </div>
              <span style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>
                {autoSaveMsg || (dirty ? <><Circle size={7} fill="currentColor" style={{ marginRight: 4, verticalAlign: '1px' }} />Unsaved changes</> : editingTripId ? <><Circle size={7} fill="currentColor" style={{ marginRight: 4, verticalAlign: '1px' }} />Draft saved</> : 'Not yet saved')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm close */}
      <AnimatePresence>
        {confirmClose && (
          <ConfirmModal
            title="Leave without saving?"
            onClose={() => setConfirmClose(false)}
            footer={
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setConfirmClose(false)} style={{ flex: 1, height: 40, borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700, color: '#374151' }}>Cancel</button>
                <button onClick={async () => { const id = await handleSaveDraft(); if (!id) return; setConfirmClose(false); closeWizard(); if (onRouteBack) onRouteBack(); }} style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#000', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700, color: '#fff' }}>Save Draft</button>
                <button onClick={() => { closeWizard(); setConfirmClose(false); if (onRouteBack) onRouteBack(); }} style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#FEF2F2', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700, color: '#2563EB' }}>Discard</button>
              </div>
            }
          >
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6 }}>
              You have unsaved changes. Save as a draft to continue later, or discard your progress.
            </p>
          </ConfirmModal>
        )}
      </AnimatePresence>

      {/* Publish confirm */}
      <AnimatePresence>
        {showPublishConfirm && (
          <ConfirmModal
            title={isPublishedSuccess ? "Trip Published Successfully!" : "Publish Trip"}
            width={460}
            onClose={() => { if (publishing) return; setShowPublishConfirm(false); if (isPublishedSuccess) { finishWizardPublish(); setIsPublishedSuccess(false); if (onRouteBack) onRouteBack(); } }}
            footer={isPublishedSuccess ? (
              <div style={{ display: 'flex', gap: 10 }}>
                <a
                  href={publishedUrl || customUrlInput || currentTripUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flex: 1, height: 40, borderRadius: 8, border: '1.5px solid #2563EB', background: '#fff', color: '#2563EB', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}
                >
                  Open Page <ExternalLink size={13} style={{ marginLeft: 6 }} />
                </a>
                <button
                  onClick={() => { setShowPublishConfirm(false); setIsPublishedSuccess(false); finishWizardPublish(); if (onRouteBack) onRouteBack(); }}
                  style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#16A34A', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700 }}
                >
                  Done
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setShowPublishConfirm(false)} disabled={publishing} style={{ flex: 1, height: 40, borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff', cursor: publishing ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700, color: '#374151' }}>Cancel</button>
                <button
                  data-testid="publish-now"
                  disabled={publishing}
                  onClick={async () => {
                    try {
                      setPublishing(true)
                      const finalSlug = extractSlug(customUrlInput) || slugify(wizardData.title || '')
                      updateWizardData({ slug: finalSlug })
                      const pubResult = await publishFromWizard()
                      const finalUrl = getPublishedTripUrl(pubResult || { ...wizardData, slug: finalSlug })
                      setPublishedUrl(finalUrl)
                      setIsPublishedSuccess(true)
                    } catch (err) {
                      // Toast handled by store
                    } finally {
                      setPublishing(false)
                    }
                  }}
                  style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: publishing ? '#93C5FD' : '#2563EB', cursor: publishing ? 'wait' : 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 700, color: '#fff' }}
                >
                  {publishing ? 'Publishing...' : 'Publish Now'}
                </button>
              </div>
            )}
          >
            {isPublishedSuccess ? (
              <div>
                <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: '#16A34A', fontWeight: 600, lineHeight: 1.5 }}>
                  <CheckCircle size={15} style={{ verticalAlign: '-3px', marginRight: 6 }} />Your trip is live and visible to participants!
                </p>
                <div style={{ padding: '14px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 8, marginBottom: 12 }}>
                  <span style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase', marginBottom: 6 }}>
                    Published Trip URL
                  </span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="text"
                      readOnly
                      value={publishedUrl || customUrlInput || currentTripUrl}
                      style={{ flex: 1, padding: '8px 10px', fontSize: '0.75rem', border: '1px solid #86EFAC', borderRadius: 6, background: '#fff', color: '#14532D', fontFamily: 'monospace' }}
                      onClick={e => e.target.select()}
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(publishedUrl || customUrlInput || currentTripUrl)}
                      style={{ height: 34, padding: '0 14px', borderRadius: 6, border: 'none', background: copied ? '#15803D' : '#2563EB', color: '#fff', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s' }}
                    >
                      {copied ? <><Check size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />Copied!</> : 'Copy Link'}
                    </button>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '0.72rem', color: '#6B7280', lineHeight: 1.5 }}>
                  The Spanish and French versions of the page are generated in the background and appear within a few minutes.
                </p>
              </div>
            ) : (
              <div>
                <p style={{ margin: '0 0 10px', fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.4 }}>
                  Publishing will make <strong>{wizardData.title || 'this trip'}</strong> live and visible to participants.
                </p>
                <div style={{ padding: '8px 12px', background: '#F9FAFB', borderRadius: 8, marginBottom: 10 }}>
                  {[
                    { label: 'Title', value: wizardData.title || '—' },
                    { label: 'Destination', value: wizardData.destination || '—' },
                    ...(wizardData.tripOffered === 'catalogue'
                      ? [{ label: 'Dates', value: 'Catalogue — no fixed dates' }]
                      : [
                          { label: 'Start', value: formatDate(wizardData.startDate, '—') },
                          { label: 'End', value: formatDate(wizardData.endDate, '—') },
                        ]),
                  ].map(r => (
                    <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 5 }}>
                      <span style={{ color: '#6B7280' }}>{r.label}</span>
                      <span style={{ color: '#111', fontWeight: 600 }}>{r.value}</span>
                    </div>
                  ))}
                </div>

                {/* Published Trip URL field (Editable) */}
                <div style={{ padding: '12px 14px', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1E40AF', textTransform: 'uppercase' }}>
                        Published Trip URL
                      </span>
                      <span style={{ fontSize: '0.62rem', background: '#DBEAFE', color: '#1E40AF', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                        Editable
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const defaultSlug = slugify(wizardData.title || '')
                        const resetUrl = `${getTripOrigin()}/trips/${defaultSlug}`
                        setCustomUrlInput(resetUrl)
                        updateWizardData({ slug: defaultSlug })
                      }}
                      title="Reset URL based on Trip Title"
                      style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.68rem', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                    >
                      Reset to title
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="text"
                      value={customUrlInput}
                      onChange={e => {
                        const val = e.target.value
                        setCustomUrlInput(val)
                        const extracted = extractSlug(val)
                        updateWizardData({ slug: extracted })
                      }}
                      onBlur={() => {
                        const extracted = extractSlug(customUrlInput)
                        if (extracted) {
                          setCustomUrlInput(`${getTripOrigin()}/trips/${extracted}`)
                          updateWizardData({ slug: extracted })
                        }
                      }}
                      placeholder={`${getTripOrigin()}/trips/your-trip-slug`}
                      style={{ flex: 1, padding: '7px 10px', fontSize: '0.74rem', border: '1.5px solid #93C5FD', borderRadius: 6, background: '#fff', color: '#1E3A8A', fontFamily: 'monospace', outline: 'none' }}
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(customUrlInput || currentTripUrl)}
                      style={{ height: 32, padding: '0 12px', borderRadius: 6, border: 'none', background: copied ? '#16A34A' : '#2563EB', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s' }}
                    >
                      {copied ? <><Check size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />Copied</> : 'Copy'}
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, fontSize: '0.68rem', color: '#4B5563' }}>
                    <span>
                      Slug: <strong style={{ color: '#1E40AF', fontFamily: 'monospace' }}>{extractSlug(customUrlInput) || '—'}</strong>
                    </span>
                    <span style={{ color: '#6B7280' }}>Customize the public URL path before publishing</span>
                  </div>
                </div>

              </div>
            )}
          </ConfirmModal>
        )}
      </AnimatePresence>
    </>
  )
}
