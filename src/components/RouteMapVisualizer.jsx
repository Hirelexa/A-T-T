import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Navigation, Compass, Layers, Globe, MapPin, Trash2 } from 'lucide-react'
import { itineraryIconSvg } from '../features/itineraries/itineraryIcons'
import {
  KNOWN_LOCATIONS,
  normalizeLocationKey,
  resolveStoredCoords,
  isBlankLocation,
  numberLocations,
  geocodeFirst,
} from '../features/itineraries/geocode'

// Kept for older imports; the dictionary now lives in features/itineraries/geocode.js
// and is used for EXACT matches only (client 2.12).
export { KNOWN_LOCATIONS }

const escapeHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Resolution results are keyed by point id AND its normalised text, so a result
// computed for an older text of the same point can never be shown again.
const pointKey = (loc, index) => `${loc?.id || `idx-${index}`}|${normalizeLocationKey(loc?.text || '')}`

function buildPinHtml(number, isActive) {
  const pinColor = isActive ? '#EA580C' : '#2563EB'
  const pinSize = isActive ? 32 : 28
  return `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <div style="width:${pinSize}px;height:${pinSize}px;border-radius:50%;background:${pinColor};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${isActive ? '14px' : '12px'};font-family:inherit;border:2px solid #fff;box-shadow:0 0 ${isActive ? '10px rgba(234,88,12,0.7)' : 'none'};">${number}</div>
      <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${pinColor};margin-top:-1px;"></div>
    </div>`
}

const pinIcon = (number, isActive) => L.divIcon({ className: 'custom-route-pin', html: buildPinHtml(number, isActive), iconSize: [0, 0], iconAnchor: [0, 0] })

/**
 * Interactive route map (Leaflet + OSM tiles).
 *
 * - Coordinates: point.lat/lng when stored (picked from the geocoder dropdown),
 *   else an EXACT dictionary match, else the first Nominatim result, fetched
 *   600 ms after the text stops changing (never per keystroke) and cached.
 * - Blank points are not drawn and not numbered; numbers are 1..n over the
 *   non-blank points, the same numbers the builder's point list shows.
 * - Callbacks are read through refs, so the marker pop-up "Remove stop" always
 *   calls the latest handler (no stale closure reverting recent edits), and
 *   onDeleteLocation receives the point id as second argument.
 * - `zoom` (section.mapZoom) is the zoom for a single point and the maximum
 *   zoom when fitting several points.
 */
