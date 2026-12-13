import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { toursApi, uploadsApi } from "../lib/api"

const CONTINENTS = ["Africa", "Asia", "Europe", "North America", "South America", "Oceania"]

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
  return { name: "", country: "", region: "", description: "", cover_image: "", is_featured: false, destination_type: "tours" }
}

export default function CreateDestinationPage() {
  const navigate = useNavigate()
  const { t } = useLanguage()

  const [destinations, setDestinations] = useState([])
  const [loading, setLoading] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Photo picker: upload several candidates, click one to set it as the
  // single cover image the tours website actually displays.
  const [photoCandidates, setPhotoCandidates] = useState([])
  const [uploading, setUploading] = useState(false)

  const [deletingId, setDeletingId] = useState(null)

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchDestinations = useCallback(() => {
    setLoading(true)
    toursApi.listDestinations()
      .then(data => setDestinations(data || []))
      .catch(() => setDestinations([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchDestinations() }, [fetchDestinations])

  async function handlePhotosChange(e) {
    const files = Array.from(e.target.files)
    if (files.length === 0) return
    setUploading(true)
    try {
      const results = await Promise.all(files.map(file => uploadsApi.upload(file)))
      const urls = results.map(r => r.url)
      setPhotoCandidates(prev => {
        const merged = [...prev, ...urls]
        // Auto-select the first upload as cover if nothing chosen yet.
        if (!form.cover_image && merged.length) setForm(f => ({ ...f, cover_image: merged[0] }))
        return merged
      })
    } catch (err) {
      showToast(`Photo upload failed: ${err?.message || "unknown error"}`, "error")
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  function selectCover(url) {
    setForm(f => ({ ...f, cover_image: url }))
  }

  function handleImageUrlChange(url) {
    setForm(f => ({ ...f, cover_image: url }))
    if (url.trim() && !photoCandidates.includes(url.trim())) {
      setPhotoCandidates(prev => [url.trim(), ...prev])
    }
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setPhotoCandidates([])
    setError("")
  }

  function startEdit(dest) {
    setEditingId(dest.id)
    const imgUrl = dest.cover_image || ""
    setForm({
      name: dest.name || "",
      country: dest.country || "",
      region: CONTINENTS.includes(dest.region) ? dest.region : "",
      description: dest.description || "",
      cover_image: imgUrl,
      is_featured: !!dest.is_featured,
      destination_type: dest.destination_type || "tours",
    })
    setPhotoCandidates(imgUrl ? [imgUrl] : [])
    setError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleSubmit = () => {
    if (!form.name.trim()) { setError("Please enter a destination name."); return }
    if (!form.country.trim()) { setError("Please enter a country."); return }
    if (!form.region) { setError("Please select a continent/region."); return }

    const payload = {
      name: form.name.trim(),
      country: form.country.trim(),
      region: form.region,
      description: form.description.trim() || undefined,
      cover_image: form.cover_image ? form.cover_image.trim() : undefined,
      is_featured: !!form.is_featured,
      destination_type: form.destination_type || "tours",
    }

    setSubmitting(true)
    setError("")
    const req = editingId ? toursApi.updateDestination(editingId, payload) : toursApi.createDestination(payload)
    req
      .then(() => {
        resetForm()
        showToast(editingId ? "Destination updated." : "Destination created — now live on the tours website.")
        fetchDestinations()
      })
      .catch(err => setError(err.message || "Failed to save destination."))
      .finally(() => setSubmitting(false))
  }

  const handleDelete = (dest) => {
    if (!window.confirm(`Delete "${dest.name}"? This cannot be undone.`)) return
    setDeletingId(dest.id)
    toursApi.deleteDestination(dest.id)
      .then(() => {
        if (editingId === dest.id) resetForm()
        showToast("Destination deleted.")
        fetchDestinations()
      })
      .catch(err => showToast(err.message || "Failed to delete destination.", "error"))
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
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{editingId ? `${t("actions.edit", "Edit")} ${t("form.destination", "Destination")}` : `${t("actions.create", "Create")} ${t("form.destination", "Destination")}`}</h1>
            <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0 }}>Cities shown on the tours website's Destinations page.</p>
          </div>

          <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
            {/* Form */}
            <div style={{ flex: "1 1 380px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: 28, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              <div style={fieldWrap}>
                <label style={label}>{t("form.name", "Name")} <span style={{ color: C.red }}>*</span></label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} style={input} placeholder="e.g. Barcelona" />
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.country", "Country")} <span style={{ color: C.red }}>*</span></label>
                <input value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} style={input} placeholder="e.g. Spain" />
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.category", "Continent")} <span style={{ color: C.red }}>*</span></label>
                <select value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value }))} style={{ ...input, cursor: "pointer" }}>
                  <option value="">Select a continent…</option>
                  {CONTINENTS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.site", "Website")} <span style={{ color: C.red }}>*</span></label>
                <select value={form.destination_type} onChange={e => setForm(f => ({ ...f, destination_type: e.target.value }))} style={{ ...input, cursor: "pointer" }}>
                  <option value="tours">Tours website (architectural-tours)</option>
                  <option value="trips">Trips website</option>
                  {form.destination_type === "both" && <option value="both">Both (legacy shared record)</option>}
                </select>
                <p style={{ fontSize: "0.75rem", color: form.destination_type === "both" ? C.red : C.subtle, margin: "6px 0 0" }}>
                  {form.destination_type === "both"
                    ? "This record is shared by both websites, so its text and Featured status cannot differ per site. Choose one website and create a separate destination for the other one."
                    : "Tours and Trips destinations are separate: each website shows only its own destinations, with its own text and Featured status. Create one record per website if a city is on both."}
                </p>
              </div>

              <div style={{ ...fieldWrap, display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                <input
                  type="checkbox"
                  id="dest-featured"
                  checked={form.is_featured}
                  onChange={e => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                  style={{ cursor: "pointer" }}
                />
                <label htmlFor="dest-featured" style={{ fontSize: "0.83rem", fontWeight: 600, color: C.dark, cursor: "pointer", fontFamily: "inherit" }}>
                  {form.destination_type === "trips" ? "Featured on the Trips website" : "Featured on the Tours website (homepage grid + top of the Destinations page)"}
                </label>
              </div>

              {/* Photos & Cover Image */}
              <div style={fieldWrap}>
                <label style={label}>Photos & Cover Image</label>
                <p style={{ fontSize: "0.75rem", color: C.subtle, margin: "0 0 10px" }}>
                  You can upload photos from your device OR enter an Image URL directly.
                </p>

                {/* Option 1: Image URL Input */}
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Image URL (Direct / Online)
                  </label>
                  <input
                    type="text"
                    value={form.cover_image}
                    onChange={e => handleImageUrlChange(e.target.value)}
                    style={input}
                    placeholder="e.g. https://images.unsplash.com/... or /src/assets/..."
                  />
                </div>

                {/* Option 2: File Upload */}
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: "0.78rem", fontWeight: 600, color: C.muted, display: "block", marginBottom: 4 }}>
                    Upload Photo from Device
                  </label>
                  <input type="file" accept="image/*" multiple onChange={handlePhotosChange} disabled={uploading} style={{ fontFamily: "inherit", fontSize: "0.82rem" }} />
                  {uploading && <p style={{ fontSize: "0.78rem", color: C.subtle, marginTop: 4 }}>Uploading…</p>}
                </div>

                {/* Photo candidates preview picker */}
                {photoCandidates.length > 0 && (
                  <div>
                    <label style={{ fontSize: "0.75rem", fontWeight: 600, color: C.subtle, display: "block", marginBottom: 6 }}>
                      Selected Candidates (Click to set Cover Image):
                    </label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {photoCandidates.map((url, i) => {
                        const selected = url === form.cover_image
                        return (
                          <button
                            type="button"
                            key={url + i}
                            onClick={() => selectCover(url)}
                            style={{
                              padding: 0, cursor: "pointer", position: "relative",
                              border: selected ? `3px solid ${C.green}` : `1px solid ${C.border}`,
                              borderRadius: 6, background: "none",
                            }}
                            title={selected ? "Cover image" : "Set as cover image"}
                          >
                            <img
                              src={url}
                              alt={`Candidate ${i + 1}`}
                              style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 4, display: "block" }}
                              onError={(e) => { e.target.src = "https://placehold.co/150x150?text=Image" }}
                            />
                            {selected && (
                              <span style={{ position: "absolute", top: 2, right: 2, background: C.green, color: "#fff", fontSize: "0.6rem", fontWeight: 700, borderRadius: 4, padding: "1px 4px" }}>COVER</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div style={fieldWrap}>
                <label style={label}>{t("form.description", "Description")}</label>
                <textarea rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} style={textarea} placeholder="What makes this destination worth a guided architecture tour…" />
              </div>

              {error && <p style={{ color: C.red, fontSize: "0.83rem", marginBottom: 16 }}>{error}</p>}

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={handleSubmit} disabled={submitting} style={submitBtn(submitting)}>
                  {submitting ? t("actions.loading", "Saving…") : editingId ? t("actions.save", "Save Changes") : `${t("actions.create", "Create")} ${t("form.destination", "Destination")}`}
                </button>
                {editingId && (
                  <button onClick={resetForm} disabled={submitting} style={cancelBtn}>{t("actions.cancel", "Cancel")}</button>
                )}
              </div>
            </div>

            {/* List */}
            <div style={{ flex: "2 1 500px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
              <div style={{ padding: "18px 20px", borderBottom: `1px solid ${C.border}`, fontWeight: 600, color: C.dark, fontFamily: "inherit", fontSize: "0.95rem" }}>
                Destinations ({destinations.length})
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                      <th style={th}></th>
                      <th style={th}>Name</th>
                      <th style={th}>Country</th>
                      <th style={th}>Continent</th>
                      <th style={th}>Type</th>
                      <th style={th}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={6} style={emptyTd}>Loading destinations…</td></tr>
                    ) : destinations.length === 0 ? (
                      <tr><td colSpan={6} style={emptyTd}>No destinations yet — create the first one.</td></tr>
                    ) : destinations.map(d => (
                      <tr key={d.id} style={{ borderBottom: `1px solid ${C.border}`, background: editingId === d.id ? C.bg : "transparent" }}>
                        <td style={{ ...td, width: 56 }}>
                          <div style={{ width: 40, height: 40, position: "relative" }}>
                            {d.cover_image && (
                              <img
                                src={d.cover_image}
                                alt={d.name}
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
                                display: d.cover_image ? "none" : "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                color: C.muted,
                                border: `1px solid ${C.border}`,
                              }}
                            >
                              {d.name ? d.name.slice(0, 2).toUpperCase() : "DE"}
                            </div>
                          </div>
                        </td>
                        <td style={td}>
                          {d.name}
                          {d.is_featured && (
                            <span style={{ marginLeft: 8, background: "#FEF9C3", color: "#78350F", padding: "2px 6px", borderRadius: 4, fontSize: "0.68rem", fontWeight: 600 }}>Popular</span>
                          )}
                        </td>
                        <td style={td}>{d.country}</td>
                        <td style={td}>{d.region || "—"}</td>
                        <td style={td}>
                          {d.destination_type === "both"
                            ? <span style={{ color: C.red, fontWeight: 600 }}>Both (legacy — split)</span>
                            : d.destination_type === "trips"
                            ? "Trips (Clients)"
                            : "Tours"}
                        </td>
                        <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                          <button onClick={() => startEdit(d)} style={linkBtn}>Edit</button>
                          <button onClick={() => handleDelete(d)} disabled={deletingId === d.id} style={dangerLinkBtn}>
                            {deletingId === d.id ? "Deleting…" : "Delete"}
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
