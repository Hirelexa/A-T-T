import React, { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { analyticsApi, tripsApi, bookingsApi, paymentsApi, toursApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import * as XLSX from "xlsx"
import { formatDate } from "../utils/dates"
import { getEffectiveTripStatus, TRIP_BADGE_LABEL } from "../features/my-trips/utils/tripUtils"

// ─── Constants ───────────────────────────────────────────
const PERF_CATEGORIES = [
  { id: "trips",           label: "Trips",              badge: "BETA" },
  { id: "bookings",        label: "Bookings",           badge: "BETA" },
  { id: "travelers",       label: "Travelers",          badge: "BETA" },
  { id: "packages-addons", label: "Packages & Add-Ons", badge: "BETA" },
]
const PAY_CATEGORIES = [
  { id: "payments",          label: "Payments" },
  { id: "transactions",      label: "Transactions" },
  { id: "transfers",         label: "Transfers" },
  { id: "top-ups",           label: "Top-ups" },
  { id: "cash-flow",         label: "Cash Flow" },
  { id: "upcoming-payments", label: "Upcoming Payments" },
]

// ─── Helpers ─────────────────────────────────────────────
function fmt(n, currency = "USD") {
  if (n == null) return "—"
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n)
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
      {t("actions.export", "Export")} ↗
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
        <span style={{ fontSize: "0.55rem", color: "#6B7280" }}>▼</span>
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
              {!selectedTripId && <span style={{ fontSize: "0.85rem", color: "#2563EB" }}>✓</span>}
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
                    {isSelected && <span style={{ fontSize: "0.85rem", color: "#2563EB" }}>✓</span>}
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
  return <th style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontSize: "0.75rem", whiteSpace: "nowrap", ...style }}>{children} <span style={{ fontSize: "0.55rem" }}>▼</span></th>
}
function Td({ children, link, style }) {
  return <td style={{ padding: "12px 16px", fontSize: "0.78rem", color: link ? "#2563EB" : "#4B5563", cursor: link ? "pointer" : "default", whiteSpace: "nowrap", ...style }}>{children ?? "—"}</td>
}
function StatusBadge({ status }) {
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
  }
  const s = map[status?.toLowerCase()] || { bg: "#F3F4F6", c: "#6B7280" }
  return <span style={{ background: s.bg, color: s.c, padding: "2px 8px", borderRadius: 4, fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase" }}>{status || "—"}</span>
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

// ─── BOOKINGS REPORT ──────────────────────────────────────
function BookingsReport({ bookings, analytics, loading }) {
  const { t } = useLanguage()
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    if (!Array.isArray(bookings)) return []
    if (!search.trim()) return bookings
    const q = search.toLowerCase()
    return bookings.filter(b => b.id?.toLowerCase().includes(q) || b.status?.toLowerCase().includes(q) || b.notes?.toLowerCase().includes(q))
  }, [bookings, search])

  const summary = useMemo(() => {
    if (analytics) {
      return {
        total:     analytics.total_bookings ?? 0,
        confirmed: analytics.confirmed_bookings ?? 0,
        revenue:   analytics.total_revenue ?? 0,
        paid:      analytics.total_paid ?? 0,
        due:       analytics.total_due ?? 0,
      }
    }
    if (!Array.isArray(bookings)) return { total: 0, confirmed: 0, revenue: 0, paid: 0, due: 0 }
    let confirmed = 0, revenue = 0, paid = 0, due = 0
    bookings.forEach(b => {
      if (b.status?.toLowerCase() === "confirmed") confirmed++
      revenue += b.total_price || 0
      paid += b.deposit_paid || 0
      due += b.balance_due || 0
    })
    return { total: bookings.length, confirmed, revenue, paid, due }
  }, [bookings, analytics])

  const csvRows = filtered.map(b => [b.id, b.status, fmt(b.total_price), fmt(b.deposit_paid), fmt(b.balance_due), fmtDate(b.created_at)])

  const chartData = useMemo(() => {
    const byMonth = {}
    filtered.forEach(b => {
      if (!b.created_at) return
      const m = String(b.created_at).slice(0, 7)
      byMonth[m] = (byMonth[m] || 0) + 1
    })
    return Object.entries(byMonth).sort().slice(-8).map(([m, v]) => ({ label: m.slice(5), value: v }))
  }, [filtered])

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.bookings_report", "Bookings Report")}</h1>
        <ExportBtn onClick={() => downloadXLSX(csvRows, ["ID","Status","Total","Paid","Balance Due","Created At"], "bookings-report.xlsx")} />
      </div>
      <InfoBanner />
      <div style={{ marginBottom: 28 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("reports.search_bookings_placeholder", "Search by ID or status…")} style={{ height: 38, padding: "0 14px", borderRadius: 6, border: "1px solid #E5E7EB", fontSize: "0.82rem", width: 320, outline: "none", fontFamily: "inherit" }} />
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 32 }}>
        <SummaryCard label={t("reports.total_bookings", "Total Bookings")}   value={summary.total} />
        <SummaryCard label={t("status.confirmed", "Confirmed")}        value={summary.confirmed} color="#22C55E" />
        <SummaryCard label={t("dashboard.total_revenue", "Total Revenue")}    value={fmt(summary.revenue, "EUR")} />
        <SummaryCard label={t("reports.paid_amount", "Paid Amount")}      value={fmt(summary.paid, "EUR")} color="#2563EB" />
        <SummaryCard label={t("reports.balance_due", "Balance Due")}      value={fmt(summary.due, "EUR")} color="#F97316" />
      </div>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.data_header", "Data")}</h3>
      <PaginatedTable
        headers={<>
          <Th>{t("reports.booking_id", "Booking ID")}</Th>
          <Th>{t("form.status", "Status")}</Th>
          <Th>{t("reports.total_price", "Total Price")}</Th>
          <Th>{t("reports.deposit_paid", "Deposit Paid")}</Th>
          <Th>{t("reports.balance_due", "Balance Due")}</Th>
          <Th>{t("reports.notes", "Notes")}</Th>
          <Th>{t("reports.created_at", "Created At")}</Th>
        </>}
        rows={filtered.map((b, i) => (
          <tr key={b.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td link>{(b.id || "").slice(0, 16)}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={b.status} /></td>
            <Td>{fmt(b.total_price)}</Td>
            <Td>{fmt(b.deposit_paid)}</Td>
            <Td color={b.balance_due > 0 ? "#F97316" : undefined}>{fmt(b.balance_due)}</Td>
            <Td>{b.notes || "—"}</Td>
            <Td>{fmtDate(b.created_at)}</Td>
          </tr>
        ))}
      />
      {chartData.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.bookings_by_month", "Bookings by Month")}</h3>
          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "20px 20px 32px" }}>
            <SimpleBarChart data={chartData} color="#22C55E" height={220} />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── TRAVELERS REPORT ─────────────────────────────────────
