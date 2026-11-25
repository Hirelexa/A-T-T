// Shared helpers for the itinerary builder, the traveller page (/i/:id) and the
// PDF brochure, so the three always read the same item fields the same way.
//
// Data contract (item / section fields written by the builder):
//   transport item   transportMode: one of TRANSPORT_MODES[].value, icon follows the mode
//   attachment item  attachmentUrl, attachmentName, attachmentSize ("1.2 MB"), attachmentBytes (number)
//   link item        linkUrl (absolute http(s) URL), linkTitle (button label)
//   map section      title, subtitle, headline, mapZoom, locations: [{ id, text, lat, lng, displayName, country }]
//   activity/meal    date ("YYYY-MM-DD"), time ("HH:mm"), hideDate, duration

import { formatDate } from "../../utils/dates"

// ── Transport modes (client 2.16) ───────────────────────────────────────────
export const TRANSPORT_MODES = [
  { value: "flight",  label: "Flight",                   icon: "airplane", emoji: "✈️" },
  { value: "train",   label: "Train",                    icon: "train",    emoji: "🚆" },
  { value: "car",     label: "Car / private driver",     icon: "car",      emoji: "🚗" },
  { value: "coach",   label: "Coach / bus",              icon: "bus",      emoji: "🚌" },
  { value: "ferry",   label: "Ferry / boat",             icon: "boat",     emoji: "⛴️" },
  { value: "walking", label: "Walking",                  icon: "walking",  emoji: "🚶" },
  { value: "metro",   label: "Metro / public transport", icon: "metro",    emoji: "🚇" },
  { value: "taxi",    label: "Taxi / transfer",          icon: "taxi",     emoji: "🚕" },
  { value: "own",     label: "Own arrangement",          icon: "own",      emoji: "🧳" },
  { value: "other",   label: "Other",                    icon: "other",    emoji: "➡️" },
]

const MODE_BY_VALUE = Object.fromEntries(TRANSPORT_MODES.map(m => [m.value, m]))

// Transport items saved before the selector existed only had an icon.
const MODE_FROM_LEGACY_ICON = {
  car: "car", bus: "coach", train: "train", boat: "ferry", ship: "ferry",
  taxi: "taxi", airplane: "flight", takeoff: "flight", landing: "flight",
  walking: "walking", metro: "metro", own: "own", other: "other",
}

/** The transport mode object of an item ({ value, label, icon, emoji }) or null. */
export function getTransportMode(item) {
  if (!item) return null
  if (item.transportMode && MODE_BY_VALUE[item.transportMode]) return MODE_BY_VALUE[item.transportMode]
  const legacy = MODE_FROM_LEGACY_ICON[item.icon]
  return legacy ? MODE_BY_VALUE[legacy] : null
}

// ── URLs (client 2.9) ───────────────────────────────────────────────────────
/**
 * Absolute, safe URL for a link the traveller opens in a new tab, or "" when
 * the value is empty or not a real web address. Relative paths (admin routes
 * such as "/itineraries"), "#", javascript:/data: URLs and single words are
 * rejected, so the traveller page never renders a button that reopens itself.
 * "louvre.fr" → "https://louvre.fr". mailto:/tel: are kept.
 */
export function normalizeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return ""
  let s = rawUrl.trim()
  if (!s || s === "#") return ""
  if (/^(mailto:|tel:)\S+$/i.test(s)) return s
  if (s.startsWith("//")) s = `https:${s}`
  if (!/^https?:\/\//i.test(s)) {
    if (/^[/.#?]/.test(s)) return ""
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^:/]+:\d+/.test(s)) return ""
    s = `https://${s}`
  }
  try {
    const u = new URL(s)
    if (u.protocol !== "http:" && u.protocol !== "https:") return ""
    const host = u.hostname || ""
    if (!host || (!host.includes(".") && host !== "localhost")) return ""
    if (/\s/.test(s)) return ""
    return s
  } catch {
    return ""
  }
}

// ── Inline formatting in descriptions ───────────────────────────────────────
// **bold**, *italic*, ~~strike~~, <u>underline</u>, [label](url) and bare
// http(s) URLs. Links are normalised; a link without a valid URL is plain text.
const TOKEN_RE = /(\*\*[^*\n]+?\*\*|~~[^~\n]+?~~|<u>[\s\S]+?<\/u>|\[[^\]\n]+?\]\([^)\s]*\)|\*[^*\s][^*\n]*?\*|https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g

