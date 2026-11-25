import { isoDateOnly, todayISO, formatDate as formatDMY } from '../../../utils/dates'

// The "upcoming" status key is the client's Catalogue: trips kept in the
// inventory without fixed dates. The key stays "upcoming" for the existing
// tabs/views; only the label says Catalogue. "active" = an Open (dated) trip.
export const STATUS_CONFIG = {
  upcoming:    { label: 'Catalogue',   color: '#000', bg: '#EEF2FF', dot: '#000' },
  active:      { label: 'Active',      color: '#16A34A', bg: '#DCFCE7', dot: '#16A34A' },
  past:        { label: 'Past',        color: '#2563EB', bg: '#DBEAFE', dot: '#2563EB' },
  draft:       { label: 'Draft',       color: '#D97706', bg: '#FEF3C7', dot: '#D97706' },
  deactivated: { label: 'Deactivated', color: '#EF4444', bg: '#FEE2E2', dot: '#EF4444' },
  archived:    { label: 'Deactivated', color: '#EF4444', bg: '#FEE2E2', dot: '#EF4444' },
}

// Badge words for one trip (Manage Trip header, lists): the client's trip
// types (Catalogue / Open / Past) plus Draft and Deactivated — never the raw
// stored status such as "UPCOMING" (platform tests 25/11 #1.1).
export const TRIP_BADGE_LABEL = {
  upcoming: 'Catalogue',
  active: 'Open',
  past: 'Past',
  draft: 'Draft',
  archived: 'Deactivated',
  deactivated: 'Deactivated',
}

function parseTripMeta(trip) {
  if (!trip || !trip.trip_metadata) return {}
  if (typeof trip.trip_metadata !== 'string') return trip.trip_metadata || {}
  try { return JSON.parse(trip.trip_metadata) || {} } catch { return {} }
}

// Departures (Tour rows) the backend counts: bookable statuses only.
const COUNTED_TOUR_STATUSES = new Set(['scheduled', 'confirmed'])

function tripTours(trip, tours) {
  if (Array.isArray(tours) && tours.length) return tours
  return Array.isArray(trip?.tours) ? trip.tours : []
}

/**
 * The client's trip type — a JavaScript port of the backend rule
 * (we_travel crud.trip_type_of), used only when the API did not send
 * `trip_type` (e.g. a trip just saved in this browser):
 *  - "catalogue": "Catalogue — no dates" chosen, or no date and no departure;
 *  - "past": stored status PAST/COMPLETED, or every date is before today;
 *  - "open": at least one date today or later.
 */
export function computeTripType(trip, tours = []) {
  if (!trip) return 'catalogue'
  const meta = parseTripMeta(trip)
  const offered = String(trip.tripOffered || meta.tripOffered || '').toLowerCase()
  if (offered === 'catalogue') return 'catalogue'
  const raw = String(trip.rawStatus || trip.status || '').toLowerCase()
  if (raw === 'past' || raw === 'completed') return 'past'
  const ends = []
  for (const tour of tripTours(trip, tours)) {
    if (!tour || !tour.departure_date) continue
    if (!COUNTED_TOUR_STATUSES.has(String(tour.status || 'scheduled').toLowerCase())) continue
    const end = isoDateOnly(tour.return_date || tour.departure_date)
    if (end) ends.push(end)
  }
  for (const dep of Array.isArray(meta.departures) ? meta.departures : []) {
    if (dep && dep.date) ends.push(String(dep.date).slice(0, 10))
  }
  const own = isoDateOnly(trip.end_date || trip.endDate || trip.start_date || trip.startDate)
  if (own) ends.push(own)
  if (!ends.length) return 'catalogue'
  ends.sort()
  return ends[ends.length - 1] >= todayISO() ? 'open' : 'past'
}

/** Backend trip type when the API sent one, else the ported rule. */
export function tripTypeOf(trip, tours = []) {
  const sent = String(trip?.trip_type || trip?.siteTripType || '').toLowerCase()
  if (sent === 'catalogue' || sent === 'open' || sent === 'past') return sent
  return computeTripType(trip, tours)
}

/**
 * A catalogue trip is offered without fixed dates ("Trip type" = Catalogue in
 * the wizard, or no date at all). It never shows dates.
 */
export function isCatalogueTrip(trip) {
  if (!trip) return false
  const offered = trip.tripOffered || parseTripMeta(trip).tripOffered
  if (offered) return offered === 'catalogue'
  return String(trip.trip_type || trip.siteTripType || '').toLowerCase() === 'catalogue'
}