export default function RouteMapVisualizer({
  locations = [],
  activeLocationIndex = null,
  onSelectLocation = () => {},
  onDeleteLocation = null,
  viewMode = 'desktop',
  height = 420,
  zoom = 13
}) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const tileLayerRef = useRef(null)
  const markersGroupRef = useRef(null)
  const markersByIndexRef = useRef(new Map())
  const polylineRef = useRef(null)
  const [geocoded, setGeocoded] = useState({}) // pointKey → [lat, lng] | null
  const [isMapReady, setIsMapReady] = useState(false)
  const [mapStyle, setMapStyle] = useState('streets') // 'streets' | 'satellite'

  const onSelectRef = useRef(onSelectLocation)
  const onDeleteRef = useRef(onDeleteLocation)
  onSelectRef.current = onSelectLocation
  onDeleteRef.current = onDeleteLocation
  const activeIndexRef = useRef(activeLocationIndex)
  activeIndexRef.current = activeLocationIndex

  const safeZoom = Math.min(18, Math.max(2, Number(zoom) || 13))
  const numbers = useMemo(() => numberLocations(locations), [locations])
  const visibleCount = numbers.filter(n => n !== null).length

  // Coordinates of every point that can be resolved without the network.
  const coordsByIndex = useMemo(() => locations.map((loc, i) => {
    if (isBlankLocation(loc)) return null
    return resolveStoredCoords(loc) || geocoded[pointKey(loc, i)] || null
  }), [locations, geocoded])

  // 1. Geocode points that have neither stored coordinates nor an exact dictionary
  //    match — debounced so typing in the builder does not fire a request per key.
  useEffect(() => {
    const pending = []
    locations.forEach((loc, i) => {
      if (isBlankLocation(loc) || resolveStoredCoords(loc)) return
      const key = pointKey(loc, i)
      if (Object.prototype.hasOwnProperty.call(geocoded, key)) return
      pending.push({ key, text: loc.text.trim() })
    })
    if (pending.length === 0) return undefined
    let cancelled = false
    const timer = setTimeout(async () => {
      for (const p of pending) {
        if (cancelled) return
        const hit = await geocodeFirst(p.text)
        if (cancelled) return
        setGeocoded(prev => ({ ...prev, [p.key]: hit ? [hit.lat, hit.lng] : null }))
      }
    }, 600)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [locations, geocoded])

  // 2. Initialise the Leaflet map once.
  useEffect(() => {
    if (!mapContainerRef.current) return undefined
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: false,
        scrollWheelZoom: true,
        attributionControl: false
      }).setView([25, 0], 2)
      tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map)
      L.control.zoom({ position: 'topright' }).addTo(map)
      markersGroupRef.current = L.layerGroup().addTo(map)
      mapInstanceRef.current = map
      // Read-only handle for automated checks (marker coordinates / zoom).
      Object.defineProperty(mapContainerRef.current, '__routeMap', { value: map, configurable: true })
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

  // 3. Streets / satellite tiles.
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return
    const map = mapInstanceRef.current
    tileLayerRef.current.remove()
    tileLayerRef.current = mapStyle === 'satellite'
      ? L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Tiles &copy; Esri' }).addTo(map)
      : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map)
  }, [mapStyle])

  const fitAll = (points) => {
    const map = mapInstanceRef.current
    if (!map || points.length === 0) return
    if (points.length === 1) {
      map.setView(points[0], safeZoom)
      return
    }
    map.fitBounds(L.latLngBounds(points), { padding: [50, 50], maxZoom: safeZoom })
  }

  // 4. Markers + route line. Rebuilt only when the points or their coordinates
  //    change — NOT when the focused point changes — so a click on a pin opens its
  //    pop-up at the first click (rebuilding would destroy the pop-up just opened).
  useEffect(() => {
    if (!mapInstanceRef.current || !markersGroupRef.current || !isMapReady) return
    const map = mapInstanceRef.current
    const markersGroup = markersGroupRef.current
    markersGroup.clearLayers()
    markersByIndexRef.current = new Map()
    if (polylineRef.current) {
      polylineRef.current.remove()
      polylineRef.current = null
    }

    const routePoints = []
    locations.forEach((loc, index) => {
      const coords = coordsByIndex[index]
      const number = numbers[index]
      if (!coords || number === null) return
      routePoints.push(coords)
      const isActive = activeIndexRef.current === index
      const marker = L.marker(coords, { icon: pinIcon(number, isActive), zIndexOffset: isActive ? 1000 : 100 })
      marker.bindTooltip(`<b>${number}.</b> ${escapeHtml(loc.text)}`, {
        permanent: isActive,
        direction: 'top',
        offset: [0, -32],
        className: 'route-pill-tooltip'
      })

      // Pop-up content is a real DOM node, so its button handler is attached once
      // and always calls the latest onDeleteLocation through the ref.
      const popup = document.createElement('div')
      popup.style.cssText = 'padding:4px;font-family:inherit;min-width:130px;'
      popup.innerHTML = `
        <div style="font-size:11px;text-transform:uppercase;font-weight:700;color:#EA580C;margin-bottom:2px;">Stop ${number}</div>
        <div style="font-size:13px;font-weight:700;color:#0F172A;line-height:1.3;">${escapeHtml(loc.text)}</div>
        ${loc.displayName && loc.displayName !== loc.text ? `<div style="font-size:11px;color:#64748B;margin-top:2px;">${escapeHtml(loc.displayName)}</div>` : ''}`
      if (onDeleteRef.current) {
        const row = document.createElement('div')
        row.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px solid #E2E8F0;text-align:right;'
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'rmv-remove-stop'
        btn.innerHTML = `${itineraryIconSvg(Trash2, { size: 11 })} Remove stop`
        btn.style.cssText = 'display:inline-flex;align-items:center;gap:4px;background:#FEE2E2;border:1px solid #FCA5A5;color:#DC2626;border-radius:4px;padding:3px 8px;font-size:11px;font-weight:700;cursor:pointer;'
        L.DomEvent.disableClickPropagation(btn)
        L.DomEvent.on(btn, 'click', (e) => {
          L.DomEvent.stop(e)
          marker.closePopup()
          if (onDeleteRef.current) onDeleteRef.current(index, loc.id)
        })
        row.appendChild(btn)
        popup.appendChild(row)
      }
      marker.bindPopup(popup, { offset: [0, -28] })
      marker.on('click', () => {
        if (onSelectRef.current) onSelectRef.current(index)
      })
      markersGroup.addLayer(marker)
      markersByIndexRef.current.set(index, { marker, number })
    })

    if (routePoints.length > 1) {
      polylineRef.current = L.polyline(routePoints, {
        color: '#2563EB',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '8, 8',
        lineCap: 'round',
        lineJoin: 'round'
      }).addTo(map)
    }

    const active = activeIndexRef.current
    if (active !== null && active !== undefined && coordsByIndex[active]) {
      map.setView(coordsByIndex[active], Math.max(map.getZoom(), Math.min(safeZoom, 10)))
    } else {
      fitAll(routePoints)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coordsByIndex, numbers, isMapReady, safeZoom])

  // 5. Focused point: restyle the pins in place and move the view.
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !isMapReady) return
    markersByIndexRef.current.forEach(({ marker, number }, index) => {
      const isActive = activeLocationIndex === index
      marker.setIcon(pinIcon(number, isActive))
      marker.setZIndexOffset(isActive ? 1000 : 100)
      const tooltip = marker.getTooltip()
      if (tooltip) {
        tooltip.options.permanent = isActive
        if (isActive) marker.openTooltip()
        else marker.closeTooltip()
      }
    })
    if (activeLocationIndex !== null && activeLocationIndex !== undefined && coordsByIndex[activeLocationIndex]) {
      map.flyTo(coordsByIndex[activeLocationIndex], Math.max(map.getZoom(), Math.min(safeZoom, 10)), { duration: 0.8 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocationIndex, isMapReady])

  // Invalidate map size on viewMode or resize changes
  useEffect(() => {
    if (!mapInstanceRef.current) return undefined
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize()
    }, 200)
    return () => clearTimeout(timer)
  }, [viewMode, height])

  // Reset to show full route of all points
  const handleShowAll = () => {
    onSelectRef.current?.(null)
    fitAll(coordsByIndex.filter(Boolean))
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
          <span>{visibleCount} {visibleCount === 1 ? 'Destination' : 'Destinations Connected'}</span>
          {visibleCount > 1 && (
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
      {visibleCount > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Destinations & Route Points ({visibleCount})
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
              <Compass size={14} aria-hidden="true" />
              <span>Full Route (All)</span>
            </button>

            {/* Individual Destination Points */}
            {locations.map((loc, i) => {
              if (isBlankLocation(loc)) return null
              const number = numbers[i]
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
                    title={`Focus on stop ${number}: ${loc.text}`}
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
                      {number}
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
                      <span style={{ fontSize: '0.7rem', color: '#EA580C', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MapPin size={11} aria-hidden="true" /> Focused
                      </span>
                    )}
                  </button>

                  {onDeleteLocation && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onDeleteLocation(i, loc.id)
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
