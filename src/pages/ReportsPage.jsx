import React, { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { tripsApi, toursApi, reportsApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import * as XLSX from "xlsx"
import { formatDate, isoDateOnly } from "../utils/dates"
import { getEffectiveTripStatus, TRIP_BADGE_LABEL } from "../features/my-trips/utils/tripUtils"
import { ExternalLink, ChevronDown, ChevronUp, ChevronsUpDown, Check } from "lucide-react"

// ─── Constants ───────────────────────────────────────────
const PERF_CATEGORIES = [
  { id: "trips",           label: "Trips" },
  { id: "bookings",        label: "Bookings" },
  { id: "travelers",       label: "Travelers" },
  { id: "packages-addons", label: "Packages & Add-Ons" },
]
// Client feedback 26/11: Payments, Transactions, Transfers, Top-ups, Cash Flow
// and Upcoming Payments are ONE table now. The old tab URLs redirect to it.
const PAY_CATEGORIES = [
  { id: "transactions", label: "Transactions" },
]
const LEGACY_PAYMENT_TABS = ["payments", "transfers", "top-ups", "cash-flow", "upcoming-payments"]
const PAGE_SIZE = 50
const EXPORT_PAGE_SIZE = 500

// ─── Helpers ─────────────────────────────────────────────
// Always formatted in the row's own currency (never a hardcoded one).
function fmt(n, currency = "EUR") {
  if (n == null || Number.isNaN(Number(n))) return "—"
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "EUR" }).format(n)
  } catch {
    return `${Number(n).toFixed(2)} ${currency || ""}`.trim()
  }
}
// DD/MM/YYYY (client request).
function fmtDate(d) {
  return formatDate(d, "—")
}

// A trip's status as the client's trip type — never the raw "UPCOMING"
// (= a Catalogue trip without dates, platform tests 25/11 #1.1).
function tripStatusLabel(trip) {
  const eff = getEffectiveTripStatus(trip)
  return TRIP_BADGE_LABEL[eff] || eff
}
function downloadXLSX(rows, headers, filename) {
  const data = [headers, ...rows]
  const worksheet = XLSX.utils.aoa_to_sheet(data)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, "Report")
  const xlsxFilename = filename.endsWith(".xlsx") ? filename : filename.replace(/\.[^/.]+$/, "") + ".xlsx"
  XLSX.writeFile(workbook, xlsxFilename)
}