function TravelersReport({ bookings, loading }) {
  const { t } = useLanguage()
  const travelers = useMemo(() => {
    if (!Array.isArray(bookings)) return []
    return bookings.flatMap(b =>
      Array.isArray(b.participants) && b.participants.length
        ? b.participants.map(p => ({ ...p, booking_id: b.id, status: b.status, total_price: b.total_price, created_at: b.created_at }))
        : [{ id: b.id + "-buyer", first_name: "—", last_name: "—", booking_id: b.id, status: b.status, total_price: b.total_price, created_at: b.created_at }]
    )
  }, [bookings])

  const csvRows = travelers.map(t => [t.first_name, t.last_name, t.passport_number || "—", t.booking_id, t.status, fmtDate(t.created_at)])

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.travelers_report", "Travelers Report")}</h1>
        <ExportBtn onClick={() => downloadXLSX(csvRows, ["First Name","Last Name","Passport","Booking ID","Status","Created At"], "travelers-report.xlsx")} />
      </div>
      <InfoBanner />
      <div style={{ display: "flex", gap: 14, marginBottom: 32 }}>
        <SummaryCard label={t("reports.total_travelers", "Total Travelers")} value={travelers.length} />
        <SummaryCard label={t("reports.active_bookings", "Active Bookings")} value={travelers.filter(t => t.status === "confirmed").length} color="#22C55E" />
        <SummaryCard label={t("status.cancelled", "Cancelled")}       value={travelers.filter(t => t.status === "cancelled").length} color="#EF4444" />
      </div>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.data_header", "Data")}</h3>
      <PaginatedTable
        headers={<>
          <Th>{t("reports.first_name", "First Name")}</Th>
          <Th>{t("reports.last_name", "Last Name")}</Th>
          <Th>{t("reports.passport_id", "Passport / ID")}</Th>
          <Th>{t("reports.booking_id", "Booking ID")}</Th>
          <Th>{t("form.status", "Status")}</Th>
          <Th>{t("reports.created_at", "Created At")}</Th>
        </>}
        rows={travelers.map((t, i) => (
          <tr key={t.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td>{t.first_name}</Td>
            <Td>{t.last_name}</Td>
            <Td>{t.passport_number || "—"}</Td>
            <Td link>{(t.booking_id || "").slice(0, 16)}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={t.status} /></td>
            <Td>{fmtDate(t.created_at)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── PACKAGES & ADD-ONS REPORT ────────────────────────────
function PackagesAddonsReport({ trips, loading }) {
  const { t } = useLanguage()
  const { packages, addons } = useMemo(() => {
    const pkgMap = {}, addonMap = {}
    if (!Array.isArray(trips)) return { packages: [], addons: [] }
    trips.forEach(t => {
      let meta = {}
      try { if (t.trip_metadata) meta = JSON.parse(t.trip_metadata) } catch {}
      const startDate = fmtDate(t.start_date)
      ;(meta.packages || []).forEach(pkg => {
        const key = pkg.name || "Unnamed Package"
        if (!pkgMap[key]) pkgMap[key] = { title: key, trips: 0, booked: pkg.sold || 0, currency: pkg.currency || "USD", amount: 0 }
        pkgMap[key].trips++
        pkgMap[key].amount += (pkg.fullPrice || 0) * (pkg.sold || 0)
      })
      ;(meta.addons || []).forEach(addon => {
        const key = addon.name || "Unnamed Add-on"
        if (!addonMap[key]) addonMap[key] = { title: key, trips: 0, booked: addon.sold || 0, currency: "USD", amount: 0 }
        addonMap[key].trips++
        addonMap[key].amount += (addon.price || 0) * (addon.sold || 0)
      })
    })
    return { packages: Object.values(pkgMap), addons: Object.values(addonMap) }
  }, [trips])

  const tripsWithMeta = useMemo(() => {
    if (!Array.isArray(trips)) return []
    return trips.filter(t => {
      try { const m = JSON.parse(t.trip_metadata || "{}"); return (m.packages?.length || m.addons?.length) } catch { return false }
    }).flatMap(t => {
      let meta = {}; try { meta = JSON.parse(t.trip_metadata) } catch {}
      const rows = []
      ;(meta.packages || []).forEach(p => rows.push({ tripTitle: t.title, tripId: t.id, start: fmtDate(t.start_date), type: "Package", item: p.name, currency: p.currency || "USD", booked: p.sold || 0, max: p.availabilityCount || "—", amount: (p.fullPrice || 0) * (p.sold || 0) }))
      ;(meta.addons || []).forEach(a => rows.push({ tripTitle: t.title, tripId: t.id, start: fmtDate(t.start_date), type: "Add-on", item: a.name, currency: "USD", booked: a.sold || 0, max: a.availabilityCount || "—", amount: (a.price || 0) * (a.sold || 0) }))
      return rows
    })
  }, [trips])

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.packages_addons_report", "Packages & Add-Ons Report")}</h1>
      </div>
      <InfoBanner />
      <div style={{ display: "flex", gap: 14, marginBottom: 32 }}>
        <SummaryCard label={t("reports.trips_with_packages", "Trips with Packages/Add-ons")} value={new Set(tripsWithMeta.map(r => r.tripId)).size} />
        <SummaryCard label={t("reports.total_packages", "Total Packages")} value={packages.length} color="#2563EB" />
        <SummaryCard label={t("reports.total_addons", "Total Add-Ons")}  value={addons.length}   color="#22C55E" />
        <div style={{ flex: 2 }} />
      </div>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.packages_addons_by_trip", "Packages & Add-Ons by Trip")}</h3>
      <PaginatedTable
        headers={<>
          <Th>{t("reports.trip_title", "Trip Title")}</Th><Th>{t("reports.trip_id", "Trip ID")}</Th><Th>{t("reports.departure", "Departure")}</Th><Th>{t("reports.type", "Type")}</Th><Th>{t("reports.item", "Item")}</Th>
          <Th>{t("reports.currency_header", "Currency")}</Th><Th>{t("reports.booked_amount", "Booked Amount")}</Th><Th>{t("reports.max", "Max")}</Th><Th>{t("reports.booked", "Booked")}</Th>
        </>}
        rows={tripsWithMeta.map((r, i) => (
          <tr key={i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td link>{r.tripTitle}</Td><Td>{r.tripId?.slice(0, 16)}</Td><Td>{r.start}</Td>
            <td style={{ padding: "12px 16px" }}><span style={{ background: r.type === "Package" ? "#DBEAFE" : "#DCFCE7", color: r.type === "Package" ? "#1E40AF" : "#166534", padding: "2px 8px", borderRadius: 4, fontSize: "0.65rem", fontWeight: 700 }}>{r.type === "Package" ? t("reports.type_package", "Package") : t("reports.type_addon", "Add-on")}</span></td>
            <Td>{r.item}</Td><Td>{r.currency}</Td><Td>{fmt(r.amount, r.currency)}</Td><Td>{r.max}</Td><Td>{r.booked}</Td>
          </tr>
        ))}
      />
      {packages.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.packages_summary", "Packages Summary")}</h3>
          <PaginatedTable
            headers={<><Th>{t("reports.package_title", "Package Title")}</Th><Th>{t("reports.trips", "Trips")}</Th><Th>{t("reports.booked", "Booked")}</Th><Th>{t("reports.currency_header", "Currency")}</Th><Th>{t("reports.booked_amount", "Booked Amount")}</Th></>}
            rows={packages.map((p, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #F3F4F6" }}>
                <Td>{p.title}</Td><Td>{p.trips}</Td><Td>{p.booked}</Td><Td>{p.currency}</Td><Td>{fmt(p.amount, p.currency)}</Td>
              </tr>
            ))}
          />
        </div>
      )}
      {addons.length > 0 && (
        <div style={{ marginTop: 32 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "#374151", marginBottom: 14 }}>{t("reports.addons_summary", "Add-Ons Summary")}</h3>
          <PaginatedTable
            headers={<><Th>{t("reports.addon_title", "Add-On Title")}</Th><Th>{t("reports.trips", "Trips")}</Th><Th>{t("reports.booked", "Booked")}</Th><Th>{t("reports.currency_header", "Currency")}</Th><Th>{t("reports.booked_amount", "Booked Amount")}</Th></>}
            rows={addons.map((a, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #F3F4F6" }}>
                <Td>{a.title}</Td><Td>{a.trips}</Td><Td>{a.booked}</Td><Td>{a.currency}</Td><Td>{fmt(a.amount, a.currency)}</Td>
              </tr>
            ))}
          />
        </div>
      )}
    </div>
  )
}

// ─── PAYMENTS REPORT ──────────────────────────────────────
function PaymentsReport({ payments, trips = [], bookings = [], loading }) {
  const { t } = useLanguage()
  const [search, setSearch] = useState("")
  const [selectedTripId, setSelectedTripId] = useState("")

  const bookingMap = useMemo(() => {
    const map = {}
    if (Array.isArray(bookings)) {
      bookings.forEach(b => {
        if (b.id) map[b.id] = b
      })
    }
    return map
  }, [bookings])

  const tripOptions = useMemo(() => {
    if (!Array.isArray(trips)) return []
    return [...trips].sort((a, b) => (a.title || a.destination || "").localeCompare(b.title || b.destination || ""))
  }, [trips])

  const filtered = useMemo(() => {
    if (!Array.isArray(payments)) return []
    return payments.filter(p => {
      // Trip filter
      if (selectedTripId) {
        const b = p.booking_id ? bookingMap[p.booking_id] : null
        const pTripId = p.trip_id || b?.trip_id
        if (pTripId) {
          if (pTripId !== selectedTripId) return false
        } else if (p.trip_title) {
          const tripObj = trips.find(t => t.id === selectedTripId)
          if (tripObj && p.trip_title.toLowerCase() !== tripObj.title?.toLowerCase()) return false
        } else {
          return false
        }
      }

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchSearch = (
          p.id?.toLowerCase().includes(q) ||
          p.method?.toLowerCase().includes(q) ||
          p.status?.toLowerCase().includes(q) ||
          p.trip_title?.toLowerCase().includes(q)
        )
        if (!matchSearch) return false
      }

      return true
    })
  }, [payments, search, selectedTripId, bookingMap, trips])

  const summary = useMemo(() => {
    const total = filtered.reduce((s, p) => s + (p.amount || 0), 0)
    const stripe = filtered.filter(p => p.method === "stripe").reduce((s, p) => s + (p.amount || 0), 0)
    const paypal = filtered.filter(p => p.method === "paypal").reduce((s, p) => s + (p.amount || 0), 0)
    return { total, stripe, paypal, count: filtered.length }
  }, [filtered])

  const xlsxRows = filtered.map(p => [p.id, p.amount, p.currency, p.method, p.status, fmtDate(p.created_at)])

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.payments", "Payments")}</h1>
        <ExportBtn onClick={() => downloadXLSX(xlsxRows, ["ID","Amount","Currency","Method","Status","Date"], "payments-report.xlsx")} />
      </div>
      <div style={{ display: "flex", gap: 14, marginBottom: 28 }}>
        <SummaryCard label={t("reports.total_payments", "Total Payments")} value={summary.count} />
        <SummaryCard label={t("reports.total_amount", "Total Amount")}   value={fmt(summary.total)} color="#2563EB" />
        <SummaryCard label="Stripe"         value={fmt(summary.stripe)} />
        <SummaryCard label="PayPal"         value={fmt(summary.paypal)} />
      </div>
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={t("reports.search_payments_placeholder", "Search by method, status…")}
          style={{ height: 38, padding: "0 14px", borderRadius: 6, border: "1px solid #E5E7EB", fontSize: "0.82rem", width: 280, outline: "none", fontFamily: "inherit" }}
        />
        <TripFilterDropdown trips={trips} selectedTripId={selectedTripId} onSelectTrip={setSelectedTripId} />
      </div>
      <PaginatedTable
        headers={<><Th>{t("reports.payment_id", "Payment ID")}</Th><Th>{t("reports.amount", "Amount")}</Th><Th>{t("reports.currency_header", "Currency")}</Th><Th>{t("reports.method", "Method")}</Th><Th>{t("form.status", "Status")}</Th><Th>{t("reports.date", "Date")}</Th></>}
        rows={filtered.map((p, i) => (
          <tr key={p.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td link>{(p.id || "").slice(0, 16)}</Td>
            <Td>{fmt(p.amount, p.currency || "USD")}</Td>
            <Td>{p.currency || "USD"}</Td>
            <Td>{p.method || "—"}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={p.status} /></td>
            <Td>{fmtDate(p.created_at)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── TRANSFERS REPORT ─────────────────────────────────────
function TransfersReport({ payouts, loading }) {
  const { t } = useLanguage()
  const xlsxRows = (payouts || []).map(p => [p.id, p.amount, p.currency, p.stripe_payout_id || p.payout_account_id, p.transfer_status, fmtDate(p.created_at)])
  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.transfers", "Transfers")}</h1>
        <ExportBtn onClick={() => downloadXLSX(xlsxRows, ["ID","Amount","Currency","Recipient Account","Status","Date"], "transfers-report.xlsx")} />
      </div>
      <PaginatedTable
        headers={<><Th>{t("reports.transfer_id", "Payout ID")}</Th><Th>{t("reports.amount", "Amount")}</Th><Th>{t("reports.currency_header", "Currency")}</Th><Th>{t("reports.recipient", "Recipient Account")}</Th><Th>{t("form.status", "Status")}</Th><Th>{t("reports.date", "Date")}</Th></>}
        rows={(payouts || []).map((p, i) => (
          <tr key={p.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td link>{(p.id || "").slice(0, 16)}</Td>
            <Td color="#2563EB">{fmt(p.amount, p.currency || "EUR")}</Td>
            <Td>{p.currency || "EUR"}</Td>
            <Td>{p.stripe_payout_id || p.payout_account_id || "Account"}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={p.transfer_status || "completed"} /></td>
            <Td>{fmtDate(p.created_at)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── TRANSACTIONS REPORT ──────────────────────────────────
function TransactionsReport({ payments, loading }) {
  const { t } = useLanguage()
  const xlsxRows = (payments || []).map(p => [p.id, p.amount, p.amount, "—", p.method, fmtDate(p.created_at)])
  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", margin: 0 }}>{t("reports.transactions", "Transactions")}</h1>
        <ExportBtn onClick={() => downloadXLSX(xlsxRows, ["ID","Amount","Net","Fee","Method","Date"], "transactions-report.xlsx")} />
      </div>
      <PaginatedTable
        headers={<><Th>{t("reports.type", "Type")}</Th><Th>{t("reports.currency_header", "Currency")}</Th><Th>{t("reports.amount", "Amount")}</Th><Th>{t("reports.net", "Net")}</Th><Th>{t("reports.fee", "Fee")}</Th><Th>{t("reports.method", "Method")}</Th><Th>{t("reports.date", "Date")}</Th></>}
        rows={(payments || []).map((p, i) => (
          <tr key={p.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td>{t("reports.type_payment", "Payment")}</Td>
            <Td>{p.currency || "USD"}</Td>
            <Td color="#2563EB">{fmt(p.amount, p.currency || "USD")}</Td>
            <Td>{fmt(p.amount, p.currency || "USD")}</Td>
            <Td>—</Td>
            <Td>{p.method || "—"}</Td>
            <Td>{fmtDate(p.created_at)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── SIMPLE "COMING SOON" PANEL ───────────────────────────
function ComingSoon({ label }) {
  const { t } = useLanguage()
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", marginBottom: 24 }}>{label}</h1>
      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "60px 32px", textAlign: "center" }}>
        <div style={{ fontSize: "2rem", marginBottom: 16 }}>📊</div>
        <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#374151", marginBottom: 8 }}>{t("reports.no_data_yet", "No data yet")}</h3>
        <p style={{ color: "#9CA3AF", fontSize: "0.82rem" }}>{t("reports.coming_soon_desc", "This section will populate once payment processor data is available from Stripe or PayPal.")}</p>
      </div>
    </div>
  )
}

// ─── CASH FLOW ────────────────────────────────────────────
function CashFlowReport({ payments, bookings, loading }) {
  const { t } = useLanguage()
  const stats = useMemo(() => {
    const collected = (payments || []).reduce((s, p) => s + (p.amount || 0), 0)
    const paid = (bookings || []).reduce((s, b) => s + (b.deposit_paid || 0), 0)
    const due = (bookings || []).reduce((s, b) => s + (b.balance_due || 0), 0)
    const cancelled = (bookings || []).filter(b => b.status === "cancelled").length
    return { collected, paid, due, cancelled, bookingsCount: (bookings || []).length }
  }, [payments, bookings])

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", marginBottom: 24 }}>{t("reports.cash_flow", "Cash Flow")}</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 28 }}>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#9CA3AF", letterSpacing: 1, marginBottom: 12 }}>{t("reports.payments_collected_upper", "PAYMENTS COLLECTED")}</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, color: "#2563EB" }}>{fmt(stats.collected)}</div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#9CA3AF", letterSpacing: 1, marginBottom: 12 }}>{t("reports.total_paid_deposits_upper", "TOTAL PAID (DEPOSITS)")}</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, color: "#22C55E" }}>{fmt(stats.paid)}</div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#9CA3AF", letterSpacing: 1, marginBottom: 12 }}>{t("reports.balance_due_upper", "BALANCE DUE")}</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, color: "#F97316" }}>{fmt(stats.due)}</div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "#9CA3AF", letterSpacing: 1, marginBottom: 12 }}>{t("reports.cancelled_bookings_upper", "CANCELLED BOOKINGS")}</div>
          <div style={{ fontSize: "2rem", fontWeight: 700, color: "#EF4444" }}>{stats.cancelled}</div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
        {[
          { label: t("reports.total_bookings", "Total Bookings"),   val: stats.bookingsCount },
          { label: t("reports.payments_made", "Payments Made"),    val: (payments || []).length },
          { label: t("reports.avg_booking_value", "Avg Booking Value"),val: stats.bookingsCount ? fmt(stats.collected / stats.bookingsCount) : "—" },
          { label: t("reports.collection_rate", "Collection Rate"),  val: stats.due + stats.paid > 0 ? `${Math.round((stats.paid / (stats.due + stats.paid)) * 100)}%` : "—" },
        ].map((s, i) => (
          <div key={i} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 16 }}>
            <div style={{ fontSize: "0.72rem", color: "#6B7280", marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#111827" }}>{s.val}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── UPCOMING PAYMENTS ────────────────────────────────────
function UpcomingPaymentsReport({ bookings, loading }) {
  const { t } = useLanguage()
  const upcoming = useMemo(() => {
    if (!Array.isArray(bookings)) return []
    const today = new Date()
    return bookings.filter(b => b.balance_due > 0 && b.status !== "cancelled").sort((a, b) => (a.balance_due || 0) - (b.balance_due || 0))
  }, [bookings])

  const totals = useMemo(() => ({
    pastDue: upcoming.filter(b => b.status === "pending").reduce((s, b) => s + (b.balance_due || 0), 0),
    total: upcoming.reduce((s, b) => s + (b.balance_due || 0), 0),
  }), [upcoming])

  if (loading) return <Loading />
  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: "1.4rem", fontWeight: 600, color: "#374151", marginBottom: 24 }}>{t("reports.upcoming_payments", "Upcoming Payments")}</h1>
      <div style={{ display: "flex", gap: 14, marginBottom: 28 }}>
        <SummaryCard label={t("reports.total_balance_due", "Total Balance Due")} value={fmt(totals.total)} color="#F97316" />
        <SummaryCard label={t("reports.pending_bookings", "Pending Bookings")}  value={upcoming.filter(b => b.status === "pending").length} color="#EF4444" />
        <SummaryCard label={t("reports.confirmed_with_balance", "Confirmed w/ Balance")} value={upcoming.filter(b => b.status === "confirmed").length} color="#2563EB" />
      </div>
      <PaginatedTable
        headers={<><Th>{t("reports.booking_id", "Booking ID")}</Th><Th>{t("form.status", "Status")}</Th><Th>{t("reports.balance_due", "Balance Due")}</Th><Th>{t("reports.total_price", "Total Price")}</Th><Th>{t("reports.deposit_paid", "Deposit Paid")}</Th><Th>{t("reports.created", "Created")}</Th></>}
        rows={upcoming.map((b, i) => (
          <tr key={b.id || i} style={{ borderBottom: "1px solid #F3F4F6" }}>
            <Td link>{(b.id || "").slice(0, 16)}</Td>
            <td style={{ padding: "12px 16px" }}><StatusBadge status={b.status} /></td>
            <td style={{ padding: "12px 16px", fontSize: "0.78rem", color: "#F9FAFB", fontWeight: 600 }}>{fmt(b.balance_due)}</td>
            <Td>{fmt(b.total_price)}</Td>
            <Td>{fmt(b.deposit_paid)}</Td>
            <Td>{fmtDate(b.created_at)}</Td>
          </tr>
        ))}
      />
    </div>
  )
}

// ─── MAIN PAGE ────────────────────────────────────────────
export default function ReportsPage() {
  const { t } = useLanguage()
  const { tab } = useParams()
  const navigate = useNavigate()
  const activeCategory = tab || "trips"
  const setActiveCategory = (category) => navigate(`/reports/${category}`)

  const [data, setData] = useState({ trips: [], tours: [], bookings: [], payments: [], payouts: [], analytics: null, revenue: null })
  const [loading, setLoading] = useState(true)

  const fetchReportData = useCallback(() => {
    setLoading(true)
    Promise.allSettled([
      tripsApi.list(),
      toursApi.list(),
      bookingsApi.list(),
      paymentsApi.list(),
      analyticsApi.dashboard(),
      analyticsApi.revenue(),
      paymentsApi.listPayouts(),
    ]).then(([trips, tours, bookings, payments, analytics, revenue, payouts]) => {
      setData({
        trips:    trips.status    === "fulfilled" && Array.isArray(trips.value)    ? trips.value    : [],
        tours:    tours.status    === "fulfilled" && Array.isArray(tours.value)    ? tours.value    : [],
        bookings: bookings.status === "fulfilled" && Array.isArray(bookings.value) ? bookings.value : [],
        payments: payments.status === "fulfilled" && Array.isArray(payments.value) ? payments.value : [],
        payouts:  payouts.status  === "fulfilled" && Array.isArray(payouts.value)  ? payouts.value  : [],
        analytics:analytics.status === "fulfilled" ? analytics.value : null,
        revenue:  revenue.status   === "fulfilled" ? revenue.value   : null,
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
        fetchReportData()
      }
    })
    return unsubscribe
  }, [fetchReportData, REPORT_RELATED_EVENTS])

  const sidebarBtn = (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#2563EB" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  })

  function renderContent() {
    const p = { ...data, loading }
    if (activeCategory === "trips")           return <TripsReport           trips={p.trips}    tours={p.tours}    loading={loading} />
    if (activeCategory === "bookings")        return <BookingsReport        bookings={p.bookings} analytics={p.analytics} loading={loading} />
    if (activeCategory === "travelers")       return <TravelersReport       bookings={p.bookings} loading={loading} />
    if (activeCategory === "packages-addons") return <PackagesAddonsReport  trips={p.trips}    loading={loading} />
    if (activeCategory === "payments")        return <PaymentsReport        payments={p.payments} trips={p.trips} bookings={p.bookings} loading={loading} />
    if (activeCategory === "transactions")    return <TransactionsReport    payments={p.payments} loading={loading} />
    if (activeCategory === "transfers")       return <TransfersReport       payouts={p.payouts}   loading={loading} />
    if (activeCategory === "cash-flow")       return <CashFlowReport        payments={p.payments} bookings={p.bookings} loading={loading} />
    if (activeCategory === "upcoming-payments") return <UpcomingPaymentsReport bookings={p.bookings} loading={loading} />
    return <ComingSoon label={[...PERF_CATEGORIES, ...PAY_CATEGORIES].find(c => c.id === activeCategory)?.label} />
  }

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 240, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 16px" }}>
        {/* Top-level analytics strip */}
        {data.analytics && (
          <div style={{ background: "#F0FDFA", borderRadius: 8, padding: "12px 14px", marginBottom: 20, fontSize: "0.72rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                { label: t("nav.trips", "Trips"),    val: data.analytics.total_trips    ?? "—" },
                { label: t("nav.bookings", "Bookings"), val: data.analytics.total_bookings ?? "—" },
                { label: t("dashboard.revenue", "Revenue"),  val: data.analytics.total_revenue != null ? `€${Number(data.analytics.total_revenue).toLocaleString()}` : "—" },
                { label: t("nav.contacts", "Contacts"), val: data.analytics.total_contacts ?? "—" },
              ].map(s => (
                <div key={s.label}>
                  <div style={{ color: "#6B7280" }}>{s.label}</div>
                  <div style={{ fontWeight: 700, color: "#111", fontSize: "0.85rem" }}>{s.val}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        <p style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "#9CA3AF", margin: "0 0 10px 4px" }}>{t("reports.performance_reports", "Performance Reports")}</p>
        <ul style={{ listStyle: "none", margin: "0 0 20px", padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {PERF_CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={sidebarBtn(active)}>
                  <span>{t(`reports.cat_${cat.id.replace("-", "_")}`, cat.label)}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {cat.badge && <span style={{ color: "#2563EB", fontSize: "0.6rem", fontWeight: 700 }}>{cat.badge}</span>}
                    {active && <span style={{ color: "#2563EB" }}>›</span>}
                  </div>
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
