import { useState, useEffect, useCallback } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { toursApi, tripsApi, guidesApi, resourcesApi, isAdmin } from "../lib/api"

const CATEGORIES = [
  { id: "resource-list",     label: "Resource List" },
  { id: "resource-calendar", label: "Resource Calendar" },
  { id: "tours",             label: "Tours" },
  { id: "destinations",      label: "Destinations" },
]

const TOUR_STATUSES = ["scheduled", "confirmed", "in_progress", "completed", "cancelled"]

const inputStyle = { width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }
const labelStyle = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: "#4B5563", marginBottom: 6 }
const fieldWrap  = { marginBottom: 16 }

function emptyTourForm() {
  return { trip_id: "", departure_date: "", return_date: "", status: "scheduled", available_slots: "" }
}

function emptyResourceForm() {
  return { trip_id: "", name: "", quantity: "1", capacity: "", shareable: false }
}

function toDateInput(value) {
  if (!value) return ""
  return String(value).slice(0, 10)
}

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#0EA5B7" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

function StepIcon({ children, bg, border }) {
  return (
    <div style={{ width: 96, height: 96, borderRadius: "50%", background: bg, border: `1px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, fontSize: "2.5rem" }}>
      {children}
    </div>
  )
}

import { AnimatePresence } from "framer-motion"

export default function InventoryPage() {
  const [activeCategory, setActiveCategory] = useState("resource-list")
  const admin = isAdmin()

  // Toast
  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  // ── Shared ───────────────────────────────────────────────
  const [trips, setTrips] = useState([])

  // ── Resources ──────────────────────────────────────────
  const [resources, setResources] = useState([])
  const [resourcesLoading, setResourcesLoading] = useState(false)
  const [resourceModalOpen, setResourceModalOpen] = useState(false)
  const [editingResourceId, setEditingResourceId] = useState(null)
  const [resourceForm, setResourceForm] = useState(emptyResourceForm())
  const [resourceSubmitting, setResourceSubmitting] = useState(false)
  const [resourceError, setResourceError] = useState("")
  const [deletingResourceId, setDeletingResourceId] = useState(null)

  const fetchResources = useCallback(() => {
    setResourcesLoading(true)
    resourcesApi.list()
      .then(data => setResources(data || []))
      .catch(() => setResources([]))
      .finally(() => setResourcesLoading(false))
  }, [])

  // ── Tours ──────────────────────────────────────────────
  const [tours, setTours] = useState([])
  const [toursLoading, setToursLoading] = useState(false)
  const [guides, setGuides] = useState([])

  const [tourModalOpen, setTourModalOpen] = useState(false)
  const [editingTourId, setEditingTourId] = useState(null)
  const [tourForm, setTourForm] = useState(emptyTourForm())
  const [tourSubmitting, setTourSubmitting] = useState(false)
  const [tourError, setTourError] = useState("")
  const [deletingTourId, setDeletingTourId] = useState(null)

  const [assignModalTourId, setAssignModalTourId] = useState(null)
  const [assignGuideId, setAssignGuideId] = useState("")
  const [assignSubmitting, setAssignSubmitting] = useState(false)

  const fetchTours = useCallback(() => {
    setToursLoading(true)
    toursApi.list()
      .then(data => setTours(data || []))
      .catch(() => setTours([]))
      .finally(() => setToursLoading(false))
  }, [])

  useEffect(() => {
    if (activeCategory === "resource-list") {
      fetchResources()
      tripsApi.list().then(data => setTrips(data || [])).catch(() => setTrips([]))
    } else if (activeCategory === "tours") {
      fetchTours()
      tripsApi.list().then(data => setTrips(data || [])).catch(() => setTrips([]))
      guidesApi.list().then(data => setGuides(data || [])).catch(() => setGuides([]))
    }
  }, [activeCategory, fetchResources, fetchTours])

  const openCreateResource = () => {
    setEditingResourceId(null)
    setResourceForm(emptyResourceForm())
    setResourceError("")
    setResourceModalOpen(true)
  }

  const openEditResource = (resource) => {
    setEditingResourceId(resource.id)
    setResourceForm({
      trip_id: resource.trip_id || "",
      name: resource.name || "",
      quantity: String(resource.quantity ?? 1),
      capacity: resource.capacity != null ? String(resource.capacity) : "",
      shareable: !!resource.shareable,
    })
    setResourceError("")
    setResourceModalOpen(true)
  }

  const handleSubmitResource = () => {
    if (!resourceForm.name.trim()) { setResourceError("Please enter a resource name."); return }
    if (resourceForm.quantity === "" || Number(resourceForm.quantity) < 1) { setResourceError("Please enter a quantity of at least 1."); return }

    const payload = {
      trip_id: resourceForm.trip_id || null,
      resource_type: "accommodation",
      name: resourceForm.name.trim(),
      quantity: Number(resourceForm.quantity),
      capacity: resourceForm.capacity !== "" ? Number(resourceForm.capacity) : null,
      shareable: resourceForm.shareable,
    }

    setResourceSubmitting(true)
    setResourceError("")
    const req = editingResourceId ? resourcesApi.update(editingResourceId, payload) : resourcesApi.create(payload)
    req
      .then(() => {
        setResourceModalOpen(false)
        showToast(editingResourceId ? "Resource updated successfully!" : "Resource created successfully!")
        fetchResources()
      })
      .catch(err => setResourceError(err.message || "Failed to save resource."))
      .finally(() => setResourceSubmitting(false))
  }

  const handleDeleteResource = (resource) => {
    if (!window.confirm(`Delete "${resource.name}"? This cannot be undone.`)) return
    setDeletingResourceId(resource.id)
    resourcesApi.delete(resource.id)
      .then(() => { showToast("Resource deleted."); fetchResources() })
      .catch(err => showToast(err.message || "Failed to delete resource.", "error"))
      .finally(() => setDeletingResourceId(null))
  }

  const openCreateTour = () => {
    setEditingTourId(null)
    setTourForm(emptyTourForm())
    setTourError("")
    setTourModalOpen(true)
  }

  const openEditTour = (tour) => {
    setEditingTourId(tour.id)
    setTourForm({
      trip_id: tour.trip_id || "",
      departure_date: toDateInput(tour.departure_date),
      return_date: toDateInput(tour.return_date),
      status: tour.status || "scheduled",
      available_slots: tour.available_slots ?? "",
    })
    setTourError("")
    setTourModalOpen(true)
  }

  const handleSubmitTour = () => {
    if (!tourForm.trip_id) { setTourError("Please select a trip."); return }
    if (!tourForm.departure_date) { setTourError("Please select a departure date."); return }
    if (!tourForm.return_date) { setTourError("Please select a return date."); return }
    if (tourForm.available_slots === "" || Number(tourForm.available_slots) < 0) { setTourError("Please enter available slots."); return }

    const payload = {
      trip_id: tourForm.trip_id,
      departure_date: tourForm.departure_date,
      return_date: tourForm.return_date,
      status: tourForm.status,
      available_slots: Number(tourForm.available_slots),
    }

    setTourSubmitting(true)
    setTourError("")
    const req = editingTourId ? toursApi.update(editingTourId, payload) : toursApi.create(payload)
    req
      .then(() => {
        setTourModalOpen(false)
        showToast(editingTourId ? "Tour updated successfully!" : "Tour created successfully!")
        fetchTours()
      })
      .catch(err => setTourError(err.message || "Failed to save tour."))
      .finally(() => setTourSubmitting(false))
  }

  const handleDeleteTour = (tour) => {
    if (!window.confirm(`Delete this tour (departing ${toDateInput(tour.departure_date)})? This cannot be undone.`)) return
    setDeletingTourId(tour.id)
    toursApi.delete(tour.id)
      .then(() => { showToast("Tour deleted."); fetchTours() })
      .catch(err => showToast(err.message || "Failed to delete tour.", "error"))
      .finally(() => setDeletingTourId(null))
  }

  const openAssignGuide = (tour) => {
    setAssignModalTourId(tour.id)
    setAssignGuideId(tour.guide_id || "")
  }

  const handleAssignGuide = () => {
    if (!assignGuideId) { showToast("Please select a guide.", "error"); return }
    setAssignSubmitting(true)
    toursApi.assignGuide(assignModalTourId, assignGuideId)
      .then(() => {
        setAssignModalTourId(null)
        showToast("Guide assigned successfully!")
        fetchTours()
      })
      .catch(err => showToast(err.message || "Failed to assign guide.", "error"))
      .finally(() => setAssignSubmitting(false))
  }

  // ── Destinations ───────────────────────────────────────
  const [destinations, setDestinations] = useState([])
  const [destinationsLoading, setDestinationsLoading] = useState(false)
  const [destModalOpen, setDestModalOpen] = useState(false)
  const [destForm, setDestForm] = useState({ name: "", country: "", region: "", description: "", cover_image: "" })
  const [destSubmitting, setDestSubmitting] = useState(false)
  const [destError, setDestError] = useState("")

  const fetchDestinations = useCallback(() => {
    setDestinationsLoading(true)
    toursApi.listDestinations()
      .then(data => setDestinations(data || []))
      .catch(() => setDestinations([]))
      .finally(() => setDestinationsLoading(false))
  }, [])

  useEffect(() => {
    if (activeCategory === "destinations") fetchDestinations()
  }, [activeCategory, fetchDestinations])

  const openCreateDestination = () => {
    setDestForm({ name: "", country: "", region: "", description: "", cover_image: "" })
    setDestError("")
    setDestModalOpen(true)
  }

  const handleSubmitDestination = () => {
    if (!destForm.name.trim()) { setDestError("Please enter a destination name."); return }
    if (!destForm.country.trim()) { setDestError("Please enter a country."); return }

    setDestSubmitting(true)
    setDestError("")
    toursApi.createDestination({
      name: destForm.name.trim(),
      country: destForm.country.trim(),
      region: destForm.region.trim() || undefined,
      description: destForm.description.trim() || undefined,
      cover_image: destForm.cover_image.trim() || undefined,
    })
      .then(() => {
        setDestModalOpen(false)
        showToast("Destination created successfully!")
        fetchDestinations()
      })
      .catch(err => setDestError(err.message || "Failed to create destination."))
      .finally(() => setDestSubmitting(false))
  }

  const tripLabel = (tripId) => {
    const t = trips.find(t => t.id === tripId)
    return t ? `${t.title}${t.destination ? " — " + t.destination : ""}` : tripId
  }

  const guideLabel = (guide) => {
    const detail = guide.languages || guide.specializations || guide.bio
    return `${detail ? detail : "Guide"} · ★${Number(guide.rating || 0).toFixed(1)}`
  }

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "48px 24px 24px" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                  {cat.label}
                  {active && <span style={{ color: "#9CA3AF", fontSize: "0.72rem" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px" }}>
        {activeCategory === "resource-list" ? (
          <div style={{ maxWidth: 960, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", margin: 0 }}>Resource list</h1>
              {admin && resources.length > 0 && (
                <button onClick={openCreateResource} style={{ height: 36, padding: "0 16px", borderRadius: 4, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                  + Create New resource
                </button>
              )}
            </div>

            {resourcesLoading ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: "#9CA3AF" }}>Loading resources…</div>
            ) : resources.length === 0 ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                {/* Empty state */}
                <div style={{ padding: 48, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                  <h3 style={{ fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 700, color: "#1F2937", marginBottom: 8 }}>Welcome to Inventory!</h3>
                  <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#6B7280", marginBottom: 48, maxWidth: 420 }}>
                    Using resources helps you to manage room inventory across trips and packages.
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 32, marginBottom: 48, width: "100%", maxWidth: 700 }}>
                    {[
                      { icon: "🏠", bg: "#F0FDFA", border: "#CCFBF1", title: "Create a resource", desc: "Describe your resource and define if it can be shared among bookings." },
                      { icon: "→", arrow: true },
                      { icon: "🗺", bg: "#E0F2FE", border: "#BAE6FD", title: "Connect resources to a trip", desc: "Attach your resource to any packages created within your trips." },
                      { icon: "→", arrow: true },
                      { icon: "📅", bg: "#F3F4F6", border: "#E5E7EB", title: "Manage resource availability", desc: "View resources by type, including quantity and capacity." },
                    ].map((step, i) => (
                      step.arrow ? (
                        <span key={i} style={{ fontSize: "1.25rem", color: "#9CA3AF" }}>→</span>
                      ) : (
                        <div key={i} style={{ flex: 1, maxWidth: 200, display: "flex", flexDirection: "column", alignItems: "center" }}>
                          <StepIcon bg={step.bg} border={step.border}>{step.icon}</StepIcon>
                          <h4 style={{ fontFamily: "inherit", fontWeight: 700, fontSize: "0.82rem", color: "#1F2937", marginBottom: 8, textAlign: "center" }}>{step.title}</h4>
                          <p style={{ fontFamily: "inherit", fontSize: "0.72rem", color: "#6B7280", textAlign: "center", lineHeight: 1.5 }}>{step.desc}</p>
                        </div>
                      )
                    ))}
                  </div>

                  {admin && (
                    <button onClick={openCreateResource} style={{ height: 40, padding: "0 24px", border: "1.5px solid #0EA5B7", borderRadius: 4, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
                      + Create a resource
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 700, borderCollapse: "collapse", fontSize: "0.85rem", color: "#4B5563" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #E5E7EB", background: "#F9FAFB" }}>
                      {["Resource name", "Trip", "Quantity", "Capacity", "Shareable", ""].map(h => (
                        <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontSize: "0.8rem" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {resources.map(resource => (
                      <tr key={resource.id} style={{ borderBottom: "1px solid #E5E7EB" }}>
                        <td style={{ padding: "16px" }}>{resource.name}</td>
                        <td style={{ padding: "16px" }}>{resource.trip_id ? tripLabel(resource.trip_id) : <span style={{ color: "#9CA3AF" }}>Unlinked</span>}</td>
                        <td style={{ padding: "16px" }}>{resource.quantity ?? 0}</td>
                        <td style={{ padding: "16px" }}>{resource.capacity ?? "—"}</td>
                        <td style={{ padding: "16px" }}>{resource.shareable ? "Yes" : "No"}</td>
                        <td style={{ padding: "16px", textAlign: "right", whiteSpace: "nowrap" }}>
                          {admin && (
                            <>
                              <button onClick={() => openEditResource(resource)} style={{ marginRight: 8, height: 30, padding: "0 12px", borderRadius: 4, border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, cursor: "pointer" }}>
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteResource(resource)}
                                disabled={deletingResourceId === resource.id}
                                style={{ height: 30, padding: "0 12px", borderRadius: 4, border: "1px solid #EF4444", background: "#fff", color: "#EF4444", fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, cursor: deletingResourceId === resource.id ? "default" : "pointer" }}
                              >
                                {deletingResourceId === resource.id ? "…" : "Delete"}
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeCategory === "tours" ? (
          <div style={{ maxWidth: 1100, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", margin: 0 }}>Tours</h1>
              {admin && (
                <button onClick={openCreateTour} style={{ height: 38, padding: "0 18px", borderRadius: 4, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                  + Create New Tour
                </button>
              )}
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 800, borderCollapse: "collapse", fontSize: "0.85rem", color: "#4B5563" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #E5E7EB", background: "#F9FAFB" }}>
                    {["Trip", "Departure", "Return", "Status", "Slots", "Guide", ""].map(h => (
                      <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontSize: "0.8rem" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {toursLoading ? (
                    <tr><td colSpan={7} style={{ padding: "48px 16px", textAlign: "center", color: "#9CA3AF" }}>Loading tours…</td></tr>
                  ) : tours.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: "48px 16px", textAlign: "center", color: "#9CA3AF" }}>No tours yet.</td></tr>
                  ) : tours.map(tour => {
                    const guide = guides.find(g => g.id === tour.guide_id)
                    return (
                      <tr key={tour.id} style={{ borderBottom: "1px solid #E5E7EB" }}>
                        <td style={{ padding: "16px" }}>{tripLabel(tour.trip_id)}</td>
                        <td style={{ padding: "16px" }}>{toDateInput(tour.departure_date)}</td>
                        <td style={{ padding: "16px" }}>{toDateInput(tour.return_date)}</td>
                        <td style={{ padding: "16px" }}>
                          <span style={{ background: "#F0FDFA", color: "#0EA5B7", padding: "3px 10px", borderRadius: 12, fontSize: "0.76rem", fontWeight: 600, textTransform: "capitalize" }}>{tour.status}</span>
                        </td>
                        <td style={{ padding: "16px" }}>{tour.booked_slots ?? 0} / {tour.available_slots ?? 0}</td>
                        <td style={{ padding: "16px" }}>{guide ? guideLabel(guide) : <span style={{ color: "#9CA3AF" }}>Unassigned</span>}</td>
                        <td style={{ padding: "16px", textAlign: "right", whiteSpace: "nowrap" }}>
                          {admin && (
                            <>
                              <button onClick={() => openAssignGuide(tour)} style={{ marginRight: 8, height: 30, padding: "0 12px", borderRadius: 4, border: "1px solid #0EA5B7", background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, cursor: "pointer" }}>
                                Assign Guide
                              </button>
                              <button onClick={() => openEditTour(tour)} style={{ marginRight: 8, height: 30, padding: "0 12px", borderRadius: 4, border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, cursor: "pointer" }}>
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteTour(tour)}
                                disabled={deletingTourId === tour.id}
                                style={{ height: 30, padding: "0 12px", borderRadius: 4, border: "1px solid #EF4444", background: "#fff", color: "#EF4444", fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, cursor: deletingTourId === tour.id ? "default" : "pointer" }}
                              >
                                {deletingTourId === tour.id ? "…" : "Delete"}
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeCategory === "destinations" ? (
          <div style={{ maxWidth: 1100, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", margin: 0 }}>Destinations</h1>
              {admin && (
                <button onClick={openCreateDestination} style={{ height: 38, padding: "0 18px", borderRadius: 4, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                  + New Destination
                </button>
              )}
            </div>

            {destinationsLoading ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: "#9CA3AF" }}>Loading destinations…</div>
            ) : destinations.length === 0 ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, padding: "60px 24px", textAlign: "center", color: "#9CA3AF", fontSize: "0.88rem" }}>
                No destinations yet.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
                {destinations.map(dest => (
                  <div key={dest.id} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                    {dest.cover_image && (
                      <img src={dest.cover_image} alt={dest.name} style={{ width: "100%", height: 130, objectFit: "cover", display: "block" }} />
                    )}
                    <div style={{ padding: 16 }}>
                      <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", margin: "0 0 4px 0" }}>{dest.name}</h3>
                      <p style={{ fontSize: "0.8rem", color: "#6B7280", margin: "0 0 8px 0" }}>
                        {dest.region ? `${dest.region}, ` : ""}{dest.country}
                      </p>
                      {dest.description && <p style={{ fontSize: "0.8rem", color: "#9CA3AF", margin: 0, lineHeight: 1.5 }}>{dest.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {CATEGORIES.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <AnimatePresence>
        {resourceModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
             <div style={{ width: 600, background: "#fff", borderRadius: 12, display: "flex", flexDirection: "column", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 32px", borderBottom: "1px solid #E5E7EB" }}>
                   <h2 style={{ fontSize: "1.25rem", fontWeight: 600, color: "#4B5563", margin: 0, fontFamily: "inherit" }}>{editingResourceId ? "Edit resource" : "Create a new resource"}</h2>
                   <button onClick={() => setResourceModalOpen(false)} style={{ background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
                </div>

                <div style={{ padding: "32px", overflowY: "auto", maxHeight: "70vh" }}>
                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Resource type</label>
                      <div style={{ fontSize: "0.95rem", color: "#4B5563", fontWeight: 600 }}>Accommodation</div>
                   </div>

                   <div style={{ background: "#F0FDFA", border: "1.5px solid #0EA5B7", borderRadius: 6, padding: 16, display: "flex", gap: 12, marginBottom: 24 }}>
                      <div style={{ color: "#0EA5B7", fontSize: "1.1rem" }}>ⓘ</div>
                      <div style={{ fontSize: "0.85rem", color: "#4B5563", lineHeight: 1.5 }}>
                         Rooms are booked for the full trip duration. E.g. a trip from Aug 1-4 blocks a room Aug 1 with a checkout on Aug 4. It's available for new bookings on Aug 4.
                      </div>
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Connect to a trip (optional)</label>
                      <select value={resourceForm.trip_id} onChange={e => setResourceForm(f => ({ ...f, trip_id: e.target.value }))} style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }}>
                         <option value="">No trip — general resource</option>
                         {trips.map(t => <option key={t.id} value={t.id}>{t.title}{t.destination ? ` — ${t.destination}` : ""}</option>)}
                      </select>
                      <p style={{ fontSize: "0.75rem", color: "#9CA3AF", marginTop: 6 }}>Resources linked to a trip show up as Hotels on that trip's public page.</p>
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Resource name</label>
                      <input value={resourceForm.name} onChange={e => setResourceForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Nuqui lodge - Double rooms" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }} />
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Quantity</label>
                      <input type="number" min="1" value={resourceForm.quantity} onChange={e => setResourceForm(f => ({ ...f, quantity: e.target.value }))} placeholder="Number of rooms" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }} />
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Capacity</label>
                      <input type="number" min="0" value={resourceForm.capacity} onChange={e => setResourceForm(f => ({ ...f, capacity: e.target.value }))} placeholder="Max. number of participants per room" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }} />
                   </div>

                   <div style={{ marginBottom: 8 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#4B5563", marginBottom: 12 }}>Can this room be shared between participants from different bookings (dorm style)?</label>
                      <div style={{ display: "flex", border: "1px solid #E5E7EB", borderRadius: 6, width: "fit-content", overflow: "hidden" }}>
                         <button onClick={() => setResourceForm(f => ({ ...f, shareable: true }))} style={{ padding: "8px 20px", background: resourceForm.shareable ? "#0EA5B7" : "#fff", color: resourceForm.shareable ? "#fff" : "#4B5563", border: "none", fontSize: "0.85rem", cursor: "pointer" }}>Yes</button>
                         <button onClick={() => setResourceForm(f => ({ ...f, shareable: false }))} style={{ padding: "8px 20px", background: !resourceForm.shareable ? "#0EA5B7" : "#fff", color: !resourceForm.shareable ? "#fff" : "#4B5563", border: "none", borderLeft: "1px solid #E5E7EB", fontSize: "0.85rem", cursor: "pointer" }}>No</button>
                      </div>
                   </div>

                   {resourceError && <p style={{ color: "#EF4444", fontSize: "0.83rem", marginTop: 16, marginBottom: 0 }}>{resourceError}</p>}
                </div>

                <div style={{ padding: "20px 32px", borderTop: "1px solid #E5E7EB", display: "flex", justifyContent: "space-between", background: "#F9FAFB" }}>
                   <button onClick={() => setResourceModalOpen(false)} style={{ height: 40, padding: "0 24px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Cancel</button>
                   <button
                     onClick={handleSubmitResource}
                     disabled={resourceSubmitting}
                     style={{ height: 40, padding: "0 32px", background: resourceSubmitting ? "#9CA3AF" : "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: resourceSubmitting ? "default" : "pointer" }}
                   >
                     {resourceSubmitting ? "Saving…" : editingResourceId ? "Save changes" : "Create"}
                   </button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

      {/* Create / Edit Tour Modal */}
      {tourModalOpen && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 520, background: "#fff", borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", position: "relative", padding: 32 }}>
            <button onClick={() => setTourModalOpen(false)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.4rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 600, color: "#4B5563", marginBottom: 24, fontFamily: "inherit" }}>
              {editingTourId ? "Edit tour" : "Create a new tour"}
            </h2>

            <div style={fieldWrap}>
              <label style={labelStyle}>Trip <span style={{ color: "#EF4444" }}>*</span></label>
              <select value={tourForm.trip_id} onChange={e => setTourForm(f => ({ ...f, trip_id: e.target.value }))} style={inputStyle}>
                <option value="">Select a trip…</option>
                {trips.map(t => <option key={t.id} value={t.id}>{t.title}{t.destination ? ` — ${t.destination}` : ""}</option>)}
              </select>
            </div>

            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ ...fieldWrap, flex: 1 }}>
                <label style={labelStyle}>Departure date <span style={{ color: "#EF4444" }}>*</span></label>
                <input type="date" value={tourForm.departure_date} onChange={e => setTourForm(f => ({ ...f, departure_date: e.target.value }))} style={inputStyle} />
              </div>
              <div style={{ ...fieldWrap, flex: 1 }}>
                <label style={labelStyle}>Return date <span style={{ color: "#EF4444" }}>*</span></label>
                <input type="date" value={tourForm.return_date} onChange={e => setTourForm(f => ({ ...f, return_date: e.target.value }))} style={inputStyle} />
              </div>
            </div>

            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ ...fieldWrap, flex: 1 }}>
                <label style={labelStyle}>Status</label>
                <select value={tourForm.status} onChange={e => setTourForm(f => ({ ...f, status: e.target.value }))} style={inputStyle}>
                  {TOUR_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div style={{ ...fieldWrap, flex: 1 }}>
                <label style={labelStyle}>Available slots <span style={{ color: "#EF4444" }}>*</span></label>
                <input type="number" min="0" value={tourForm.available_slots} onChange={e => setTourForm(f => ({ ...f, available_slots: e.target.value }))} placeholder="e.g. 12" style={inputStyle} />
              </div>
            </div>

            {tourError && <p style={{ color: "#EF4444", fontSize: "0.83rem", marginTop: 4, marginBottom: 0 }}>{tourError}</p>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24 }}>
              <button onClick={() => setTourModalOpen(false)} style={{ height: 40, padding: "0 20px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button
                onClick={handleSubmitTour}
                disabled={tourSubmitting}
                style={{ height: 40, padding: "0 24px", background: tourSubmitting ? "#9CA3AF" : "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: tourSubmitting ? "default" : "pointer", fontFamily: "inherit" }}
              >
                {tourSubmitting ? "Saving…" : editingTourId ? "Save changes" : "Create tour"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Guide Modal */}
      {assignModalTourId && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 420, background: "#fff", borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", position: "relative", padding: 32 }}>
            <button onClick={() => setAssignModalTourId(null)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.4rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 20, fontFamily: "inherit" }}>Assign a guide</h2>

            <div style={fieldWrap}>
              <label style={labelStyle}>Guide <span style={{ color: "#EF4444" }}>*</span></label>
              <select value={assignGuideId} onChange={e => setAssignGuideId(e.target.value)} style={inputStyle}>
                <option value="">Select a guide…</option>
                {guides.map(g => <option key={g.id} value={g.id}>{guideLabel(g)}</option>)}
              </select>
              {guides.length === 0 && <p style={{ fontSize: "0.78rem", color: "#9CA3AF", marginTop: 8 }}>No guides available yet.</p>}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
              <button onClick={() => setAssignModalTourId(null)} style={{ height: 40, padding: "0 20px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button
                onClick={handleAssignGuide}
                disabled={assignSubmitting}
                style={{ height: 40, padding: "0 24px", background: assignSubmitting ? "#9CA3AF" : "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: assignSubmitting ? "default" : "pointer", fontFamily: "inherit" }}
              >
                {assignSubmitting ? "Assigning…" : "Assign"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Destination Modal */}
      {destModalOpen && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 520, background: "#fff", borderRadius: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", position: "relative", padding: 32, maxHeight: "88vh", overflowY: "auto" }}>
            <button onClick={() => setDestModalOpen(false)} style={{ position: "absolute", top: 24, right: 24, background: "none", border: "none", fontSize: "1.4rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
            <h2 style={{ fontSize: "1.2rem", fontWeight: 600, color: "#4B5563", marginBottom: 24, fontFamily: "inherit" }}>New destination</h2>

            <div style={fieldWrap}>
              <label style={labelStyle}>Name <span style={{ color: "#EF4444" }}>*</span></label>
              <input value={destForm.name} onChange={e => setDestForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Bali" style={inputStyle} />
            </div>

            <div style={{ display: "flex", gap: 16 }}>
              <div style={{ ...fieldWrap, flex: 1 }}>
                <label style={labelStyle}>Country <span style={{ color: "#EF4444" }}>*</span></label>
                <input value={destForm.country} onChange={e => setDestForm(f => ({ ...f, country: e.target.value }))} placeholder="e.g. Indonesia" style={inputStyle} />
              </div>
              <div style={{ ...fieldWrap, flex: 1 }}>
                <label style={labelStyle}>Region</label>
                <input value={destForm.region} onChange={e => setDestForm(f => ({ ...f, region: e.target.value }))} placeholder="e.g. Southeast Asia" style={inputStyle} />
              </div>
            </div>

            <div style={fieldWrap}>
              <label style={labelStyle}>Description</label>
              <textarea value={destForm.description} onChange={e => setDestForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Describe this destination…" style={{ ...inputStyle, height: "auto", padding: "10px 12px", resize: "vertical" }} />
            </div>

            <div style={fieldWrap}>
              <label style={labelStyle}>Cover image URL</label>
              <input value={destForm.cover_image} onChange={e => setDestForm(f => ({ ...f, cover_image: e.target.value }))} placeholder="https://…" style={inputStyle} />
            </div>

            {destError && <p style={{ color: "#EF4444", fontSize: "0.83rem", marginTop: 4, marginBottom: 0 }}>{destError}</p>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24 }}>
              <button onClick={() => setDestModalOpen(false)} style={{ height: 40, padding: "0 20px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button
                onClick={handleSubmitDestination}
                disabled={destSubmitting}
                style={{ height: 40, padding: "0 24px", background: destSubmitting ? "#9CA3AF" : "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: destSubmitting ? "default" : "pointer", fontFamily: "inherit" }}
              >
                {destSubmitting ? "Creating…" : "Create destination"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 10000, background: toast.type === "error" ? "#EF4444" : "#22C55E", color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
          {toast.message}
        </div>
      )}

    </DashboardShell>
  )
}
