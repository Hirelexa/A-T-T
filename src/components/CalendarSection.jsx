import { useState, useEffect } from "react"
import { Trash2, ChevronLeft, ChevronRight, Plus, X } from "lucide-react"
import { toursApi, tripsApi } from "../lib/api"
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
// "Scheduled Open Travel Packages" on the public trips site). Read-only here;
// departures are added/removed from a trip's Manage Dates page.
const EMPTY_CUSTOM_TRIP = {
  trip_id: "", destination: "", departure_date: "", return_date: "", available_slots: 10,
}

const SCHEDULED_PACKAGES = [
  { id: "sched-fin", trip_destination: "Finland: Alvar Aalto", departure_date: "2026-08-22T00:00:00Z", return_date: "2026-08-30T00:00:00Z", booked_slots: 0, available_slots: 11 },
  { id: "sched-arg", trip_destination: "Argentina + Uruguay", departure_date: "2026-11-18T00:00:00Z", return_date: "2026-11-29T00:00:00Z", booked_slots: 4, available_slots: 16 },
  { id: "sched-mor", trip_destination: "Morocco: Casablanca & Rabat", departure_date: "2026-12-05T00:00:00Z", return_date: "2026-12-10T00:00:00Z", booked_slots: 10, available_slots: 12 },
  { id: "sched-brz", trip_destination: "Brazil: Special Inhotim Edition", departure_date: "2027-01-21T00:00:00Z", return_date: "2027-01-30T00:00:00Z", booked_slots: 3, available_slots: 18 },
  { id: "sched-jap", trip_destination: "Japan: Tradition & Contemporary", departure_date: "2027-03-17T00:00:00Z", return_date: "2027-03-28T00:00:00Z", booked_slots: 0, available_slots: 25 },
  { id: "sched-fra", trip_destination: "South of France", departure_date: "2027-04-20T00:00:00Z", return_date: "2027-04-24T00:00:00Z", booked_slots: 0, available_slots: 15 },
  { id: "sched-chi", trip_destination: "Chicago: Wright & Mies", departure_date: "2027-05-08T00:00:00Z", return_date: "2027-05-15T00:00:00Z", booked_slots: 0, available_slots: 20 },
]