// ─── Shared UI ───────────────────────────────────────────
function SummaryCard({ label, value, color }) {
  return (
    <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: "18px 20px" }}>
      <div style={{ fontSize: "0.8rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: "1.8rem", fontWeight: 700, color: color || "#111827", fontFamily: "inherit" }}>{value ?? "—"}</div>
    </div>
  )
}
function InfoBanner() {
  const { t } = useLanguage()
  return (
    <div style={{ background: "#F0FDFA", border: "1px solid #CCFBF1", borderRadius: 8, padding: "10px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
      <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#2563EB", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, flexShrink: 0 }}>!</div>
      <span style={{ fontSize: "0.82rem", color: "#6B7280" }}>{t("reports.info_banner", "This report updates periodically. Recent activity may not be visible yet.")}</span>
    </div>
  )
}
function ExportBtn({ onClick }) {
  const { t } = useLanguage()
  return (
    <button onClick={onClick} style={{ height: 38, padding: "0 18px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
      {t("actions.export", "Export")} <ExternalLink size={14} />
    </button>
  )
}
function TripFilterDropdown({ trips = [], selectedTripId, onSelectTrip }) {
  const { t } = useLanguage()
  const [isOpen, setIsOpen] = useState(false)
  const [filterSearch, setFilterSearch] = useState("")
  const dropdownRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const selectedTrip = useMemo(() => {
    return trips.find(t => t.id === selectedTripId)
  }, [trips, selectedTripId])

  const filteredTrips = useMemo(() => {
    if (!Array.isArray(trips)) return []
    const sorted = [...trips].sort((a, b) => (a.title || a.destination || "").localeCompare(b.title || b.destination || ""))
    if (!filterSearch.trim()) return sorted
    const q = filterSearch.toLowerCase()
    return sorted.filter(t => (
      t.title?.toLowerCase().includes(q) ||
      t.destination?.toLowerCase().includes(q) ||
      t.id?.toLowerCase().includes(q)
    ))
  }, [trips, filterSearch])

  const selectedLabel = selectedTrip
    ? (selectedTrip.title || selectedTrip.destination || selectedTrip.id)
    : t("reports.all_trips_filter", "All Trips")

  return (
    <div ref={dropdownRef} style={{ position: "relative", minWidth: 220, display: "inline-block" }}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen)
          setFilterSearch("")
        }}
        style={{
          height: 38,
          padding: "0 14px",
          borderRadius: 6,
          border: "1px solid #E5E7EB",
          fontSize: "0.82rem",
          background: "#fff",
          color: "#374151",
          fontFamily: "inherit",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          width: "100%",
          textAlign: "left",
          outline: "none"
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }}>
          {selectedLabel}
        </span>
        <ChevronDown size={14} color="#6B7280" style={{ flexShrink: 0 }} />
      </button>

      {isOpen && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            zIndex: 50,
            minWidth: 280,
            maxWidth: 360,
            maxHeight: 320,
            background: "#fff",
            border: "1px solid #E5E7EB",
            borderRadius: 8,
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden"
          }}
        >
          {/* Search Bar Inside Dropdown */}
          <div style={{ padding: "8px", borderBottom: "1px solid #F3F4F6", background: "#F9FAFB" }}>
            <input
              type="text"
              autoFocus
              value={filterSearch}
              onChange={e => setFilterSearch(e.target.value)}
              placeholder={t("reports.search_trip_placeholder", "Search trip...")}
              style={{
                width: "100%",
                height: 32,
                padding: "0 10px",
                borderRadius: 4,
                border: "1px solid #D1D5DB",
                fontSize: "0.78rem",
                outline: "none",
                fontFamily: "inherit",
                boxSizing: "border-box"
              }}
            />
          </div>

          {/* Scrollable Trip Options List */}
          <div style={{ overflowY: "auto", flex: 1, padding: "4px 0" }}>
            <div
              onClick={() => {
                onSelectTrip("")
                setIsOpen(false)
              }}
              style={{
                padding: "8px 14px",
                fontSize: "0.8rem",
                color: !selectedTripId ? "#2563EB" : "#374151",
                fontWeight: !selectedTripId ? 600 : 400,
                background: !selectedTripId ? "#EFF6FF" : "transparent",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justify: "space-between"
              }}
            >
              <span>{t("reports.all_trips_filter", "All Trips")}</span>
              {!selectedTripId && <Check size={15} color="#2563EB" />}
            </div>

            {filteredTrips.length === 0 ? (
              <div style={{ padding: "12px 14px", fontSize: "0.78rem", color: "#9CA3AF", textAlign: "center" }}>
                {t("reports.no_trips_found", "No trips found")}
              </div>
            ) : (
              filteredTrips.map(tr => {
                const isSelected = tr.id === selectedTripId
                const label = tr.title || tr.destination || tr.id
                return (
                  <div
                    key={tr.id}
                    onClick={() => {
                      onSelectTrip(tr.id)
                      setIsOpen(false)
                    }}
                    style={{
                      padding: "8px 14px",
                      fontSize: "0.8rem",
                      color: isSelected ? "#2563EB" : "#374151",
                      fontWeight: isSelected ? 600 : 400,
                      background: isSelected ? "#EFF6FF" : "transparent",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justify: "space-between",
                      gap: 8
                    }}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {label}
                    </span>
                    {isSelected && <Check size={15} color="#2563EB" />}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
function EmptyRow({ cols, msg }) {
  const { t } = useLanguage()
  const fallback = msg || t("common.no_data", "No data available")
  return (
    <tr><td colSpan={cols} style={{ padding: "40px 24px", textAlign: "center", color: "#9CA3AF", fontSize: "0.82rem" }}>{fallback}</td></tr>
  )
}
function Loading() {
  const { t } = useLanguage()
  return <div style={{ textAlign: "center", padding: "60px 0", color: "#9CA3AF", fontSize: "0.85rem" }}>{t("common.loading", "Loading...")}</div>
}
function Th({ children, style }) {
  return <th style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontSize: "0.75rem", whiteSpace: "nowrap", ...style }}>{children} <ChevronDown size={12} style={{ verticalAlign: "-2px" }} /></th>
}
function Td({ children, link, style }) {
  return <td style={{ padding: "12px 16px", fontSize: "0.78rem", color: link ? "#2563EB" : "#4B5563", cursor: link ? "pointer" : "default", whiteSpace: "nowrap", ...style }}>{children ?? "—"}</td>
}
function StatusBadge({ status, label }) {
  const map = {
    confirmed:  { bg: "#DCFCE7", c: "#166534" },
    active:     { bg: "#DCFCE7", c: "#166534" },
    upcoming:   { bg: "#DBEAFE", c: "#1E40AF" },
    catalogue:  { bg: "#EEF2FF", c: "#3730A3" },
    open:       { bg: "#DCFCE7", c: "#166534" },
    deactivated:{ bg: "#FEE2E2", c: "#991B1B" },
    pending:    { bg: "#FEF9C3", c: "#854D0E" },
    cancelled:  { bg: "#FEE2E2", c: "#991B1B" },
    completed:  { bg: "#F3F4F6", c: "#374151" },
    draft:      { bg: "#F3F4F6", c: "#6B7280" },
    past:       { bg: "#E0E7FF", c: "#3730A3" },
    archived:   { bg: "#F3F4F6", c: "#9CA3AF" },
    paid:       { bg: "#DCFCE7", c: "#166534" },
    fully_paid: { bg: "#DCFCE7", c: "#166534" },
    paid_deposit:{ bg: "#DBEAFE", c: "#1E40AF" },
    reserved:   { bg: "#FEF9C3", c: "#854D0E" },
    overdue:    { bg: "#FEE2E2", c: "#991B1B" },
    failed:     { bg: "#F3F4F6", c: "#6B7280" },
    refunded:   { bg: "#EDE9FE", c: "#5B21B6" },
  }
  const s = map[status?.toLowerCase()] || { bg: "#F3F4F6", c: "#6B7280" }
  return <span style={{ background: s.bg, color: s.c, padding: "2px 8px", borderRadius: 4, fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", whiteSpace: "nowrap" }}>{label || (status ? String(status).replace(/_/g, " ") : "—")}</span>
}
function SimpleBarChart({ data, color = "#2563EB", height = 200 }) {
  if (!data?.length) return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF", fontSize: "0.8rem" }}>No data</div>
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div style={{ height, display: "flex", alignItems: "flex-end", gap: 8, padding: "0 8px 24px", position: "relative" }}>
      {data.map((d, i) => {
        const pct = (d.value / max) * (height - 40)
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, position: "relative" }}>
            <span style={{ fontSize: "0.6rem", color: "#6B7280", fontWeight: 600 }}>{d.value || ""}</span>
            <div style={{ width: "100%", background: color, borderRadius: "3px 3px 0 0", height: Math.max(pct, 2), opacity: 0.85 }} />
            <span style={{ position: "absolute", bottom: -20, fontSize: "0.6rem", color: "#9CA3AF", whiteSpace: "nowrap", maxWidth: 60, overflow: "hidden", textOverflow: "ellipsis" }}>{d.label}</span>
          </div>
        )
      })}
    </div>
  )
}
function PaginatedTable({ headers, rows, pageSize = 25, onExport }) {
  const [page, setPage] = useState(1)
  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const slice = rows.slice((page - 1) * pageSize, page * pageSize)
  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
      {onExport && (
        <div style={{ padding: "10px 16px", borderBottom: "1px solid #E5E7EB", display: "flex", justifyContent: "flex-end" }}>
          <ExportBtn onClick={onExport} />
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>{headers}</tr></thead>
          <tbody>
            {slice.length === 0 ? <EmptyRow cols={React.Children.count(headers)} /> : slice}
          </tbody>
        </table>
      </div>
      <div style={{ padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #F3F4F6", fontSize: "0.75rem", color: "#9CA3AF" }}>
        <span>Rows {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ background: "none", border: "none", cursor: page === 1 ? "default" : "pointer", color: page === 1 ? "#D1D5DB" : "#2563EB", fontSize: "1rem" }}>‹</button>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ background: "none", border: "none", cursor: page === totalPages ? "default" : "pointer", color: page === totalPages ? "#D1D5DB" : "#2563EB", fontSize: "1rem" }}>›</button>
        </div>
      </div>
    </div>
  )
}

// ─── TRIPS REPORT ─────────────────────────────────────────
function TripsReport({ trips, tours, loading }) {
  const { t } = useLanguage()
  const [search, setSearch] = useState("")
  const [selectedTripId, setSelectedTripId] = useState("")

  const toursByTrip = useMemo(() => {
    const map = {}
    if (Array.isArray(tours)) {
      tours.forEach(t => {
        if (!map[t.trip_id]) map[t.trip_id] = { booked: 0, available: 0 }
        map[t.trip_id].booked += t.booked_slots || 0
        map[t.trip_id].available += t.available_slots || 0
      })
    }
    return map
  }, [tours])

  const filtered = useMemo(() => {
    if (!Array.isArray(trips)) return []
    let list = trips
    if (selectedTripId) {
      list = list.filter(t => t.id === selectedTripId)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(t => t.title?.toLowerCase().includes(q) || t.destination?.toLowerCase().includes(q) || String(t.trip_ref || "").toLowerCase().includes(q) || t.id?.toLowerCase().includes(q))
    }
    return list
  }, [trips, search, selectedTripId])

  const summary = useMemo(() => {
    if (!Array.isArray(filtered)) return { all: 0, noBookings: 0, partial: 0, soldOut: 0 }
    const all = filtered.length
    let noBookings = 0, partial = 0, soldOut = 0
    filtered.forEach(t => {
      const tb = toursByTrip[t.id] || { booked: 0, available: t.max_pax || 0 }
      if (tb.booked === 0) noBookings++
      else if (tb.available > 0 && tb.booked >= tb.available) soldOut++
      else if (tb.booked > 0) partial++
      else noBookings++
    })
    return { all, noBookings, partial, soldOut }
  }, [filtered, toursByTrip])

  const chartData = useMemo(() => {
    if (!Array.isArray(filtered)) return []
    return filtered.slice(0, 12).map(t => ({
      label: (t.title || "").slice(0, 14),
      value: (toursByTrip[t.id]?.booked || 0),
    }))
  }, [filtered, toursByTrip])

  const csvRows = filtered.map(t => {
    const tb = toursByTrip[t.id] || { booked: 0, available: t.max_pax || 0 }
    return [t.title, t.trip_ref || t.id, tripStatusLabel(t), t.destination, fmtDate(t.start_date), fmtDate(t.end_date), t.duration_days ?? "—", t.max_pax ?? "—", tb.booked]
  })

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.trips_report", "Trips Report")}</h1>
        <ExportBtn onClick={() => downloadXLSX(csvRows, ["Title","ID","Status","Destination","Start","End","Duration","Max Pax","Bookings"], "trips-report.xlsx")} />
      </div>
      <InfoBanner />
      <div style={{ display: "flex", gap: 12, marginBottom: 28, flexWrap: "wrap", alignItems: "center" }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("reports.search_placeholder", "Search by title, destination or ID…")} style={{ height: 38, padding: "0 14px", borderRadius: 6, border: "1px solid #E5E7EB", fontSize: "0.82rem", width: 320, outline: "none", fontFamily: "inherit" }} />
        <TripFilterDropdown trips={trips} selectedTripId={selectedTripId} onSelectTrip={setSelectedTripId} />
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 32 }}>
        <SummaryCard label={t("reports.all_trips", "All Trips")}        value={summary.all} />
        <SummaryCard label={t("reports.no_bookings", "No Bookings")}      value={summary.noBookings} />
        <SummaryCard label={t("reports.partially_booked", "Partially Booked")} value={summary.partial} color="#2563EB" />
        <SummaryCard label={t("reports.sold_out", "Sold Out")}         value={summary.soldOut}  color="#22C55E" />
      </div>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.data_header", "Data")}</h3>
      <PaginatedTable
        headers={<>
          <Th>{t("reports.trip_title", "Trip Title")}</Th>
          <Th>{t("reports.trip_id", "Trip ID")}</Th>
          <Th>{t("form.status", "Status")}</Th>
          <Th>{t("form.destination", "Destination")}</Th>
          <Th>{t("reports.departure_date", "Departure Date")}</Th>
          <Th>{t("reports.end_date", "End Date")}</Th>
          <Th>{t("reports.duration_days", "Duration (days)")}</Th>
          <Th>{t("reports.max_capacity", "Max Capacity")}</Th>
          <Th>{t("reports.bookings", "Bookings")}</Th>
        </>}
        rows={filtered.map((t, i) => {
          const tb = toursByTrip[t.id] || { booked: 0, available: t.max_pax || 0 }
          return (
            <tr key={t.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
              <Td link>{t.title || "—"}</Td>
              <Td>{t.trip_ref || (t.id || "").slice(0, 16)}</Td>
              <td style={{ padding: "12px 16px" }}><StatusBadge status={tripStatusLabel(t)} /></td>
              <Td>{t.destination}</Td>
              <Td>{fmtDate(t.start_date)}</Td>
              <Td>{fmtDate(t.end_date)}</Td>
              <Td>{t.duration_days}</Td>
              <Td>{t.max_pax}</Td>
              <Td>{tb.booked}</Td>
            </tr>
          )
        })}
      />
      {chartData.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>Bookings by Trip</h3>
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "20px 20px 32px" }}>
            <SimpleBarChart data={chartData} color="#2563EB" height={220} />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Server-paged reports (client feedback 26/11) ─────────
const inputStyle = { height: 38, padding: "0 12px", borderRadius: 6, border: "1px solid #E5E7EB", fontSize: "0.82rem", background: "#fff", color: "#374151", outline: "none", fontFamily: "inherit" }
const h1Style = { fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }
const h3Style = { fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }
const filterRow = { display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }

function todayIso() {
  return isoDateOnly(new Date())
}
function monthRange() {
  const now = new Date()
  return {
    from: isoDateOnly(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: isoDateOnly(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  }
}

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return v
}

// Loads one page of a report; refetches when the filters, page or refreshKey change.
function useReport(fetcher, filters, page, refreshKey) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const key = JSON.stringify(filters)
  useEffect(() => {
    let alive = true
    setState(s => ({ ...s, loading: true, error: null }))
    fetcher({ ...filters, skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE })
      .then(data => { if (alive) setState({ data, loading: false, error: null }) })
      .catch(err => { if (alive) setState({ data: null, loading: false, error: err?.message || "Request failed" }) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetcher, key, page, refreshKey])
  return state
}

// Excel export of ALL filtered rows: fetched page by page from the server.
async function exportAllPages(fetcher, filters, headers, toRow, filename) {
  const rows = []
  let skip = 0
  for (;;) {
    const data = await fetcher({ ...filters, skip, limit: EXPORT_PAGE_SIZE })
    const items = data?.items || []
    items.forEach(it => rows.push(toRow(it)))
    skip += items.length
    if (!items.length || skip >= (data?.total || 0)) break
  }
  downloadXLSX(rows, headers, filename)
}

function ExportAllBtn({ fetcher, filters, headers, toRow, filename, disabled }) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const run = async () => {
    setBusy(true); setErr("")
    try { await exportAllPages(fetcher, filters, headers, toRow, filename) }
    catch (e) { setErr(e?.message || "Export failed") }
    finally { setBusy(false) }
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {err && <span style={{ fontSize: "0.75rem", color: "#DC2626" }}>{err}</span>}
      <button onClick={run} disabled={busy || disabled} style={{ height: 38, padding: "0 18px", borderRadius: 8, background: busy || disabled ? "#86EFAC" : "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, border: "none", cursor: busy || disabled ? "default" : "pointer", display: "flex", alignItems: "center", gap: 6 }}>
        {busy ? t("reports.exporting", "Exporting…") : <>{t("actions.export", "Export")} <ExternalLink size={14} /></>}
      </button>
    </div>
  )
}

function SortTh({ label, sortKey, sort, onSort, style }) {
  if (!sortKey) return <th style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontSize: "0.75rem", whiteSpace: "nowrap", ...style }}>{label}</th>
  const active = sort === sortKey || sort === `-${sortKey}`
  const desc = sort === `-${sortKey}`
  return (
    <th onClick={() => onSort(active && !desc ? `-${sortKey}` : sortKey)} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: active ? "#2563EB" : "#6B7280", fontSize: "0.75rem", whiteSpace: "nowrap", cursor: "pointer", userSelect: "none", ...style }}>
      {label} <span style={{ display: "inline-flex", verticalAlign: "-2px" }}>{active ? (desc ? <ChevronDown size={12} /> : <ChevronUp size={12} />) : <ChevronsUpDown size={12} />}</span>
    </th>
  )
}

function ServerTable({ headers, rows, total, page, onPage, loading, error, colCount }) {
  const { t } = useLanguage()
  const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE))
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0
  const to = Math.min(page * PAGE_SIZE, total || 0)
  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", opacity: loading ? 0.6 : 1 }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>{headers}</tr></thead>
          <tbody>
            {error
              ? <EmptyRow cols={colCount} msg={`${t("reports.load_error", "Could not load this report:")} ${error}`} />
              : (rows.length === 0
                ? <EmptyRow cols={colCount} msg={loading ? t("common.loading", "Loading...") : undefined} />
                : rows)}
          </tbody>
        </table>
      </div>
      <div style={{ padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #F3F4F6", fontSize: "0.75rem", color: "#9CA3AF" }}>
        <span>{t("reports.rows_range", "Rows")} {from}–{to} {t("reports.of", "of")} {total || 0}</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1} style={{ background: "none", border: "none", cursor: page <= 1 ? "default" : "pointer", color: page <= 1 ? "#D1D5DB" : "#2563EB", fontSize: "1rem" }}>‹</button>
          <span>{page} / {totalPages}</span>
          <button onClick={() => onPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages} style={{ background: "none", border: "none", cursor: page >= totalPages ? "default" : "pointer", color: page >= totalPages ? "#D1D5DB" : "#2563EB", fontSize: "1rem" }}>›</button>
        </div>
      </div>
    </div>
  )
}