/**
 * Start / end date of a trip: its own start/end date, else its first
 * non-cancelled departure (Tour row). Legacy WordPress text such as
 * departure_text "23th July" or `months` is NOT a date and is never parsed
 * (it used to turn dateless trips into 2026 "Past" trips).
 */
export function resolveTripDates(trip, tripToursArg = []) {
  if (!trip) return { startDate: null, endDate: null }
  if (isCatalogueTrip(trip)) return { startDate: null, endDate: null }
  let startDate = trip.start_date || trip.startDate || null
  let endDate = trip.end_date || trip.endDate || null

  const scheduledTours = tripTours(trip, tripToursArg)
    .filter(tour => tour && tour.departure_date && tour.status !== 'cancelled')
  if (!startDate && scheduledTours.length > 0) {
    const sorted = [...scheduledTours].sort((a, b) => isoDateOnly(a.departure_date).localeCompare(isoDateOnly(b.departure_date)))
    startDate = sorted[0].departure_date
    endDate = sorted[0].return_date || startDate
  }
  return { startDate, endDate }
}

/**
 * Admin tab of a trip (platform tests 25/11 #1.1 — one rule everywhere):
 *  - 'draft'     stored status DRAFT;
 *  - 'archived'  archived / deactivated / cancelled (tab "Deactivated");
 *  - otherwise the backend trip type: catalogue → 'upcoming' (tab
 *    "Catalogue"), open → 'active', past → 'past'.
 */
export function getEffectiveTripStatus(trip, tours = []) {
  if (!trip) return 'draft'
  const rawStatus = String(trip.rawStatus || trip.status || '').toLowerCase()
  if (rawStatus === 'draft' || rawStatus === 'daft') return 'draft'
  if (rawStatus === 'archived' || rawStatus === 'deactivated' || rawStatus === 'cancelled') return 'archived'
  const type = tripTypeOf(trip, tours)
  if (type === 'open') return 'active'
  if (type === 'past') return 'past'
  return 'upcoming'
}

function localTodayStr() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * True when every known date of a dated (Open) trip is before today: the
 * trip's own end/start date and the return/departure of each non-cancelled
 * departure (Tour row). Catalogue trips and trips without any date → false.
 */
export function areAllTripDatesPast(trip, tours = []) {
  if (!trip || isCatalogueTrip(trip)) return false
  const ends = []
  const tripEnd = trip.endDate || trip.end_date || trip.startDate || trip.start_date
  if (tripEnd) ends.push(String(tripEnd).slice(0, 10))
  for (const tour of Array.isArray(tours) ? tours : []) {
    if (!tour || tour.status === 'cancelled') continue
    const end = tour.return_date || tour.departure_date
    if (end) ends.push(String(end).slice(0, 10))
  }
  if (!ends.length) return false
  const today = localTodayStr()
  return ends.every(end => end < today)
}

/**
 * "Past trip" is automatic: an Open trip whose (effective) status is past, or
 * whose dates are all in the past. Catalogue trips are never past.
 */
export function isPastTrip(trip, tours = []) {
  if (!trip || isCatalogueTrip(trip)) return false
  // Same rule as the backend / admin tabs (computed live from the form).
  return computeTripType(trip, tours) === 'past'
}

function toDayIndex(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 ? n : null
}

/**
 * Normalises trip_metadata.galleryItems — [{ url, caption, alt, day }] in
 * display order, `day` = 0-based itinerary day index (Day 1 → 0) or null.
 * Trips saved before galleryItems existed only have `gallery` (URL strings):
 * pass it as `fallbackUrls` to build the items from it.
 */
export function normalizeGalleryItems(items, fallbackUrls = []) {
  const source = Array.isArray(items) && items.length
    ? items
    : (Array.isArray(fallbackUrls) ? fallbackUrls : [])
  const seen = new Set()
  const out = []
  for (const item of source) {
    const url = typeof item === 'string' ? item : item?.url
    if (!url || typeof url !== 'string' || seen.has(url)) continue
    seen.add(url)
    out.push({
      url,
      caption: typeof item?.caption === 'string' ? item.caption : '',
      alt: typeof item?.alt === 'string' ? item.alt : '',
      day: toDayIndex(item?.day),
    })
  }
  return out
}

