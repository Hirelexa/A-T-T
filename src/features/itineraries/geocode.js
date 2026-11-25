// Geocoding for itinerary map points (client 2.12).
//
// Order of resolution for a route point:
//   1. coordinates stored on the point (lat/lng, set when the admin picks a
//      suggestion from the geocoder dropdown under the point input);
//   2. the built-in dictionary below, ONLY on an exact normalised match
//      ("London" → London UK, but "London, Canada" is not a match);
//   3. OpenStreetMap Nominatim (addressdetails, top 5) — the admin picks the
//      right result, which is then stored on the point.
// Nominatim usage policy: no request per keystroke (callers debounce ~600 ms),
// at most one request per second (queued here), and results are cached.

// Rich built-in dictionary for instantaneous offline resolution of worldwide cities & regions
export const KNOWN_LOCATIONS = {
  // Western Europe
  'amsterdam, netherlands': [52.3676, 4.9041],
  'amsterdam': [52.3676, 4.9041],
  'rotterdam': [51.9244, 4.4777],
  'the hague': [52.0705, 4.3007],
  'utrecht': [52.0907, 5.1214],
  'netherlands': [52.1326, 5.2913],
  'paris, france': [48.8566, 2.3522],
  'paris': [48.8566, 2.3522],
  'france': [46.2276, 2.2137],
  'francia': [46.2276, 2.2137],
  'london, uk': [51.5074, -0.1278],
  'london': [51.5074, -0.1278],
  'united kingdom': [55.3781, -3.4360],
  'berlin': [52.5200, 13.4050],
  'germany': [51.1657, 10.4515],
  'alemania': [51.1657, 10.4515],
  'munich': [48.1351, 11.5820],
  'frankfurt': [50.1109, 8.6821],
  'hamburg': [53.5511, 9.9937],
  'cologne': [50.9375, 6.9603],
  'brussels': [50.8503, 4.3517],
  'belgium': [50.5039, 4.4699],
  'belgica': [50.5039, 4.4699],
  'antwerp': [51.2194, 4.4025],
  'zurich': [47.3769, 8.5417],
  'geneva': [46.2044, 6.1432],
  'basel': [47.5596, 7.5886],
  'vals': [46.6173, 9.1812],
  'switzerland': [46.8182, 8.2275],
  'suiza': [46.8182, 8.2275],
  'vienna': [48.2082, 16.3738],
  'austria': [47.5162, 14.5501],

  // Southern Europe
  'barcelona, spain': [41.3879, 2.1699],
  'barcelona': [41.3879, 2.1699],
  'madrid, spain': [40.4168, -3.7038],
  'madrid': [40.4168, -3.7038],
  'spain': [40.4637, -3.7492],
  'espana': [40.4637, -3.7492],
  'seville': [37.3891, -5.9845],
  'valencia': [39.4699, -0.3763],
  'bilbao': [43.2630, -2.9350],
  'granada': [37.1773, -3.5986],
  'rome, italy': [41.9028, 12.4964],
  'rome': [41.9028, 12.4964],
  'roma': [41.9028, 12.4964],
  'milan, italy': [45.4642, 9.1900],
  'milan': [45.4642, 9.1900],
  'milano': [45.4642, 9.1900],
  'venice, italy': [45.4408, 12.3155],
  'venice': [45.4408, 12.3155],
  'venezia': [45.4408, 12.3155],
  'florence': [43.7696, 11.2558],
  'firenze': [43.7696, 11.2558],
  'naples': [40.8518, 14.2681],
  'italy': [41.8719, 12.5674],
  'italia': [41.8719, 12.5674],
  'lisbon, portugal': [38.7223, -9.1393],
  'lisbon': [38.7223, -9.1393],
  'lisboa': [38.7223, -9.1393],
  'porto': [41.1579, -8.6291],
  'portugal': [39.3999, -8.2245],
  'athens, greece': [37.9838, 23.7275],
  'athens': [37.9838, 23.7275],
  'atenas': [37.9838, 23.7275],
  'greece': [39.0742, 21.8243],
  'grecia': [39.0742, 21.8243],

  // Northern Europe
  'helsinki, finland': [60.1699, 24.9384],
  'helsinki': [60.1699, 24.9384],
  'finland': [61.9241, 25.7482],
  'finlandia': [61.9241, 25.7482],
  'stockholm': [59.3293, 18.0686],
  'sweden': [60.1282, 18.6435],
  'suecia': [60.1282, 18.6435],
  'oslo': [59.9139, 10.7522],
  'norway': [60.4720, 8.4689],
  'noruega': [60.4720, 8.4689],
  'copenhagen': [55.6761, 12.5683],
  'denmark': [56.2639, 9.5018],
  'dinamarca': [56.2639, 9.5018],
  'reykjavik': [64.1466, -21.9426],
  'iceland': [64.9631, -19.0208],
  'dublin': [53.3498, -6.2603],
  'ireland': [53.1424, -7.6921],

  // Americas
  '636 5th ave, new york': [40.7587, -73.9787],
  'new york, usa': [40.7128, -74.0060],
  'new york city': [40.7128, -74.0060],
  'new york': [40.7128, -74.0060],
  'nyc': [40.7128, -74.0060],
  'chicago': [41.8781, -87.6298],
  'san francisco': [37.7749, -122.4194],
  'los angeles': [34.0522, -118.2437],
  'miami': [25.7617, -80.1918],
  'boston': [42.3601, -71.0589],
  'washington': [38.9072, -77.0369],
  'washington dc': [38.9072, -77.0369],
  'united states': [37.0902, -95.7129],
  'usa': [37.0902, -95.7129],
  'toronto': [43.6532, -79.3832],
  'vancouver': [49.2827, -123.1207],
  'montreal': [45.5017, -73.5673],
  'canada': [56.1304, -106.3468],
  'mexico city': [19.4326, -99.1332],
  'mexico': [23.6345, -102.5528],
  'buenos aires, argentina': [-34.6037, -58.3816],
  'buenos aires': [-34.6037, -58.3816],
  'argentina': [-38.4161, -63.6167],
  'montevideo, uruguay': [-34.9011, -56.1645],
  'montevideo': [-34.9011, -56.1645],
  'uruguay': [-32.5228, -55.7658],
  'lima': [-12.0464, -77.0428],
  'cusco': [-13.5319, -71.9675],
  'machu picchu': [-13.1631, -72.5450],
  'peru': [-9.1900, -75.0152],
  'rio de janeiro': [-22.9068, -43.1729],
  'sao paulo': [-23.5505, -46.6333],
  'brasil': [-14.2350, -51.9253],
  'brazil': [-14.2350, -51.9253],
  'santiago': [-33.4489, -70.6693],
  'chile': [-35.6751, -71.5430],
  'bogota': [4.7110, -74.0721],
  'colombia': [4.5709, -74.2973],

  // Asia & Oceania
  'tokyo, japan': [35.6762, 139.6503],
  'tokyo': [35.6762, 139.6503],
  'kyoto': [35.0116, 135.7681],
  'osaka': [34.6937, 135.5023],
  'japan': [35.6762, 139.6503],
  'japon': [35.6762, 139.6503],
  'seoul': [37.5665, 126.9780],
  'south korea': [35.9078, 127.7669],
  'beijing': [39.9042, 116.4074],
  'shanghai': [31.2304, 121.4737],
  'hong kong': [22.3193, 114.1694],
  'china': [35.8617, 104.1954],
  'singapore': [1.3521, 103.8198],
  'bangkok': [13.7563, 100.5018],
  'thailand': [15.8700, 100.9925],
  'delhi': [28.6139, 77.2090],
  'new delhi': [28.6139, 77.2090],
  'mumbai': [19.0760, 72.8777],
  'india': [20.5937, 78.9629],
  'dubai': [25.2048, 55.2708],
  'abu dhabi': [24.4539, 54.3773],
  'uae': [23.4241, 53.8478],
  'sydney': [-33.8688, 151.2093],
  'melbourne': [-37.8136, 144.9631],
  'australia': [-25.2744, 133.7751],
  'auckland': [-36.8485, 174.7633],
  'new zealand': [-40.9006, 174.8860],

  // Africa & Middle East
  'cairo': [30.0444, 31.2357],
  'egypt': [26.8206, 30.8025],
  'cape town': [-33.9249, 18.4241],
  'south africa': [-30.5595, 22.9375],
  'marrakech': [31.6295, -7.9811],
  'morocco': [31.7917, -7.0926],
  'marruecos': [31.7917, -7.0926],
  'istanbul': [41.0082, 28.9784],
  'turkey': [38.9637, 35.2433]
}

