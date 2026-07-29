import { useState } from "react"
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { toursApi } from "../lib/api"

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

const fmtDate = (dStr) => {
  if (!dStr) return "—"
  try {
    return new Date(dStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  } catch {
    return String(dStr)
  }
}

// Month-by-month, year-by-year view of every scheduled departure (we_travel_service
// Tour rows) across all website trips, so an admin can see at a glance what's
// showing in Jan..Dec of any given year on the public site's "Scheduled Open
// Travel Packages" calendar, and add/remove dates per month without having to
// open each trip individually.
export default function CalendarSection({ trips, tours, loading, onChange }) {
  const [year, setYear] = useState(new Date().getFullYear())
  const [addingMonth, setAddingMonth] = useState(null)
  const [formTripId, setFormTripId] = useState("")
  const [formDeparture, setFormDeparture] = useState("")
  const [formReturn, setFormReturn] = useState("")
  const [saving, setSaving] = useState(false)

  const now = new Date()
  const monthSlots = Array.from({ length: 12 }, (_, i) => ({ year, month: i }))

  const tripsById = new Map(trips.map(t => [t.id, t]))

  // departure_date is a UTC instant ("2026-07-01T00:00:00Z") — read it back with
  // the UTC getters (not local getMonth/getFullYear) so a date entered as "July"
  // always groups under July here, matching what the public site shows, no
  // matter which timezone this browser is in.
  const toursByMonth = new Map()
  for (const t of tours) {
    if (!t.departure_date) continue
    const d = new Date(t.departure_date)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`
    if (!toursByMonth.has(key)) toursByMonth.set(key, [])
    toursByMonth.get(key).push(t)
  }

  const openAdd = (i) => {
    setAddingMonth(i)
    setFormTripId(trips[0]?.id || "")
    setFormDeparture("")
    setFormReturn("")
  }

  const handleAdd = async () => {
    if (!formTripId) { alert("Select a trip"); return }
    if (!formDeparture || !formReturn) { alert("Departure and return dates are required"); return }
    setSaving(true)
    try {
      await toursApi.create({
        trip_id: formTripId,
        departure_date: new Date(formDeparture).toISOString(),
        return_date: new Date(formReturn).toISOString(),
        available_slots: 10,
        status: "scheduled",
      })
      setAddingMonth(null)
      onChange()
    } catch (err) {
      alert(err.message || "Failed to add departure")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (tourId) => {
    if (!window.confirm("Remove this scheduled date?")) return
    try {
      await toursApi.delete(tourId)
      onChange()
    } catch (err) {
      alert(err.message || "Failed to remove date")
    }
  }

  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <div style={{ padding: "24px 24px 0", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Calendar</h1>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>Which trip shows in each month on the trips website's "Scheduled Open Travel Packages" calendar. Add or remove dates per month, per year, here.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 16 }}>
          <button onClick={() => setYear(y => y - 1)} title="Previous year" style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, color: "#4B5563", cursor: "pointer" }}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#374151", width: 64, textAlign: "center" }}>{year}</span>
          <button onClick={() => setYear(y => y + 1)} title="Next year" style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, color: "#4B5563", cursor: "pointer" }}>
            <ChevronRight size={16} />
          </button>
          {year !== now.getFullYear() && (
            <button onClick={() => setYear(now.getFullYear())} style={{ height: 32, padding: "0 10px", marginLeft: 4, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, color: "#0EA5B7", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Today
            </button>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 24px" }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>Loading…</div>
        ) : trips.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>No website trips yet — add one under Trips first.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {monthSlots.map((slot, i) => {
              const key = `${slot.year}-${slot.month}`
              const monthTours = toursByMonth.get(key) || []
              return (
                <div key={key} style={{ border: "1px solid #E5E7EB", borderRadius: 8, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>{MONTH_NAMES[slot.month]} {slot.year}</span>
                    <button onClick={() => openAdd(i)} title="Add trip to this month" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>+</button>
                  </div>
                  <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, minHeight: 40 }}>
                    {monthTours.length === 0 && addingMonth !== i && (
                      <div style={{ fontSize: "0.78rem", color: "#9CA3AF", padding: "4px 2px" }}>Nothing scheduled</div>
                    )}
                    {monthTours.map(t => {
                      const trip = tripsById.get(t.trip_id)
                      return (
                        <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#F0FDFE", borderRadius: 6 }}>
                          <div>
                            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{trip?.destination || "Unknown trip"}</div>
                            <div style={{ fontSize: "0.72rem", color: "#6B7280" }}>{fmtDate(t.departure_date)} · {t.booked_slots || 0}/{t.available_slots ?? "—"} booked</div>
                          </div>
                          <button onClick={() => handleDelete(t.id)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={14} /></button>
                        </div>
                      )
                    })}
                    {addingMonth === i && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, border: "1px dashed #0EA5B7", borderRadius: 6 }}>
                        <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Trip</label>
                        <select value={formTripId} onChange={e => setFormTripId(e.target.value)} style={{ height: 34, border: "1px solid #E5E7EB", borderRadius: 4, fontFamily: "inherit", fontSize: "0.8rem", color: "#4B5563" }}>
                          {trips.map(t => <option key={t.id} value={t.id}>{t.destination}</option>)}
                        </select>
                        <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Departure</label>
                        <input type="date" value={formDeparture} onChange={e => setFormDeparture(e.target.value)} style={{ height: 34, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 4, fontFamily: "inherit", fontSize: "0.8rem", color: "#4B5563" }} />
                        <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Return</label>
                        <input type="date" value={formReturn} onChange={e => setFormReturn(e.target.value)} style={{ height: 34, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 4, fontFamily: "inherit", fontSize: "0.8rem", color: "#4B5563" }} />
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <button onClick={() => setAddingMonth(null)} style={{ height: 28, padding: "0 10px", background: "#fff", border: "1px solid #E5E7EB", color: "#6B7280", borderRadius: 4, fontSize: "0.75rem", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
                          <button onClick={handleAdd} disabled={saving} style={{ height: 28, padding: "0 10px", background: "#0EA5B7", border: "none", color: "#fff", borderRadius: 4, fontSize: "0.75rem", cursor: saving ? "default" : "pointer", fontFamily: "inherit", opacity: saving ? 0.6 : 1 }}>{saving ? "Saving…" : "Save"}</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
