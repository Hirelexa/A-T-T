import { useState, useEffect, useCallback, useMemo } from "react"
import { Download, RefreshCw, Search, X, FileText, BookOpen, Users, ExternalLink } from "lucide-react"
import BrevoSidebarLayout from "../components/BrevoSidebarLayout"
import { leadsApi } from "../lib/api"
import { C, s, Toast, useToast, Badge, PageHeader, Notice, downloadBlob } from "../components/adminUi"
import DateInput from "../components/DateInput"
import { formatDateTime, todayISO } from "../utils/dates"

const fmtDateTime = (d) => formatDateTime(d, "—")

const PAGE_SIZE = 50
const EMPTY_FILTERS = { kind: "", trip: "", q: "", date_from: "", date_to: "" }
const KIND_LABEL = { catalogue: "Catalogue", programme: "Trip programme" }

function YesNo({ value }) {
  if (value == null) return <span style={{ color: C.subtle }}>—</span>
  return value
    ? <Badge color="green">Yes</Badge>
    : <Badge color="gray">No</Badge>
}

function StatTile({ icon: Icon, label, value, hint }) {
  return (
    <div style={{ flex: "1 1 180px", background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.muted, fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
        <Icon size={13} /> {label}
      </div>
      <div style={{ fontSize: "1.5rem", fontWeight: 700, color: C.dark, marginTop: 4 }}>{value}</div>
      {hint && <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 2 }}>{hint}</div>}
    </div>
  )
}