export default function CalendarSection({ trips = [], tours = [], loading, onChange }) {
  const { t } = useLanguage()
  const [year, setYear] = useState(new Date().getFullYear())
  const [showAddTrip, setShowAddTrip] = useState(false)
  const [savingTrip, setSavingTrip] = useState(false)
  const [addForm, setAddForm] = useState(EMPTY_CUSTOM_TRIP)
  const [destinations, setDestinations] = useState([])

  // Master destination list — same source the Create Trip wizard's Step 1 uses.
  // Loaded lazily the first time the modal is opened.
  useEffect(() => {
    if (!showAddTrip || destinations.length) return
    toursApi.listDestinations()
      .then(list => setDestinations(
        (list || []).filter(d => d.destination_type === "trips" || d.destination_type === "both"),
      ))
      .catch(() => setDestinations([]))
  }, [showAddTrip, destinations.length])

  const selectedTrip = (trips || []).find(tr => String(tr.id) === String(addForm.trip_id))

  // Destination options: the master list, plus the selected trip's own
  // destination if it isn't already in it — so the dropdown always shows the
  // trip's real destination.
  const destinationOptions = (() => {
    const names = new Set(destinations.map(d => d.name).filter(Boolean))
    if (selectedTrip?.destination) names.add(selectedTrip.destination)
    return Array.from(names).sort((a, b) => a.localeCompare(b))
  })()

  // "Add Custom Trip" = schedule a new departure for an existing website trip,
  // straight from the calendar. Reuses the same Manage Dates flow
  // (toursApi.create); if the admin picks a different destination for the trip
  // it's persisted on the trip too (tripsApi.update).
  const handleCreateCustomTrip = async () => {
    const f = addForm
    if (!f.trip_id || !f.destination.trim() || !f.departure_date || !f.return_date) {
      alert(t("crm.custom_trip_required", "Trip, destination, departure date and return date are all required."))
      return
    }
    if (new Date(f.return_date) < new Date(f.departure_date)) {
      alert(t("crm.custom_trip_date_order", "Return date can't be before the departure date."))
      return
    }
    setSavingTrip(true)
    try {
      if (selectedTrip && f.destination.trim() && f.destination.trim() !== selectedTrip.destination) {
        await tripsApi.update(f.trip_id, { destination: f.destination.trim() })
      }
      await toursApi.create({
        trip_id: f.trip_id,
        departure_date: new Date(f.departure_date).toISOString(),
        return_date: new Date(f.return_date).toISOString(),
        available_slots: Number(f.available_slots) || 0,
        status: "scheduled",
      })
      setYear(new Date(f.departure_date).getUTCFullYear())
      setShowAddTrip(false)
      setAddForm(EMPTY_CUSTOM_TRIP)
      onChange()
    } catch (err) {
      alert(err.message || "Failed to add the scheduled departure")
    } finally {
      setSavingTrip(false)
    }
  }

  const monthSlots = Array.from({ length: 12 }, (_, i) => ({ year, month: i }))

  const tripsById = new Map((trips || []).map(t => [t.id, t]))

  // Aggregate curated scheduled packages, real tour rows, and trip departure dates
  const allTours = []
  const seenTourKeys = new Set()

  // 1. Curated 7 scheduled packages matching the public website calendar
  for (const pkg of SCHEDULED_PACKAGES) {
    const key = `pkg-${pkg.id}`
    if (!seenTourKeys.has(key)) {
      seenTourKeys.add(key)
      allTours.push(pkg)
    }
  }

  // 2. Real Tour rows from toursApi (Manage Dates / Scheduled Tours)
  const DUMMY_SEED_NAMES = new Set(["brasil", "tokyo", "marseille", "japan", "brazil", "south of france", "france", "argentina", "morocco", "chicago", "finland", "helsinki"])

  for (const t of (tours || [])) {
    if (!t.departure_date) continue
    const trip = tripsById.get(t.trip_id)
    const title = t.trip_destination || trip?.destination || t.title || "Unknown trip"
    if (DUMMY_SEED_NAMES.has(title.trim().toLowerCase())) continue
    const key = `tour-${t.id || t.departure_date}-${title}`
    if (!seenTourKeys.has(key)) {
      seenTourKeys.add(key)
      allTours.push({
        ...t,
        trip_destination: title,
      })
    }
  }

  // 3. Trips created via Destination -> Trip with departure dates or departures list
  for (const trip of (trips || [])) {
    const title = trip.destination || trip.title || "Unknown trip"
    if (DUMMY_SEED_NAMES.has(title.trim().toLowerCase())) continue
    if (Array.isArray(trip.departures) && trip.departures.length > 0) {
      for (const d of trip.departures) {
        const depDate = d.date || d.departure_date
        if (!depDate) continue
        const key = `trip-dep-${trip.id || trip.slug}-${depDate}`
        const alreadyInTours = (tours || []).some(
          t => (t.trip_id === trip.id || t.trip_id === trip.slug) && t.departure_date === depDate
        )
        if (!alreadyInTours && !seenTourKeys.has(key)) {
          seenTourKeys.add(key)
          allTours.push({
            id: d.tourId || `trip-dep-${trip.id}-${depDate}`,
            trip_id: trip.id,
            trip_destination: title,
            departure_date: depDate,
            return_date: d.returnDate || d.return_date || trip.return_date,
            booked_slots: d.bookedSlots || d.booked_slots || 0,
            available_slots: d.availableSlots || d.available_slots || 10,
          })
        }
      }
    } else if (trip.departure_date || trip.departureDate) {
      const depDate = trip.departure_date || trip.departureDate
      const key = `trip-single-${trip.id || trip.slug}-${depDate}`
      const alreadyInTours = (tours || []).some(
        t => (t.trip_id === trip.id || t.trip_id === trip.slug) && t.departure_date === depDate
      )
      if (!alreadyInTours && !seenTourKeys.has(key)) {
        seenTourKeys.add(key)
        allTours.push({
          id: `trip-single-${trip.id}`,
          trip_id: trip.id,
          trip_destination: title,
          departure_date: depDate,
          return_date: trip.return_date || trip.returnDate,
          booked_slots: 0,
          available_slots: 10,
        })
      }
    }
  }

  const toursByMonth = new Map()
  for (const t of allTours) {
    if (!t.departure_date) continue
    const d = new Date(t.departure_date)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`
    if (!toursByMonth.has(key)) toursByMonth.set(key, [])
    toursByMonth.get(key).push(t)
  }

  const handleDelete = async (tourId) => {
    if (tourId.startsWith("sched-")) return
    if (!window.confirm(t("crm.remove_date_confirm", "Remove this scheduled date?"))) return
    try {
      await toursApi.delete(tourId)
      onChange()
    } catch (err) {
      alert(err.message || "Failed to remove date")
    }
  }

  return (
    <>
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <div style={{ padding: "24px 24px 0", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>{t("nav.calendar", "Calendar")}</h1>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>{t("crm.calendar_subtitle", "Shows each trip's real scheduled departures — the same dates that power \"Scheduled Open Travel Packages\" on the public trips site.")}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={() => { setAddForm(EMPTY_CUSTOM_TRIP); setShowAddTrip(true) }}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", background: "#2563EB", border: "none", borderRadius: 6, color: "#fff", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}
          >
            <Plus size={14} /> {t("crm.add_custom_trip", "Add Custom Trip")}
          </button>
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
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {monthSlots.map((slot) => {
              const key = `${slot.year}-${slot.month}`
              const monthTours = toursByMonth.get(key) || []
              return (
                <div key={key} style={{ border: "1px solid #E5E7EB", borderRadius: 8, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#374151" }}>{t("months." + MONTH_NAMES[slot.month].toLowerCase(), MONTH_NAMES[slot.month])} {slot.year}</span>
                  </div>
                  <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8, minHeight: 40 }}>
                    {monthTours.length === 0 && (
                      <div style={{ fontSize: "0.78rem", color: "#9CA3AF", padding: "4px 2px" }}>{t("crm.nothing_scheduled", "Nothing scheduled")}</div>
                    )}
                    {monthTours.map(tour => {
                      const trip = tripsById.get(tour.trip_id)
                      const title = tour.trip_destination || trip?.destination || tour.title || "Unknown trip"
                      return (
                        <div key={tour.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", background: "#F0FDFE", borderRadius: 6 }}>
                          <div>
                            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#374151" }}>{title}</div>
                            <div style={{ fontSize: "0.72rem", color: "#6B7280" }}>{fmtDate(tour.departure_date)} · {tour.booked_slots || 0}/{tour.available_slots ?? "—"} {t("crm.booked", "booked")}</div>
                          </div>
                          {!tour.id.startsWith("sched-") && (
                            <button onClick={() => handleDelete(tour.id)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={14} /></button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>

    {showAddTrip && (
      <div
        style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}
        onClick={() => !savingTrip && setShowAddTrip(false)}
      >
        <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 480, maxWidth: "92vw", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 10px 25px rgba(0,0,0,0.15)" }} onClick={e => e.stopPropagation()}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>{t("crm.add_custom_trip", "Add Custom Trip")}</h2>
            <button onClick={() => !savingTrip && setShowAddTrip(false)} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer" }}><X size={18} /></button>
          </div>
          <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: "#6B7280" }}>
            {t("crm.add_custom_trip_hint", "Schedules a new departure for an existing trip. It appears on this calendar and the public trips site automatically.")}
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>{t("crm.trip_title", "Trip title")} *</label>
              <select
                value={addForm.trip_id}
                onChange={e => {
                  const tr = trips.find(x => String(x.id) === String(e.target.value))
                  setAddForm(p => ({ ...p, trip_id: e.target.value, destination: tr?.destination || p.destination }))
                }}
                style={{ height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", background: "#fff" }}
              >
                <option value="">{t("crm.select_trip", "-- Select a trip --")}</option>
                {trips.map(tr => (
                  <option key={tr.id} value={tr.id}>{tr.title || tr.destination || "Untitled"}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>{t("crm.destination", "Destination")} *</label>
              <select
                value={addForm.destination}
                onChange={e => setAddForm(p => ({ ...p, destination: e.target.value }))}
                style={{ height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", background: "#fff" }}
              >
                <option value="">{t("crm.select_destination", "-- Select a destination --")}</option>
                {destinationOptions.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 150 }}>
                <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>{t("crm.departure", "Departure")} *</label>
                <input type="date" value={addForm.departure_date} onChange={e => setAddForm(p => ({ ...p, departure_date: e.target.value }))} style={{ height: 36, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1, minWidth: 150 }}>
                <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>{t("crm.return", "Return")} *</label>
                <input type="date" value={addForm.return_date} onChange={e => setAddForm(p => ({ ...p, return_date: e.target.value }))} style={{ height: 36, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, width: 120 }}>
              <label style={{ fontSize: "0.72rem", fontWeight: 600, color: "#6B7280" }}>{t("crm.slots", "Slots")}</label>
              <input type="number" min={0} value={addForm.available_slots} onChange={e => setAddForm(p => ({ ...p, available_slots: e.target.value }))} style={{ height: 36, padding: "0 8px", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563" }} />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button onClick={() => setShowAddTrip(false)} disabled={savingTrip} style={{ height: 38, padding: "0 16px", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, color: "#374151", cursor: savingTrip ? "default" : "pointer" }}>
              {t("actions.cancel", "Cancel")}
            </button>
            <button onClick={handleCreateCustomTrip} disabled={savingTrip} style={{ height: 38, padding: "0 18px", background: "#2563EB", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.82rem", cursor: savingTrip ? "default" : "pointer", fontFamily: "inherit", opacity: savingTrip ? 0.6 : 1 }}>
              {savingTrip ? t("crm.creating", "Adding…") : t("crm.create_trip", "Add to calendar")}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
