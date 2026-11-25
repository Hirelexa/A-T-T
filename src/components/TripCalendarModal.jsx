import { useState, useEffect, useCallback } from "react"
import { X, Trash2 } from "lucide-react"
import { toursApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import DateInput from "./DateInput"
import { formatDate, isoDateToUtcMidnight } from "../utils/dates"

// DD/MM/YYYY (client request); departure dates are stored as UTC midnight.
const fmtDate = (dStr) => formatDate(dStr, "—")

// Manage the real bookable departure dates (we_travel_service Tour rows) for one
// website trip — this is what powers the "Scheduled Open Travel Packages" calendar
// on the public trips site once a date is added here.
export default function TripCalendarModal({ trip, onClose }) {
  const [departures, setDepartures] = useState([])
  const [loading, setLoading] = useState(true)
  const [departureDate, setDepartureDate] = useState("")
  const [returnDate, setReturnDate] = useState("")
  const [slots, setSlots] = useState(10)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    toursApi.list(0, 200, trip.id)
      .then(rows => setDepartures(Array.isArray(rows) ? rows : []))
      .catch(() => setDepartures([]))
      .finally(() => setLoading(false))
  }, [trip.id])

  useEffect(() => { load() }, [load])

  // Live updates: a booking/cancellation changing available/booked slots, or
  // another admin adding/removing a departure date, refreshes this instantly.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type, data }) => {
      const isTourEvent = event_type === "tour.created" || event_type === "tour.updated" || event_type === "tour.deleted"
      const isAvailabilityEvent = event_type === "availability.updated"
      if ((isTourEvent || isAvailabilityEvent) && (!data?.trip_id || data.trip_id === trip.id)) {
        load()
      }
    })
    return unsubscribe
  }, [load, trip.id])

  const handleAdd = async () => {
    if (!departureDate || !returnDate) { alert("Departure and return dates are required"); return }
    if (returnDate < departureDate) { alert("The return date must be on or after the departure date"); return }
    setSaving(true)
    try {
      await toursApi.create({
        trip_id: trip.id,
        departure_date: isoDateToUtcMidnight(departureDate),
        return_date: isoDateToUtcMidnight(returnDate),
        available_slots: Number(slots) || 0,
        status: "scheduled",
      })
      setDepartureDate("")
      setReturnDate("")
      setSlots(10)
      load()
    } catch (err) {
      alert(err.message || "Failed to add departure date")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (tourId) => {
    if (!window.confirm("Remove this scheduled date?")) return
    try {
      await toursApi.delete(tourId)
      load()
    } catch (err) {
      alert(err.message || "Failed to remove date")
    }
  }

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxHeight: "82vh", display: "flex", flexDirection: "column", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Manage Dates — {trip.title || trip.destination}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer" }}><X size={18} /></button>
        </div>
        <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: "#6B7280" }}>
          Scheduled dates added here appear on the trips website's calendar automatically.
        </p>

        <div style={{ display: "flex", gap: 10, alignItems: "flex-end", padding: 14, background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 8, marginBottom: 16, flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Departure</label>
            <DateInput aria-label="Departure date" value={departureDate} onChange={e => setDepartureDate(e.target.value)} style={{ height: 36, width: 150, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Return</label>
            <DateInput aria-label="Return date" value={returnDate} min={departureDate || undefined} onChange={e => setReturnDate(e.target.value)} style={{ height: 36, width: 150, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>Slots</label>
            <input type="number" min={0} value={slots} onChange={e => setSlots(e.target.value)} style={{ height: 36, width: 70, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
          </div>
          <button onClick={handleAdd} disabled={saving} style={{ height: 36, padding: "0 16px", background: "#2563EB", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.82rem", cursor: saving ? "default" : "pointer", fontFamily: "inherit", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Adding…" : "Add date"}
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          {loading ? (
            <div style={{ padding: 24, textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>Loading…</div>
          ) : departures.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: "#9CA3AF", fontSize: "0.85rem" }}>No scheduled dates yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {departures.map(d => (
                <div key={d.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", border: "1px solid #E5E7EB", borderRadius: 8 }}>
                  <div>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>
                      {fmtDate(d.departure_date)} → {fmtDate(d.return_date)}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "#6B7280" }}>
                      {d.booked_slots || 0}/{d.available_slots ?? "—"} booked · {d.status || "scheduled"}
                    </div>
                  </div>
                  {/* A date with bookings is never deleted from here (platform tests 25/11 #1.2). */}
                  <button
                    onClick={() => handleDelete(d.id)}
                    disabled={Number(d.booked_slots) > 0}
                    title={Number(d.booked_slots) > 0 ? "This date has bookings and cannot be removed" : "Remove this date"}
                    aria-label={Number(d.booked_slots) > 0 ? "This date has bookings and cannot be removed" : "Remove this date"}
                    style={{ background: "none", border: "none", color: Number(d.booked_slots) > 0 ? "#D1D5DB" : "#EF4444", cursor: Number(d.booked_slots) > 0 ? "not-allowed" : "pointer", padding: 0 }}
                  ><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
