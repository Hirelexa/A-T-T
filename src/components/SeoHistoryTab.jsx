// Version history of a landing page — SEO Management Phase 5 (History tab).
// Every change is a version (snapshot of the page, its languages, blocks and
// SEO texts). Pick one to see what changed against the version before it;
// "Restore" (rollback permission) brings that content back as a new version.
import { useCallback, useEffect, useState } from "react"
import { RotateCcw } from "lucide-react"
import { seoApi } from "../lib/api"
import { C, s, Badge, Notice } from "./adminUi"

const ACTION_LABEL = {
  "landing.create": "Created", "landing.update": "Edited", "landing.translate": "Machine translation",
  "landing.submit": "Submitted for review", "landing.approve": "Approved", "landing.return": "Returned for correction",
  "landing.publish": "Published", "landing.unpublish": "Unpublished", "landing.archive": "Archived",
  "landing.rollback": "Rolled back", "landing.preview": "Preview link", "landing.performance": "Mobile check",
}
const label = (a) => ACTION_LABEL[a] || (a?.startsWith("rollback to") ? `Restored ${a.slice(12)}` : a)
const show = (v) => v === null || v === undefined ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v)
const errorMessage = (err) => err?.message || "Something went wrong"

export default function SeoHistoryTab({ page, canRollback, onRestored }) {
  const [data, setData] = useState({ items: [], audit: [] })
  const [open, setOpen] = useState(null)
  const [changes, setChanges] = useState([])
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => {
    seoApi.versions(page.id).then(setData).catch(err => setError(errorMessage(err)))
  }, [page.id])
  useEffect(() => { load() }, [load, page.updated_at])

  const toggle = async (n) => {
    if (open === n) { setOpen(null); return }
    setOpen(n)
    setChanges([])
    try { setChanges((await seoApi.versionDiff(page.id, n)).changes || []) } catch (err) { setError(errorMessage(err)) }
  }
  const restore = async (n) => {
    if (!window.confirm(`Restore the content of version ${n}? It becomes a new version${page.status === "published" ? " and goes live at once" : ""}.`)) return
    setBusy(true); setError("")
    try {
      const res = await seoApi.rollback(page.id, n)
      onRestored(res, `Version ${n} restored.`)
      load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div style={s.card}>
      {error && <Notice tone="error">{error}</Notice>}
      <h3 style={{ fontSize: "0.9rem", marginTop: 0 }}>Versions</h3>
      {!data.items.length && <div style={{ color: C.subtle, fontSize: "0.8rem" }}>No versions yet.</div>}
      {data.items.map((v, i) => (
        <div key={v.number} style={{ borderBottom: `1px solid ${C.bg}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", fontSize: "0.8rem" }}>
            <Badge color={i === 0 ? "blue" : "gray"}>v{v.number}</Badge>
            <span style={{ flex: 1 }}><strong>{label(v.action)}</strong> · {v.user || "—"} · {v.at ? new Date(v.at).toLocaleString("en-GB") : ""}</span>
            <button type="button" style={{ ...s.btnGhost, height: 28 }} onClick={() => toggle(v.number)} data-testid={`version-diff-${v.number}`}>{open === v.number ? "Hide changes" : "Changes"}</button>
            {canRollback && i > 0 && <button type="button" style={{ ...s.btnGhost, height: 28 }} disabled={busy} onClick={() => restore(v.number)} data-testid={`version-restore-${v.number}`}><RotateCcw size={12} /> Restore</button>}
          </div>
          {open === v.number && (
            <div style={{ padding: "0 0 12px", overflowX: "auto" }}>
              {!changes.length ? <div style={{ fontSize: "0.75rem", color: C.subtle }}>No content change (status or first version).</div> : (
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.74rem" }}>
                  <thead><tr>{["Field", "Before", "After"].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
                  <tbody>{changes.map(ch => (
                    <tr key={ch.field}>
                      <td style={{ ...s.td, fontFamily: "monospace", whiteSpace: "nowrap" }}>{ch.field}</td>
                      <td style={{ ...s.td, background: "#FEF2F2", maxWidth: 360, wordBreak: "break-word" }}>{show(ch.before)}</td>
                      <td style={{ ...s.td, background: "#F0FDF4", maxWidth: 360, wordBreak: "break-word" }}>{show(ch.after)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </div>
          )}
        </div>
      ))}
      <h3 style={{ fontSize: "0.9rem", marginTop: 24 }}>Activity</h3>
      {data.audit.map((a, i) => (
        <div key={i} style={{ fontSize: "0.76rem", padding: "4px 0", color: C.mid }}>
          {a.at ? new Date(a.at).toLocaleString("en-GB") : ""} · <strong>{a.user || "—"}</strong> · {label(a.action)}
          {a.detail?.comment ? ` — “${a.detail.comment}”` : ""}{a.detail?.locale ? ` (${a.detail.locale})` : ""}
        </div>
      ))}
    </div>
  )
}
