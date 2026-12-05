// Every URL of the Trips website (client feedback 05/12, contracts C3/C4):
// used by Content → "Website Pages & URLs" (the URL list), the Menu Management
// URL suggestions and the SEO editor. One place, so they never disagree.
import { cmsPagesApi, tripsApi, motApi } from "./api"
import { getTripOrigin } from "../features/my-trips/utils/tripUtils"

export const getTripsSiteOrigin = () => getTripOrigin()

// Built-in routes of the trips site (artchitectours-grid-journey src/routes).
// `contentTab` = the Content tab that edits the page's texts (if any).
export const TRIPS_CORE_ROUTES = [
  { path: "/", label: "Home", contentTab: "home-page" },
  { path: "/trips", label: "Trips (map & filters)", contentTab: "trips-page" },
  { path: "/trips/next-departures", label: "Next departures" },
  { path: "/destinations", label: "Destinations" },
  { path: "/make-your-own-trip", label: "Make Your Own Trip" },
  { path: "/club", label: "Architecture Trips CLUB", contentTab: "club-page" },
  { path: "/services", label: "Travel services", contentTab: "services-page" },
  { path: "/about", label: "About us", contentTab: "about-page" },
  { path: "/contact", label: "Contact", contentTab: "contact-page" },
  { path: "/legal-note", label: "Legal note" },
]

// Trips CMS pages that are not custom pages (/pages/{slug}): page content of
// the core routes, shared blocks and data-only pages (SEO, redirects…).
export const NON_CUSTOM_CMS_PAGES = new Set([
  "home", "trips", "club", "services", "about", "contact",
  "global-header", "global-footer", "calendar", "discounts",
  "tailor-made", "workshops", "talks", "csr", "events", "tour-packages",
  "seo", "url-redirects", "legal-note", "newsletter", "destinations",
])

export const URL_TYPES = [
  { code: "core", label: "Core page" },
  { code: "page", label: "Custom page" },
  { code: "trip", label: "Trip" },
  { code: "mot", label: "Make Your Own trip" },
  { code: "redirect", label: "Redirect" },
]

/** "/trips/" → "/trips", "trips?x=1#y" → "/trips" (the SEO / redirect key form). */
export function normalizeSitePath(raw) {
  let p = String(raw || "").trim()
  if (!p) return "/"
  p = p.replace(/^https?:\/\/[^/]+/i, "")
  p = p.split("#")[0].split("?")[0]
  if (!p.startsWith("/")) p = `/${p}`
  p = p.replace(/\/{2,}/g, "/")
  if (p.length > 1) p = p.replace(/\/+$/, "")
  return p || "/"
}

/**
 * Menu / link URL check (C3): must start with "/", "#" or "http(s)://", no spaces.
 * Returns an error message, or "" when valid. Empty is invalid unless `allowEmpty`.
 */
export function validateSiteUrl(url, { allowEmpty = false } = {}) {
  const v = String(url ?? "").trim()
  if (!v) return allowEmpty ? "" : "Enter a URL (e.g. /trips)"
  if (/\s/.test(v)) return "No spaces allowed — use - between words"
  if (v.startsWith("/") || v.startsWith("#")) return ""
  if (/^https?:\/\/[^/\s]+/i.test(v)) return ""
  return "Must start with /, # or http(s)://"
}

const isPublishedTrip = (status) => !/^(draft|archived|cancelled|deactivated)$/i.test(String(status || ""))

/** Trip status for display ("UPCOMING" → "Upcoming"). */
export const tripStatusLabel = (status) => {
  const v = String(status || "").toLowerCase()
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : "—"
}

/**
 * Loads every trips-site URL. Each source is optional: a failing source is
 * reported in `errors` and the others are still listed.
 * Row: { key, type, path, label, status?, published, editable?, id?, slug?, target? , contentTab? }
 */
export async function loadTripsSiteUrls() {
  const [pagesRes, tripsRes, motRes, redirectsRes] = await Promise.allSettled([
    cmsPagesApi.listPages(),
    tripsApi.list(0, 2000),
    motApi.list(),
    cmsPagesApi.getPage("url-redirects", "ENG"),
  ])
  const rows = []
  const errors = []

  for (const r of TRIPS_CORE_ROUTES) {
    rows.push({ key: `core:${r.path}`, type: "core", path: r.path, label: r.label, published: true, contentTab: r.contentTab })
  }

  if (pagesRes.status === "fulfilled") {
    for (const pg of pagesRes.value || []) {
      if (!pg?.slug || NON_CUSTOM_CMS_PAGES.has(pg.slug)) continue
      rows.push({
        key: `page:${pg.slug}`, type: "page", path: `/pages/${pg.slug}`, label: pg.title || pg.slug,
        status: pg.is_published === false ? "Draft" : "Published", published: pg.is_published !== false,
        editable: true, slug: pg.slug, page: pg,
      })
    }
  } else errors.push(`Custom pages: ${pagesRes.reason?.message || "could not be loaded"}`)

  if (tripsRes.status === "fulfilled") {
    const list = Array.isArray(tripsRes.value) ? tripsRes.value : (tripsRes.value?.items || [])
    for (const t of list) {
      if (!t?.slug) continue
      rows.push({
        key: `trip:${t.id}`, type: "trip", path: `/trips/${t.slug}`, label: t.title || t.slug,
        status: tripStatusLabel(t.status) + (t.trip_type === "catalogue" ? " · catalogue" : ""),
        published: isPublishedTrip(t.status), editable: true, id: t.id, slug: t.slug,
      })
    }
  } else errors.push(`Trips: ${tripsRes.reason?.message || "could not be loaded"}`)

  if (motRes.status === "fulfilled") {
    for (const m of motRes.value || []) {
      if (!m?.slug) continue
      rows.push({
        key: `mot:${m.id}`, type: "mot", path: `/make-your-own-trip/${m.slug}`, label: m.title || m.slug,
        status: tripStatusLabel(m.status), published: /^(published|active)$/i.test(String(m.status || "")), id: m.id, slug: m.slug,
      })
    }
  } else if (motRes.reason?.status !== 404) errors.push(`Make Your Own trips: ${motRes.reason?.message || "could not be loaded"}`)

  if (redirectsRes.status === "fulfilled") {
    const sec = (redirectsRes.value?.sections || []).find(s => s.section_key === "redirects")
    for (const it of sec?.items || []) {
      const from = String(it.title || "").trim()
      const to = String(it.link_url || "").trim()
      if (!from || !to) continue
      rows.push({ key: `redirect:${it.id}`, type: "redirect", path: from, label: `→ ${to}`, target: to, published: true, id: it.id })
    }
  } else if (redirectsRes.reason?.status !== 404) errors.push(`Redirects: ${redirectsRes.reason?.message || "could not be loaded"}`)

  return { rows, errors }
}

/** Distinct URL suggestions for link inputs (menu editor datalist). */
export function urlSuggestions(rows) {
  const seen = new Set()
  const out = []
  for (const r of rows || []) {
    if (r.type === "redirect") continue
    if (seen.has(r.path)) continue
    seen.add(r.path)
    out.push({ path: r.path, label: r.label, type: r.type })
  }
  return out
}
