import { useState, useEffect, useCallback } from "react"
import { brevoApi } from "../../lib/api"
import { s, fmtDate } from "./shared"

const CHANNELS = [
  { id: "email", label: "Email" },
  { id: "sms", label: "SMS" },
]

const VIEWS_BY_CHANNEL = {
  email: [
    { id: "realtime", label: "Real-time" },
    { id: "statistics", label: "Statistics" },
    { id: "logs", label: "Logs" },
    { id: "templates", label: "Templates" },
  ],
  sms: [
    { id: "realtime", label: "Real-time" },
    { id: "statistics", label: "Statistics" },
    { id: "logs", label: "Logs" },
  ],
}

function StatsPanel({ stats }) {
  if (!stats) return <div style={{ color: "#6B7280" }}>Loading…</div>
  const cards = [
    ["Total sent", stats.total_sent],
    ["Delivered", stats.delivered],
    ["Failed", stats.failed],
    ["Delivered rate", `${stats.delivered_rate}%`],
  ]
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
      {cards.map(([label, value]) => (
        <div key={label} style={{ ...s.card, flex: "1 1 160px" }}>
          <div style={{ fontSize: "0.72rem", color: "#6B7280", fontWeight: 600 }}>{label}</div>
          <div style={{ fontSize: "1.4rem", fontWeight: 700 }}>{value}</div>
        </div>
      ))}
    </div>
  )
}

function EmailLogsTable({ logs }) {
  return (
    <div style={s.panel}>
      <table style={s.table}>
        <thead><tr><th style={s.th}>To</th><th style={s.th}>Subject</th><th style={s.th}>Status</th><th style={s.th}>Sent</th></tr></thead>
        <tbody>
          {logs.length === 0 ? (
            <tr><td style={s.td} colSpan={4}>No logs yet.</td></tr>
          ) : logs.map(l => (
            <tr key={l.id}>
              <td style={s.td}>{l.to_email}</td>
              <td style={s.td}>{l.subject || "—"}</td>
              <td style={{ ...s.td, textTransform: "capitalize" }}>{l.status}</td>
              <td style={s.td}>{fmtDate(l.sent_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SmsLogsTable({ logs }) {
  return (
    <div style={s.panel}>
      <table style={s.table}>
        <thead><tr><th style={s.th}>To</th><th style={s.th}>Message</th><th style={s.th}>Status</th><th style={s.th}>Sent</th></tr></thead>
        <tbody>
          {logs.length === 0 ? (
            <tr><td style={s.td} colSpan={4}>No logs yet.</td></tr>
          ) : logs.map(l => (
            <tr key={l.id}>
              <td style={s.td}>{l.to_phone}</td>
              <td style={{ ...s.td, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.message}</td>
              <td style={{ ...s.td, textTransform: "capitalize" }}>{l.status}</td>
              <td style={s.td}>{fmtDate(l.sent_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TemplatesTable({ templates }) {
  return (
    <div style={s.panel}>
      <table style={s.table}>
        <thead><tr><th style={s.th}>Name</th><th style={s.th}>Subject</th></tr></thead>
        <tbody>
          {templates.length === 0 ? (
            <tr><td style={s.td} colSpan={2}>No templates yet.</td></tr>
          ) : templates.map(t => (
            <tr key={t.id}><td style={s.td}>{t.name}</td><td style={s.td}>{t.subject}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function TransactionalTab() {
  const [channel, setChannel] = useState("email")
  const [view, setView] = useState("realtime")
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (view === "statistics") {
        setData(await (channel === "email" ? brevoApi.transactional.email.stats() : brevoApi.transactional.sms.stats()))
      } else if (view === "templates") {
        setData(await brevoApi.transactional.email.templates())
      } else {
        // realtime + logs both show the logs table; realtime scopes to the last 15 minutes
        const sinceMinutes = view === "realtime" ? 15 : undefined
        setData(await (channel === "email" ? brevoApi.transactional.email.logs(sinceMinutes) : brevoApi.transactional.sms.logs(sinceMinutes)))
      }
    } finally {
      setLoading(false)
    }
  }, [channel, view])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (view !== "realtime") return
    const interval = setInterval(load, 10000)
    return () => clearInterval(interval)
  }, [view, load])

  const views = VIEWS_BY_CHANNEL[channel]

  return (
    <div>
      <h2 style={s.sectionTitle}>Transactional</h2>
      <div style={s.subTabs}>
        {CHANNELS.map(c => (
          <button key={c.id} style={s.subTabBtn(channel === c.id)} onClick={() => { setChannel(c.id); setView("realtime") }}>
            {c.label}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {views.map(v => (
          <button key={v.id} style={{ ...s.btnSecondary, background: view === v.id ? "#2563EB" : "#F3F4F6", color: view === v.id ? "#fff" : "#111" }} onClick={() => setView(v.id)}>
            {v.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ color: "#6B7280" }}>Loading…</div>
      ) : view === "statistics" ? (
        <StatsPanel stats={data} />
      ) : view === "templates" ? (
        <TemplatesTable templates={data || []} />
      ) : channel === "email" ? (
        <EmailLogsTable logs={data || []} />
      ) : (
        <SmsLogsTable logs={data || []} />
      )}
    </div>
  )
}
