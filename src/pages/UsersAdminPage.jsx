import { useState, useEffect, useCallback } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { usersApi, authApi, isAdmin } from "../lib/api"
import { useLanguage } from "../i18n"
import { formatDate } from "../utils/dates"

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff",
  green: "#22C55E", red: "#EF4444",
}

// backend/we_travel_service/app/models.py — UserRole enum
const USER_ROLES = ["admin", "manager", "staff", "guide", "supplier", "customer"]

const th = { padding: "14px 20px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.78rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "16px 20px", fontFamily: "inherit" }
const emptyTd = { padding: "48px 20px", textAlign: "center", color: C.subtle, fontFamily: "inherit" }

const overlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }
const modalBox = { background: "#fff", width: 480, borderRadius: 12, padding: 32, position: "relative", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", maxHeight: "90vh", overflowY: "auto" }
const closeBtn = { position: "absolute", top: 24, right: 24, background: "transparent", border: "none", fontSize: "1.5rem", color: C.subtle, cursor: "pointer", lineHeight: 1 }
const modalTitle = { fontSize: "1.25rem", fontWeight: 600, color: C.dark, marginBottom: 24, fontFamily: "inherit" }
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const cancelBtn = { height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: `1px solid ${C.primary}`, cursor: "pointer" }
const submitBtn = (disabled) => ({ height: 42, padding: "0 24px", borderRadius: 6, background: disabled ? "#9CA3AF" : C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })

function RoleBadge({ role }) {
  const { t } = useLanguage()
  const map = {
    admin:    { bg: "#FEE2E2", color: "#DC2626", label: t("users.role_admin", "Admin") },
    manager:  { bg: "#EDE9FE", color: "#6D28D9", label: t("users.role_manager", "Manager") },
    staff:    { bg: "#F3F4F6", color: "#374151", label: t("users.role_staff", "Staff") },
    customer: { bg: "#E0F2FE", color: "#075985", label: t("users.role_customer", "Customer") },
    guide:    { bg: "#DCFCE7", color: "#16A34A", label: t("users.role_guide", "Guide") },
    supplier: { bg: "#FEF9C3", color: "#78350F", label: t("users.role_supplier", "Supplier") },
  }
  const st = map[role] || { bg: "#F3F4F6", color: C.muted, label: role }
  return <span style={{ background: st.bg, color: st.color, padding: "4px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 600, fontFamily: "inherit" }}>{st.label}</span>
}

export default function UsersAdminPage() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const currentUserId = authApi.getUser()?.id

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)

  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", role: "customer", is_active: true, country: "", job_title: "" })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const [deletingId, setDeletingId] = useState(null)

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchUsers = useCallback(() => {
    setLoading(true)
    usersApi.list()
      .then(data => setUsers(data || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (admin) fetchUsers()
  }, [admin, fetchUsers])

  const openCreate = () => {
    setForm({ email: "", password: "", first_name: "", last_name: "", phone: "", role: "customer", is_active: true, country: "", job_title: "" })
    setFormError("")
    setEditingUser({ id: "new" })
  }

  const openEdit = (u) => {
    setForm({
      email: u.email || "",
      password: "",
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      phone: u.phone || "",
      role: u.role,
      is_active: u.is_active,
      country: u.country || "",
      job_title: u.job_title || "",
    })
    setFormError("")
    setEditingUser(u)
  }

  const handleSave = () => {
    setFormError("")
    setSaving(true)
    if (editingUser.id === "new") {
      usersApi.create({
        email: form.email.trim(),
        password: form.password,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        phone: form.phone.trim() || undefined,
        role: form.role,
        is_active: form.is_active,
        country: form.country.trim() || undefined,
        job_title: form.job_title.trim() || undefined,
      })
        .then(newUser => {
          setUsers(us => [...us, newUser])
          setEditingUser(null)
          showToast(t("users.user_created_toast", "User created"))
        })
        .catch(err => setFormError(err.message || t("users.failed_create", "Failed to create user.")))
        .finally(() => setSaving(false))
    } else {
      usersApi.update(editingUser.id, {
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        phone: form.phone.trim() || undefined,
        is_active: form.is_active,
        role: form.role,
        country: form.country.trim() || undefined,
        job_title: form.job_title.trim() || undefined,
      })
        .then(updated => {
          setUsers(us => us.map(u => u.id === editingUser.id ? { ...u, ...updated } : u))
          setEditingUser(null)
          showToast(t("users.user_updated_toast", "User updated"))
        })
        .catch(err => setFormError(err.message || t("users.failed_update", "Failed to update user.")))
        .finally(() => setSaving(false))
    }
  }

  const handleDelete = (u) => {
    if (u.id === currentUserId) return
    if (!window.confirm(t("users.confirm_delete", 'Delete user "{email}"? This cannot be undone.').replace("{email}", u.email))) return
    setDeletingId(u.id)
    usersApi.delete(u.id)
      .then(() => {
        setUsers(us => us.filter(x => x.id !== u.id))
        showToast(t("users.user_deleted_toast", "User deleted"))
      })
      .catch(err => showToast(err.message || t("users.failed_delete", "Failed to delete user"), "error"))
      .finally(() => setDeletingId(null))
  }

  if (!admin) {
    return (
      <DashboardShell>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: C.bg }}>
          <div style={{ textAlign: "center", color: C.muted, fontFamily: "inherit" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: C.dark, marginBottom: 8 }}>{t("users.admins_only", "Admins only")}</h2>
            <p style={{ fontSize: "0.88rem" }}>{t("users.no_permission", "You don't have permission to view this page.")}</p>
          </div>
        </div>
      </DashboardShell>
    )
  }

  const roleLabels = {
    admin: t("users.role_admin", "Admin"),
    manager: t("users.role_manager", "Manager"),
    staff: t("users.role_staff", "Staff"),
    customer: t("users.role_customer", "Customer"),
    guide: t("users.role_guide", "Guide"),
    supplier: t("users.role_supplier", "Supplier")
  }

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg, padding: 40 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>

          <div style={{ marginBottom: 32, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{t("nav.users", "Users")}</h1>
              <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0 }}>{t("users.subtitle", "Manage user accounts, roles, and access.")}</p>
            </div>
            {admin && (
              <button
                onClick={openCreate}
                style={{
                  height: 40, padding: "0 20px", borderRadius: 6,
                  background: C.primary, color: "#fff", fontFamily: "inherit",
                  fontSize: "0.88rem", fontWeight: 600, border: "none",
                  cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8
                }}
              >
                {t("users.add_user", "+ Add User")}
              </button>
            )}
          </div>

          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 900, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    <th style={th}>{t("form.email", "Email")}</th>
                    <th style={th}>{t("users.full_name", "Full Name")}</th>
                    <th style={th}>{t("users.role", "Role")}</th>
                    <th style={th}>{t("users.status", "Status")}</th>
                    <th style={th}>{t("users.created", "Created")}</th>
                    <th style={th}></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={emptyTd}>{t("users.loading_users", "Loading users…")}</td></tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={6} style={emptyTd}>{t("users.no_users", "No users found.")}</td></tr>
                  ) : users.map(u => {
                    const isSelf = u.id === currentUserId
                    return (
                      <tr key={u.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                        <td style={{ ...td, fontWeight: 600 }}>{u.email}{isSelf && <span style={{ color: C.subtle, fontWeight: 400 }}>{t("users.you_indicator", " (you)")}</span>}</td>
                        <td style={td}>{u.full_name || "—"}</td>
                        <td style={td}><RoleBadge role={u.role} /></td>
                        <td style={td}>
                          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.83rem", color: u.is_active ? "#16A34A" : C.subtle }}>
                            <div style={{ width: 7, height: 7, borderRadius: "50%", background: u.is_active ? "#16A34A" : C.subtle }} />
                            {u.is_active ? t("users.active_status", "Active") : t("users.inactive_status", "Inactive")}
                          </span>
                        </td>
                        <td style={td}>{u.created_at ? formatDate(u.created_at) : "—"}</td>
                        <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            onClick={() => openEdit(u)}
                            style={{ height: 32, padding: "0 14px", borderRadius: 6, background: "#fff", color: C.primary, fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, border: `1px solid ${C.primary}`, cursor: "pointer", marginRight: 8 }}
                          >
                            {t("actions.edit", "Edit")}
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            disabled={isSelf || deletingId === u.id}
                            title={isSelf ? t("users.cannot_delete_self", "You cannot delete your own account") : t("users.delete_user_tooltip", "Delete user")}
                            style={{
                              height: 32, padding: "0 14px", borderRadius: 6,
                              background: "#fff",
                              color: isSelf ? C.subtle : C.red,
                              fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600,
                              border: `1px solid ${isSelf ? C.border : C.red}`,
                              cursor: isSelf || deletingId === u.id ? "default" : "pointer",
                              opacity: isSelf ? 0.6 : 1,
                            }}
                          >
                            {deletingId === u.id ? t("actions.deleting", "Deleting…") : t("actions.delete", "Delete")}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {editingUser && (
          <div style={overlay} onClick={e => e.target === e.currentTarget && !saving && setEditingUser(null)}>
            <div style={modalBox}>
              <button onClick={() => setEditingUser(null)} style={closeBtn}>✕</button>
              <h2 style={modalTitle}>{editingUser.id === "new" ? t("users.add_user_title", "Add User") : t("users.edit_user_title", "Edit User")}</h2>
              
              {editingUser.id !== "new" ? (
                <p style={{ fontSize: "0.8rem", color: C.subtle, marginTop: -16, marginBottom: 20, fontFamily: "inherit" }}>{editingUser.email}</p>
              ) : (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <label style={label}>{t("form.email", "Email")}</label>
                    <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={input} placeholder={t("users.email_placeholder", "user@example.com")} required />
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label style={label}>{t("form.password", "Password")}</label>
                    <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} style={input} placeholder={t("form.password", "Password")} required />
                  </div>
                </>
              )}

              <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                <div style={{ flex: 1 }}>
                  <label style={label}>{t("form.first_name", "First Name")}</label>
                  <input value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} style={input} placeholder={t("form.first_name", "First Name")} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={label}>{t("form.last_name", "Last Name")}</label>
                  <input value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} style={input} placeholder={t("form.last_name", "Last Name")} />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>{t("form.phone_number", "Phone Number")}</label>
                <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} style={input} placeholder={t("users.phone_placeholder", "+1 555 123 4567")} />
              </div>

              <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
                <div style={{ flex: 1 }}>
                  <label style={label}>{t("form.country", "Country")}</label>
                  <input value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} style={input} placeholder={t("users.country_placeholder", "Country of residence")} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={label}>{t("users.job_title", "Job Title")}</label>
                  <input value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} style={input} placeholder={t("users.job_title_placeholder", "e.g. Operations Manager")} />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={label}>{t("users.role", "Role")}</label>
                <select
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  style={{ ...input, cursor: "pointer" }}
                >
                  {USER_ROLES.map(r => <option key={r} value={r}>{roleLabels[r] || r}</option>)}
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <label style={{ ...label, marginBottom: 0 }}>{t("users.active_label", "Active")}</label>
                <div
                  onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                  style={{ width: 44, height: 24, borderRadius: 12, background: form.is_active ? C.primary : C.border, cursor: "pointer", position: "relative", transition: "background 0.2s" }}
                >
                  <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", position: "absolute", top: 3, left: form.is_active ? 23 : 3, transition: "left 0.18s", boxShadow: "0 1px 4px rgba(0,0,0,0.22)" }} />
                </div>
              </div>

              {formError && <p style={{ color: C.red, fontSize: "0.83rem", marginTop: 12, marginBottom: 0, fontFamily: "inherit" }}>{formError}</p>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 24 }}>
                <button onClick={() => setEditingUser(null)} style={cancelBtn}>{t("actions.cancel", "Cancel")}</button>
                <button onClick={handleSave} disabled={saving} style={submitBtn(saving)}>
                  {saving ? t("actions.saving", "Saving…") : (editingUser.id === "new" ? t("users.create_user", "Create User") : t("users.save_changes", "Save Changes"))}
                </button>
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
