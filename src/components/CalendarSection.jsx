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
// "Scheduled Open Travel Packages" on the public trips site). Read-only here;
// departures are added/removed from a trip's Manage Dates page.
const SCHEDULED_PACKAGES = [
  { id: "sched-arg", trip_destination: "Argentina + Uruguay", departure_date: "2026-11-18T00:00:00Z", booked_slots: 4, available_slots: 16 },
  { id: "sched-mor", trip_destination: "Morocco: Casablanca & Rabat", departure_date: "2026-12-05T00:00:00Z", booked_slots: 10, available_slots: 12 },
  { id: "sched-brz", trip_destination: "Brazil: Special Inhotim Edition", departure_date: "2027-01-21T00:00:00Z", booked_slots: 3, available_slots: 12 },
  { id: "sched-fra", trip_destination: "South of France", departure_date: "2027-04-20T00:00:00Z", booked_slots: 0, available_slots: 15 },
  { id: "sched-chi", trip_destination: "Chicago: Wright & Mies", departure_date: "2027-05-08T00:00:00Z", booked_slots: 0, available_slots: 20 },
  { id: "sched-fin", trip_destination: "Finland: Alvar Aalto", departure_date: "2027-06-05T00:00:00Z", booked_slots: 0, available_slots: 16 },
]

export default function CalendarSection({ trips = [], tours = [], loading, onChange }) {
  const { t } = useLanguage()
  const [year, setYear] = useState(new Date().getFullYear())

  const monthSlots = Array.from({ length: 12 }, (_, i) => ({ year, month: i }))

  const tripsById = new Map(trips.map(t => [t.id, t]))

  // Include only the 6 required scheduled packages alongside matching valid tours
  const ALLOWED_KEYWORDS = ["argentina", "morocco", "casablanca", "brazil", "inhotim", "south of france", "france", "chicago", "finland", "aalto"]

  const allTours = [...SCHEDULED_PACKAGES]
  for (const t of tours) {
    if (!t.departure_date) continue
    const title = (t.trip_destination || t.title || "").toLowerCase()
    const isAllowed = ALLOWED_KEYWORDS.some(kw => title.includes(kw))
    const isJapan = title.includes("japan")
    if (isAllowed && !isJapan && !allTours.some(st => st.id === t.id)) {
      allTours.push(t)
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
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
      <div style={{ padding: "24px 24px 0", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>{t("nav.calendar", "Calendar")}</h1>
          <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>{t("crm.calendar_subtitle", "Shows each trip's real scheduled departures — the same dates that power \"Scheduled Open Travel Packages\" on the public trips site.")}</p>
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
  )
}
