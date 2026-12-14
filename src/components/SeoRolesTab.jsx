// SEO roles and permissions — SEO Management Phase 5 (Roles tab, Super Admin).
// The four roles of the spec (their permissions can be changed, except Super
// Admin's), roles defined here, the SEO role of each Admin Portal user
// (Master Users are always Super Admin) and whether review is required before
// publishing. The API enforces all of it.
import { useCallback, useEffect, useState } from "react"
import { Plus, Save, Trash2 } from "lucide-react"
import { seoApi } from "../lib/api"
import { C, s, Badge, Notice, Switch, Toast, useToast } from "./adminUi"

const errorMessage = (err) => err?.message || "Something went wrong"

export default function SeoRolesTab({ me, onWorkflowChange }) {
  const [roles, setRoles] = useState([])
  const [labels, setLabels] = useState({})
  const [users, setUsers] = useState([])
  const [edits, setEdits] = useState({})
  const [newName, setNewName] = useState("")
  const [error, setError] = useState("")
  const [toast, showToast, closeToast] = useToast()
  const load = useCallback(() => {
    Promise.all([seoApi.roles(), seoApi.roleUsers()])
      .then(([r, u]) => { setRoles(r.roles || []); setLabels(r.permissions || {}); setUsers(u.items || []); setEdits({}) })
      .catch(err => setError(errorMessage(err)))
  }, [])
  useEffect(() => { load() }, [load])

  const permsOf = (role) => edits[role.key] ?? role.permissions
  const toggle = (role, p) => {
    const cur = new Set(permsOf(role))
    cur.has(p) ? cur.delete(p) : cur.add(p)
    setEdits(e => ({ ...e, [role.key]: [...cur] }))
  }
  const run = async (fn, msg) => {
    setError("")
    try { await fn(); showToast(msg); load() } catch (err) { setError(errorMessage(err)) }
  }
  return (
    <div>
      <Toast {...(toast || {})} onClose={closeToast} />
      {error && <Notice tone="error">{error}</Notice>}
      <div style={s.card}>
        <h3 style={{ fontSize: "0.9rem", marginTop: 0 }}>Publishing workflow</h3>
        <Switch checked={!!me?.workflow?.requireReview} label="Require review: a page is published only after an SEO Manager / Publisher approves it"
          onChange={async (v) => { try { const res = await seoApi.workflowSave({ requireReview: v }); onWorkflowChange(res); showToast("Saved.") } catch (err) { setError(errorMessage(err)) } }} />
        <p style={{ fontSize: "0.72rem", color: C.subtle, marginBottom: 0 }}>Off (small team): a Publisher can publish a draft directly; the automated checks always run.</p>
      </div>
      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={s.th}>Permission</th>{roles.map(r => <th key={r.key} style={{ ...s.th, textAlign: "center" }}>{r.name}<div style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>{r.users} user{r.users === 1 ? "" : "s"}</div></th>)}</tr></thead>
          <tbody>
            {Object.entries(labels).map(([p, text]) => (
              <tr key={p}>
                <td style={s.td}>{text}</td>
                {roles.map(r => (
                  <td key={r.key} style={{ ...s.td, textAlign: "center" }}>
                    <input type="checkbox" aria-label={`${r.name}: ${text}`} checked={permsOf(r).includes(p)} disabled={r.key === "super_admin"} onChange={() => toggle(r, p)} />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td style={s.td} />
              {roles.map(r => (
                <td key={r.key} style={{ ...s.td, textAlign: "center", whiteSpace: "nowrap" }}>
                  {edits[r.key] && <button type="button" style={{ ...s.btnPrimary, height: 30, padding: "0 10px" }} onClick={() => run(() => seoApi.roleSave({ name: r.name, permissions: edits[r.key] }, r.key), `${r.name} saved.`)} data-testid={`role-save-${r.key}`}><Save size={12} /> Save</button>}
                  {!r.system && <button type="button" style={{ ...s.btnIcon, color: C.red }} aria-label={`Delete ${r.name}`} onClick={() => window.confirm(`Delete the role ${r.name}?`) && run(() => seoApi.roleDelete(r.key), "Role deleted.")}><Trash2 size={14} /></button>}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 8, margin: "14px 0 24px", maxWidth: 480 }}>
        <input style={s.input} placeholder="New role name (e.g. Translator)" value={newName} onChange={e => setNewName(e.target.value)} data-testid="role-new-name" />
        <button type="button" style={s.btnGhost} disabled={!newName.trim()} onClick={() => run(() => seoApi.roleSave({ name: newName, permissions: ["preview"] }), "Role created: tick its permissions above.").then(() => setNewName(""))} data-testid="role-create"><Plus size={13} /> Create role</button>
      </div>
      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{["User", "SEO role"].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td style={s.td}><strong>{u.name}</strong><div style={{ fontSize: "0.72rem", color: C.subtle }}>{u.email}</div></td>
                <td style={s.td}>
                  {u.master ? <Badge color="purple">Super Admin (Master User)</Badge> : (
                    <select style={{ ...s.input, width: 240 }} value={u.role_key || ""} data-testid={`user-role-${u.id}`}
                      onChange={e => run(() => seoApi.roleAssign(u.id, e.target.value), "SEO role saved.")}>
                      <option value="">No SEO access</option>
                      {roles.filter(r => r.key !== "super_admin" || true).map(r => <option key={r.key} value={r.key}>{r.name}</option>)}
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
