export const STATUS_CONFIG = {
  upcoming:    { label: 'Upcoming',    color: '#000', bg: '#EEF2FF', dot: '#000' },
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

/**
 * Extracts and normalizes start and end dates from trip database fields,
 * associated scheduled tours, and trip_metadata fields.
 */
export function resolveTripDates(trip, tripTours = []) {
  if (!trip) return { startDate: null, endDate: null }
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
        let d = new Date(cleanDep)
        if (isNaN(d.getTime())) {
          d = new Date(cleanDep + ' ' + currentYear)
        }
        if (!isNaN(d.getTime())) {
          startDate = d.toISOString()
        }

        if (cleanRet) {
          let r = new Date(cleanRet)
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

/**
 * Resolves the real-time lifecycle status of a trip:
 * - 'draft': If status is draft
 * - 'archived' (Deactivated): If manually deactivated / archived / cancelled
 * - 'past': If end date has passed (today > end_date)
 * - 'active': If current date is between start date and end date (start_date <= today <= end_date) or scheduled in current month
 * - 'upcoming': If start date is in the future (today < start_date) or dates are not set yet
 */
export function getEffectiveTripStatus(trip, tripTours = []) {
  if (!trip) return 'draft'
  const rawStatus = (trip.status || '').toLowerCase()

  if (rawStatus === 'draft') return 'draft'
  if (rawStatus === 'archived' || rawStatus === 'deactivated' || rawStatus === 'cancelled') {
    return 'archived'
  }

  const { startDate, endDate } = resolveTripDates(trip, tripTours)

  if (!startDate) {
    return 'upcoming'
  }

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const startDateStr = startDate.slice(0, 10)
  const endDateStr = endDate ? endDate.slice(0, 10) : startDateStr

  const startD = new Date(startDate)

  // Naturally completed: today > endDate
  if (endDateStr && todayStr > endDateStr) {
    return 'past'
  }

  // Active if:
  // 1. Current date is between start and end date (start_date <= today <= end_date)
  // 2. OR the departure is in the current month (start date year === currentYear && start date month === currentMonth)
  const isThisMonth = (startD.getFullYear() === currentYear && startD.getMonth() === currentMonth)
  const isOngoing = (todayStr >= startDateStr && todayStr <= endDateStr)

  if (isOngoing || isThisMonth) {
    return 'active'
  }

  // If in future/next months:
  if (todayStr < startDateStr) {
    return 'upcoming'
  }

  return 'upcoming'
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
