import { useState, useEffect, useCallback } from "react"
import { brevoApi } from "../../lib/api"
import { s } from "./shared"

const CATEGORY_LABELS = {
  email_marketing: "Email Marketing",
  sms_marketing: "SMS Marketing",
  demographics: "Demographics",
  sales: "Sales",
}

const CATEGORY_ORDER = ["email_marketing", "sms_marketing", "demographics", "sales"]

export default function SegmentsTab() {
  const [segments, setSegments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setSegments(await brevoApi.segments.list())
    } catch (e) {
      setError(e.message || "Failed to load segments")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <div style={{ color: "#6B7280" }}>Loading…</div>
  if (error) return <div style={{ color: "#B91C1C" }}>{error}</div>

  return (
    <div>
      <h2 style={s.sectionTitle}>Segments</h2>
      {CATEGORY_ORDER.map(cat => {
        const items = segments.filter(seg => seg.category === cat)
        if (items.length === 0) return null
        return (
          <div key={cat} style={{ marginBottom: 28 }}>
            <h3 style={{ fontSize: "0.9rem", fontWeight: 700, color: "#374151", marginBottom: 12 }}>{CATEGORY_LABELS[cat]}</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
              {items.map(seg => (
                <div key={seg.id} style={{ ...s.card, flex: "1 1 260px", minWidth: 240 }}>
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#111", marginBottom: 6 }}>{seg.name}</div>
                  {seg.description && (
                    <div style={{ fontSize: "0.78rem", color: "#6B7280", marginBottom: 10 }}>{seg.description}</div>
                  )}
                  <div style={{ fontSize: "1.3rem", fontWeight: 700, color: "#2563EB" }}>{seg.contacts_count}</div>
                  <div style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>contacts</div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
