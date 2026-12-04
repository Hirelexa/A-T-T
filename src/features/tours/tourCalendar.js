// Booking calendar of a city tour (client feedback 04/12/2026: "allow us to
// open or close specific dates for bookings … as a calendar where we can select
// which dates are available or unavailable for each tour").
//
// Stored in the tour's trip_metadata next to the existing schedule fields:
//   operating_days  ["mon", …]        weekly days the tour runs (empty = every day)
//   departures      [{ date, … }]     specific dates; when present only these are offered
//   open_dates      ["YYYY-MM-DD"]    opened by hand although the rules above don't offer them
//   closed_dates    ["YYYY-MM-DD"]    closed by hand — never bookable online
//
// Same rules as the Tours site booking modal (src/lib/tours/availability.ts)
// and the backend (we_travel_service/app/tour_availability.py), which refuses
// bookings on a closed date.

export const LEAD_DAYS = 20
export const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] // Date#getDay() order

const pad = (n) => String(n).padStart(2, "0")

/** YYYY-MM-DD of a local calendar day. */
export function isoOf(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Local Date (midnight) of a YYYY-MM-DD string. */
export function dateOf(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** YYYY-MM-DD from "YYYY-MM-DD…" or the legacy "MM/DD/YYYY" of old departures. */
export function toIsoDay(value) {
  const text = String(value ?? "").trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text)
  if (iso) return `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
  if (us) return `${us[3]}-${pad(us[1])}-${pad(us[2])}`
  return null
}

export function isoList(values) {
  if (!Array.isArray(values)) return []
  const out = new Set()
  for (const v of values) {
    const day = toIsoDay(v && typeof v === "object" ? v.date : v)
    if (day) out.add(day)
  }
  return [...out].sort()
}

export function today() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

/** Offered by the weekly days / departure list alone (no hand-made changes). */
export function offeredByRules(rules, iso) {
  const departures = isoList(rules.departures)
  if (departures.length > 0 && !departures.includes(iso)) return false
  const weekly = (rules.operatingDays || []).map((d) => String(d).toLowerCase().slice(0, 3))
  return weekly.length === 0 || weekly.includes(WEEKDAY_KEYS[dateOf(iso).getDay()])
}

/**
 * "past" | "notice" (inside the advance-notice window) | "closed" | "open"
 * (opened by hand) | "available" | "off" (not offered by the weekly days /
 * departure list).
 */
export function dayStatus(rules, iso, now = today(), leadDays = LEAD_DAYS) {
  const day = dateOf(iso)
  if (day < now) return "past"
  if (day < addDays(now, leadDays)) return "notice"
  if ((rules.closedDates || []).includes(iso)) return "closed"
  if ((rules.openDates || []).includes(iso)) return "open"
  return offeredByRules(rules, iso) ? "available" : "off"
}

/** What a click on the day does: "reopen" | "unopen" | "close" | "open". */
export function actionFor(rules, iso) {
  if ((rules.closedDates || []).includes(iso)) return "reopen"
  if ((rules.openDates || []).includes(iso)) return "unopen"
  return offeredByRules(rules, iso) ? "close" : "open"
}

const without = (list, iso) => (list || []).filter((d) => d !== iso)
const withDay = (list, iso) => [...new Set([...(list || []), iso])].sort()

/** Rules after applying `action` to `iso` (unchanged when it doesn't apply to that day). */
export function applyAction(rules, iso, action) {
  if (actionFor(rules, iso) !== action) return rules
  switch (action) {
    case "reopen":
      return { ...rules, closedDates: without(rules.closedDates, iso) }
    case "unopen":
      return { ...rules, openDates: without(rules.openDates, iso) }
    case "close":
      return { ...rules, closedDates: withDay(rules.closedDates, iso), openDates: without(rules.openDates, iso) }
    case "open":
      return { ...rules, openDates: withDay(rules.openDates, iso), closedDates: without(rules.closedDates, iso) }
    default:
      return rules
  }
}

/** Every YYYY-MM-DD from `a` to `b` (either order), inclusive. */
export function daysBetween(a, b) {
  let [from, to] = a <= b ? [a, b] : [b, a]
  const out = []
  for (let d = dateOf(from); isoOf(d) <= to; d = addDays(d, 1)) out.push(isoOf(d))
  return out
}

/** Hand-made changes are only kept for today onwards when saving. */
export function pruneForSave(list, now = today()) {
  const first = isoOf(now)
  return isoList(list).filter((d) => d >= first)
}
