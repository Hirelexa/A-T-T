// SEO dashboard — SEO Management Phase 6. Landing pages by status, pages
// needing attention, and (when configured) Search Console and GA4 figures.
// Without configuration the integrations say "not connected": no sample data.
import { useCallback, useEffect, useState } from "react"
import { RefreshCw } from "lucide-react"
import { seoApi } from "../lib/api"
import { C, s, Badge, Notice } from "./adminUi"

const errorMessage = (err) => err?.message || "Something went wrong"
const pct = (v) => `${(Number(v || 0) * 100).toFixed(1)}%`
const num = (v) => Number(v || 0).toLocaleString("en-GB")

function Tile({ label, value, color }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 16px" }}>
      <div style={{ fontSize: "1.5rem", fontWeight: 700, color: color || C.dark }}>{value}</div>
      <div style={{ fontSize: "0.72rem", color: C.muted }}>{label}</div>
    </div>
  )
}

function NotConnected({ name, reason, envs }) {
  return (
    <div style={{ ...s.card, marginBottom: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><strong style={{ fontSize: "0.88rem" }}>{name}</strong><Badge>not connected</Badge></div>
      <p style={{ fontSize: "0.76rem", color: C.muted, margin: "8px 0 0", lineHeight: 1.5 }}>{reason} Server settings: {envs}.</p>
    </div>
  )
}

export default function SeoDashboardTab({ site, onOpen }) {
  const [data, setData] = useState(null)
  const [stats, setStats] = useState(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const load = useCallback((refresh) => {
    setLoading(true); setError("")
    Promise.all([seoApi.dashboard(site), seoApi.analytics(site, refresh)])
      .then(([d, a]) => { setData(d); setStats(a) })
      .catch(err => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [site])
  useEffect(() => { load(false) }, [load])
  if (error) return <Notice tone="error">{error}</Notice>
  if (!data) return <div style={{ color: C.subtle, padding: 24 }}>Loading the dashboard…</div>
  const c = data.counts
  const gsc = stats?.gsc, ga4 = stats?.ga4
  const S = site.toUpperCase()
  const topPages = gsc?.pages ? Object.entries(gsc.pages).sort((a, b) => b[1].clicks - a[1].clicks).slice(0, 15) : []
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12, marginBottom: 20 }}>
        <Tile label="Landing pages" value={c.total} />
        <Tile label="Published" value={c.published} color={C.greenText} />
        <Tile label="In review" value={c.review} color={C.yellowText} />
        <Tile label="Draft" value={c.draft} />
        <Tile label="Archived" value={c.archived} color={C.muted} />
      </div>
      <div style={{ ...s.cardFlat, marginBottom: 20 }}>
        <div style={{ padding: "12px 16px", fontWeight: 700, fontSize: "0.88rem" }}>Pages needing attention <Badge color={data.attention.length ? "yellow" : "green"}>{data.attention.length}</Badge></div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <tbody>
            {data.attention.map(a => (
              <tr key={a.id} style={{ cursor: "pointer" }} onClick={() => onOpen(a.id)}>
                <td style={s.td}><strong>{a.name}</strong> <span style={{ color: C.subtle, fontSize: "0.72rem" }}>{a.type}</span></td>
                <td style={s.td}><Badge>{a.status}</Badge></td>
                <td style={s.td}>{a.reasons.join(" · ")}</td>
              </tr>
            ))}
            {!data.attention.length && <tr><td style={{ ...s.td, color: C.subtle }}>Nothing to fix.</td></tr>}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <h3 style={{ fontSize: "0.95rem", margin: 0 }}>Search performance (last 28 days)</h3>
        <button type="button" style={s.btnGhost} disabled={loading} onClick={() => load(true)}><RefreshCw size={13} /> {loading ? "Loading…" : "Refresh from Google"}</button>
      </div>
      {!gsc?.connected ? <NotConnected name="Google Search Console" reason={gsc?.reason || ""} envs={`GOOGLE_SEO_SERVICE_ACCOUNT_JSON, GSC_PROPERTY_${S}`} /> :
        gsc.error ? <Notice tone="error">Search Console: {gsc.error}</Notice> : (
          <div style={s.cardFlat}>
            <div style={{ display: "flex", gap: 24, padding: "12px 16px", fontSize: "0.82rem" }}>
              <span>Clicks <strong>{num(gsc.totals.clicks)}</strong></span><span>Impressions <strong>{num(gsc.totals.impressions)}</strong></span><span>CTR <strong>{pct(gsc.totals.ctr)}</strong></span>
              <span style={{ color: C.subtle }}>{gsc.start} → {gsc.end}{gsc.cached ? " (cached)" : ""}</span>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>{["Page", "Clicks", "Impressions", "CTR", "Avg position", "Top queries"].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
              <tbody>{topPages.map(([path, p]) => (
                <tr key={path}>
                  <td style={{ ...s.td, fontFamily: "monospace", fontSize: "0.74rem" }}>{path}</td>
                  <td style={s.td}>{num(p.clicks)}</td><td style={s.td}>{num(p.impressions)}</td><td style={s.td}>{pct(p.ctr)}</td>
                  <td style={s.td}>{p.position ? p.position.toFixed(1) : "—"}</td>
                  <td style={{ ...s.td, fontSize: "0.72rem" }}>{p.queries.slice(0, 3).map(q => q.query).join(", ")}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      <div style={{ marginTop: 16 }}>
        {!ga4?.connected ? <NotConnected name="Google Analytics 4" reason={ga4?.reason || ""} envs={`GOOGLE_SEO_SERVICE_ACCOUNT_JSON, GA4_PROPERTY_${S}`} /> :
          ga4.error ? <Notice tone="error">GA4: {ga4.error}</Notice> : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
              <Tile label="Organic sessions" value={num(ga4.totals.organic_sessions)} />
              <Tile label={`Enquiries (${ga4.events.enquiry.join(", ")})`} value={num(ga4.totals.enquiries)} />
              <Tile label={`Bookings (${ga4.events.booking.join(", ")})`} value={num(ga4.totals.bookings)} />
            </div>
          )}
      </div>
    </div>
  )
}
