import { useState, useEffect, useCallback, Fragment } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { X, ChevronUp, ChevronDown } from "lucide-react"
import { useLanguage } from "../i18n"
import { guidesApi, usersApi, isAdmin } from "../lib/api"
import { formatDateTime } from "../utils/dates"

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff",
  green: "#22C55E", red: "#EF4444", yellow: "#F59E0B",
}

// Backend only enforces `status` as a free-form string (models.py: GuideAssignment.status
// defaults to "pending"; services.py sets confirmed_at when status == "accepted"), so these
// are the values actually meaningful to the app rather than a hard enum.
const ASSIGNMENT_STATUSES = ["pending", "accepted", "declined"]

const th = { padding: "14px 20px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.78rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "16px 20px", fontFamily: "inherit" }
const emptyTd = { padding: "48px 20px", textAlign: "center", color: C.subtle, fontFamily: "inherit" }

const overlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }
const modalBox = { background: "#fff", width: 520, borderRadius: 12, padding: 32, position: "relative", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", maxHeight: "90vh", overflowY: "auto" }
const closeBtn = { position: "absolute", top: 24, right: 24, background: "transparent", border: "none", color: C.subtle, cursor: "pointer", lineHeight: 1, display: "flex", padding: 0 }
const modalTitle = { fontSize: "1.25rem", fontWeight: 600, color: C.dark, marginBottom: 24, fontFamily: "inherit" }
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const textarea = { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box" }
const cancelBtn = { height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: `1px solid ${C.primary}`, cursor: "pointer" }
const submitBtn = (disabled) => ({ height: 42, padding: "0 24px", borderRadius: 6, background: disabled ? "#9CA3AF" : C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })

function StatusBadge({ status }) {
  const map = {
    pending:  { bg: "#FEF3C7", color: "#D97706" },
    accepted: { bg: "#DCFCE7", color: "#16A34A" },
    declined: { bg: "#FEE2E2", color: "#DC2626" },
  }
  const st = map[status] || { bg: "#F3F4F6", color: C.muted }
  return <span style={{ background: st.bg, color: st.color, padding: "4px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 600, fontFamily: "inherit", textTransform: "capitalize" }}>{status}</span>
}

export default function GuidesPage() {
  const { t } = useLanguage()
  const admin = isAdmin()

  const [guides, setGuides] = useState([])
  const [loading, setLoading] = useState(false)

  const [expandedId, setExpandedId] = useState(null)
  const [assignments, setAssignments] = useState({})
  const [assignmentsLoading, setAssignmentsLoading] = useState(false)
  const [updatingAssignmentId, setUpdatingAssignmentId] = useState(null)

  const [showModal, setShowModal] = useState(false)
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [form, setForm] = useState({ user_id: "", bio: "", languages: "", specializations: "" })
  const [creating, setCreating] = useState(false)
  const [formError, setFormError] = useState("")

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchGuides = useCallback(() => {
    setLoading(true)
    guidesApi.list(0, 200)
      .then(data => setGuides(data || []))
      .catch(() => setGuides([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchGuides() }, [fetchGuides])

  useEffect(() => {
    if (showModal && admin) {
      setUsersLoading(true)
      usersApi.list()
        .then(data => setUsers(data || []))
        .catch(() => setUsers([]))
        .finally(() => setUsersLoading(false))
    }
  }, [showModal, admin])

  const toggleExpand = (guideId) => {
    if (expandedId === guideId) { setExpandedId(null); return }
    setExpandedId(guideId)
    if (!assignments[guideId]) {
      setAssignmentsLoading(true)
      guidesApi.getAssignments(guideId)
        .then(data => setAssignments(prev => ({ ...prev, [guideId]: data || [] })))
        .catch(() => setAssignments(prev => ({ ...prev, [guideId]: [] })))
        .finally(() => setAssignmentsLoading(false))
    }
  }

  const openCreateModal = () => {
    setForm({ user_id: "", bio: "", languages: "", specializations: "" })
    setFormError("")
    setShowModal(true)
  }

  const handleCreate = () => {
    if (!form.user_id) { setFormError("Please select a user."); return }
    setFormError("")
    setCreating(true)
    guidesApi.create({
      user_id: form.user_id,
      bio: form.bio.trim() || undefined,
      languages: form.languages.trim() || undefined,
      specializations: form.specializations.trim() || undefined,
    })
      .then(() => {
        setShowModal(false)
        showToast("Guide created successfully!")
        fetchGuides()
      })
      .catch(err => setFormError(err.message || "Failed to create guide."))
      .finally(() => setCreating(false))
  }

  const handleStatusChange = (assignment, guideId, newStatus) => {
    setUpdatingAssignmentId(assignment.id)
    guidesApi.updateAssignmentStatus(assignment.id, newStatus)
      .then(updated => {
        setAssignments(prev => ({
          ...prev,
          [guideId]: (prev[guideId] || []).map(a => a.id === assignment.id ? updated : a),
        }))
        showToast("Assignment status updated")
      })
      .catch(err => showToast(err.message || "Failed to update status", "error"))
      .finally(() => setUpdatingAssignmentId(null))
  }

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg, padding: 40 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
            <div>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{t("guides.title", "Guides")}</h1>
              <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0 }}>{t("guides.subtitle", "Manage tour guides and their assignment statuses.")}</p>
            </div>
            {admin && (
              <button
                onClick={openCreateModal}
                style={{ height: 42, padding: "0 20px", borderRadius: 6, background: C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
              >
                {t("guides.new_guide", "+ New Guide")}
              </button>
            )}
          </div>

          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 800, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    <th style={th}>User ID</th>
                    <th style={th}>Bio</th>
                    <th style={th}>Languages</th>
                    <th style={th}>Specializations</th>
                    <th style={th}>Rating</th>
                    <th style={th}></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={emptyTd}>Loading guides…</td></tr>
                  ) : guides.length === 0 ? (
                    <tr><td colSpan={6} style={emptyTd}>No guides found.</td></tr>
                  ) : guides.map(g => (
                    <Fragment key={g.id}>
                      <tr onClick={() => toggleExpand(g.id)} style={{ borderBottom: `1px solid ${C.border}`, cursor: "pointer" }}>
                        <td style={{ ...td, fontFamily: "monospace", fontSize: "0.78rem", color: C.muted }}>{g.user_id}</td>
                        <td style={td}>{g.bio || "—"}</td>
                        <td style={td}>{g.languages || "—"}</td>
                        <td style={td}>{g.specializations || "—"}</td>
                        <td style={td}>{g.rating != null ? Number(g.rating).toFixed(1) : "—"}</td>
                        <td style={{ ...td, textAlign: "right", color: C.primary }}>{expandedId === g.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</td>
                      </tr>
                      {expandedId === g.id && (
                        <tr>
                          <td colSpan={6} style={{ padding: 0, background: "#FAFBFC", borderBottom: `1px solid ${C.border}` }}>
                            <div style={{ padding: "20px 32px" }}>
                              <h4 style={{ margin: "0 0 12px", fontSize: "0.85rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>Tour Assignments</h4>
                              {assignmentsLoading && !assignments[g.id] ? (
                                <div style={{ color: C.subtle, fontSize: "0.85rem", fontFamily: "inherit" }}>Loading assignments…</div>
                              ) : (assignments[g.id] || []).length === 0 ? (
                                <div style={{ color: C.subtle, fontSize: "0.85rem", fontFamily: "inherit" }}>No assignments yet.</div>
                              ) : (
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                                  <thead>
                                    <tr>
                                      <th style={th}>Tour ID</th>
                                      <th style={th}>Status</th>
                                      <th style={th}>Confirmed At</th>
                                      {admin && <th style={th}>Update</th>}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {(assignments[g.id] || []).map(a => (
                                      <tr key={a.id} style={{ borderTop: `1px solid ${C.border}` }}>
                                        <td style={{ ...td, fontFamily: "monospace", fontSize: "0.78rem", color: C.muted }}>{a.tour_id}</td>
                                        <td style={td}><StatusBadge status={a.status} /></td>
                                        <td style={td}>{a.confirmed_at ? formatDateTime(a.confirmed_at) : "—"}</td>
                                        {admin && (
                                          <td style={td}>
                                            <select
                                              value={a.status}
                                              disabled={updatingAssignmentId === a.id}
                                              onChange={e => handleStatusChange(a, g.id, e.target.value)}
                                              style={{ height: 32, padding: "0 8px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", cursor: "pointer" }}
                                            >
                                              {ASSIGNMENT_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                                            </select>
                                          </td>
                                        )}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {showModal && (
          <div style={overlay} onClick={e => e.target === e.currentTarget && !creating && setShowModal(false)}>
            <div style={modalBox}>
              <button onClick={() => setShowModal(false)} style={closeBtn} aria-label="Close"><X size={22} /></button>
              <h2 style={modalTitle}>New Guide</h2>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>User <span style={{ color: C.red }}>*</span></label>
                {usersLoading ? (
                  <div style={{ fontSize: "0.82rem", color: C.subtle, fontFamily: "inherit" }}>Loading users…</div>
                ) : (
                  <select
                    value={form.user_id}
                    onChange={e => setForm(f => ({ ...f, user_id: e.target.value }))}
                    style={{ ...input, cursor: "pointer" }}
                  >
                    <option value="">Select a user…</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.email}{u.full_name ? ` — ${u.full_name}` : ""}</option>
                    ))}
                  </select>
                )}
                <p style={{ fontSize: "0.75rem", color: C.subtle, marginTop: 6, fontFamily: "inherit" }}>
                  The guide must already be a registered user. Pick their account above.
                </p>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Bio</label>
                <textarea rows={3} value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} style={textarea} placeholder="Short biography…" />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>Languages</label>
                <input value={form.languages} onChange={e => setForm(f => ({ ...f, languages: e.target.value }))} style={input} placeholder="e.g. English, Spanish" />
              </div>

              <div style={{ marginBottom: 8 }}>
                <label style={label}>Specializations</label>
                <input value={form.specializations} onChange={e => setForm(f => ({ ...f, specializations: e.target.value }))} style={input} placeholder="e.g. Hiking, History" />
              </div>

              {formError && <p style={{ color: C.red, fontSize: "0.83rem", marginTop: 12, marginBottom: 0, fontFamily: "inherit" }}>{formError}</p>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 24 }}>
                <button onClick={() => setShowModal(false)} style={cancelBtn}>Cancel</button>
                <button onClick={handleCreate} disabled={creating} style={submitBtn(creating)}>{creating ? "Creating…" : "Create Guide"}</button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: toast.type === "error" ? C.red : C.green, color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
            {toast.message}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