export default function LeadsPage() {
  const [toast, showToast, closeToast] = useToast()

  // Stats (totals + per-trip download tracking)
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState("")

  // Leads table
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [searchInput, setSearchInput] = useState("")
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [exporting, setExporting] = useState(false)

  const loadStats = useCallback(() => {
    setStatsLoading(true)
    setStatsError("")
    leadsApi.stats()
      .then(res => setStats(res || null))
      .catch(e => { setStats(null); setStatsError(e.message || "Could not load download stats") })
      .finally(() => setStatsLoading(false))
  }, [])

  const loadLeads = useCallback(() => {
    setLoading(true)
    setError("")
    leadsApi.list({ ...filters, page, limit: PAGE_SIZE })
      .then(res => {
        const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setRows(data)
        setTotal(Number(res?.meta?.total ?? data.length) || 0)
      })
      .catch(e => { setRows([]); setTotal(0); setError(e.message || "Could not load leads") })
      .finally(() => setLoading(false))
  }, [filters, page])

  useEffect(() => { loadStats() }, [loadStats])
  useEffect(() => { loadLeads() }, [loadLeads])

  // Debounce the free-text search box into the filters.
  useEffect(() => {
    const handle = setTimeout(() => {
      setFilters(prev => (prev.q === searchInput.trim() ? prev : { ...prev, q: searchInput.trim() }))
      setPage(1)
    }, 350)
    return () => clearTimeout(handle)
  }, [searchInput])

  const setFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS)
    setSearchInput("")
    setPage(1)
  }

  const refresh = () => { loadStats(); loadLeads() }

  const handleExport = () => {
    setExporting(true)
    leadsApi.exportCsv(filters)
      .then(blob => {
        const stamp = todayISO()
        downloadBlob(blob, `leads-${filters.kind || "all"}${filters.trip ? `-${filters.trip}` : ""}-${stamp}.csv`)
        showToast("CSV downloaded")
      })
      .catch(e => showToast(e.message || "Export failed", false))
      .finally(() => setExporting(false))
  }

  const byTrip = useMemo(() => (Array.isArray(stats?.byTrip) ? stats.byTrip : []), [stats])
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const hasFilters = Object.values(filters).some(Boolean) || !!searchInput
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const lastRow = Math.min(page * PAGE_SIZE, total)

  return (
    <BrevoSidebarLayout activeId="leads">
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Leads (PDF downloads)"
        subtitle="Everyone who left their email on the trips website to download the trips catalogue or a trip programme (PDF). The PDF link is emailed to them automatically."
        action={(
          <>
            <button type="button" onClick={refresh} style={s.btnGhost} title="Reload">
              <RefreshCw size={14} /> Refresh
            </button>
            <button type="button" onClick={handleExport} disabled={exporting} style={{ ...s.btnPrimary, height: 36, opacity: exporting ? 0.7 : 1 }}>
              <Download size={14} /> {exporting ? "Exporting…" : "Export CSV"}
            </button>
          </>
        )}
      />

      {/* Totals */}
      {statsError ? (
        <Notice tone="warn" action={<button type="button" onClick={loadStats} style={s.btnGhost}>Retry</button>}>
          Download stats are not available right now ({statsError}).
        </Notice>
      ) : (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
          <StatTile icon={Users} label="Total leads" value={statsLoading ? "…" : (stats?.total ?? 0)} />
          <StatTile icon={BookOpen} label="Catalogue downloads" value={statsLoading ? "…" : (stats?.byKind?.catalogue ?? 0)} hint="“See our trips catalogue” box" />
          <StatTile icon={FileText} label="Programme downloads" value={statsLoading ? "…" : (stats?.byKind?.programme ?? 0)} hint="“Download programme” on trip pages" />
        </div>
      )}

      {/* Downloads per trip */}
      <div style={{ ...s.cardFlat, marginBottom: 24 }}>
        <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <div style={{ fontWeight: 700, fontSize: "0.9rem", color: C.dark }}>Downloads per trip</div>
          <div style={{ fontSize: "0.72rem", color: C.subtle }}>Click a row to see who downloaded it.</div>
        </div>
        {statsLoading ? (
          <div style={{ padding: 28, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>Loading…</div>
        ) : byTrip.length === 0 ? (
          <div style={{ padding: 28, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>
            {statsError ? "Not available." : "No downloads yet."}
          </div>
        ) : (
          <div style={{ overflowX: "auto", maxHeight: 320, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={s.th}>Trip</th>
                  <th style={{ ...s.th, textAlign: "right" }}>Downloads</th>
                  <th style={s.th}>Last download</th>
                </tr>
              </thead>
              <tbody>
                {byTrip.map(row => {
                  const slug = row.tripSlug || ""
                  const isCatalogue = !slug
                  const active = !isCatalogue && filters.trip === slug
                  return (
                    <tr
                      key={slug || "__catalogue"}
                      onClick={() => {
                        setFilters(prev => (isCatalogue
                          ? { ...prev, kind: "catalogue", trip: "" }
                          : { ...prev, kind: active ? prev.kind : "", trip: active ? "" : slug }))
                        setPage(1)
                      }}
                      style={{ cursor: "pointer", background: active ? "#EEF6FF" : undefined }}
                    >
                      <td style={s.td}>
                        <div style={{ fontWeight: 600, color: C.dark }}>{row.tripTitle || (isCatalogue ? "Trips catalogue" : slug)}</div>
                        {slug && <div style={{ fontSize: "0.7rem", color: C.subtle }}>{slug}</div>}
                      </td>
                      <td style={{ ...s.td, textAlign: "right", fontWeight: 700, color: C.dark }}>{row.count ?? 0}</td>
                      <td style={s.td}>{fmtDateTime(row.last)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 14 }}>
        <div style={{ position: "relative", flex: "1 1 220px", minWidth: 200 }}>
          <label style={s.label}>Search</label>
          <span style={{ position: "absolute", left: 10, bottom: 12, color: C.subtle, display: "flex" }}><Search size={15} /></span>
          <input type="text" value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Name or email…" style={{ ...s.input, paddingLeft: 32 }} />
        </div>
        <div style={{ flex: "0 1 170px" }}>
          <label style={s.label}>Type</label>
          <select value={filters.kind} onChange={e => setFilter("kind", e.target.value)} style={{ ...s.input, cursor: "pointer" }}>
            <option value="">All downloads</option>
            <option value="catalogue">Catalogue</option>
            <option value="programme">Trip programme</option>
          </select>
        </div>
        <div style={{ flex: "0 1 220px" }}>
          <label style={s.label}>Trip</label>
          <select value={filters.trip} onChange={e => setFilter("trip", e.target.value)} style={{ ...s.input, cursor: "pointer" }}>
            <option value="">All trips</option>
            {byTrip.filter(r => r.tripSlug).map(r => (
              <option key={r.tripSlug} value={r.tripSlug}>{r.tripTitle || r.tripSlug}</option>
            ))}
            {filters.trip && !byTrip.some(r => r.tripSlug === filters.trip) && (
              <option value={filters.trip}>{filters.trip}</option>
            )}
          </select>
        </div>
        <div style={{ flex: "0 1 150px" }}>
          <label style={s.label}>From</label>
          <DateInput value={filters.date_from} max={filters.date_to || undefined} onChange={e => setFilter("date_from", e.target.value)} aria-label="From date" style={s.input} />
        </div>
        <div style={{ flex: "0 1 150px" }}>
          <label style={s.label}>To</label>
          <DateInput value={filters.date_to} min={filters.date_from || undefined} onChange={e => setFilter("date_to", e.target.value)} aria-label="To date" style={s.input} />
        </div>
        {hasFilters && (
          <button type="button" onClick={resetFilters} style={{ ...s.btnGhost, height: 40 }}>
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      {/* Leads table */}
      {error && (
        <Notice tone="error" action={<button type="button" onClick={loadLeads} style={s.btnGhost}>Retry</button>}>
          Could not load leads: {error}
        </Notice>
      )}
      <div style={s.cardFlat}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980 }}>
            <thead>
              <tr>
                <th style={s.th}>Date</th>
                <th style={s.th}>Name</th>
                <th style={s.th}>Email</th>
                <th style={s.th}>Type</th>
                <th style={s.th}>Trip</th>
                <th style={s.th}>Language</th>
                <th style={s.th}>Consent</th>
                <th style={s.th}>Newsletter</th>
                <th style={s.th}>Email sent</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ ...s.td, padding: 36, textAlign: "center", color: C.subtle }}>Loading leads…</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={9} style={{ ...s.td, padding: 36, textAlign: "center", color: C.subtle }}>
                  {error ? "—" : hasFilters ? "No leads match these filters." : "No downloads yet. Leads appear here as soon as someone requests a PDF on the website."}
                </td></tr>
              ) : rows.map(r => {
                const name = [r.firstName, r.lastName].filter(Boolean).join(" ")
                return (
                  <tr key={r.id}>
                    <td style={{ ...s.td, whiteSpace: "nowrap" }}>{fmtDateTime(r.createdAt)}</td>
                    <td style={{ ...s.td, color: C.dark, fontWeight: 600, whiteSpace: "nowrap" }}>{name || <span style={{ color: C.subtle, fontWeight: 400 }}>—</span>}</td>
                    <td style={s.td}>
                      {r.email ? <a href={`mailto:${r.email}`} style={{ color: C.primary, textDecoration: "none" }}>{r.email}</a> : "—"}
                    </td>
                    <td style={s.td}>
                      <Badge color={r.kind === "programme" ? "purple" : "blue"}>{KIND_LABEL[r.kind] || r.kind || "—"}</Badge>
                    </td>
                    <td style={s.td}>
                      {r.tripTitle || r.tripSlug
                        ? (
                          <div>
                            <div style={{ color: C.dark }}>{r.tripTitle || r.tripSlug}</div>
                            {r.pageUrl && <a href={r.pageUrl} target="_blank" rel="noreferrer" style={{ fontSize: "0.7rem", color: C.subtle, display: "inline-flex", alignItems: "center", gap: 3 }}>page <ExternalLink size={11} /></a>}
                          </div>
                        )
                        : <span style={{ color: C.subtle }}>{r.kind === "catalogue" ? "Trips catalogue" : "—"}</span>}
                    </td>
                    <td style={{ ...s.td, textTransform: "uppercase" }}>{r.language || "—"}</td>
                    <td style={s.td}><YesNo value={r.privacyConsent} /></td>
                    <td style={s.td}><YesNo value={r.newsletter} /></td>
                    <td style={s.td}>
                      {r.emailSent == null
                        ? <span style={{ color: C.subtle }}>—</span>
                        : r.emailSent ? <Badge color="green">Sent</Badge> : <Badge color="red">Not sent</Badge>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", borderTop: `1px solid ${C.border}`, fontSize: "0.75rem", color: C.muted, gap: 12, flexWrap: "wrap" }}>
          <span>{total === 0 ? "0 leads" : `${firstRow}–${lastRow} of ${total} leads`}</span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button type="button" style={{ ...s.btnGhost, height: 30 }} disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>← Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button type="button" style={{ ...s.btnGhost, height: 30 }} disabled={page >= totalPages || loading} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Next →</button>
          </div>
        </div>
      </div>
    </BrevoSidebarLayout>
  )
}