// One row of cards per currency: amounts are never added across currencies.
function CurrencyCards({ byCurrency, cards }) {
  const { t } = useLanguage()
  const currencies = Object.keys(byCurrency || {}).sort()
  if (!currencies.length) {
    return (
      <div style={{ display: "flex", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
        {cards.map(c => <SummaryCard key={c.key} label={c.label} value="—" color={c.color} />)}
      </div>
    )
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
      {currencies.map(cur => (
        <div key={cur} style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {cards.map(c => (
            <SummaryCard
              key={c.key}
              label={`${c.label} (${cur})`}
              value={c.count ? (byCurrency[cur][c.key] ?? 0) : fmt(byCurrency[cur][c.key] ?? 0, cur)}
              color={c.color}
            />
          ))}
        </div>
      ))}
      {currencies.length > 1 && (
        <div style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{t("reports.per_currency_note", "Totals are shown per currency; amounts in different currencies are never added together.")}</div>
      )}
    </div>
  )
}

function Chip({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{ height: 32, padding: "0 14px", borderRadius: 999, border: `1px solid ${active ? "#2563EB" : "#E5E7EB"}`, background: active ? "#EFF6FF" : "#fff", color: active ? "#2563EB" : "#4B5563", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}>
      {children}
    </button>
  )
}

function ClearBtn({ onClick }) {
  const { t } = useLanguage()
  return <button onClick={onClick} style={{ height: 38, padding: "0 12px", borderRadius: 6, border: "none", background: "none", color: "#6B7280", fontFamily: "inherit", fontSize: "0.8rem", cursor: "pointer", textDecoration: "underline" }}>{t("reports.clear_filters", "Clear filters")}</button>
}

function CustomerCell({ name, email, note }) {
  return (
    <td style={{ padding: "10px 16px", fontSize: "0.78rem", color: "#374151", whiteSpace: "nowrap" }}>
      <div style={{ fontWeight: 600 }}>{name || "—"}</div>
      {email && <div style={{ fontSize: "0.7rem", color: "#9CA3AF" }}>{email}</div>}
      {note && <div style={{ fontSize: "0.68rem", color: "#B45309" }}>{note}</div>}
    </td>
  )
}

function useMethodLabel() {
  const { t } = useLanguage()
  return useCallback((m) => {
    if (!m) return "—"
    const key = String(m).toLowerCase()
    const known = {
      stripe: t("reports.method_card_stripe", "Card (Stripe)"),
      stripe_checkout: t("reports.method_card_stripe", "Card (Stripe)"),
      card: t("reports.method_card", "Card"),
      paypal: "PayPal",
      openbank: t("reports.method_openbank", "Open Banking"),
      bank: t("reports.method_bank", "Bank transfer"),
    }
    return known[key] || m
  }, [t])
}

function useSourceLabel() {
  const { t } = useLanguage()
  return useCallback((s) => ({
    booking: t("reports.source_booking", "Trip booking"),
    mot: t("reports.source_mot", "Make Your Own Trip"),
    payment_link: t("reports.source_payment_link", "Payment link"),
  }[s] || s || "—"), [t])
}

// ─── TRANSACTIONS (the one payments table) ─────────────────
const TX_EMPTY = { date_field: "due", date_from: "", date_to: "", status: "", method: "", trip_id: "", source: "all" }

function TransactionsReport({ trips, refreshKey }) {
  const { t } = useLanguage()
  const methodLabel = useMethodLabel()
  const sourceLabel = useSourceLabel()
  const [filters, setFilters] = useState(TX_EMPTY)
  const [search, setSearch] = useState("")
  const [chip, setChip] = useState("")
  const [sort, setSort] = useState("-date")
  const [page, setPage] = useState(1)
  const q = useDebounced(search)

  const query = useMemo(() => ({ ...filters, q, sort }), [filters, q, sort])
  useEffect(() => { setPage(1) }, [query])
  const { data, loading, error } = useReport(reportsApi.transactions, query, page, refreshKey)

  const statusLabel = (s) => ({
    paid: t("reports.status_paid", "Paid"),
    pending: t("reports.status_pending", "Pending"),
    overdue: t("reports.status_overdue", "Overdue"),
    failed: t("reports.status_failed", "Failed"),
    refunded: t("reports.status_refunded", "Refunded"),
  }[s] || s)

  // A payment recorded by hand without a booking or payment link.
  const txSource = (r) => (r.source === "booking" && !r.booking_id ? t("reports.source_manual", "Manual payment") : sourceLabel(r.source))
  const set = (patch) => { setChip(""); setFilters(f => ({ ...f, ...patch })) }
  const applyChip = (id) => {
    if (chip === id) { setChip(""); setFilters(TX_EMPTY); setSort("-date"); return }
    const month = monthRange()
    const presets = {
      upcoming: [{ ...TX_EMPTY, status: "pending", date_field: "due", date_from: todayIso() }, "due_date"],
      overdue:  [{ ...TX_EMPTY, status: "overdue", date_field: "due" }, "due_date"],
      paid_month: [{ ...TX_EMPTY, status: "paid", date_field: "paid", date_from: month.from, date_to: month.to }, "-paid_date"],
      refunds:  [{ ...TX_EMPTY, status: "refunded" }, "-date"],
    }
    const [f, s] = presets[id]
    setFilters(f); setSort(s); setChip(id)
  }
  const clearAll = () => { setFilters(TX_EMPTY); setSearch(""); setChip(""); setSort("-date") }

  const headers = [
    t("reports.customer", "Customer"), t("reports.email", "Email"), t("reports.product", "Product"), t("reports.package", "Package"),
    t("reports.pax", "Pax"), t("reports.method", "Method"), t("reports.amount", "Amount"), t("reports.currency_header", "Currency"),
    t("form.status", "Status"), t("reports.due_date", "Due date"), t("reports.payment_date", "Payment date"),
    t("reports.booking_ref", "Booking ref"), t("reports.source", "Source"), t("reports.created", "Created"),
  ]
  const toRow = (r) => [
    r.customer_name || "", r.customer_email || "", r.product || "", r.package || "", r.pax ?? "", methodLabel(r.method),
    r.amount, r.currency, statusLabel(r.status), fmtDate(r.due_date), fmtDate(r.paid_date), r.booking_ref || "",
    txSource(r), fmtDate(r.created_at),
  ]
  const items = data?.items || []
  const colCount = 11
  const sortProps = { sort, onSort: setSort }

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <h1 style={h1Style}>{t("reports.transactions", "Transactions")}</h1>
        <ExportAllBtn fetcher={reportsApi.transactions} filters={query} headers={headers} toRow={toRow} filename="transactions-report.xlsx" disabled={!data?.total} />
      </div>
      <p style={{ fontSize: "0.8rem", color: "#6B7280", margin: "0 0 20px" }}>
        {t("reports.transactions_intro", "Every payment in one table: payments received, scheduled balances (upcoming and overdue), Make Your Own Trip installments, payment links and refunds.")}
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <Chip active={chip === "upcoming"} onClick={() => applyChip("upcoming")}>{t("reports.chip_upcoming", "Upcoming")}</Chip>
        <Chip active={chip === "overdue"} onClick={() => applyChip("overdue")}>{t("reports.chip_overdue", "Overdue")}</Chip>
        <Chip active={chip === "paid_month"} onClick={() => applyChip("paid_month")}>{t("reports.chip_paid_this_month", "Paid this month")}</Chip>
        <Chip active={chip === "refunds"} onClick={() => applyChip("refunds")}>{t("reports.chip_refunds", "Refunds")}</Chip>
      </div>

      <div style={filterRow}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("reports.search_transactions_placeholder", "Search customer, email, booking ref…")} style={{ ...inputStyle, width: 260 }} />
        <select value={filters.date_field} onChange={e => set({ date_field: e.target.value })} style={inputStyle} title={t("reports.date_filter_on", "Date range applies to")}>
          <option value="due">{t("reports.due_date", "Due date")}</option>
          <option value="paid">{t("reports.payment_date", "Payment date")}</option>
          <option value="created">{t("reports.created", "Created")}</option>
        </select>
        <input type="date" value={filters.date_from} onChange={e => set({ date_from: e.target.value })} style={inputStyle} aria-label={t("reports.from", "From")} />
        <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>–</span>
        <input type="date" value={filters.date_to} onChange={e => set({ date_to: e.target.value })} style={inputStyle} aria-label={t("reports.to", "To")} />
        <select value={filters.status} onChange={e => set({ status: e.target.value })} style={inputStyle}>
          <option value="">{t("reports.all_statuses", "All statuses")}</option>
          {["paid", "pending", "overdue", "failed", "refunded"].map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
        <select value={filters.method} onChange={e => set({ method: e.target.value })} style={inputStyle}>
          <option value="">{t("reports.all_methods", "All methods")}</option>
          {(data?.methods || []).map(m => <option key={m} value={m}>{methodLabel(m)}</option>)}
        </select>
        <select value={filters.source} onChange={e => set({ source: e.target.value })} style={inputStyle}>
          <option value="all">{t("reports.all_sources", "All sources")}</option>
          {["booking", "mot", "payment_link"].map(s => <option key={s} value={s}>{sourceLabel(s)}</option>)}
        </select>
        <TripFilterDropdown trips={trips} selectedTripId={filters.trip_id} onSelectTrip={(id) => set({ trip_id: id })} />
        <ClearBtn onClick={clearAll} />
      </div>

      <CurrencyCards
        byCurrency={data?.totals?.by_currency}
        cards={[
          { key: "paid", label: t("reports.collected", "Collected"), color: "#22C55E" },
          { key: "pending", label: t("reports.status_pending", "Pending"), color: "#2563EB" },
          { key: "overdue", label: t("reports.status_overdue", "Overdue"), color: "#EF4444" },
          { key: "refunded", label: t("reports.status_refunded", "Refunded"), color: "#7C3AED" },
        ]}
      />
      <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginBottom: 20 }}>
        {t("reports.collected_note", "Collected counts paid rows only (pending money is never included). Refunds are shown as separate negative rows.")}
      </div>

      <ServerTable
        loading={loading} error={error} total={data?.total || 0} page={page} onPage={setPage} colCount={colCount}
        headers={<>
          <SortTh label={t("reports.customer", "Customer")} sortKey="customer_name" {...sortProps} />
          <SortTh label={t("reports.product", "Product")} sortKey="product" {...sortProps} />
          <SortTh label={t("reports.package", "Package")} />
          <SortTh label={t("reports.pax", "Pax")} />
          <SortTh label={t("reports.method", "Method")} sortKey="method" {...sortProps} />
          <SortTh label={t("reports.amount", "Amount")} sortKey="amount" {...sortProps} style={{ textAlign: "right" }} />
          <SortTh label={t("form.status", "Status")} sortKey="status" {...sortProps} />
          <SortTh label={t("reports.due_date", "Due date")} sortKey="due_date" {...sortProps} />
          <SortTh label={t("reports.payment_date", "Payment date")} sortKey="paid_date" {...sortProps} />
          <SortTh label={t("reports.booking_ref", "Booking ref")} />
          <SortTh label={t("reports.source", "Source")} />
        </>}
        rows={items.map(r => (
          <tr key={r.id} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <CustomerCell name={r.customer_name} email={r.customer_email} />
            <Td>{r.product}</Td>
            <Td>{r.package}</Td>
            <Td>{r.pax}</Td>
            <Td>{methodLabel(r.method)}</Td>
            <Td style={{ textAlign: "right", fontWeight: 600, color: r.amount < 0 ? "#DC2626" : "#111827" }}>{fmt(r.amount, r.currency)}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={r.status} label={statusLabel(r.status)} /></td>
            <Td>{fmtDate(r.due_date)}</Td>
            <Td>{fmtDate(r.paid_date)}</Td>
            <Td>{r.booking_ref}</Td>
            <Td>{txSource(r)}</Td>
          </tr>
        ))}
      />
      <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginTop: 10 }}>
        {t("reports.refund_date_note", "Refunds recorded before this report existed are dated with the original payment date.")}
      </div>
    </div>
  )
}

