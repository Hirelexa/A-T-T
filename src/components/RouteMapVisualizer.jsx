import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Navigation, Compass, Layers, Globe } from 'lucide-react'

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

// In-memory cache for dynamic geocoding responses
const geoCache = new Map()

// Helper: Normalize lookup string
function normalizeKey(str) {
  if (!str) return ''
  return str
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics
    .replace(/[^\w\s,]/g, '')
}

// Helper: Find coordinate from dictionary (sorted by key length descending to avoid partial mis-matches)
const SORTED_KNOWN_KEYS = Object.keys(KNOWN_LOCATIONS).sort((a, b) => b.length - a.length)

function lookupDictionary(query) {
  const clean = normalizeKey(query)
  if (!clean) return null
  if (KNOWN_LOCATIONS[clean]) return KNOWN_LOCATIONS[clean]

  for (const key of SORTED_KNOWN_KEYS) {
    if (clean === key || clean.includes(key) || key.includes(clean)) {
      return KNOWN_LOCATIONS[key]
    }
  }
  return null
}

export default function RouteMapVisualizer({
  locations = [],
  activeLocationIndex = null,
  onSelectLocation = () => {},
  onDeleteLocation = null,
  viewMode = 'desktop',
  height = 420
}) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const tileLayerRef = useRef(null)
  const markersGroupRef = useRef(null)
  const polylineRef = useRef(null)
  const [resolvedCoords, setResolvedCoords] = useState({})
  const [isMapReady, setIsMapReady] = useState(false)
  const [mapStyle, setMapStyle] = useState('streets') // 'streets' | 'satellite'

  // 1. Resolve coordinates for all locations
  useEffect(() => {
    let isCancelled = false

    async function resolveAll() {
      const updates = {}

      for (const loc of locations) {
        if (!loc || !loc.text) continue
        const query = loc.text.trim()
        if (!query || query.toLowerCase() === "new location") continue
        const normKey = normalizeKey(query)

        // If coordinates were already provided in the item
        if (loc.lat != null && loc.lng != null) {
          updates[loc.id || query] = [Number(loc.lat), Number(loc.lng)]
          continue
        }

        // Check in-memory cache
        if (geoCache.has(normKey)) {
          updates[loc.id || query] = geoCache.get(normKey)
          continue
        }

        // Check local dictionary
        const dictMatch = lookupDictionary(query)
        if (dictMatch) {
          geoCache.set(normKey, dictMatch)
          updates[loc.id || query] = dictMatch
          continue
        }

        // Online geocoding fallback via OpenStreetMap Nominatim
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
            { headers: { 'Accept-Language': 'en' } }
          )
          if (resp.ok) {
            const data = await resp.json()
            if (data && data.length > 0) {
              const coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)]
              geoCache.set(normKey, coords)
              updates[loc.id || query] = coords
            }
          }
        } catch {
          // Ignore network errors, proceed with whatever resolved
        }
      }

      if (!isCancelled) {
        setResolvedCoords(prev => ({ ...prev, ...updates }))
      }
    }

    resolveAll()

    return () => {
      isCancelled = true
    }
  }, [locations])

  // 2. Initialize Leaflet Map with OpenStreetMap Standard tiles (100% Free, NO API Key Required, Zero Watermarks)
  useEffect(() => {
    if (!mapContainerRef.current) return

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        scrollWheelZoom: true,
        attributionControl: false
      }).setView([25, 0], 2)

      // OpenStreetMap standard tile layer - no API key required, worldwide coverage
      const streetsLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map)

      tileLayerRef.current = streetsLayer

      // Zoom control at top right
      L.control.zoom({ position: 'topright' }).addTo(map)

      markersGroupRef.current = L.layerGroup().addTo(map)
      mapInstanceRef.current = map
      setIsMapReady(true)
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
        setIsMapReady(false)
      }
    }
  }, [])

  // 3. Switch Tile Layer (Streets vs Satellite) without requiring any API key
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return
    const map = mapInstanceRef.current

    tileLayerRef.current.remove()

    if (mapStyle === 'satellite') {
      // Esri World Imagery (satellite) - completely free public layer, no key required
      tileLayerRef.current = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri'
      }).addTo(map)
    } else {
      // OpenStreetMap standard - completely free, no key required
      tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map)
    }
  }, [mapStyle])

  // 4. Update Markers, Polyline, and Fit Bounds
  useEffect(() => {
    if (!mapInstanceRef.current || !markersGroupRef.current || !isMapReady) return

    const map = mapInstanceRef.current
    const markersGroup = markersGroupRef.current

    // Clear previous elements
    markersGroup.clearLayers()
    if (polylineRef.current) {
      polylineRef.current.remove()
      polylineRef.current = null
    }

    const validPoints = []

    locations.forEach((loc, index) => {
      if (!loc || !loc.text) return
      const trimmed = loc.text.trim()
      if (!trimmed || trimmed.toLowerCase() === "new location") return
      const key = loc.id || trimmed
      const coords = resolvedCoords[key] || lookupDictionary(trimmed)

      if (coords && Array.isArray(coords) && coords.length === 2 && !isNaN(coords[0]) && !isNaN(coords[1])) {
        const isLocActive = activeLocationIndex === index
        validPoints.push({
          latLng: coords,
          index,
          title: loc.text,
          id: loc.id
        })

        // Sleek, compact circular pin with white number badge
        const pinColor = isLocActive ? '#EA580C' : '#2563EB'
        const pinSize = isLocActive ? 32 : 28

        const markerHtml = `
          <div style="
            display: flex;
            flex-direction: column;
            align-items: center;
            transform: translate(-50%, -100%);
            cursor: pointer;
            filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));
            transition: transform 0.2s ease;
          ">
            <div style="
              width: ${pinSize}px;
              height: ${pinSize}px;
              border-radius: 50%;
              background: ${pinColor};
              color: #ffffff;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: 800;
              font-size: ${isLocActive ? '14px' : '12px'};
              font-family: inherit;
              border: 2px solid #ffffff;
              box-shadow: 0 0 ${isLocActive ? '10px rgba(234, 88, 12, 0.7)' : 'none'};
            ">
              ${index + 1}
            </div>
            <div style="
              width: 0;
              height: 0;
              border-left: 5px solid transparent;
              border-right: 5px solid transparent;
              border-top: 6px solid ${pinColor};
              margin-top: -1px;
            "></div>
          </div>
        `

        const customIcon = L.divIcon({
          className: 'custom-route-pin',
          html: markerHtml,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        })

        const marker = L.marker(coords, {
          icon: customIcon,
          zIndexOffset: isLocActive ? 1000 : 100
        })

        // Clean tooltip that shows stop name
        marker.bindTooltip(`<b>${index + 1}.</b> ${loc.text}`, {
          permanent: isLocActive, // Only permanent when active to prevent collisions when zoomed out
          direction: 'top',
          offset: [0, -pinSize - 4],
          className: 'route-pill-tooltip'
        })

        const delBtnHtml = onDeleteLocation ? `
          <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid #E2E8F0; text-align: right;">
            <button
              id="rmv-del-btn-${index}"
              type="button"
              style="
                background: #FEE2E2;
                border: 1px solid #FCA5A5;
                color: #DC2626;
                border-radius: 4px;
                padding: 3px 8px;
                font-size: 11px;
                font-weight: 700;
                cursor: pointer;
              "
            >
              🗑️ Remove stop
            </button>
          </div>
        ` : ''

        // Interactive popup on click
        marker.bindPopup(`
          <div style="padding: 4px; font-family: inherit; min-width: 130px;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #EA580C; margin-bottom: 2px;">
              Stop ${index + 1}
            </div>
            <div style="font-size: 13px; font-weight: 700; color: #0F172A; line-height: 1.3;">
              ${loc.text}
            </div>
            ${delBtnHtml}
          </div>
        `, { offset: [0, -pinSize] })

        marker.on('popupopen', () => {
          if (onDeleteLocation) {
            const btn = document.getElementById(`rmv-del-btn-${index}`)
            if (btn) {
              btn.onclick = (e) => {
                e.stopPropagation()
                marker.closePopup()
                onDeleteLocation(index)
              }
            }
          }
        })

        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e)
          onSelectLocation(index)
        })

        markersGroup.addLayer(marker)
      }
    })

    // Connect points with a travel route line (order-aware dashed polyline)
    if (validPoints.length > 1) {
      const latLngs = validPoints.map(p => p.latLng)
      polylineRef.current = L.polyline(latLngs, {
        color: '#2563EB',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '8, 8',
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map)
    }

    // Auto-adjust zoom and position to fit all points simultaneously
    if (validPoints.length > 0) {
      if (activeLocationIndex !== null && validPoints.find(p => p.index === activeLocationIndex)) {
        // Center on the active selected location
        const target = validPoints.find(p => p.index === activeLocationIndex)
        map.flyTo(target.latLng, Math.max(map.getZoom(), 8), { duration: 0.8 })
      } else {
        // Fit all points simultaneously with generous padding
        const latLngs = validPoints.map(p => p.latLng)
        const bounds = L.latLngBounds(latLngs)
        map.fitBounds(bounds, {
          padding: [50, 50],
          maxZoom: 13,
          duration: 0.8
        })
      }
    }
  }, [locations, resolvedCoords, activeLocationIndex, isMapReady])

  // Invalidate map size on viewMode or resize changes
  useEffect(() => {
    if (!mapInstanceRef.current) return
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize()
    }, 200)
    return () => clearTimeout(timer)
  }, [viewMode, height])

  // Reset to show full route of all points
  const handleShowAll = () => {
    onSelectLocation(null)
    if (!mapInstanceRef.current) return
    const allCoords = []
    locations.forEach(loc => {
      const key = loc.id || loc.text.trim()
      const c = resolvedCoords[key] || lookupDictionary(loc.text)
      if (c) allCoords.push(c)
    })
    if (allCoords.length > 0) {
      const bounds = L.latLngBounds(allCoords)
      mapInstanceRef.current.fitBounds(bounds, {
        padding: [50, 50],
        maxZoom: 13,
        duration: 0.8
      })
    }
  }

  const mapHeight = viewMode === 'mobile' ? 280 : height

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
      <style>{`
        .route-pill-tooltip {
          background: rgba(15, 23, 42, 0.92) !important;
          color: #ffffff !important;
          border: 1px solid rgba(255, 255, 255, 0.25) !important;
          border-radius: 6px !important;
          padding: 3px 8px !important;
          font-size: 11px !important;
          font-weight: 600 !important;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25) !important;
          white-space: nowrap !important;
        }
        .route-pill-tooltip::before {
          border-top-color: rgba(15, 23, 42, 0.92) !important;
        }
      `}</style>

      {/* Map Canvas Frame */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: mapHeight,
          borderRadius: 12,
          overflow: 'hidden',
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
          background: '#F1F5F9'
        }}
      >
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%', outline: 'none' }} />

        {/* Top Floating Badge & Route Overview Info */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            zIndex: 500,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(6px)',
            padding: '6px 12px',
            borderRadius: 20,
            border: '1px solid #E2E8F0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            fontSize: '0.8rem',
            fontWeight: 700,
            color: '#1E293B'
          }}
        >
          <Navigation size={14} style={{ color: '#2563EB' }} />
          <span>{locations.length} {locations.length === 1 ? 'Destination' : 'Destinations Connected'}</span>
          {locations.length > 1 && (
            <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>• Route Line Active</span>
          )}
        </div>

        {/* Layer Switcher (Streets vs Satellite) */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 56, // Just left of Leaflet zoom buttons
            zIndex: 500,
            display: 'flex',
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(6px)',
            borderRadius: 8,
            border: '1px solid #CBD5E1',
            padding: 2,
            boxShadow: '0 2px 6px rgba(0,0,0,0.08)'
          }}
        >
          <button
            onClick={() => setMapStyle('streets')}
            style={{
              background: mapStyle === 'streets' ? '#2563EB' : 'transparent',
              color: mapStyle === 'streets' ? '#ffffff' : '#475569',
              border: 'none',
              borderRadius: 6,
              padding: '4px 8px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
            title="OpenStreetMap Standard view"
          >
            <Globe size={12} />
            <span>Map</span>
          </button>
          <button
            onClick={() => setMapStyle('satellite')}
            style={{
              background: mapStyle === 'satellite' ? '#2563EB' : 'transparent',
              color: mapStyle === 'satellite' ? '#ffffff' : '#475569',
              border: 'none',
              borderRadius: 6,
              padding: '4px 8px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4
            }}
            title="Satellite Imagery view"
          >
            <Layers size={12} />
            <span>Satellite</span>
          </button>
        </div>

        {/* Floating Quick Action: Show Full Route */}
        <button
          onClick={handleShowAll}
          style={{
            position: 'absolute',
            bottom: 12,
            right: 12,
            zIndex: 500,
            background: activeLocationIndex === null ? '#2563EB' : 'rgba(255, 255, 255, 0.95)',
            color: activeLocationIndex === null ? '#ffffff' : '#1E293B',
            border: '1px solid #CBD5E1',
            borderRadius: 8,
            padding: '6px 12px',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            transition: 'all 0.15s'
          }}
          title="Fit bounds to view all route destinations"
        >
          <Compass size={14} />
          <span>{activeLocationIndex === null ? 'All Points in View' : 'Fit All Points'}</span>
        </button>
      </div>

      {/* Destinations Switcher & Route List */}
      {locations.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Destinations & Route Points ({locations.length})
            </span>
            <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
              Click any stop to focus on map • Connected in travel order
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {/* Show Full Route Pill */}
            <button
              onClick={handleShowAll}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                background: activeLocationIndex === null ? '#1E293B' : '#F1F5F9',
                color: activeLocationIndex === null ? '#ffffff' : '#475569',
                border: activeLocationIndex === null ? '1.5px solid #1E293B' : '1px solid #E2E8F0',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              <span>🧭</span>
              <span>Full Route (All)</span>
            </button>

            {/* Individual Destination Points */}
            {locations.map((loc, i) => {
              if (!loc || !loc.text || !loc.text.trim() || loc.text.trim().toLowerCase() === "new location") return null
              const isLocActive = activeLocationIndex === i
              return (
                <div
                  key={loc.id || `stop-${i}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: 8,
                    background: isLocActive ? '#FFF7ED' : '#FFFFFF',
                    border: isLocActive ? '1.5px solid #EA580C' : '1px solid #E2E8F0',
                    transition: 'all 0.15s',
                    boxShadow: isLocActive ? '0 2px 6px rgba(234,88,12,0.15)' : 'none',
                    overflow: 'hidden'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectLocation(i)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 10px',
                      cursor: 'pointer',
                      fontFamily: 'inherit'
                    }}
                    title={`Focus on stop ${i + 1}: ${loc.text}`}
                  >
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: isLocActive ? '#EA580C' : '#2563EB',
                        color: '#ffffff',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {i + 1}
                    </span>
                    <span
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: isLocActive ? 700 : 500,
                        color: isLocActive ? '#C2410C' : '#334155'
                      }}
                    >
                      {loc.text}
                    </span>
                    {isLocActive && (
                      <span style={{ fontSize: '0.7rem', color: '#EA580C', fontWeight: 700 }}>
                        📍 Focused
                      </span>
                    )}
                  </button>

                  {onDeleteLocation && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onDeleteLocation(i)
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        borderLeft: isLocActive ? '1px solid #FDBA74' : '1px solid #E2E8F0',
                        color: '#94A3B8',
                        cursor: 'pointer',
                        padding: '6px 8px',
                        fontSize: '0.95rem',
                        lineHeight: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.color = '#EF4444'; e.currentTarget.style.background = '#FEE2E2' }}
                      onMouseLeave={e => { e.currentTarget.style.color = '#94A3B8'; e.currentTarget.style.background = 'transparent' }}
                      title={`Delete stop: ${loc.text}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