/** Lower-case, accent-free, punctuation-free key ("São Paulo!" → "sao paulo"). */
export function normalizeLocationKey(str) {
  if (!str) return ""
  return String(str)
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s,]/g, "")
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s+/g, " ")
}

let knownIndex = null
const getKnownIndex = () => {
  if (!knownIndex) {
    knownIndex = new Map()
    for (const [k, v] of Object.entries(KNOWN_LOCATIONS)) knownIndex.set(normalizeLocationKey(k), v)
  }
  return knownIndex
}

/** [lat, lng] for an EXACT dictionary match only (no substring / prefix matching), else null. */
export function lookupKnownLocation(text) {
  const key = normalizeLocationKey(text)
  if (!key) return null
  return getKnownIndex().get(key) || null
}

const validPair = (a, b) => a !== null && a !== undefined && a !== "" && b !== null && b !== undefined && b !== "" &&
  Number.isFinite(Number(a)) && Number.isFinite(Number(b))

/** Coordinates of a map point without any network call: stored lat/lng first, then an exact dictionary match. */
export function resolveStoredCoords(loc) {
  if (!loc) return null
  if (typeof loc === "string") return lookupKnownLocation(loc)
  if (validPair(loc.lat, loc.lng)) return [Number(loc.lat), Number(loc.lng)]
  if (validPair(loc.lat, loc.lon)) return [Number(loc.lat), Number(loc.lon)]
  return lookupKnownLocation(loc.text)
}

