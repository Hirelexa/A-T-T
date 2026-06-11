export const STATUS_CONFIG = {
  upcoming:    { label: 'Upcoming',    color: '#2346C8', bg: '#EEF2FF', dot: '#2346C8' },
  past:        { label: 'Completed',   color: '#16A34A', bg: '#DCFCE7', dot: '#16A34A' },
  draft:       { label: 'Draft',       color: '#D97706', bg: '#FEF3C7', dot: '#D97706' },
  deactivated: { label: 'Deactivated', color: '#E8554A', bg: '#FEE2E2', dot: '#E8554A' },
  archived:    { label: 'Archived',    color: '#6B7280', bg: '#F3F4F6', dot: '#6B7280' },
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
  architecture:  '#2346C8',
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

export function formatPrice(price, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0 }).format(price)
}

export function formatRevenue(revenue, currency = 'USD') {
  if (!revenue) return '$0'
  if (revenue >= 1000) return `$${(revenue / 1000).toFixed(1)}k`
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
  if (remaining <= 0) return '#E8554A'
  if (remaining <= 3) return '#D97706'
  return '#16A34A'
}

export function getDaysUntilDeparture(startDate) {
  const today = new Date('2025-06-10') // mock today
  const departure = new Date(startDate)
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
