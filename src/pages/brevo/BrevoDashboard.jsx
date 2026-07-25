import { useEffect, useState } from "react"
import { brevoDashboardApi } from "../../lib/brevoApi"

const cardStyle = {
  background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12,
  padding: 20, display: "flex", flexDirection: "column", gap: 6, minWidth: 0,
}
const labelStyle = { fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.03em" }
const valueStyle = { fontFamily: "inherit", fontSize: "1.8rem", fontWeight: 700, color: "#111" }
const subStyle = { fontFamily: "inherit", fontSize: "0.78rem", color: "#9CA3AF" }

function StatCard({ label, value, sub }) {
  return (
    <div style={cardStyle}>
      <span style={labelStyle}>{label}</span>
      <span style={valueStyle}>{value}</span>
      {sub && <span style={subStyle}>{sub}</span>}
    </div>
  )
}

function SectionTitle({ children }) {
  return <h2 style={{ fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, color: "#374151", margin: "28px 0 12px" }}>{children}</h2>
}

export default function BrevoDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    brevoDashboardApi.get()
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setError(e.message || "Failed to load dashboard") })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return <div style={{ fontFamily: "inherit", color: "#6B7280", padding: 24 }}>Loading dashboard…</div>
  }
  if (error) {
    return <div style={{ fontFamily: "inherit", color: "#991B1B", padding: 24 }}>{error}</div>
  }
  if (!data) return null

  return (
    <div>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: "0 0 4px" }}>Brevo Dashboard</h1>
      <p style={{ fontFamily: "inherit", fontSize: "0.85rem", color: "#6B7280", margin: "0 0 8px" }}>
        An overview of your contacts, campaigns, automations, and transactional activity.
      </p>

      <SectionTitle>Contacts</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <StatCard label="Total Contacts" value={data.contacts_total} />
        <StatCard label="Subscribed" value={data.contacts_subscribed} />
        <StatCard label="Unsubscribed" value={data.contacts_unsubscribed} />
        <StatCard label="New (30 days)" value={data.contacts_new_last_30_days} />
        <StatCard label="Lists" value={data.lists_total} />
      </div>

      <SectionTitle>Marketing</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <StatCard label="Campaigns" value={data.campaigns_total} sub={`${data.campaigns_sent} sent · ${data.campaigns_draft} draft`} />
        <StatCard label="Emails Sent (30 days)" value={data.emails_sent_last_30_days} />
      </div>

      <SectionTitle>Automations</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <StatCard label="Workflows" value={data.automations_total} sub={`${data.automations_active} active`} />
        <StatCard label="Runs (30 days)" value={data.automation_runs_last_30_days} />
      </div>

      <SectionTitle>Transactional</SectionTitle>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <StatCard label="Emails (30 days)" value={data.transactional_emails_last_30_days} />
        <StatCard label="SMS (30 days)" value={data.transactional_sms_last_30_days} />
      </div>
    </div>
  )
}
