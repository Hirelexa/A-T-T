import { useState } from "react"
import { Trash2, ChevronLeft, ChevronRight } from "lucide-react"
import { toursApi } from "../lib/api"
import { useLanguage } from "../i18n"

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

const fmtDate = (dStr) => {
  if (!dStr) return "—"
  try {
    return new Date(dStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  } catch {
    return String(dStr)
  }
}

// Month-by-month, year-by-year view of a trip's real scheduled departures
// (we_travel_service Tour rows — the same "Manage Dates" data that powers
// "Scheduled Open Travel Packages" on the public trips site). Adding or
// removing a date here creates/deletes a real Tour row, so it always stays
// in sync with what a trip actually has scheduled.
export default function CalendarSection({ trips, tours, loading, onChange }) {
  const { t } = useLanguage()
  const [year, setYear] = useState(new Date().getFullYear())
  const [addingMonth, setAddingMonth] = useState(null)
  const [formTripId, setFormTripId] = useState("")
  const [saving, setSaving] = useState(false)

  const monthSlots = Array.from({ length: 12 }, (_, i) => ({ year, month: i }))

  const tripsById = new Map(trips.map(t => [t.id, t]))

  // departure_date is a UTC instant ("2026-07-01T00:00:00Z") — read it back with
  // the UTC getters (not local getMonth/getFullYear) so a date entered as "July"
  // always groups under July here, matching what the public site shows, no
  // matter which timezone this browser is in.
  const toursByMonth = new Map()
  for (const t of tours) {
    if (!t.departure_date) continue
    if (!tripsById.has(t.trip_id)) continue
    const d = new Date(t.departure_date)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`
    if (!toursByMonth.has(key)) toursByMonth.set(key, [])
    toursByMonth.get(key).push(t)
  }

  const openAdd = (i) => {
    setAddingMonth(i)
    setFormTripId(trips[0]?.id || "")
  }

  const handleAdd = async () => {
    if (!formTripId) { alert(t("crm.select_trip_alert", "Select a trip")); return }
    setSaving(true)
    try {
      const slot = monthSlots[addingMonth]
      const monthStart = new Date(Date.UTC(slot.year, slot.month, 1)).toISOString()
      await toursApi.create({
        trip_id: formTripId,
        departure_date: monthStart,
        return_date: monthStart,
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
    if (!window.confirm(t("crm.remove_date_confirm", "Remove this scheduled date?"))) return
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
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>{t("nav.calendar", "Calendar")}</h1>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>{t("crm.calendar_subtitle", "Shows each trip's real scheduled departures — the same dates that power \"Scheduled Open Travel Packages\" on the public trips site. Adding or removing a date here updates the trip's live availability.")}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => setYear(y => y - 1)} title="Previous year" style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, color: "#4B5563", cursor: "pointer" }}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#374151", minWidth: 48, textAlign: "center" }}>{year}</span>
          <button onClick={() => setYear(y => y + 1)} title="Next year" style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, color: "#4B5563", cursor: "pointer" }}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 24px" }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>{t("crm.loading", "Loading...")}</div>
        ) : trips.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "#9CA3AF" }}>{t("crm.no_trips_yet", "No website trips yet — add one under Trips first.")}</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {monthSlots.map((slot, i) => {
              const key = `${slot.year}-${slot.month}`
              const monthTours = toursByMonth.get(key) || []
              return (
                <div key={key} style={{ border: "1px solid #E5E7EB", borderRadius: 8, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>{t("months." + MONTH_NAMES[slot.month].toLowerCase(), MONTH_NAMES[slot.month])} {slot.year}</span>
                    <button onClick={() => openAdd(i)} title="Add trip to this month" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}>+</button>
                  </div>
                  <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, minHeight: 40 }}>
                    {monthTours.length === 0 && addingMonth !== i && (
                      <div style={{ fontSize: "0.78rem", color: "#9CA3AF", padding: "4px 2px" }}>{t("crm.nothing_scheduled", "Nothing scheduled")}</div>
                    )}
                    {monthTours.map(tour => {
                      const trip = tripsById.get(tour.trip_id)
                      return (
                        <div key={tour.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#F0FDFE", borderRadius: 6 }}>
                          <div>
                            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{trip?.destination || "Unknown trip"}</div>
                            <div style={{ fontSize: "0.72rem", color: "#6B7280" }}>{fmtDate(tour.departure_date)} · {tour.booked_slots || 0}/{tour.available_slots ?? "—"} {t("crm.booked", "booked")}</div>
                          </div>
                          <button onClick={() => handleDelete(tour.id)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={14} /></button>
                        </div>
                      )
                    })}
                    {addingMonth === i && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, padding: 8, border: "1px dashed #0EA5B7", borderRadius: 6 }}>
                        <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>{t("crm.trip", "Trip")}</label>
                        <select value={formTripId} onChange={e => setFormTripId(e.target.value)} style={{ height: 34, border: "1px solid #E5E7EB", borderRadius: 4, fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563" }}>
                          {trips.map(t => <option key={t.id} value={t.id}>{t.destination}</option>)}
                        </select>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          <button onClick={() => setAddingMonth(null)} style={{ height: 28, padding: "0 10px", background: "#fff", border: "1px solid #E5E7EB", color: "#6B7280", borderRadius: 4, fontSize: "0.75rem", cursor: "pointer", fontFamily: "inherit" }}>{t("actions.cancel", "Cancel")}</button>
                          <button onClick={handleAdd} disabled={saving} style={{ height: 28, padding: "0 10px", background: "#0EA5B7", border: "none", color: "#fff", borderRadius: 4, fontSize: "0.75rem", cursor: saving ? "default" : "pointer", fontFamily: "inherit", opacity: saving ? 0.6 : 1 }}>{saving ? t("actions.saving", "Saving...") : t("actions.save", "Save")}</button>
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