// ─── BOOKINGS REPORT ──────────────────────────────────────
const BOOKING_STATUSES = ["pending", "confirmed", "completed", "cancelled", "reserved", "paid_deposit", "fully_paid"]
const BK_EMPTY = { date_field: "created", date_from: "", date_to: "", status: "", trip_id: "", source: "all" }

function BookingsReport({ trips, refreshKey }) {
  const { t } = useLanguage()
  const sourceLabel = useSourceLabel()
  const [filters, setFilters] = useState(BK_EMPTY)
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState("-created_at")
  const [page, setPage] = useState(1)
  const q = useDebounced(search)
  const query = useMemo(() => ({ ...filters, q, sort }), [filters, q, sort])
  useEffect(() => { setPage(1) }, [query])
  const { data, loading, error } = useReport(reportsApi.bookings, query, page, refreshKey)
  const set = (patch) => setFilters(f => ({ ...f, ...patch }))
  const items = data?.items || []
  const totals = data?.totals || {}
  const statusText = (s) => (s ? String(s).replace(/_/g, " ") : "")

  const headers = [
    t("reports.booking_ref", "Booking ref"), t("reports.customer", "Customer"), t("reports.email", "Email"), t("reports.trip", "Trip"),
    t("reports.package", "Package"), t("reports.pax", "Pax"), t("reports.total_price", "Total Price"), t("reports.deposit", "Deposit"),
    t("reports.paid_amount", "Paid Amount"), t("reports.balance_due", "Balance Due"), t("reports.balance_due_date", "Balance due date"),
    t("reports.currency_header", "Currency"), t("form.status", "Status"), t("reports.departure", "Departure"), t("reports.created", "Created"),
    t("reports.source", "Source"),
  ]
  const toRow = (r) => [
    r.booking_ref || "", r.customer_name || "", r.customer_email || "", r.product || "", r.package || "", r.pax ?? "",
    r.total, r.deposit ?? "", r.paid, r.balance, fmtDate(r.balance_due_date), r.currency, statusText(r.status),
    fmtDate(r.departure_date), fmtDate(r.created_at), sourceLabel(r.source),
  ]
  const chartData = (data?.by_month || []).map(m => ({ label: m.month, value: m.count }))
  const sortProps = { sort, onSort: setSort }

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={h1Style}>{t("reports.bookings_report", "Bookings Report")}</h1>
        <ExportAllBtn fetcher={reportsApi.bookings} filters={query} headers={headers} toRow={toRow} filename="bookings-report.xlsx" disabled={!data?.total} />
      </div>
      <div style={filterRow}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("reports.search_bookings_by_customer", "Search customer, email, booking ref, trip…")} style={{ ...inputStyle, width: 280 }} />
        <select value={filters.status} onChange={e => set({ status: e.target.value })} style={inputStyle}>
          <option value="">{t("reports.all_statuses", "All statuses")}</option>
          {BOOKING_STATUSES.map(s => <option key={s} value={s}>{statusText(s)}</option>)}
        </select>
        <select value={filters.source} onChange={e => set({ source: e.target.value })} style={inputStyle}>
          <option value="all">{t("reports.all_sources", "All sources")}</option>
          {["booking", "mot"].map(s => <option key={s} value={s}>{sourceLabel(s)}</option>)}
        </select>
        <select value={filters.date_field} onChange={e => set({ date_field: e.target.value })} style={inputStyle}>
          <option value="created">{t("reports.booking_date", "Booking date")}</option>
          <option value="departure">{t("reports.departure", "Departure")}</option>
        </select>
        <input type="date" value={filters.date_from} onChange={e => set({ date_from: e.target.value })} style={inputStyle} />
        <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>–</span>
        <input type="date" value={filters.date_to} onChange={e => set({ date_to: e.target.value })} style={inputStyle} />
        <TripFilterDropdown trips={trips} selectedTripId={filters.trip_id} onSelectTrip={(id) => set({ trip_id: id })} />
        <ClearBtn onClick={() => { setFilters(BK_EMPTY); setSearch(""); setSort("-created_at") }} />
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 14, flexWrap: "wrap" }}>
        <SummaryCard label={t("reports.total_bookings", "Total Bookings")} value={data ? data.total : "—"} />
        <SummaryCard label={t("reports.active_bookings", "Active Bookings")} value={data ? (totals.active ?? 0) : "—"} color="#22C55E" />
        <SummaryCard label={t("status.cancelled", "Cancelled")} value={data ? (totals.cancelled ?? 0) : "—"} color="#EF4444" />
      </div>
      <CurrencyCards
        byCurrency={totals.by_currency}
        cards={[
          { key: "total", label: t("reports.booking_value", "Booking value"), color: "#111827" },
          { key: "paid", label: t("reports.paid_amount", "Paid Amount"), color: "#2563EB" },
          { key: "balance", label: t("reports.balance_due", "Balance Due"), color: "#F97316" },
        ]}
      />
      <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginBottom: 20 }}>
        {t("reports.bookings_totals_note", "Money totals leave out cancelled bookings. Deposit = the first payment requested at booking (Make Your Own Trip: the deposit of the plan).")}
      </div>
      <ServerTable
        loading={loading} error={error} total={data?.total || 0} page={page} onPage={setPage} colCount={13}
        headers={<>
          <SortTh label={t("reports.booking_ref", "Booking ref")} sortKey="booking_ref" {...sortProps} />
          <SortTh label={t("reports.customer", "Customer")} sortKey="customer_name" {...sortProps} />
          <SortTh label={t("reports.trip", "Trip")} sortKey="product" {...sortProps} />
          <SortTh label={t("reports.package", "Package")} />
          <SortTh label={t("reports.pax", "Pax")} sortKey="pax" {...sortProps} />
          <SortTh label={t("reports.total_price", "Total Price")} sortKey="total" {...sortProps} style={{ textAlign: "right" }} />
          <SortTh label={t("reports.deposit", "Deposit")} style={{ textAlign: "right" }} />
          <SortTh label={t("reports.paid_amount", "Paid Amount")} sortKey="paid" {...sortProps} style={{ textAlign: "right" }} />
          <SortTh label={t("reports.balance_due", "Balance Due")} sortKey="balance" {...sortProps} style={{ textAlign: "right" }} />
          <SortTh label={t("reports.balance_due_date", "Balance due date")} sortKey="balance_due_date" {...sortProps} />
          <SortTh label={t("form.status", "Status")} sortKey="status" {...sortProps} />
          <SortTh label={t("reports.departure", "Departure")} sortKey="departure_date" {...sortProps} />
          <SortTh label={t("reports.created", "Created")} sortKey="created_at" {...sortProps} />
        </>}
        rows={items.map(r => (
          <tr key={`${r.source}-${r.id}`} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td>{r.booking_ref}{r.source === "mot" && <span style={{ marginLeft: 6, fontSize: "0.62rem", color: "#6B7280" }}>MOT</span>}</Td>
            <CustomerCell name={r.customer_name} email={r.customer_email} />
            <Td>{r.product}</Td>
            <Td>{r.package}</Td>
            <Td>{r.pax}</Td>
            <Td style={{ textAlign: "right" }}>{fmt(r.total, r.currency)}</Td>
            <Td style={{ textAlign: "right" }}>{r.deposit == null ? "—" : fmt(r.deposit, r.currency)}</Td>
            <Td style={{ textAlign: "right" }}>{fmt(r.paid, r.currency)}</Td>
            <Td style={{ textAlign: "right", color: r.balance > 0 ? "#F97316" : undefined, fontWeight: r.balance > 0 ? 600 : 400 }}>{fmt(r.balance, r.currency)}</Td>
            <Td>{fmtDate(r.balance_due_date)}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={r.status} /></td>
            <Td>{fmtDate(r.departure_date)}</Td>
            <Td>{fmtDate(r.created_at)}</Td>
          </tr>
        ))}
      />
      {chartData.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h3 style={h3Style}>{t("reports.bookings_by_month", "Bookings by Month")}</h3>
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "20px 20px 32px" }}>
            <SimpleBarChart data={chartData} color="#22C55E" height={220} />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── TRAVELERS REPORT ─────────────────────────────────────
