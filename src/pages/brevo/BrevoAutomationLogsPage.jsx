import { useEffect, useState, useCallback } from "react"
import { brevoAutomationsApi } from "../../lib/brevoApi"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  input: { padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
}

const STATUS_COLORS = {
  sent: ["#DCFCE7", "#166534"],
  failed: ["#FEE2E2", "#991B1B"],
  skipped: ["#F3F4F6", "#4B5563"],
}

function Badge({ status }) {
  const [bg, col] = STATUS_COLORS[status] || STATUS_COLORS.skipped
  return <span style={{ background: bg, color: col, padding: "2px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize" }}>{status}</span>
}

const fmt = (d) => { try { return new Date(d).toLocaleString() } catch { return d } }

export default function BrevoAutomationLogsPage() {
  const [workflows, setWorkflows] = useState([])
  const [selectedId, setSelectedId] = useState("")
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    brevoAutomationsApi.list()
      .then(setWorkflows)
      .catch(e => setError(e.message || "Failed to load workflows"))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = selectedId ? await brevoAutomationsApi.logsFor(selectedId) : await brevoAutomationsApi.allLogs()
      setLogs(data)
    } catch (e) {
      setError(e.message || "Failed to load logs")
    } finally {
      setLoading(false)
    }
  }, [selectedId])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Logs</h1>
        <select style={{ ...s.input, width: 240 }} value={selectedId} onChange={e => setSelectedId(e.target.value)}>
          <option value="">All workflows</option>
          {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>

      {error && <p style={{ fontFamily: "inherit", color: "#991B1B" }}>{error}</p>}

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={s.th}>Contact</th><th style={s.th}>Status</th><th style={s.th}>Detail</th><th style={s.th}>Executed</th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={4}>Loading…</td></tr>
            ) : logs.length === 0 ? (
              <tr><td style={s.td} colSpan={4}>No log entries yet.</td></tr>
            ) : logs.map(l => (
              <tr key={l.id}>
                <td style={s.td}>{l.contact_email || l.contact_id}</td>
                <td style={s.td}><Badge status={l.status} /></td>
                <td style={s.td}>{l.detail || "—"}</td>
                <td style={s.td}>{fmt(l.executed_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
