// Dates in the Admin Portal are shown as DD/MM/YYYY (client request: French
// format). Stored values stay ISO ("YYYY-MM-DD" for date-only values).
//
// Date-only values are never parsed with `new Date("YYYY-MM-DD")` (that is UTC
// midnight and shows the previous day west of Greenwich). Backend timestamps
// at exactly UTC midnight ("2027-04-01T00:00:00Z") are trip/departure dates
// stored as dates, so their date part is used as-is; any other timestamp is a
// real moment and is shown in the viewer's local time.

const pad = (n) => String(n).padStart(2, "0")

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/
const MIDNIGHT_UTC = /^(\d{4})-(\d{2})-(\d{2})T00:00(:00(\.0+)?)?(Z|[+-]00:?00)?$/

/** ISO "YYYY-MM-DD" for a date-ish value (string, Date or timestamp), or "". */
export function isoDateOnly(value) {
  if (value === null || value === undefined || value === "") return ""
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ""
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }
  const s = String(value).trim()
  const m = s.match(DATE_ONLY) || s.match(MIDNIGHT_UTC)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return ""
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "DD/MM/YYYY" (or `fallback` when the value is empty/invalid). */
export function formatDate(value, fallback = "") {
  const iso = isoDateOnly(value)
  if (!iso) return fallback
  const [y, m, d] = iso.split("-")
  return `${d}/${m}/${y}`
}

/** "DD/MM/YYYY HH:mm" in local time (for real timestamps such as created_at). */
export function formatDateTime(value, fallback = "") {
  if (value === null || value === undefined || value === "") return fallback
  const s = String(value)
  if (DATE_ONLY.test(s)) return formatDate(s, fallback)
  const d = value instanceof Date ? value : new Date(s)
  if (Number.isNaN(d.getTime())) return fallback
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "DD/MM/YYYY – DD/MM/YYYY", or a single date when both are the same / one is missing. */
export function formatDateRange(start, end, fallback = "") {
  const a = formatDate(start)
  const b = formatDate(end)
  if (a && b && a !== b) return `${a} – ${b}`
  return a || b || fallback
}

/**
 * Parse what a person typed as a day-first date: "25/12/2026", "25-12-2026",
 * "25.12.2026", "25122026", "5/1/27". Returns "YYYY-MM-DD" or null.
 */
export function parseDMY(text) {
  if (!text) return null
  const s = String(text).trim()
  let d, m, y
  const sep = s.match(/^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{2}|\d{4})$/)
  const compact = s.match(/^(\d{2})(\d{2})(\d{4})$/)
  if (sep) [, d, m, y] = sep
  else if (compact) [, d, m, y] = compact
  else if (DATE_ONLY.test(s)) return s
  else return null
  d = Number(d)
  m = Number(m)
  y = Number(y)
  if (y < 100) y += 2000
  if (m < 1 || m > 12 || d < 1) return null
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  if (d > daysInMonth) return null
  return `${y}-${pad(m)}-${pad(d)}`
}

/** Today's local date as "YYYY-MM-DD" (never toISOString(), which is UTC). */
export function todayISO() {
  return isoDateOnly(new Date())
}

/** Add whole days to "YYYY-MM-DD" without timezone/DST drift. */
export function addDaysISO(iso, days) {
  const base = isoDateOnly(iso)
  if (!base) return ""
  const [y, m, d] = base.split("-").map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + Number(days || 0)))
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}

/** "YYYY-MM-DD" → "YYYY-MM-DDT00:00:00Z" for APIs that store dates as timestamps. */
export function isoDateToUtcMidnight(iso) {
  const base = isoDateOnly(iso)
  return base ? `${base}T00:00:00Z` : null
}
