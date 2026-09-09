import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { tripsApi, toursApi, uploadsApi } from "../lib/api"

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff",
  green: "#22C55E", red: "#EF4444",
}

const th = { padding: "14px 20px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.78rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "16px 20px", fontFamily: "inherit" }
const emptyTd = { padding: "48px 20px", textAlign: "center", color: C.subtle, fontFamily: "inherit" }
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const textarea = { ...input, height: "auto", padding: "10px 12px", resize: "vertical" }
const fieldWrap = { marginBottom: 16 }
const submitBtn = (disabled) => ({ height: 42, padding: "0 24px", borderRadius: 6, background: disabled ? "#9CA3AF" : C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })
const cancelBtn = { height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: `1px solid ${C.border}`, cursor: "pointer" }
const linkBtn = { background: "none", border: "none", color: C.primary, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", padding: "6px 10px" }
const dangerLinkBtn = { ...linkBtn, color: C.red }

function emptyForm() {
  return { title: "", city: "", duration: "4h", min_pax: 1, max_pax: 25, description: "", cover_image: "", gallery: [], customizable: true }
}

export default function CreateTourPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [destinations, setDestinations] = useState([])
  const [categories, setCategories] = useState(["Private Tour", "Shared Group", "Architectural Talk", "Educational Workshop"])
  const [tours, setTours] = useState([])
  const [loading, setLoading] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [galleryUrlInput, setGalleryUrlInput] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [uploadingHero, setUploadingHero] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [destSearch, setDestSearch] = useState("")
  const [isOpenDest, setIsOpenDest] = useState(false)
  const destDropdownRef = useRef(null)

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchTours = useCallback(() => {
    setLoading(true)
    tripsApi.list()
      .then(data => setTours((data || []).filter(t => t.status !== "draft")))
      .catch(() => setTours([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetchTours()
    toursApi.listDestinations()
      .then(data => {
        const tourDestinations = (data || []).filter(dest => dest.destination_type === "tours" || dest.destination_type === "both")
        setDestinations(tourDestinations)
      })
      .catch(() => setDestinations([]))
    tripsApi.listCategories().then(data => {
      const defaults = ["Private Tour", "Shared Group", "Architectural Talk", "Educational Workshop"]
      const combined = Array.from(new Set([...defaults, ...(data || [])]))
      setCategories(combined)
    }).catch(() => {})
  }, [fetchTours])

  useEffect(() => {
    function handleClickOutside(event) {
      if (destDropdownRef.current && !destDropdownRef.current.contains(event.target)) {
        setIsOpenDest(false)
        setDestSearch(form.city || "")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [form.city])

  async function handleHeroChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploadingHero(true)
    try {
      const { url } = await uploadsApi.upload(file)
      setForm(f => ({ ...f, cover_image: url }))
    } catch {
      showToast("Hero image upload failed.", "error")
    } finally {
      setUploadingHero(false)
      e.target.value = ""
    }
  }

  async function handleGalleryChange(e) {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    setUploadingGallery(true)
    try {
      const results = await Promise.all(files.map(file => uploadsApi.upload(file)))
      setForm(f => ({ ...f, gallery: [...f.gallery, ...results.map(r => r.url)] }))
    } catch {
      showToast("Gallery upload failed.", "error")
    } finally {
      setUploadingGallery(false)
      e.target.value = ""
    }
  }

  function handleAddGalleryUrl() {
    if (!galleryUrlInput.trim()) return
    const url = galleryUrlInput.trim()
    setForm(f => ({ ...f, gallery: [...f.gallery, url] }))
    setGalleryUrlInput("")
  }

  function removeGalleryImage(idx) {
    setForm(f => ({ ...f, gallery: f.gallery.filter((_, i) => i !== idx) }))
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setGalleryUrlInput("")
    setDestSearch("")
    setIsOpenDest(false)
    setError("")
  }

  function startEdit(tour) {
    setEditingId(tour.id)
    let gallery = []
    if (tour.trip_metadata) {
      try {
        const meta = JSON.parse(tour.trip_metadata)
        gallery = meta.gallery || []
      } catch (e) {
        console.error("Failed to parse trip metadata", e)
      }
    }
    setForm({
      title: tour.title || "",
      city: tour.destination || "",
      min_pax: tour.min_pax || 1,
      max_pax: tour.max_pax || 25,
      description: tour.description || "",
      cover_image: tour.cover_image || "",
      gallery: gallery,
      customizable: tour.customizable !== false,
      duration: tour.duration || (tour.duration_days && tour.duration_days > 1 ? `${tour.duration_days} Days` : "4h"),
    })
    setDestSearch(tour.destination || "")
    setIsOpenDest(false)
    setGalleryUrlInput("")
    setError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleSubmit = () => {
    if (!form.title.trim()) { setError("Please enter a tour title."); return }
    if (!form.city.trim()) { setError("Please select a city."); return }
    if (!form.cover_image) { setError("Please provide a hero image or image URL."); return }
    if (!form.description.trim()) { setError("Please enter a description."); return }

    setSubmitting(true)
    setError("")

    const payload = {
      title: form.title.trim(),
      destination: form.city.trim(),
      description: form.description.trim(),
      cover_image: form.cover_image,
      duration_days: null,
      duration: form.duration.trim() || null,
      min_pax: form.min_pax ? Number(form.min_pax) : null,
      max_pax: form.max_pax ? Number(form.max_pax) : null,
      customizable: !!form.customizable,
      // tripType: "tour" keeps this off the artchitectours-grid-journey (site=trip)
      // catalogue — without it, trip_metadata defaults to "both" server-side and
      // the tour leaks into /catalogue/trips.
      trip_metadata: JSON.stringify({ tripType: "tour", gallery: form.gallery }),
      status: "upcoming", // live on the tours website immediately
    }

    const req = editingId ? tripsApi.update(editingId, payload) : tripsApi.create(payload)
    req
      .then(() => {
        resetForm()
        showToast(editingId ? "Tour updated." : "Tour created — now live on the tours website.")
        fetchTours()
      })
      .catch(err => setError(err.message || "Failed to save tour."))
      .finally(() => setSubmitting(false))
  }

  const handleDelete = (tour) => {
    if (!window.confirm(`Delete "${tour.title}"? This cannot be undone.`)) return
    setDeletingId(tour.id)
    tripsApi.delete(tour.id)
      .then(() => {
        if (editingId === tour.id) resetForm()
        showToast("Tour deleted.")
        fetchTours()
      })
      .catch(err => showToast(err.message || "Failed to delete tour.", "error"))
      .finally(() => setDeletingId(null))
  }

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg, padding: 40 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>

          <div style={{ marginBottom: 32 }}>
            <button onClick={() => navigate("/create-options")} style={{ background: "none", border: "none", color: C.primary, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", padding: 0, marginBottom: 12 }}>
              ← Back
            </button>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{editingId ? `${t("actions.edit", "Edit")} ${t("nav.tours", "Tour")}` : `${t("actions.create", "Create")} ${t("nav.tours", "Tour")}`}</h1>
            <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0 }}>Guided tours shown on the tours website's Tours pages.</p>
          </div>

          <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
            {/* Form */}
            <div style={{ flex: "1 1 380px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: 28, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              <div style={fieldWrap}>
                <label style={label}>{t("form.title", "Title")} <span style={{ color: C.red }}>*</span></label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} style={input} placeholder="e.g. Barcelona Modernism Walk" />
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.destination", "City")} <span style={{ color: C.red }}>*</span></label>
                <div style={{ position: "relative" }} ref={destDropdownRef}>
                  <input
                    type="text"
                    style={input}
                    placeholder="Search and select destination..."
                    value={destSearch}
                    onFocus={() => setIsOpenDest(true)}
                    onChange={e => {
                      setDestSearch(e.target.value);
                      const match = destinations.find(d => d.name.toLowerCase() === e.target.value.toLowerCase());
                      setForm(p => ({ ...p, city: match ? match.name : "" }));
                    }}
                  />
                  {isOpenDest && (
                    <div style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      background: "#fff",
                      border: `1px solid ${C.border}`,
                      borderRadius: 6,
                      maxHeight: 200,
                      overflowY: "auto",
                      zIndex: 1000,
                      boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
                      marginTop: 4
                    }}>
                      {destinations.filter(d => {
                        const term = destSearch.toLowerCase();
                        return d.name.toLowerCase().includes(term) || d.country.toLowerCase().includes(term);
                      }).length === 0 ? (
                        <div style={{ padding: "10px 12px", color: C.subtle, fontSize: "0.85rem" }}>
                          No destinations found
                        </div>
                      ) : (
                        destinations
                          .filter(d => {
                            const term = destSearch.toLowerCase();
                            return d.name.toLowerCase().includes(term) || d.country.toLowerCase().includes(term);
                          })
                          .map(d => (
                            <div
                              key={d.id}
                              onClick={() => {
                                setForm(p => ({ ...p, city: d.name }));
                                setDestSearch(d.name);
                                setIsOpenDest(false);
                              }}
                              style={{
                                padding: "10px 12px",
                                cursor: "pointer",
                                fontSize: "0.85rem",
                                color: C.dark,
                                background: form.city === d.name ? "#F0FDFA" : "#fff",
                                borderBottom: `1px solid ${C.border}`,
                                transition: "background 0.15s"
                              }}
                              onMouseEnter={e => e.target.style.background = "#F3F4F6"}
                              onMouseLeave={e => e.target.style.background = form.city === d.name ? "#F0FDFA" : "#fff"}
                            >
                              {d.name} ({d.country})
                            </div>
                          ))
                      )}
                    </div>
                  )}
                </div>
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 6 }}>
                  Select an existing destination to link this tour on the website.
                </p>
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ ...fieldWrap, flex: 1 }}>
                  <label style={label}>Duration</label>
                  <input type="text" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} style={input} placeholder="e.g. 4h, 6h, 8h" />
                </div>
                <div style={{ ...fieldWrap, flex: 1 }}>
                  <label style={label}>Min group size</label>
                  <input type="number" min="1" value={form.min_pax} onChange={e => setForm(f => ({ ...f, min_pax: e.target.value }))} style={input} placeholder="1" />
                </div>
                <div style={{ ...fieldWrap, flex: 1 }}>
                  <label style={label}>Max group size</label>
                  <input type="number" min="1" value={form.max_pax} onChange={e => setForm(f => ({ ...f, max_pax: e.target.value }))} style={input} placeholder="12" />
                </div>
              </div>

              <div style={fieldWrap}>
                <label style={{ ...label, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={!!form.customizable}
                    onChange={e => setForm(f => ({ ...f, customizable: e.target.checked }))}
                    style={{ width: 16, height: 16, cursor: "pointer" }}
                  />
                  Customizable Tour
                </label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 4 }}>
                  Check this if the tour itinerary can be customized for private groups.
                </p>
              </div>

              {/* Hero Image */}
              <div style={fieldWrap}>
                <label style={label}>Hero Image <span style={{ color: C.red }}>*</span></label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, margin: "0 0 10px" }}>
                  Upload a photo from device OR enter a direct Image URL.
                </p>

                {form.cover_image && (
                  <div style={{ position: "relative", marginBottom: 10 }}>
                    <img
                      src={form.cover_image}
                      alt="Hero preview"
                      style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 6, display: "block" }}
                      onError={(e) => { e.target.src = "https://placehold.co/600x200?text=Hero+Image+Preview" }}
                    />
                    <button
                      type="button"
                      onClick={() => setForm(f => ({ ...f, cover_image: "" }))}
                      style={{ position: "absolute", top: 6, right: 6, background: C.red, color: "#fff", border: "none", borderRadius: "50%", width: 22, height: 22, fontSize: "0.75rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                      title="Remove hero image"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option A: Enter Hero Image URL (Direct / Online)
                  </label>
                  <input
                    type="text"
                    value={form.cover_image}
                    onChange={e => setForm(f => ({ ...f, cover_image: e.target.value }))}
                    style={input}
                    placeholder="e.g. https://images.unsplash.com/photo-..."
                  />
                </div>

                <div>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option B: Upload Photo from Device
                  </label>
                  <input type="file" accept="image/*" onChange={handleHeroChange} disabled={uploadingHero} style={{ fontFamily: "inherit", fontSize: "0.82rem" }} />
                  {uploadingHero && <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 4 }}>Uploading…</p>}
                </div>
              </div>

              {/* Gallery Images */}
              <div style={fieldWrap}>
                <label style={label}>Gallery Images (optional)</label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, margin: "0 0 10px" }}>
                  Upload multiple photos from device OR enter Image URLs with the + button.
                </p>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option A: Add Gallery Image URL
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      value={galleryUrlInput}
                      onChange={e => setGalleryUrlInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); handleAddGalleryUrl(); } }}
                      style={{ ...input, flex: 1 }}
                      placeholder="e.g. https://images.unsplash.com/photo-..."
                    />
                    <button
                      type="button"
                      onClick={handleAddGalleryUrl}
                      style={{ height: 40, padding: "0 16px", background: C.primary, color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, shrink: 0 }}
                    >
                      + Add URL
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Option B: Upload Photos from Device
                  </label>
                  <input type="file" accept="image/*" multiple onChange={handleGalleryChange} disabled={uploadingGallery} style={{ fontFamily: "inherit", fontSize: "0.82rem" }} />
                  {uploadingGallery && <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 4 }}>Uploading…</p>}
                </div>

                {form.gallery.length > 0 && (
                  <div>
                    <label style={{ fontSize: "0.75rem", fontWeight: 600, color: C.subtle, display: "block", marginBottom: 6 }}>
                      Current Gallery ({form.gallery.length}):
                    </label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {form.gallery.map((url, i) => (
                        <div key={url + i} style={{ position: "relative" }}>
                          <img
                            src={url}
                            alt={`Gallery ${i + 1}`}
                            style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 6, display: "block" }}
                            onError={(e) => { e.target.src = "https://placehold.co/150x150?text=Image" }}
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(i)}
                            style={{ position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: "50%", background: C.red, color: "#fff", border: "none", fontSize: "0.7rem", cursor: "pointer", lineHeight: 1 }}
                            title="Remove image"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.description", "Description")} <span style={{ color: C.red }}>*</span></label>
                <textarea rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={textarea} placeholder="What guests experience on this tour…" />
              </div>

              {error && <p style={{ color: C.red, fontSize: "0.83rem", marginBottom: 16 }}>{error}</p>}

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={handleSubmit} disabled={submitting} style={submitBtn(submitting)}>
                  {submitting ? t("actions.loading", "Saving…") : editingId ? t("actions.save", "Save Changes") : `${t("actions.create", "Create")} ${t("nav.tours", "Tour")}`}
                </button>
                {editingId && (
                  <button onClick={resetForm} disabled={submitting} style={cancelBtn}>{t("actions.cancel", "Cancel")}</button>
                )}
              </div>
            </div>

            {/* List */}
            <div style={{ flex: "2 1 500px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
              <div style={{ padding: "18px 20px", borderBottom: `1px solid ${C.border}`, fontWeight: 600, color: C.dark, fontFamily: "inherit", fontSize: "0.95rem" }}>
                Live tours ({tours.length})
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 480, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                      <th style={th}></th>
                      <th style={th}>Title</th>
                      <th style={th}>City</th>
                      <th style={th}>Duration</th>
                      <th style={th}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={5} style={emptyTd}>Loading tours…</td></tr>
                    ) : tours.length === 0 ? (
                      <tr><td colSpan={5} style={emptyTd}>No tours yet — create the first one.</td></tr>
                    ) : tours.map(t => (
                      <tr key={t.id} style={{ borderBottom: `1px solid ${C.border}`, background: editingId === t.id ? C.bg : "transparent" }}>
                        <td style={{ ...td, width: 56 }}>
                          <div style={{ width: 40, height: 40, position: "relative" }}>
                            {t.cover_image && (
                              <img
                                src={t.cover_image}
                                alt={t.title}
                                style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6, display: "block" }}
                                onError={(e) => {
                                  e.target.style.display = "none";
                                  if (e.target.nextSibling) e.target.nextSibling.style.display = "flex";
                                }}
                              />
                            )}
                            <div
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: 6,
                                background: C.bg,
                                display: t.cover_image ? "none" : "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                color: C.muted,
                                border: `1px solid ${C.border}`,
                              }}
                            >
                              {t.title ? t.title.slice(0, 2).toUpperCase() : "TO"}
                            </div>
                          </div>
                        </td>
                        <td style={td}>{t.title}</td>
                        <td style={td}>{t.destination || "—"}</td>
                        <td style={td}>{t.duration || (t.duration_days && t.duration_days > 1 ? `${t.duration_days} day${t.duration_days !== 1 ? "s" : ""}` : "4h")}</td>
                        <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                          <button onClick={() => startEdit(t)} style={linkBtn}>Edit</button>
                          <button onClick={() => handleDelete(t)} disabled={deletingId === t.id} style={dangerLinkBtn}>
                            {deletingId === t.id ? "Deleting…" : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {toast && (
          <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: toast.type === "error" ? C.red : C.green, color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
            {toast.message}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
