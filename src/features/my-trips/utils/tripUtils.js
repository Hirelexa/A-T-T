// The "upcoming" status key is the client's Catalogue: trips kept in the
// inventory without (or before) fixed dates. The key stays "upcoming" because
// that is what the backend stores; only the label says Catalogue.
export const STATUS_CONFIG = {
  upcoming:    { label: 'Catalogue',   color: '#000', bg: '#EEF2FF', dot: '#000' },
  active:      { label: 'Active',      color: '#16A34A', bg: '#DCFCE7', dot: '#16A34A' },
  past:        { label: 'Past',        color: '#2563EB', bg: '#DBEAFE', dot: '#2563EB' },
  draft:       { label: 'Draft',       color: '#D97706', bg: '#FEF3C7', dot: '#D97706' },
  deactivated: { label: 'Deactivated', color: '#EF4444', bg: '#FEE2E2', dot: '#EF4444' },
  archived:    { label: 'Deactivated', color: '#EF4444', bg: '#FEE2E2', dot: '#EF4444' },
}

const MONTH_NAMES = {
  january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
  sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
}

function parseTripMeta(trip) {
  if (!trip || !trip.trip_metadata) return {}
  if (typeof trip.trip_metadata !== 'string') return trip.trip_metadata || {}
  try { return JSON.parse(trip.trip_metadata) || {} } catch { return {} }
}

/**
 * A catalogue trip is offered without fixed dates ("Trip is Offered" =
 * Catalogue in the wizard). It never has dates, so it can't turn "past" or
 * "active" because of stale/legacy date fields.
 */
export function isCatalogueTrip(trip) {
  if (!trip) return false
  if (trip.tripOffered) return trip.tripOffered === 'catalogue'
  return parseTripMeta(trip).tripOffered === 'catalogue'
}

/**
 * Extracts and normalizes start and end dates from trip database fields,
 * associated scheduled tours, and trip_metadata fields.
 */
export function resolveTripDates(trip, tripTours = []) {
  if (!trip) return { startDate: null, endDate: null }
  if (isCatalogueTrip(trip)) return { startDate: null, endDate: null }
  let startDate = trip.start_date || trip.startDate || null
  let endDate = trip.end_date || trip.endDate || null

  const toursSource = Array.isArray(tripTours) ? tripTours : (Array.isArray(trip.tours) ? trip.tours : [])
  const scheduledTours = toursSource.filter(tour => tour && tour.departure_date && tour.status !== 'cancelled')
  if (!startDate && scheduledTours.length > 0) {
    scheduledTours.sort((a,b) => new Date(a.departure_date) - new Date(b.departure_date))
    startDate = scheduledTours[0].departure_date
    endDate = scheduledTours[0].return_date || startDate
  }

  if ((!startDate || !endDate) && trip.trip_metadata) {
    try {
      const meta = typeof trip.trip_metadata === 'string' ? JSON.parse(trip.trip_metadata) : trip.trip_metadata
      if (!startDate && meta.departure_date) startDate = meta.departure_date
      if (!endDate && meta.return_date) endDate = meta.return_date

      const depText = meta.departure_text || meta.departure_time_text
      const retText = meta.return_time_text

      if (!startDate && depText) {
        const cleanDep = String(depText).replace(/(\d+)(st|nd|rd|th)/i, '$1').replace(/from\s+/i, '').trim()
        const cleanRet = retText ? String(retText).replace(/(\d+)(st|nd|rd|th)/i, '$1').replace(/to\s+/i, '').trim() : null

        const currentYear = new Date().getFullYear()
        const hasDepYear = /\b(19|20)\d{2}\b/.test(cleanDep)
        const depToParse = hasDepYear ? cleanDep : `${cleanDep} ${currentYear}`
        let d = new Date(depToParse)
        if (isNaN(d.getTime())) {
          d = new Date(cleanDep + ' ' + currentYear)
        }
        if (!isNaN(d.getTime())) {
          startDate = d.toISOString()
        }

        if (cleanRet) {
          const hasRetYear = /\b(19|20)\d{2}\b/.test(cleanRet)
          const retToParse = hasRetYear ? cleanRet : `${cleanRet} ${currentYear}`
          let r = new Date(retToParse)
          if (isNaN(r.getTime())) {
            r = new Date(cleanRet + ' ' + currentYear)
          }
          if (!isNaN(r.getTime())) {
            endDate = r.toISOString()
          }
        }
      }

      if (!startDate && Array.isArray(meta.months) && meta.months.length > 0) {
        const firstMonth = String(meta.months[0]).toLowerCase()
        if (MONTH_NAMES[firstMonth] !== undefined) {
          const currentYear = new Date().getFullYear()
          const monthIdx = MONTH_NAMES[firstMonth]
          startDate = new Date(Date.UTC(currentYear, monthIdx, 1)).toISOString()
          const lastMonth = String(meta.months[meta.months.length - 1]).toLowerCase()
          const lastMonthIdx = MONTH_NAMES[lastMonth] !== undefined ? MONTH_NAMES[lastMonth] : monthIdx
          endDate = new Date(Date.UTC(currentYear, lastMonthIdx + 1, 0, 23, 59, 59)).toISOString()
        }
      }
    } catch(e){}
  }

  return { startDate, endDate }
}