export const SORT_OPTIONS = [
  { value: 'date-created-latest',  label: 'Date Created: Latest' },
  { value: 'date-created-oldest',  label: 'Date Created: Oldest' },
  { value: 'departure-earliest',   label: 'Departure: Earliest' },
  { value: 'departure-latest',     label: 'Departure: Latest' },
  { value: 'name-asc',             label: 'Trip Name: A → Z' },
  { value: 'name-desc',            label: 'Trip Name: Z → A' },
  { value: 'price-low',            label: 'Price: Low → High' },
  { value: 'price-high',           label: 'Price: High → Low' },
]

export const TAG_COLORS = {
  architecture:  '#000',
  luxury:        '#7C3AED',
  cultural:      '#D97706',
  adventure:     '#16A34A',
  'urban-design':'#0891B2',
  heritage:      '#B45309',
  photography:   '#DB2777',
  international: '#0369A1',
  domestic:      '#15803D',
  corporate:     '#374151',
  education:     '#6D28D9',
  boutique:      '#BE185D',
  sustainable:   '#065F46',
  island:        '#0E7490',
  mountain:      '#57534E',
}

// Dates are shown as DD/MM/YYYY everywhere in the admin (client request).
export function formatDate(dateStr) {
  return formatDMY(dateStr, '—')
}

export function formatDateShort(dateStr) {
  const full = formatDMY(dateStr)
  return full ? full.slice(0, 5) : '—'
}

export function formatPrice(price, currency = 'EUR') {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency, minimumFractionDigits: 0 }).format(price)
}

export function formatRevenue(revenue, currency = 'EUR') {
  if (!revenue) return '€0'
  if (revenue >= 1000) return `€${(revenue / 1000).toFixed(1)}k`
  return formatPrice(revenue, currency)
}

export function getDurationLabel(days) {
  if (!days) return ''
  return `${days} ${days === 1 ? 'day' : 'days'}`
}

export function getAvailabilityLabel(trip) {
  if (!trip.participants) return 'N/A'
  const { current, max } = trip.participants
  const remaining = max - current
  if (remaining <= 0) return 'Sold Out'
  if (remaining <= 3) return `${remaining} left`
  return `${current}/${max}`
}

export function getAvailabilityColor(trip) {
  if (!trip.participants) return '#6B7280'
  const { current, max } = trip.participants
  const remaining = max - current
  if (remaining <= 0) return '#EF4444'
  if (remaining <= 3) return '#D97706'
  return '#16A34A'
}

export function getDaysUntilDeparture(startDate) {
  const iso = isoDateOnly(startDate)
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const [ty, tm, td] = todayISO().split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000)
}

export function getCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days = []
  for (let i = 0; i < firstDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(i)
  return days
}

export function getMonthName(month) {
  return new Date(2025, month, 1).toLocaleString('en-GB', { month: 'long' })
}

export function tripWizardProgress(trip) {
  if (!trip) return 0
  const step = trip.lastSavedStep || 1
  return Math.round((step / 7) * 100)
}

export function debounce(fn, delay) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function extractSlug(urlOrSlug) {
  if (!urlOrSlug) return ''
  let str = String(urlOrSlug).trim()
  str = str.replace(/^https?:\/\/[^\/]+/i, '')
  str = str.replace(/^\/?trips\/?/i, '')
  str = str.split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '')
  return slugify(str)
}

// Public trips site used by "Trip URL", the publish modal and "Open Page ↗"
// (platform tests 25/11 #1.5): VITE_TRIPS_SITE_URL, never the old WordPress
// domain. Without it: the local site on localhost, else the trips-site preview.
export function getTripOrigin() {
  const configured = String(import.meta.env?.VITE_TRIPS_SITE_URL || '').trim().replace(/\/+$/, '')
  if (configured) return configured
  return (typeof window !== 'undefined' && window.location.hostname === 'localhost')
    ? 'http://localhost:8080'
    : 'https://artchitectours-grid-journey.vercel.app'
}

// Public tours site (architectural-canvas): /tour/<slug>.
export function getToursOrigin() {
  return String(import.meta.env?.VITE_TOURS_SITE_URL || 'https://architectural-canvas-three.vercel.app').trim().replace(/\/+$/, '')
}

export function getPublishedTripUrl(tripOrData) {
  const slug = tripOrData?.slug ? slugify(tripOrData.slug) : slugify(tripOrData?.title || '')
  return `${getTripOrigin()}/trips/${slug}`
}

