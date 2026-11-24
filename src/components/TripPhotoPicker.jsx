// "Choose from trip photos": lists the website trips with their cover and
// gallery photos so a CMS image (e.g. the Home page tiles) can reuse a real
// Artchitectours trip photo. onSelect receives the photo's full-size URL.
import { useState, useEffect, useMemo } from "react"
import { Search, Check, RefreshCw } from "lucide-react"
import { websiteTripsApi } from "../lib/api"
import { C, s, Modal, Notice, Badge } from "./adminUi"

const PREVIEW_COUNT = 12

function matches(trip, q) {
  if (!q) return true
  const hay = `${trip.title} ${trip.destination} ${trip.slug || ""}`.toLowerCase()
  return q.split(/\s+/).filter(Boolean).every(word => hay.includes(word))
}

export default function TripPhotoPicker({ show, onClose, onSelect, currentUrl = "" }) {
  const [trips, setTrips] = useState(null) // null = not loaded yet
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [expanded, setExpanded] = useState({}) // tripId → show every photo

  const load = () => {
    setLoading(true)
    setError("")
    websiteTripsApi.listPhotos()
      .then(list => setTrips(Array.isArray(list) ? list : []))
      .catch(e => { setTrips([]); setError(e.message || "Could not load the trips") })
      .finally(() => setLoading(false))
  }

  // Loaded the first time the picker opens (trips stays null until then; an
  // error leaves [] so this never loops).
  useEffect(() => {
    if (show && trips === null && !loading) load()
  }, [show, trips, loading])

  const q = query.trim().toLowerCase()
  const visible = useMemo(() => (trips || []).filter(tr => matches(tr, q)), [trips, q])
  const photoCount = visible.reduce((n, tr) => n + tr.photos.length, 0)

  return (
    <Modal
      show={show}
      onClose={onClose}
      title="Choose from trip photos"
      width={940}
      footer={<span style={{ marginRight: "auto", fontSize: "0.72rem", color: C.subtle }}>Click a photo to use it. The full-size photo is used.</span>}
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={15} color={C.subtle} style={{ position: "absolute", left: 12, top: 12 }} />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search trips (e.g. Japan, Chicago, Biennale…)"
            style={{ ...s.input, paddingLeft: 34 }}
          />
        </div>
        <button type="button" onClick={load} disabled={loading} style={{ ...s.btnGhost, height: 40 }} title="Reload the trips">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {error && (
        <Notice tone="error" action={<button type="button" onClick={load} style={s.btnGhost}>Retry</button>}>
          Could not load the trip photos: {error}
        </Notice>
      )}

      {loading && trips === null ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>Loading trips…</div>
      ) : visible.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>
          {error ? "—" : q ? `No trip matches “${query.trim()}”.` : "No trip photos found."}
        </div>
      ) : (
        <>
          <div style={{ fontSize: "0.72rem", color: C.muted, marginBottom: 10 }}>
            {visible.length} trip{visible.length === 1 ? "" : "s"} · {photoCount} photo{photoCount === 1 ? "" : "s"}
            {loading && <span style={{ marginLeft: 8, color: C.primary }}>Refreshing…</span>}
          </div>
          {visible.map(trip => {
            const all = !!expanded[trip.id]
            const photos = all ? trip.photos : trip.photos.slice(0, PREVIEW_COUNT)
            return (
              <div key={trip.id} style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: C.dark }}>{trip.title}</span>
                  {trip.status && String(trip.status).toLowerCase() !== "published" && <Badge>{String(trip.status).toLowerCase()}</Badge>}
                  <span style={{ fontSize: "0.7rem", color: C.subtle }}>{trip.photos.length} photo{trip.photos.length === 1 ? "" : "s"}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(132px, 1fr))", gap: 8 }}>
                  {photos.map((p, idx) => {
                    const selected = !!currentUrl && p.url === currentUrl
                    return (
                      <button
                        key={p.url}
                        type="button"
                        onClick={() => onSelect(p.url)}
                        title={p.caption || `${trip.title} — photo ${idx + 1}${idx === 0 ? " (cover)" : ""}`}
                        style={{ position: "relative", padding: 0, border: `2px solid ${selected ? C.primary : "transparent"}`, borderRadius: 8, overflow: "hidden", cursor: "pointer", background: C.bg, aspectRatio: "3 / 2" }}
                      >
                        <img src={p.url} alt={p.caption || trip.title} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        {idx === 0 && <span style={{ position: "absolute", left: 6, top: 6, background: "rgba(17,24,39,0.75)", color: "#fff", fontSize: "0.6rem", fontWeight: 700, padding: "1px 6px", borderRadius: 4 }}>Cover</span>}
                        {selected && <span style={{ position: "absolute", right: 6, top: 6, background: C.primary, color: "#fff", borderRadius: "50%", width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center" }}><Check size={13} /></span>}
                      </button>
                    )
                  })}
                </div>
                {trip.photos.length > PREVIEW_COUNT && (
                  <button type="button" onClick={() => setExpanded(m => ({ ...m, [trip.id]: !all }))} style={{ ...s.btnGhost, height: 28, marginTop: 8, fontSize: "0.7rem" }}>
                    {all ? "Show fewer" : `Show all ${trip.photos.length} photos`}
                  </button>
                )}
              </div>
            )
          })}
        </>
      )}
    </Modal>
  )
}