const TARGET_SLUGS = new Set([
  'architecture-trip-to-japan-tradition-contemporary-copy',
  'a-journey-through-moroccan-architecture-rabat-casablanca-marrakech',
  'architecture-trip-to-argentinauruguay',
  'architecture-trip-to-chicago',
  'trip-architecture-south-of-france',
  'architecture-trip-to-helsinki-alvar-aalto'
])

const TARGET_IDS = new Set([
  '39efa6b5-2822-4457-ba36-eab5641dcb77',
  '02ba8391-422e-4f81-ac9b-17603ce9524f',
  'b1b249ac-ba02-4e6e-aeb6-13636cb610ab',
  '60df8430-7c11-4bd4-8b7e-aa0608114b10',
  '859c0792-a832-406a-befe-5613a0aae9cf',
  '3698d4b0-b627-405c-9a3c-31c6921ab0a6'
])

export function isTargetActiveTrip(trip) {
  if (!trip) return false
  if (trip.id && TARGET_IDS.has(trip.id)) return true
  if (trip.slug && TARGET_SLUGS.has(trip.slug)) return true
  return false
}

/**
 * Resolves the real-time lifecycle status of a trip:
 * - 'active': If it's one of the 6 target active trips OR a newly created admin trip with date, destination, & price
 * - 'archived' (Deactivated): If manually deactivated / archived / cancelled
 * - 'past': If end date has passed (today > end_date)
 * - 'draft': If raw status is draft
 * - 'upcoming' (shown as "Catalogue"): trips without fixed dates and other imported catalogue trips
 */
export function getEffectiveTripStatus(trip, tripTours = []) {
  if (!trip) return 'draft'

  // 1. Explicitly check if it is one of the 6 specified active trips
  if (isTargetActiveTrip(trip)) {
    return 'active'
  }

  const rawStatus = (trip.status || '').toLowerCase()

  if (rawStatus === 'archived' || rawStatus === 'deactivated' || rawStatus === 'cancelled') {
    return 'archived'
  }

  // Catalogue trips have no dates by definition: draft until published, then Catalogue.
  if (isCatalogueTrip(trip)) {
    return rawStatus === 'draft' ? 'draft' : 'upcoming'
  }

  const { startDate, endDate } = resolveTripDates(trip, tripTours)

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const startDateStr = startDate ? startDate.slice(0, 10) : null
  const endDateStr = endDate ? endDate.slice(0, 10) : startDateStr

  // Naturally completed: today > endDate
  if (endDateStr && todayStr > endDateStr) {
    return 'past'
  }

  // 2. Check if it's a newly created trip by admin (not an imported WP trip) with date, destination, & price
  const meta = typeof trip.trip_metadata === 'string'
    ? (() => { try { return JSON.parse(trip.trip_metadata) } catch { return {} } })()
    : (trip.trip_metadata || {})

  const isImportedWpTrip = !!meta.wp_id

  const hasDestination = !!(trip.destination && String(trip.destination).trim() !== '' && String(trip.destination).trim().toLowerCase() !== 'untitled')
  const hasDate = !!(startDate || meta.departure_text || meta.departure_time_text || meta.departure_date || (Array.isArray(meta.months) && meta.months.length > 0))
  const hasPrice = !!(
    (Array.isArray(trip.packages) && trip.packages.some(p => p && (Number(p.price) > 0 || p.price != null))) ||
    meta.price
  )

  if (!isImportedWpTrip && hasDestination && hasDate && hasPrice) {
    return 'active'
  }

  if (rawStatus === 'draft') {
    return 'draft'
  }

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
  if (String(trip.status || '').toLowerCase() === 'past') return true
  return areAllTripDatesPast(trip, tours)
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

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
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
  if (!startDate) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const departure = new Date(startDate)
  departure.setHours(0, 0, 0, 0)
  const diff = Math.ceil((departure - today) / (1000 * 60 * 60 * 24))
  return diff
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
  return new Date(2025, month, 1).toLocaleString('en-US', { month: 'long' })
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

export function getTripOrigin() {
  return (typeof window !== 'undefined' && window.location.hostname === 'localhost')
    ? 'http://localhost:8080'
    : 'https://artchitectourstravel.com'
}

export function getPublishedTripUrl(tripOrData) {
  const slug = tripOrData?.slug ? slugify(tripOrData.slug) : slugify(tripOrData?.title || '')
  return `${getTripOrigin()}/trips/${slug}`
}