/** Split formatted text into tokens: { type: text|bold|italic|strike|underline|link, text, url? } */
export function tokenizeFormattedText(content) {
  const out = []
  if (content === null || content === undefined) return out
  const str = String(content)
  let last = 0
  let m
  TOKEN_RE.lastIndex = 0
  while ((m = TOKEN_RE.exec(str)) !== null) {
    if (m.index > last) out.push({ type: "text", text: str.slice(last, m.index) })
    const t = m[0]
    if (t.startsWith("**")) out.push({ type: "bold", text: t.slice(2, -2) })
    else if (t.startsWith("~~")) out.push({ type: "strike", text: t.slice(2, -2) })
    else if (t.startsWith("<u>")) out.push({ type: "underline", text: t.slice(3, -4) })
    else if (t.startsWith("[")) {
      const lm = t.match(/^\[([^\]]+)\]\(([^)]*)\)$/)
      const url = lm ? normalizeExternalUrl(lm[2]) : ""
      if (lm && url) out.push({ type: "link", text: lm[1], url })
      else out.push({ type: "text", text: lm ? lm[1] : t })
    } else if (t.startsWith("*")) out.push({ type: "italic", text: t.slice(1, -1) })
    else {
      const url = normalizeExternalUrl(t)
      out.push(url ? { type: "link", text: t, url } : { type: "text", text: t })
    }
    last = TOKEN_RE.lastIndex
  }
  if (last < str.length) out.push({ type: "text", text: str.slice(last) })
  return out
}

/** Rewrite every [label](url) so its URL is absolute; drops the link (keeps the label) when the URL is not valid. */
export function normalizeInlineLinks(text) {
  if (!text || typeof text !== "string") return text
  return text.replace(/\[([^\]\n]+?)\]\(([^)\s]*)\)/g, (_, label, url) => {
    const safe = normalizeExternalUrl(url)
    return safe ? `[${label}](${safe})` : label
  })
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")

/** Same formatting as HTML (for the PDF brochure). */
export function formattedTextToHtml(content, { linkColor = "#2563EB" } = {}) {
  return tokenizeFormattedText(content).map(tok => {
    switch (tok.type) {
      case "bold": return `<strong>${esc(tok.text)}</strong>`
      case "italic": return `<em>${esc(tok.text)}</em>`
      case "strike": return `<del>${esc(tok.text)}</del>`
      case "underline": return `<u>${esc(tok.text)}</u>`
      case "link": return `<a href="${esc(tok.url)}" target="_blank" rel="noopener noreferrer" style="color:${linkColor};text-decoration:underline;">${esc(tok.text)}</a>`
      default: return esc(tok.text)
    }
  }).join("")
}

// ── Dates / times of items (client 2.4, 2.5) ────────────────────────────────
/** "25/12/2026 • 10:00", "25/12/2026", "10:00" or "". */
export function formatItemDateTime(date, time) {
  const d = formatDate(date)
  const t = (time || "").trim()
  if (d && t) return `${d} • ${t}`
  return d || t
}

// ── Attachments (client 2.8) ────────────────────────────────────────────────
export function formatFileSize(bytes) {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return ""
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(n / 1024))} KB`
}

/** Display size of an attachment item, whatever field older versions wrote. */
export function getAttachmentSizeLabel(item) {
  if (!item) return ""
  if (item.attachmentSize && typeof item.attachmentSize === "string") return item.attachmentSize
  return formatFileSize(item.attachmentBytes || item.attachmentSize || item.fileSize)
}

/** Absolute URL of an uploaded file ("/uploads/x.pdf" → API origin), "" for data: URLs. */
export function resolveUploadUrl(rawUrl, apiBase = import.meta.env?.VITE_API_BASE_URL) {
  if (!rawUrl || typeof rawUrl !== "string") return ""
  const url = rawUrl.trim()
  if (url.startsWith("data:")) return ""
  if (url.startsWith("/uploads/") || url.startsWith("uploads/")) {
    let origin = ""
    try { origin = apiBase ? new URL(apiBase).origin : "" } catch { origin = "" }
    return `${origin}${url.startsWith("/") ? "" : "/"}${url}`
  }
  return url
}

// ── Day sections (client 2.2) ───────────────────────────────────────────────
// A "day section" is a content section whose title starts with "DAY <n>" (also
// "Día"/"Dia"/"Jour"), or a section created as a day by the template
// (id "sec-day…"). Day sections move only among themselves, and their "DAY n"
// prefix is renumbered after every move / duplicate / delete.
const DAY_PREFIX_RE = /^(\s*)(day|día|dia|jour|tag|giorno)(\s*)(\d+)/i

export function isDaySection(sec) {
  if (!sec || sec.type !== "content") return false
  if (typeof sec.title === "string" && DAY_PREFIX_RE.test(sec.title)) return true
  return typeof sec.id === "string" && sec.id.startsWith("sec-day")
}

/** Renumber the "DAY n" prefix of day sections in display order; the rest of each title is kept. */
export function renumberDaySections(sections) {
  let n = 0
  let changed = false
  const next = sections.map(sec => {
    if (!isDaySection(sec)) return sec
    n += 1
    const title = typeof sec.title === "string" ? sec.title : ""
    if (!DAY_PREFIX_RE.test(title)) return sec
    const renamed = title.replace(DAY_PREFIX_RE, (_, lead, word, gap) => `${lead}${word}${gap}${n}`)
    if (renamed === title) return sec
    changed = true
    return { ...sec, title: renamed }
  })
  return changed ? next : sections
}