/** True when a point has no usable text (blank / placeholder), so it is neither drawn nor numbered. */
export function isBlankLocation(loc) {
  if (!loc) return true
  const t = (typeof loc === "string" ? loc : loc.text || "").trim()
  return !t || t.toLowerCase() === "new location"
}

// ── Nominatim ───────────────────────────────────────────────────────────────
const searchCache = new Map() // normalised query → Promise<results[]>
let lastRequestAt = 0
let queue = Promise.resolve()

function politeFetch(url) {
  // Serialise requests and keep ≥ 1.1 s between them (Nominatim: max 1 req/s).
  const run = queue.then(async () => {
    const wait = Math.max(0, lastRequestAt + 1100 - Date.now())
    if (wait) await new Promise(r => setTimeout(r, wait))
    lastRequestAt = Date.now()
    return fetch(url, { headers: { "Accept-Language": "en" } })
  })
  queue = run.catch(() => {})
  return run
}

function toSuggestion(r) {
  const addr = r.address || {}
  const name = r.name || (r.display_name || "").split(",")[0].trim()
  return {
    lat: Number(r.lat),
    lng: Number(r.lon),
    displayName: r.display_name || name,
    name,
    country: addr.country || "",
    countryCode: (addr.country_code || "").toUpperCase(),
    type: r.type || r.class || "",
  }
}

/**
 * Up to `limit` geocoder suggestions for a query: [{ lat, lng, displayName, name, country, countryCode, type }].
 * Cached per normalised query; network errors give [].
 */
export function searchPlaces(query, { limit = 5 } = {}) {
  const q = String(query || "").trim()
  if (q.length < 2) return Promise.resolve([])
  const key = `${limit}|${normalizeLocationKey(q)}`
  if (searchCache.has(key)) return searchCache.get(key)
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=${limit}&q=${encodeURIComponent(q)}`
  const p = politeFetch(url)
    .then(resp => (resp.ok ? resp.json() : []))
    .then(data => (Array.isArray(data) ? data.map(toSuggestion).filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng)) : []))
    .catch(() => {
      searchCache.delete(key)
      return []
    })
  searchCache.set(key, p)
  return p
}

/** Best single match (first Nominatim result) for a final query, or null. */
export async function geocodeFirst(query) {
  const known = lookupKnownLocation(query)
  if (known) return { lat: known[0], lng: known[1], displayName: query, country: "" }
  const results = await searchPlaces(query, { limit: 5 })
  return results[0] || null
}

/**
 * Display numbers of route points: blank points get null and are skipped, so the
 * sidebar list, the map pins and the chips always show the same 1..n sequence.
 */
export function numberLocations(locations) {
  let n = 0
  return (locations || []).map(loc => (isBlankLocation(loc) ? null : ++n))
}
