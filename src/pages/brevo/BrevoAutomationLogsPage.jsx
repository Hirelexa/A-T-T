import { useEffect, useState, useCallback } from "react"
import { Play, XCircle, Clock, CheckCircle2, AlertTriangle, RefreshCw, Filter } from "lucide-react"
import { brevoAutomationsApi } from "../../lib/brevoApi"
import { formatDateTime } from "../../utils/dates"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  input: { padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.74rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  tabBtn: (active) => ({
    padding: "8px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500,
    color: active ? "#fff" : "#4B5563", background: active ? "#2563EB" : "#F3F4F6", border: "none", cursor: "pointer",
  }),
}

const RUN_STATE_BADGES = {
  pending: ["#EFF6FF", "#1D4ED8"],
  running: ["#DBEAFE", "#1E40AF"],
  waiting: ["#FEF3C7", "#92400E"],
  completed: ["#DCFCE7", "#166534"],
  failed: ["#FEE2E2", "#991B1B"],
  cancelled: ["#F3F4F6", "#4B5563"],
  paused: ["#FEF3C7", "#D97706"],
  draft: ["#F3F4F6", "#6B7280"],
}

function StateBadge({ state }) {
  const [bg, col] = RUN_STATE_BADGES[state] || RUN_STATE_BADGES.draft
  return (
    <span style={{ background: bg, color: col, padding: "3px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize" }}>
      {state}
    </span>
  )
}

const fmt = (d) => { if (!d) return "—"; return formatDateTime(d, "—") }

