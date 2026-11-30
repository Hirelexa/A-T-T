import { useState, useEffect, useCallback, useRef } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { usersApi, authApi, isAdmin } from "../lib/api"
import { useLanguage } from "../i18n"
import { formatDate, formatDateTime } from "../utils/dates"
import { X } from "lucide-react"

const C = {
  primary: "#2563EB", dark: "#4B5563", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F7F8FA", white: "#fff",
  green: "#22C55E", red: "#EF4444",
}

// Client feedback 26/11: only Artchitectours staff have users, with two
// permission levels. Stored roles (backend UserRole): "admin" = Master User,
// "staff" = Staff User (a legacy "manager" is shown and saved as Staff User).
const USER_ROLES = ["staff", "admin"]
const PAGE_SIZE = 25
const formRole = (role) => (role === "admin" ? "admin" : "staff")

const th = { padding: "14px 20px", textAlign: "left", fontWeight: 600, color: C.muted, fontSize: "0.78rem", letterSpacing: "0.03em", fontFamily: "inherit" }
const td = { padding: "16px 20px", fontFamily: "inherit" }
const emptyTd = { padding: "48px 20px", textAlign: "center", color: C.subtle, fontFamily: "inherit" }

const overlay = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }
const modalBox = { background: "#fff", width: 480, maxWidth: "calc(100vw - 32px)", borderRadius: 12, padding: 32, position: "relative", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", maxHeight: "90vh", overflowY: "auto", boxSizing: "border-box" }
const closeBtn = { position: "absolute", top: 24, right: 24, background: "transparent", border: "none", color: C.subtle, cursor: "pointer", lineHeight: 1, display: "flex", padding: 0 }
const modalTitle = { fontSize: "1.25rem", fontWeight: 600, color: C.dark, marginBottom: 24, fontFamily: "inherit" }
const label = { display: "block", fontSize: "0.83rem", fontWeight: 600, color: C.dark, marginBottom: 6, fontFamily: "inherit" }
const input = { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }
const hint = { fontSize: "0.76rem", color: C.muted, marginTop: 6, lineHeight: 1.5, fontFamily: "inherit" }
const cancelBtn = { height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: C.dark, fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: `1px solid ${C.primary}`, cursor: "pointer" }
const submitBtn = (disabled) => ({ height: 42, padding: "0 24px", borderRadius: 6, background: disabled ? "#9CA3AF" : C.green, color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: disabled ? "default" : "pointer" })
const rowBtn = (color, disabled = false) => ({
  height: 32, padding: "0 14px", borderRadius: 6, background: "#fff", color: disabled ? C.subtle : color,
  fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, border: `1px solid ${disabled ? C.border : color}`,
  cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1, marginLeft: 8,
})
const pagerBtn = (disabled) => ({ height: 32, padding: "0 12px", borderRadius: 6, background: "#fff", color: disabled ? C.subtle : C.dark, border: `1px solid ${C.border}`, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: disabled ? "default" : "pointer" })

function useRoleLabels() {
  const { t } = useLanguage()
  return {
    admin: t("users.role_master", "Master User"),
    staff: t("users.role_staff_user", "Staff User"),
  }
}

function RoleBadge({ role }) {
  const labels = useRoleLabels()
  const master = role === "admin"
  const known = master || role === "staff" || role === "manager"
  return (
    <span style={{ background: master ? "#FEE2E2" : "#F3F4F6", color: master ? "#DC2626" : "#374151", padding: "4px 12px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 600, fontFamily: "inherit", whiteSpace: "nowrap" }}>
      {known ? labels[formRole(role)] : role}
    </span>
  )
}

function RoleSelect({ value, onChange }) {
  const { t } = useLanguage()
  const labels = useRoleLabels()
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={label}>{t("users.permission_level", "Permission level")}</label>
      <select value={value} onChange={e => onChange(e.target.value)} style={{ ...input, cursor: "pointer" }}>
        {USER_ROLES.map(r => <option key={r} value={r}>{labels[r]}</option>)}
      </select>
      <div style={hint}>
        {value === "admin"
          ? t("users.role_master_help", "Full access, including Users, Site Settings, Email Templates and Payment methods.")
          : t("users.role_staff_help_full", "Access to the whole panel except Users, Site Settings, Email Templates, Payment methods, Content and Make Your Own Trip.")}
      </div>
    </div>
  )
}

// The link from an invitation that couldn't be emailed: the Master copies it
// and sends it to the person themselves.
function InviteLinkBox({ result, onClose }) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)
  const inputRef = useRef(null)
  const copy = () => {
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2500) }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(result.invite_link).then(done).catch(() => { inputRef.current?.select(); document.execCommand("copy"); done() })
    } else {
      inputRef.current?.select(); document.execCommand("copy"); done()
    }
  }
  return (
    <div style={overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={modalBox}>
        <button onClick={onClose} style={closeBtn} aria-label="Close"><X size={22} /></button>
        <h2 style={modalTitle}>{t("users.invite_link_title", "Invitation created")}</h2>
        <p style={{ fontSize: "0.85rem", color: C.dark, lineHeight: 1.6, margin: "0 0 16px", fontFamily: "inherit" }}>
          {t("users.invite_not_emailed", "The invitation email could not be sent (email is not configured or the send failed). Copy this link and send it to {email} yourself.").replace("{email}", result.user?.email || "")}
        </p>
        <input ref={inputRef} readOnly value={result.invite_link} onFocus={e => e.target.select()} style={{ ...input, fontSize: "0.78rem" }} />
        <div style={hint}>
          {t("users.invite_link_expiry", "The link works once and expires on {date}.").replace("{date}", result.expires_at ? formatDateTime(result.expires_at) : "—")}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 24 }}>
          <button onClick={onClose} style={cancelBtn}>{t("actions.close", "Close")}</button>
          <button onClick={copy} style={submitBtn(false)}>
            {copied ? t("users.link_copied", "Link copied") : t("users.copy_invite_link", "Copy invite link")}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function UsersAdminPage() {
  const { t } = useLanguage()
  const admin = isAdmin()
  const currentUserId = authApi.getUser()?.id

  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState("")

  const [editingUser, setEditingUser] = useState(null)
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", role: "staff", is_active: true, country: "", job_title: "" })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")

  const [inviteResult, setInviteResult] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const [toast, setToast] = useState(null)
  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3500)
  }, [])

  // Search runs shortly after typing stops and starts again from page 1.
  useEffect(() => {
    const id = setTimeout(() => { setQuery(search.trim()); setPage(0) }, 300)
    return () => clearTimeout(id)
  }, [search])

  const fetchUsers = useCallback(() => {
    setLoading(true)
    setLoadError("")
    usersApi.list({ skip: page * PAGE_SIZE, limit: PAGE_SIZE, search: query, envelope: true })
      .then(data => {
        setUsers(data?.items || [])
        setTotal(data?.total || 0)
      })
      .catch(err => {
        setUsers([])
        setTotal(0)
        setLoadError(err.message || t("users.failed_load", "Users could not be loaded."))
      })
      .finally(() => setLoading(false))
  }, [page, query])

  useEffect(() => {
    if (admin) fetchUsers()
  }, [admin, fetchUsers])

  const openInvite = () => {
    setForm({ email: "", first_name: "", last_name: "", phone: "", role: "staff", is_active: true, country: "", job_title: "" })
    setFormError("")
    setEditingUser({ id: "new" })
  }

  const openEdit = (u) => {
    setForm({
      email: u.email || "",
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      phone: u.phone || "",
      role: formRole(u.role),
      is_active: u.is_active,
      country: u.country || "",
      job_title: u.job_title || "",
    })
    setFormError("")
    setEditingUser(u)
  }

  const afterInvite = (res, verb) => {
    if (res?.email_sent) {
      showToast(t("users.invite_sent_toast", "Invitation sent to {email}").replace("{email}", res.user?.email || ""))
    } else {
      setInviteResult(res)
      if (verb === "invite") showToast(t("users.user_invited_toast", "User invited"))
    }
  }

  const handleSave = () => {
    setFormError("")
    if (editingUser.id === "new") {
      if (!form.email.trim()) { setFormError(t("users.email_required", "Enter an email address.")); return }
      setSaving(true)
      usersApi.invite({
        email: form.email.trim(),
        role: form.role,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        phone: form.phone.trim() || undefined,
        job_title: form.job_title.trim() || undefined,
      })
        .then(res => {
          setEditingUser(null)
          fetchUsers()
          afterInvite(res, "invite")
        })
        .catch(err => setFormError(err.message || t("users.failed_invite", "The invitation could not be created.")))
        .finally(() => setSaving(false))
    } else {
      setSaving(true)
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

  const handleResend = (u) => {
    setBusyId(u.id)
    usersApi.resendInvite(u.id)
      .then(res => afterInvite(res, "resend"))
      .catch(err => showToast(err.message || t("users.failed_invite", "The invitation could not be created."), "error"))
      .finally(() => setBusyId(null))
  }

  const handleDelete = (u) => {
    if (u.id === currentUserId) return
    if (!window.confirm(t("users.confirm_delete", 'Delete user "{email}"? This cannot be undone.').replace("{email}", u.email))) return
    setBusyId(u.id)
    usersApi.delete(u.id)
      .then(() => {
        showToast(t("users.user_deleted_toast", "User deleted"))
        if (users.length === 1 && page > 0) setPage(p => p - 1)
        else fetchUsers()
      })
      .catch(err => showToast(err.message || t("users.failed_delete", "Failed to delete user"), "error"))
      .finally(() => setBusyId(null))
  }

  if (!admin) {
    return (
      <DashboardShell>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: C.bg }}>
          <div style={{ textAlign: "center", color: C.muted, fontFamily: "inherit" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 600, color: C.dark, marginBottom: 8 }}>{t("users.master_only", "Master Users only")}</h2>
            <p style={{ fontSize: "0.88rem" }}>{t("users.no_permission", "You don't have permission to view this page.")}</p>
          </div>
        </div>
      </DashboardShell>
    )
  }

  const from = total === 0 ? 0 : page * PAGE_SIZE + 1
  const to = Math.min(total, (page + 1) * PAGE_SIZE)
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1)
  const isNew = editingUser?.id === "new"

  return (
    <DashboardShell>
      <div style={{ flex: 1, overflowY: "auto", background: C.bg, padding: 40 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>

          <div style={{ marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16, flexWrap: "wrap" }}>
            <div>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: C.dark, margin: "0 0 8px" }}>{t("nav.users", "Users")}</h1>
              <p style={{ color: C.muted, fontSize: "0.85rem", margin: 0, maxWidth: 640, lineHeight: 1.5 }}>
                {t("users.staff_subtitle", "Artchitectours staff with access to this administration panel. Customers, guides and suppliers are not listed here.")}
              </p>
            </div>
            <button
              onClick={openInvite}
              style={{
                height: 40, padding: "0 20px", borderRadius: 6,
                background: C.primary, color: "#fff", fontFamily: "inherit",
                fontSize: "0.88rem", fontWeight: 600, border: "none",
                cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8
              }}
            >
              {t("users.invite_user", "+ Invite user")}
            </button>
          </div>

          <div style={{ marginBottom: 16 }}>
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t("users.search_placeholder", "Search by name or email")}
              style={{ ...input, maxWidth: 320, background: "#fff" }}
            />
          </div>

          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 900, borderCollapse: "collapse", fontSize: "0.85rem", color: C.dark }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    <th style={th}>{t("form.email", "Email")}</th>
                    <th style={th}>{t("users.full_name", "Full Name")}</th>
                    <th style={th}>{t("users.permission_level", "Permission level")}</th>
                    <th style={th}>{t("users.status", "Status")}</th>
                    <th style={th}>{t("users.created", "Created")}</th>
                    <th style={th}></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} style={emptyTd}>{t("users.loading_users", "Loading users…")}</td></tr>
                  ) : loadError ? (
                    <tr><td colSpan={6} style={{ ...emptyTd, color: C.red }}>{loadError}</td></tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={6} style={emptyTd}>{t("users.no_users", "No users found.")}</td></tr>
                  ) : users.map(u => {
                    const isSelf = u.id === currentUserId
                    const pending = !!u.invite_pending
                    const busy = busyId === u.id
                    return (
                      <tr key={u.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                        <td style={{ ...td, fontWeight: 600 }}>{u.email}{isSelf && <span style={{ color: C.subtle, fontWeight: 400 }}>{t("users.you_indicator", " (you)")}</span>}</td>
                        <td style={td}>{u.full_name || "—"}</td>
                        <td style={td}><RoleBadge role={u.role} /></td>
                        <td style={td}>
                          {pending && u.is_active ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.83rem", color: "#B45309" }}>
                              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#F59E0B" }} />
                              {t("users.invitation_pending", "Invitation pending")}
                            </span>
                          ) : (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.83rem", color: u.is_active ? "#16A34A" : C.subtle }}>
                              <span style={{ width: 7, height: 7, borderRadius: "50%", background: u.is_active ? "#16A34A" : C.subtle }} />
                              {u.is_active ? t("users.active_status", "Active") : t("users.inactive_status", "Inactive")}
                            </span>
                          )}
                        </td>
                        <td style={td}>{u.created_at ? formatDate(u.created_at) : "—"}</td>
                        <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>
                          {pending && (
                            <button onClick={() => handleResend(u)} disabled={busy} style={rowBtn(C.primary, busy)} title={t("users.resend_invite_tooltip", "Send a new invitation; earlier links stop working")}>
                              {t("users.resend_invite", "Resend invite")}
                            </button>
                          )}
                          <button onClick={() => openEdit(u)} style={rowBtn(C.primary)}>
                            {t("actions.edit", "Edit")}
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            disabled={isSelf || busy}
                            title={isSelf ? t("users.cannot_delete_self", "You cannot delete your own account") : t("users.delete_user_tooltip", "Delete user")}
                            style={rowBtn(C.red, isSelf || busy)}
                          >
                            {t("actions.delete", "Delete")}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {total > PAGE_SIZE && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderTop: `1px solid ${C.border}`, fontSize: "0.8rem", color: C.muted, fontFamily: "inherit" }}>
                <span>{t("users.page_range", "{from}–{to} of {total}").replace("{from}", from).replace("{to}", to).replace("{total}", total)}</span>
                <span style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0 || loading} style={pagerBtn(page === 0 || loading)}>{t("actions.previous", "Previous")}</button>
                  <button onClick={() => setPage(p => Math.min(lastPage, p + 1))} disabled={page >= lastPage || loading} style={pagerBtn(page >= lastPage || loading)}>{t("actions.next", "Next")}</button>
                </span>
              </div>
            )}
          </div>
        </div>

        {editingUser && (
          <div style={overlay} onClick={e => e.target === e.currentTarget && !saving && setEditingUser(null)}>
            <div style={modalBox}>
              <button onClick={() => setEditingUser(null)} style={closeBtn} aria-label="Close"><X size={22} /></button>
              <h2 style={modalTitle}>{isNew ? t("users.invite_user_title", "Invite user") : t("users.edit_user_title", "Edit User")}</h2>

              {!isNew ? (
                <p style={{ fontSize: "0.8rem", color: C.subtle, marginTop: -16, marginBottom: 20, fontFamily: "inherit" }}>{editingUser.email}</p>
              ) : (
                <>
                  <p style={{ fontSize: "0.82rem", color: C.muted, marginTop: -12, marginBottom: 20, lineHeight: 1.5, fontFamily: "inherit" }}>
                    {t("users.invite_help", "We email a link so the person sets their own password. The link expires in 72 hours.")}
                  </p>
                  <div style={{ marginBottom: 16 }}>
                    <label style={label}>{t("form.email", "Email")}</label>
                    <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={input} placeholder={t("users.email_placeholder", "user@example.com")} required autoFocus />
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
                {!isNew && (
                  <div style={{ flex: 1 }}>
                    <label style={label}>{t("form.country", "Country")}</label>
                    <input value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} style={input} placeholder={t("users.country_placeholder", "Country of residence")} />
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <label style={label}>{t("users.job_title", "Job Title")}</label>
                  <input value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} style={input} placeholder={t("users.job_title_placeholder", "e.g. Operations Manager")} />
                </div>
              </div>

              <RoleSelect value={form.role} onChange={role => setForm(f => ({ ...f, role }))} />

              {!isNew && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <label style={{ ...label, marginBottom: 0 }}>{t("users.active_label", "Active")}</label>
                  <div
                    onClick={() => setForm(f => ({ ...f, is_active: !f.is_active }))}
                    style={{ width: 44, height: 24, borderRadius: 12, background: form.is_active ? C.primary : C.border, cursor: "pointer", position: "relative", transition: "background 0.2s" }}
                  >
                    <div style={{ width: 18, height: 18, borderRadius: 9, background: "#fff", position: "absolute", top: 3, left: form.is_active ? 23 : 3, transition: "left 0.18s", boxShadow: "0 1px 4px rgba(0,0,0,0.22)" }} />
                  </div>
                </div>
              )}

              {formError && <p style={{ color: C.red, fontSize: "0.83rem", marginTop: 12, marginBottom: 0, fontFamily: "inherit" }}>{formError}</p>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 24 }}>
                <button onClick={() => setEditingUser(null)} style={cancelBtn}>{t("actions.cancel", "Cancel")}</button>
                <button onClick={handleSave} disabled={saving} style={submitBtn(saving)}>
                  {saving ? t("actions.saving", "Saving…") : (isNew ? t("users.send_invite", "Send invitation") : t("users.save_changes", "Save Changes"))}
                </button>
              </div>
            </div>
          </div>
        )}

        {inviteResult?.invite_link && <InviteLinkBox result={inviteResult} onClose={() => setInviteResult(null)} />}

        {toast && (
          <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: toast.type === "error" ? C.red : C.green, color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
            {toast.message}
          </div>
        )}
      </div>
    </DashboardShell>
  )
}
