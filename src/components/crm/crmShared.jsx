// Shared bits for the CRM screens (platform tests 25/11 §3.1–3.4): team-member
// picker, CSV export and small display helpers.
import { useEffect, useState } from "react"
import { crmApi } from "../../lib/api"

let staffCache = null
let staffPromise = null

/** Staff users (id, name, email, role) for owner / assignee pickers. Cached per page load. */
export function useStaffUsers() {
  const [users, setUsers] = useState(staffCache || [])
  useEffect(() => {
    if (staffCache) return
    if (!staffPromise) {
      staffPromise = crmApi.listStaffUsers()
        .then(rows => { staffCache = Array.isArray(rows) ? rows : []; return staffCache })
        .catch(() => { staffPromise = null; return [] })
    }
    let alive = true
    staffPromise.then(rows => { if (alive) setUsers(rows) })
    return () => { alive = false }
  }, [])
  return users
}

/** <select> of team members; value = user id or "" (unassigned). */
export function StaffUserSelect({ value, onChange, users, placeholder = "Unassigned", style, disabled, ariaLabel }) {
  const list = users || []
  return (
    <select
      value={value || ""}
      disabled={disabled}
      aria-label={ariaLabel || "Team member"}
      onChange={e => onChange(e.target.value || null)}
      style={{ height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit", color: "#374151", background: "#fff", outline: "none", ...style }}
    >
      <option value="">{placeholder}</option>
      {list.map(u => <option key={u.id} value={u.id}>{u.name}{u.email && u.name !== u.email ? ` (${u.email})` : ""}</option>)}
    </select>
  )
}

const csvCell = (v) => {
  if (v === null || v === undefined) return ""
  const s = String(v)
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Client-side CSV download (UTF-8 with BOM so Excel keeps accents). */
export function downloadCsv(filename, headers, rows) {
  const lines = [headers, ...rows].map(r => r.map(csvCell).join(","))
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const contactName = (c) => {
  if (!c) return ""
  const n = `${c.first_name || ""} ${c.last_name || ""}`.trim()
  return n || c.email || ""
}

export const initials = (name) => String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase() || "?"

export const fmtMoney = (v) => (v === null || v === undefined || v === "" ? "" : `€${Number(v).toLocaleString("en-GB", { maximumFractionDigits: 2 })}`)

/** Readable text colour on a stage background. */
export function stageTextColor(bg) {
  const hex = String(bg || "").replace("#", "")
  if (hex.length !== 6) return "#1E3A8A"
  const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#1F2937" : "#FFFFFF"
}

export function StagePill({ stage, style }) {
  const bg = stage?.color_code || "#E0F2FE"
  return (
    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 4, background: bg, color: stageTextColor(bg), fontSize: "0.75rem", fontWeight: 600, whiteSpace: "nowrap", ...style }}>
      {stage?.name || "—"}
    </span>
  )
}