export default function BrevoAutomationLogsPage() {
  const [activeTab, setActiveTab] = useState("runs") // "runs" | "logs"
  const [workflows, setWorkflows] = useState([])
  const [selectedWorkflowId, setSelectedWorkflowId] = useState("")
  const [selectedState, setSelectedState] = useState("")
  const [runs, setRuns] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [actionMsg, setActionMsg] = useState("")

  useEffect(() => {
    brevoAutomationsApi.list()
      .then(setWorkflows)
      .catch(e => setError(e.message || "Failed to load workflows"))
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const stateParam = selectedState ? selectedState.toLowerCase() : undefined
      const wfParam = selectedWorkflowId || undefined

      const [runsData, logsData] = await Promise.all([
        brevoAutomationsApi.listAllRuns({
          automation_id: wfParam,
          state: stateParam,
        }).catch(() => []),
        wfParam
          ? brevoAutomationsApi.logsFor(wfParam).catch(() => [])
          : brevoAutomationsApi.allLogs().catch(() => []),
      ])

      setRuns(runsData || [])
      setLogs(logsData || [])
    } catch (e) {
      setError(e.message || "Failed to load execution data")
    } finally {
      setLoading(false)
    }
  }, [selectedWorkflowId, selectedState])

  useEffect(() => { loadData() }, [loadData])

  const handleRetry = async (runId) => {
    try {
      await brevoAutomationsApi.retryRun(runId)
      setActionMsg("Automation run enqueued for retry!")
      setTimeout(() => setActionMsg(""), 3000)
      loadData()
    } catch (e) { setError(e.message || "Retry failed") }
  }

  const handleCancel = async (runId) => {
    try {
      await brevoAutomationsApi.cancelRun(runId)
      setActionMsg("Automation run cancelled.")
      setTimeout(() => setActionMsg(""), 3000)
      loadData()
    } catch (e) { setError(e.message || "Cancel failed") }
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>
            Automation Execution State & Logs
          </h1>
          <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#6B7280", margin: "4px 0 0" }}>
            Durable per-contact workflow runs, Celery delay timers, and step logs
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <select style={{ ...s.input, width: 220 }} value={selectedWorkflowId} onChange={e => setSelectedWorkflowId(e.target.value)}>
            <option value="">All Workflows</option>
            {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>

          {activeTab === "runs" && (
            <select style={{ ...s.input, width: 150 }} value={selectedState} onChange={e => setSelectedState(e.target.value)}>
              <option value="">All States</option>
              <option value="pending">Pending</option>
              <option value="running">Running</option>
              <option value="waiting">Waiting</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          )}

          <button style={s.btnGhost} onClick={loadData} title="Refresh execution state">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button style={s.tabBtn(activeTab === "runs")} onClick={() => setActiveTab("runs")}>
          Automation Runs ({runs.length})
        </button>
        <button style={s.tabBtn(activeTab === "logs")} onClick={() => setActiveTab("logs")}>
          Step Execution Logs ({logs.length})
        </button>
      </div>

      {actionMsg && (
        <div style={{ background: "#DCFCE7", color: "#166534", padding: "8px 14px", borderRadius: 8, fontSize: "0.8rem", fontWeight: 600, marginBottom: 16 }}>
          {actionMsg}
        </div>
      )}

      {error && <p style={{ fontFamily: "inherit", color: "#991B1B", marginBottom: 12 }}>{error}</p>}

      <div style={s.panel}>
        {activeTab === "runs" ? (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={s.th}>Contact ID / Email</th>
                <th style={s.th}>Trigger Event</th>
                <th style={s.th}>State</th>
                <th style={s.th}>Next Execution Time</th>
                <th style={s.th}>Started At</th>
                <th style={s.th}>Error / Retry</th>
                <th style={s.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td style={s.td} colSpan={7}>Loading runs...</td></tr>
              ) : runs.length === 0 ? (
                <tr><td style={s.td} colSpan={7}>No automation runs recorded yet. Trigger a workflow to see execution state.</td></tr>
              ) : runs.map(r => {
                const wfName = workflows.find(w => w.id === r.automation_id)?.name
                return (
                  <tr key={r.id}>
                    <td style={s.td}>
                      <span style={{ fontWeight: 600, color: "#111827", display: "block" }}>{r.contact_id}</span>
                      {wfName && <span style={{ fontSize: "0.74rem", color: "#6B7280" }}>Workflow: {wfName}</span>}
                    </td>
                    <td style={s.td}>
                      <span style={{ background: "#F3F4F6", padding: "2px 8px", borderRadius: 6, fontSize: "0.74rem" }}>
                        {r.trigger_event || "manual"}
                      </span>
                    </td>
                    <td style={s.td}>
                      <StateBadge state={r.state} />
                    </td>
                    <td style={s.td}>
                      {r.state === "waiting" ? (
                        <span style={{ color: "#D97706", fontWeight: 600, fontSize: "0.78rem" }}>
                          <Clock size={12} style={{ inlineSize: 12, display: "inline", marginRight: 4 }} />
                          {fmt(r.next_run_at)}
                        </span>
                      ) : "—"}
                    </td>
                    <td style={s.td}>{fmt(r.started_at)}</td>
                    <td style={s.td}>
                      {r.error ? (
                        <span style={{ color: "#991B1B", fontSize: "0.75rem", display: "block", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis" }} title={r.error}>
                          {r.error} (Retries: {r.retry_count || 0})
                        </span>
                      ) : (
                        <span style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>Attempts: {r.retry_count || 0}</span>
                      )}
                    </td>
                    <td style={s.td}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {(r.state === "failed" || r.state === "cancelled") && (
                          <button
                            style={{ ...s.btnGhost, background: "#FEF3C7", color: "#92400E" }}
                            onClick={() => handleRetry(r.id)}
                            title="Retry execution from current step"
                          >
                            <RefreshCw size={11} /> Retry
                          </button>
                        )}
                        {(r.state === "pending" || r.state === "waiting") && (
                          <button
                            style={{ ...s.btnGhost, background: "#FEE2E2", color: "#991B1B" }}
                            onClick={() => handleCancel(r.id)}
                            title="Cancel waiting run"
                          >
                            <XCircle size={11} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={s.th}>Contact</th>
                <th style={s.th}>Status</th>
                <th style={s.th}>Step Detail</th>
                <th style={s.th}>Executed At</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td style={s.td} colSpan={4}>Loading log entries...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td style={s.td} colSpan={4}>No step execution logs recorded yet.</td></tr>
              ) : logs.map(l => (
                <tr key={l.id}>
                  <td style={s.td}>
                    <span style={{ fontWeight: 600 }}>{l.contact_email || l.contact_id}</span>
                  </td>
                  <td style={s.td}>
                    <span style={{
                      padding: "2px 8px", borderRadius: 10, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize",
                      background: l.status === "sent" ? "#DCFCE7" : l.status === "failed" ? "#FEE2E2" : "#F3F4F6",
                      color: l.status === "sent" ? "#166534" : l.status === "failed" ? "#991B1B" : "#4B5563"
                    }}>
                      {l.status}
                    </span>
                  </td>
                  <td style={s.td}>{l.detail || "—"}</td>
                  <td style={s.td}>{fmt(l.executed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
