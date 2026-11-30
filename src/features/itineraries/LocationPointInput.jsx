import React, { useEffect, useRef, useState } from "react"
import { MapPin, Loader2, AlertTriangle } from "lucide-react"
import { searchPlaces, lookupKnownLocation, normalizeLocationKey } from "./geocode"

/**
 * Route point input with geocoder suggestions (client 2.12).
 * - 600 ms after typing stops (min 3 characters) it asks Nominatim for the top 5
 *   places and lists them under the input (name, full address, country).
 * - Picking one stores lat / lng / displayName / country on the point, so the
 *   map shows exactly that place ("London, Canada", "Paris, Texas", venues…).
 * - Typing clears stored coordinates (onChange receives only the text).
 * Props: loc ({ id, text, lat, lng, displayName, country }), onTextChange(text), onPick(fields)
 */
export default function LocationPointInput({ loc, inputId, onTextChange, onPick, inputStyle, placeholder = "e.g. Amsterdam, Netherlands" }) {
  const text = loc?.text || ""
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [highlight, setHighlight] = useState(-1)
  const [focused, setFocused] = useState(false)
  const typedRef = useRef(false)
  const wrapRef = useRef(null)
  const inputRef = useRef(null)
  const reqRef = useRef(0)

  const pinned = loc && loc.lat !== undefined && loc.lat !== null && loc.lat !== "" && loc.lng !== undefined && loc.lng !== null && loc.lng !== ""
  const exact = !pinned && lookupKnownLocation(text)

  // Debounced search, only for text the admin typed (not for loaded data).
  useEffect(() => {
    if (!typedRef.current) return undefined
    const q = text.trim()
    if (q.length < 3) {
      setResults([])
      setOpen(false)
      setLoading(false)
      return undefined
    }
    const id = ++reqRef.current
    setLoading(true)
    const timer = setTimeout(async () => {
      const found = await searchPlaces(q, { limit: 5 })
      if (id !== reqRef.current) return
      setResults(found)
      setHighlight(found.length ? 0 : -1)
      // Only open for the field the admin is still in (results can arrive late).
      setOpen(found.length > 0 && document.activeElement === inputRef.current)
      setLoading(false)
    }, 600)
    return () => clearTimeout(timer)
  }, [text])

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [])

  const pick = (s) => {
    // Keep the admin's own label ("Japan House London"), but complete a partial
    // word ("Lond" → "London") with the place name.
    const typed = normalizeLocationKey(text)
    const name = s.name || s.displayName.split(",")[0]
    const label = typed && normalizeLocationKey(name).startsWith(typed) && typed.length < normalizeLocationKey(name).length
      ? (s.country && !name.includes(s.country) ? `${name}, ${s.country}` : name)
      : text
    typedRef.current = false
    reqRef.current++
    setOpen(false)
    setLoading(false)
    onPick({
      text: label,
      lat: s.lat,
      lng: s.lng,
      displayName: s.displayName,
      country: s.country,
      countryCode: s.countryCode,
    })
  }

  const onKeyDown = (e) => {
    if (!open || results.length === 0) return
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlight(h => (h + 1) % results.length) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight(h => (h - 1 + results.length) % results.length) }
    else if (e.key === "Enter" && highlight >= 0) { e.preventDefault(); pick(results[highlight]) }
    else if (e.key === "Escape") { setOpen(false) }
  }

  return (
    <div ref={wrapRef} style={{ position: "relative", flex: 1, minWidth: 0 }}>
      <div style={{ position: "relative" }}>
        <input
          ref={inputRef}
          id={inputId}
          value={text}
          placeholder={placeholder}
          autoComplete="off"
          onChange={e => { typedRef.current = true; onTextChange(e.target.value) }}
          onKeyDown={onKeyDown}
          onFocus={() => { setFocused(true); if (results.length) setOpen(true) }}
          onBlur={() => { setFocused(false); setOpen(false) }}
          style={{ ...inputStyle, paddingRight: 30 }}
          aria-autocomplete="list"
          aria-expanded={open}
        />
        <span style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", display: "flex", color: pinned ? "#16A34A" : "#94A3B8" }}>
          {loading ? <Loader2 size={15} className="lpi-spin" /> : <MapPin size={15} />}
        </span>
      </div>
      {text.trim() && (
        <div data-testid="loc-status" style={{ fontSize: "0.7rem", marginTop: 3, color: pinned ? "#15803D" : exact ? "#64748B" : "#B45309", display: "flex", gap: 4, alignItems: "flex-start", lineHeight: 1.35 }}>
          {pinned
            ? <><MapPin size={12} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" /><span title={loc.displayName || ""}>{loc.displayName || `${Number(loc.lat).toFixed(4)}, ${Number(loc.lng).toFixed(4)}`}</span></>
            : exact
              ? <span>Known place — pick a suggestion to choose another one with the same name.</span>
              : <><AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} /><span>{focused || loading ? "Pick the right place from the suggestions." : "Not confirmed — the map shows the best match. Type again and pick a suggestion to confirm."}</span></>}
        </div>
      )}
      {open && results.length > 0 && (
        <div role="listbox" data-testid="loc-suggestions" style={{ position: "absolute", top: 42, left: 0, right: 0, zIndex: 50, background: "#fff", border: "1.5px solid #CBD5E1", borderRadius: 8, boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", maxHeight: 260, overflowY: "auto" }}>
          {results.map((r, i) => (
            <div
              key={`${r.lat},${r.lng},${i}`}
              role="option"
              aria-selected={i === highlight}
              onMouseDown={e => { e.preventDefault(); pick(r) }}
              onMouseEnter={() => setHighlight(i)}
              style={{ padding: "8px 10px", cursor: "pointer", background: i === highlight ? "#EFF6FF" : "#fff", borderBottom: i < results.length - 1 ? "1px solid #F1F5F9" : "none" }}
            >
              <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#1E293B", display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name || r.displayName.split(",")[0]}</span>
                {r.country && <span style={{ color: "#2563EB", fontWeight: 700, flexShrink: 0 }}>{r.country}</span>}
              </div>
              <div style={{ fontSize: "0.72rem", color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.displayName}</div>
            </div>
          ))}
          <div style={{ padding: "4px 10px", fontSize: "0.65rem", color: "#94A3B8", textAlign: "right" }}>© OpenStreetMap contributors</div>
        </div>
      )}
      <style>{`.lpi-spin{animation:lpispin 1s linear infinite}@keyframes lpispin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