function TravelersReport({ trips, refreshKey }) {
  const { t } = useLanguage()
  const sourceLabel = useSourceLabel()
  const [search, setSearch] = useState("")
  const [tripId, setTripId] = useState("")
  const [source, setSource] = useState("all")
  const [includeCancelled, setIncludeCancelled] = useState(false)
  const [sort, setSort] = useState("-departure_date")
  const [page, setPage] = useState(1)
  const q = useDebounced(search)
  const query = useMemo(() => ({ q, trip_id: tripId, source, include_cancelled: includeCancelled ? "true" : "", sort }), [q, tripId, source, includeCancelled, sort])
  useEffect(() => { setPage(1) }, [query])
  const { data, loading, error } = useReport(reportsApi.travelers, query, page, refreshKey)
  const items = data?.items || []
  const totals = data?.totals || {}
  const leadNote = t("reports.lead_booker_note", "Lead booker · traveller details not provided")

  const headers = [
    t("reports.first_name", "First Name"), t("reports.last_name", "Last Name"), t("reports.email", "Email"), t("reports.phone", "Phone"),
    t("reports.date_of_birth", "Date of birth"), t("reports.age", "Age"), t("reports.nationality", "Nationality"), t("reports.passport_id", "Passport / ID"),
    t("reports.vat", "VAT / Tax ID"), t("reports.address", "Address"), t("reports.postal_code", "Postal code"), t("reports.city", "City"), t("reports.country", "Country"),
    t("reports.trip", "Trip"), t("reports.departure", "Departure"), t("reports.booking_ref", "Booking ref"), t("form.status", "Status"),
    t("reports.booking_customer", "Booking customer"), t("reports.source", "Source"), t("reports.note", "Note"),
  ]
  const toRow = (r) => [
    r.first_name || "", r.last_name || "", r.email || "", r.phone || "", fmtDate(r.dob), r.age ?? "", r.nationality || "", r.passport_number || "",
    // Form fields 01/12: the booking form's address and VAT columns.
    r.vat_number || "", r.address || "", r.postal_code || "", r.city || "", r.country || "",
    r.trip || "", fmtDate(r.departure_date), r.booking_ref || "", r.booking_status || "", r.customer_name || "", sourceLabel(r.source),
    r.details_missing ? leadNote : "",
  ]
  const sortProps = { sort, onSort: setSort }

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={h1Style}>{t("reports.travelers_report", "Travelers Report")}</h1>
        <ExportAllBtn fetcher={reportsApi.travelers} filters={query} headers={headers} toRow={toRow} filename="travelers-report.xlsx" disabled={!data?.total} />
      </div>
      <div style={filterRow}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("reports.search_travelers_placeholder", "Search traveller, email, booking ref, trip…")} style={{ ...inputStyle, width: 280 }} />
        <select value={source} onChange={e => setSource(e.target.value)} style={inputStyle}>
          <option value="all">{t("reports.all_sources", "All sources")}</option>
          {["booking", "mot"].map(s => <option key={s} value={s}>{sourceLabel(s)}</option>)}
        </select>
        <TripFilterDropdown trips={trips} selectedTripId={tripId} onSelectTrip={setTripId} />
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem", color: "#4B5563" }}>
          <input type="checkbox" checked={includeCancelled} onChange={e => setIncludeCancelled(e.target.checked)} />
          {t("reports.include_cancelled", "Include cancelled bookings")}
        </label>
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 32, flexWrap: "wrap" }}>
        <SummaryCard label={t("reports.total_travelers", "Total Travelers")} value={data ? (totals.travelers ?? 0) : "—"} />
        <SummaryCard label={t("reports.bookings", "Bookings")} value={data ? (totals.bookings ?? 0) : "—"} color="#2563EB" />
        <SummaryCard label={t("reports.nationalities", "Nationalities")} value={data ? (totals.nationalities ?? 0) : "—"} color="#22C55E" />
        <SummaryCard label={t("reports.details_missing", "Without traveller details")} value={data ? (totals.details_missing ?? 0) : "—"} color="#F97316" />
      </div>
      <ServerTable
        loading={loading} error={error} total={data?.total || 0} page={page} onPage={setPage} colCount={11}
        headers={<>
          <SortTh label={t("reports.traveler", "Traveller")} sortKey="last_name" {...sortProps} />
          <SortTh label={t("reports.date_of_birth", "Date of birth")} sortKey="dob" {...sortProps} />
          <SortTh label={t("reports.nationality", "Nationality")} sortKey="nationality" {...sortProps} />
          <SortTh label={t("reports.passport_id", "Passport / ID")} />
          <SortTh label={t("reports.address", "Address")} />
          <SortTh label={t("reports.phone", "Phone")} />
          <SortTh label={t("reports.trip", "Trip")} sortKey="trip" {...sortProps} />
          <SortTh label={t("reports.departure", "Departure")} sortKey="departure_date" {...sortProps} />
          <SortTh label={t("reports.booking_ref", "Booking ref")} sortKey="booking_ref" {...sortProps} />
          <SortTh label={t("form.status", "Status")} />
          <SortTh label={t("reports.source", "Source")} />
        </>}
        rows={items.map(r => (
          <tr key={r.id} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <CustomerCell name={[r.first_name, r.last_name].filter(Boolean).join(" ")} email={r.email} note={r.details_missing ? `${leadNote}${r.booking_pax ? ` (${r.booking_pax} pax)` : ""}` : ""} />
            <Td>{fmtDate(r.dob)}{r.age !== null && r.age !== undefined ? ` (${r.age})` : ""}</Td>
            <Td>{r.nationality}</Td>
            <Td>{r.passport_number}</Td>
            <Td>{r.address}</Td>
            <Td>{r.phone}</Td>
            <Td>{r.trip}</Td>
            <Td>{fmtDate(r.departure_date)}</Td>
            <Td>{r.booking_ref}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={r.booking_status} /></td>
            <Td>{sourceLabel(r.source)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── PACKAGES & ADD-ONS REPORT ────────────────────────────
const PK_EMPTY = { kind: "all", source: "all", trip_id: "", date_from: "", date_to: "" }

function PackagesAddonsReport({ trips, refreshKey }) {
  const { t } = useLanguage()
  const sourceLabel = useSourceLabel()
  const [filters, setFilters] = useState(PK_EMPTY)
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState("-bookings")
  const [page, setPage] = useState(1)
  const q = useDebounced(search)
  const query = useMemo(() => ({ ...filters, q, sort }), [filters, q, sort])
  useEffect(() => { setPage(1) }, [query])
  const { data, loading, error } = useReport(reportsApi.packages, query, page, refreshKey)
  const set = (patch) => setFilters(f => ({ ...f, ...patch }))
  const items = data?.items || []
  const totals = data?.totals || {}
  const kindLabel = (k) => (k === "package" ? t("reports.type_package", "Package") : t("reports.type_addon", "Add-on"))
  const noPackage = t("reports.no_package", "No package")
  const notRecorded = t("reports.amount_not_recorded", "Not recorded")

  const headers = [
    t("reports.type", "Type"), t("reports.item", "Item"), t("reports.trip", "Trip"), t("reports.source", "Source"),
    t("reports.bookings", "Bookings"), t("reports.quantity", "Quantity"), t("reports.currency_header", "Currency"), t("reports.amount", "Amount"),
  ]
  const toRow = (r) => [
    kindLabel(r.kind), r.item || (r.kind === "package" ? noPackage : ""), r.trip || "", sourceLabel(r.source),
    r.bookings, r.quantity, r.currency, r.amount == null ? notRecorded : r.amount,
  ]
  const sortProps = { sort, onSort: setSort }
  const merged = {}
  Object.entries(totals.packages_by_currency || {}).forEach(([cur, v]) => { merged[cur] = { ...(merged[cur] || {}), packages: v.amount } })
  Object.entries(totals.addons_by_currency || {}).forEach(([cur, v]) => { merged[cur] = { ...(merged[cur] || {}), addons: v.amount } })

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={h1Style}>{t("reports.packages_addons_report", "Packages & Add-Ons Report")}</h1>
        <ExportAllBtn fetcher={reportsApi.packages} filters={query} headers={headers} toRow={toRow} filename="packages-addons-report.xlsx" disabled={!data?.total} />
      </div>
      <div style={filterRow}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("reports.search_items_placeholder", "Search package, add-on or trip…")} style={{ ...inputStyle, width: 260 }} />
        <select value={filters.kind} onChange={e => set({ kind: e.target.value })} style={inputStyle}>
          <option value="all">{t("reports.packages_and_addons", "Packages and add-ons")}</option>
          <option value="package">{t("reports.type_package", "Package")}</option>
          <option value="addon">{t("reports.type_addon", "Add-on")}</option>
        </select>
        <select value={filters.source} onChange={e => set({ source: e.target.value })} style={inputStyle}>
          <option value="all">{t("reports.all_sources", "All sources")}</option>
          {["booking", "mot"].map(s => <option key={s} value={s}>{sourceLabel(s)}</option>)}
        </select>
        <span style={{ fontSize: "0.78rem", color: "#6B7280" }}>{t("reports.booking_date", "Booking date")}</span>
        <input type="date" value={filters.date_from} onChange={e => set({ date_from: e.target.value })} style={inputStyle} />
        <span style={{ color: "#9CA3AF", fontSize: "0.8rem" }}>–</span>
        <input type="date" value={filters.date_to} onChange={e => set({ date_to: e.target.value })} style={inputStyle} />
        <TripFilterDropdown trips={trips} selectedTripId={filters.trip_id} onSelectTrip={(id) => set({ trip_id: id })} />
        <ClearBtn onClick={() => { setFilters(PK_EMPTY); setSearch(""); setSort("-bookings") }} />
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 14, flexWrap: "wrap" }}>
        <SummaryCard label={t("reports.total_packages", "Total Packages")} value={data ? (totals.packages ?? 0) : "—"} color="#2563EB" />
        <SummaryCard label={t("reports.total_addons", "Total Add-Ons")} value={data ? (totals.addons ?? 0) : "—"} color="#22C55E" />
      </div>
      <CurrencyCards
        byCurrency={merged}
        cards={[
          { key: "packages", label: t("reports.package_sales", "Package sales"), color: "#2563EB" },
          { key: "addons", label: t("reports.addon_sales", "Add-on sales"), color: "#22C55E" },
        ]}
      />
      <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginBottom: 20 }}>
        {t("reports.packages_note", "Counted from real bookings (cancelled ones excluded). Package sales = the bookings' total price. Website add-on prices are not stored per booking, so their amount shows as not recorded.")}
      </div>
      <ServerTable
        loading={loading} error={error} total={data?.total || 0} page={page} onPage={setPage} colCount={8}
        headers={<>
          <SortTh label={t("reports.type", "Type")} sortKey="kind" {...sortProps} />
          <SortTh label={t("reports.item", "Item")} sortKey="item" {...sortProps} />
          <SortTh label={t("reports.trip", "Trip")} sortKey="trip" {...sortProps} />
          <SortTh label={t("reports.source", "Source")} />
          <SortTh label={t("reports.bookings", "Bookings")} sortKey="bookings" {...sortProps} />
          <SortTh label={t("reports.quantity", "Quantity")} sortKey="quantity" {...sortProps} />
          <SortTh label={t("reports.currency_header", "Currency")} sortKey="currency" {...sortProps} />
          <SortTh label={t("reports.amount", "Amount")} sortKey="amount" {...sortProps} style={{ textAlign: "right" }} />
        </>}
        rows={items.map((r, i) => (
          <tr key={`${r.kind}-${r.source}-${r.trip_id}-${r.item}-${r.currency}-${i}`} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <td style={{ padding: "12px 16px" }}><span style={{ background: r.kind === "package" ? "#DBEAFE" : "#DCFCE7", color: r.kind === "package" ? "#1E40AF" : "#166534", padding: "2px 8px", borderRadius: 4, fontSize: "0.65rem", fontWeight: 700 }}>{kindLabel(r.kind)}</span></td>
            <Td>{r.item || (r.kind === "package" ? <span style={{ color: "#9CA3AF" }}>{noPackage}</span> : "—")}</Td>
            <Td>{r.trip}</Td>
            <Td>{sourceLabel(r.source)}</Td>
            <Td>{r.bookings}</Td>
            <Td>{r.quantity}</Td>
            <Td>{r.currency}</Td>
            <Td style={{ textAlign: "right" }}>{r.amount == null ? <span style={{ color: "#9CA3AF" }}>{notRecorded}</span> : fmt(r.amount, r.currency)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── MAIN PAGE ────────────────────────────────────────────
const ALL_TABS = [...PERF_CATEGORIES, ...PAY_CATEGORIES].map(c => c.id)

export default function ReportsPage() {
  const { t } = useLanguage()
  const { tab } = useParams()
  const navigate = useNavigate()
  const isLegacyTab = LEGACY_PAYMENT_TABS.includes(tab)
  const activeCategory = isLegacyTab ? "transactions" : (ALL_TABS.includes(tab) ? tab : "trips")
  const setActiveCategory = (category) => navigate(`/reports/${category}`)

  // Old payment tab URLs (Payments, Transfers, Top-ups, Cash Flow, Upcoming Payments) → the one table.
  useEffect(() => {
    if (isLegacyTab) navigate("/reports/transactions", { replace: true })
  }, [isLegacyTab, navigate])

  const [data, setData] = useState({ trips: [], tours: [] })
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  // Only the trip list (Trips tab + the trip filters) is loaded up front; every
  // other tab asks the server for one page at a time.
  const fetchReportData = useCallback(() => {
    setLoading(true)
    Promise.allSettled([
      tripsApi.list(),
      toursApi.list(),
    ]).then(([trips, tours]) => {
      setData({
        trips: trips.status === "fulfilled" && Array.isArray(trips.value) ? trips.value : [],
        tours: tours.status === "fulfilled" && Array.isArray(tours.value) ? tours.value : [],
      })
      setLoading(false)
    })
  }, [])

  useEffect(() => { fetchReportData() }, [fetchReportData])

  // Live updates: new/changed bookings, payments, invoices, trips, or tours
  // refresh this dashboard instantly, without a manual refresh.
  const REPORT_RELATED_EVENTS = useMemo(() => new Set([
    "booking.created", "booking.updated",
    "payment.completed", "invoice.created",
    "trip.created", "trip.updated", "trip.deleted",
    "tour.created", "tour.updated", "tour.deleted",
  ]), [])

  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (REPORT_RELATED_EVENTS.has(event_type)) {
        if (event_type.startsWith("trip.") || event_type.startsWith("tour.")) fetchReportData()
        setRefreshKey(k => k + 1)
      }
    })
    return unsubscribe
  }, [fetchReportData, REPORT_RELATED_EVENTS])

  const sidebarBtn = (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#2563EB" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  })

  function renderContent() {
    const common = { trips: data.trips, refreshKey }
    if (activeCategory === "trips")           return <TripsReport          trips={data.trips} tours={data.tours} loading={loading} />
    if (activeCategory === "bookings")        return <BookingsReport       {...common} />
    if (activeCategory === "travelers")       return <TravelersReport      {...common} />
    if (activeCategory === "packages-addons") return <PackagesAddonsReport {...common} />
    return <TransactionsReport {...common} />
  }

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 240, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 16px" }}>
        <p style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#9CA3AF", margin: "0 0 10px 4px" }}>{t("reports.performance_reports", "Performance Reports")}</p>
        <ul style={{ listStyle: "none", margin: "0 0 20px", padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {PERF_CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={sidebarBtn(active)}>
                  <span>{t(`reports.cat_${cat.id.replace("-", "_")}`, cat.label)}</span>
                  {active && <span style={{ color: "#2563EB" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <p style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#9CA3AF", margin: "0 0 10px 4px" }}>{t("reports.payment_reports", "Payment Reports")}</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {PAY_CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={sidebarBtn(active)}>
                  <span>{t(`reports.cat_${cat.id.replace("-", "_")}`, cat.label)}</span>
                  {active && <span style={{ color: "#2563EB" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "28px 32px", overflowY: "auto", background: "#F9FAFB" }}>
        {renderContent()}
      </main>
    </DashboardShell>
  )
}
