// Static route map for the PDF brochure (client 2.10).
//
// The brochure is printed from a plain HTML window, so the interactive Leaflet
// map cannot be used. Instead the map is an OpenStreetMap tile mosaic (absolute
// positioned <img> tiles at a zoom that fits all points) with an SVG overlay of
// numbered pins and the dashed route line, plus a numbered list of stops.

import { resolveStoredCoords, isBlankLocation, geocodeFirst } from "./geocode"

const TILE = 256
const TILE_URL = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** Web Mercator world pixel coordinates of a lat/lng at zoom z. */
function project(lat, lng, z) {
  const scale = TILE * Math.pow(2, z)
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat))
  const rad = (clampedLat * Math.PI) / 180
  const x = ((lng + 180) / 360) * scale
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * scale
  return { x, y }
}

/**
 * Route points of a map section, numbered 1..n over the non-blank points:
 * [{ number, text, displayName, country, lat, lng }] (lat/lng null when unknown).
 * Without `geocode`, only stored coordinates and exact dictionary matches are used.
 */
export function collectMapPoints(locations, resolved = {}) {
  let n = 0
  const out = []
  ;(locations || []).forEach((loc, idx) => {
    if (isBlankLocation(loc)) return
    n += 1
    const text = typeof loc === "string" ? loc : (loc.text || "")
    const key = (typeof loc === "object" && loc.id) || `idx-${idx}`
    const coords = resolveStoredCoords(loc) || resolved[key] || null
    out.push({
      key,
      number: n,
      text,
      displayName: typeof loc === "object" ? (loc.displayName || "") : "",
      country: typeof loc === "object" ? (loc.country || "") : "",
      lat: coords ? coords[0] : null,
      lng: coords ? coords[1] : null,
    })
  })
  return out
}

/** Geocode the points of every map section that have no stored / dictionary coordinates. */
export async function resolveMapSectionsPoints(sections, { timeoutMs = 8000 } = {}) {
  const bySection = {}
  const mapSections = (sections || []).filter(s => s && s.type === "map")
  const work = mapSections.map(async (sec) => {
    const resolved = {}
    const pending = collectMapPoints(sec.locations).filter(p => p.lat === null)
    for (const p of pending) {
      try {
        const hit = await geocodeFirst(p.text)
        if (hit && Number.isFinite(hit.lat) && Number.isFinite(hit.lng)) resolved[p.key] = [hit.lat, hit.lng]
      } catch {
        // keep the point in the list without a pin
      }
    }
    bySection[sec.id] = collectMapPoints(sec.locations, resolved)
  })
  await Promise.race([
    Promise.all(work),
    new Promise(resolve => setTimeout(resolve, timeoutMs)),
  ])
  // Sections whose geocoding did not finish in time still get their known points.
  mapSections.forEach(sec => {
    if (!bySection[sec.id]) bySection[sec.id] = collectMapPoints(sec.locations)
  })
  return bySection
}

/**
 * HTML of a static map (tiles + SVG pins/route) for points with coordinates.
 * Returns "" when no point has coordinates.
 */
export function buildStaticMapHtml(points, { width = 680, height = 340, maxZoom = 13, padding = 44 } = {}) {
  const pts = (points || []).filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng))
  if (pts.length === 0) return ""

  const zoomCap = Math.max(2, Math.min(16, Number(maxZoom) || 13))
  let z = zoomCap
  if (pts.length > 1) {
    for (z = zoomCap; z > 1; z -= 1) {
      const proj = pts.map(p => project(p.lat, p.lng, z))
      const w = Math.max(...proj.map(p => p.x)) - Math.min(...proj.map(p => p.x))
      const h = Math.max(...proj.map(p => p.y)) - Math.min(...proj.map(p => p.y))
      if (w <= width - 2 * padding && h <= height - 2 * padding) break
    }
  }

  const proj = pts.map(p => ({ ...p, ...project(p.lat, p.lng, z) }))
  const minX = Math.min(...proj.map(p => p.x))
  const maxX = Math.max(...proj.map(p => p.x))
  const minY = Math.min(...proj.map(p => p.y))
  const maxY = Math.max(...proj.map(p => p.y))
  const left = (minX + maxX) / 2 - width / 2
  const top = (minY + maxY) / 2 - height / 2
  const n = Math.pow(2, z)

  const tiles = []
  for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + height) / TILE); ty += 1) {
    if (ty < 0 || ty >= n) continue
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + width) / TILE); tx += 1) {
      const wrappedX = ((tx % n) + n) % n
      tiles.push(`<img class="pdf-map-tile" src="${TILE_URL(z, wrappedX, ty)}" alt="" style="position:absolute;left:${Math.round(tx * TILE - left)}px;top:${Math.round(ty * TILE - top)}px;width:${TILE}px;height:${TILE}px;display:block;border:0;max-width:none;" />`)
    }
  }

  const screen = proj.map(p => ({ ...p, sx: p.x - left, sy: p.y - top }))
  const route = screen.length > 1
    ? `<polyline points="${screen.map(p => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(" ")}" fill="none" stroke="#2563EB" stroke-width="3" stroke-dasharray="8 7" stroke-linecap="round" stroke-linejoin="round" opacity="0.9" />`
    : ""
  const pins = screen.map(p => `
      <g transform="translate(${p.sx.toFixed(1)},${p.sy.toFixed(1)})">
        <path d="M0 0 L-6 -10 L6 -10 Z" fill="#2563EB" />
        <circle cx="0" cy="-22" r="13" fill="#2563EB" stroke="#FFFFFF" stroke-width="2.5" />
        <text x="0" y="-18" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF" font-family="Arial, sans-serif">${p.number}</text>
      </g>`).join("")

  return `
    <div class="pdf-static-map" style="position:relative;width:${width}px;max-width:100%;height:${height}px;overflow:hidden;border-radius:12px;border:1px solid #CBD5E1;background:#E5E7EB;">
      ${tiles.join("")}
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="position:absolute;left:0;top:0;overflow:visible;">
        ${route}
        ${pins}
      </svg>
      <div style="position:absolute;right:6px;bottom:4px;font-size:9px;color:#334155;background:rgba(255,255,255,0.85);padding:1px 5px;border-radius:3px;">© OpenStreetMap contributors</div>
    </div>`
}

/** Numbered list of stops (with the geocoded place name when it differs). */
export function buildStopsListHtml(points) {
  if (!points || points.length === 0) return ""
  return `
    <ol style="margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;">
      ${points.map(p => {
        const detail = [p.displayName && p.displayName !== p.text ? p.displayName : "", !p.displayName && p.country ? p.country : ""].filter(Boolean).join(" · ")
        return `
        <li style="display:flex;align-items:flex-start;gap:8px;font-size:12px;color:#1F2937;line-height:1.35;">
          <span style="flex-shrink:0;width:20px;height:20px;border-radius:50%;background:#2563EB;color:#fff;font-size:11px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;">${p.number}</span>
          <span><strong>${esc(p.text)}</strong>${detail ? `<br/><span style="font-size:10.5px;color:#64748B;">${esc(detail)}</span>` : ""}${p.lat === null ? `<br/><span style="font-size:10.5px;color:#94A3B8;">(location not found on the map)</span>` : ""}</span>
        </li>`
      }).join("")}
    </ol>`
}
