import { useState, useEffect, useCallback, useMemo, useId } from "react"
import { useNavigate } from "react-router-dom"
import { GripVertical, ArrowUp, ArrowDown, Star, Upload, Trash2, Plus, FileUp, Link2 } from "lucide-react"
import { siteReviewsApi, siteSettingsApi, uploadsApi, websiteTripsApi, isAdmin, fixImageUrl } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import { useLanguage } from "../i18n"
import { C, s, Toast, useToast, Badge, PageHeader, Modal, FormRow, Notice, Switch } from "./adminUi"

// Reviews shown in the Reviews section of the TRIPS website (/site-reviews).
// Tours reviews are a separate collection and keep their own editor in
// ContentPage (ToursReviewsContent).

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

const EMPTY_FORM = () => ({
  author_name: "",
  location: "",
  trip_title: "",
  trip_slug: "",
  month: MONTHS[new Date().getMonth()],
  year: String(new Date().getFullYear()),
  content: "",
  photo_url: "",
  rating: null,
  is_active: true,
})

// ─────────────────────────────────────────────────────────────
//  Lenient parsing for the bulk import
// ─────────────────────────────────────────────────────────────
const MONTH_ALIASES = (() => {
  const groups = [
    ["january", "jan", "enero", "ene", "janvier", "janv"],
    ["february", "feb", "febrero", "février", "fevrier", "févr", "fevr", "fév", "fev"],
    ["march", "mar", "marzo", "mars"],
    ["april", "apr", "abril", "abr", "avril", "avr"],
    ["may", "mayo", "mai"],
    ["june", "jun", "junio", "juin"],
    ["july", "jul", "julio", "juillet", "juil"],
    ["august", "aug", "agosto", "ago", "août", "aout"],
    ["september", "sep", "sept", "septiembre", "setiembre", "septembre"],
    ["october", "oct", "octubre", "octobre"],
    ["november", "nov", "noviembre", "novembre"],
    ["december", "dec", "diciembre", "dic", "décembre", "decembre", "déc"],
  ]
  const map = {}
  groups.forEach((names, idx) => names.forEach(n => { map[n] = idx }))
  return map
})()

function monthFromWord(word) {
  const key = String(word || "").toLowerCase().replace(/\.$/, "").trim()
  return key in MONTH_ALIASES ? MONTHS[MONTH_ALIASES[key]] : null
}

function validYear(y) {
  const n = parseInt(y, 10)
  return n >= 1990 && n <= 2100 ? n : null
}

// "May 2024", "mayo de 2024", "05/2024", "2024-05", "2024" → { month, year } | null
function parseDatePart(part) {
  const p = String(part || "").trim()
  let m = p.match(/^([A-Za-zÀ-ÿ]+)\.?\s+(?:de\s+)?(\d{4})$/i)
  if (m) {
    const month = monthFromWord(m[1])
    const year = validYear(m[2])
    if (month && year) return { month, year }
    return null
  }
  m = p.match(/^(\d{1,2})\s*[/.-]\s*(\d{4})$/)
  if (m && +m[1] >= 1 && +m[1] <= 12 && validYear(m[2])) return { month: MONTHS[+m[1] - 1], year: validYear(m[2]) }
  m = p.match(/^(\d{4})\s*[/.-]\s*(\d{1,2})$/)
  if (m && +m[2] >= 1 && +m[2] <= 12 && validYear(m[1])) return { month: MONTHS[+m[2] - 1], year: validYear(m[1]) }
  m = p.match(/^(\d{4})$/)
  if (m && validYear(m[1])) return { month: null, year: validYear(m[1]) }
  return null
}

// "Japan Architecture Trip May 2024" → { rest: "Japan Architecture Trip", month, year }
function splitTrailingDate(part) {
  const p = String(part || "").trim()
  let m = p.match(/^(.*?)\s+([A-Za-zÀ-ÿ]+\.?\s+(?:de\s+)?\d{4})$/i)
  if (m) {
    const d = parseDatePart(m[2])
    if (d && d.month) return { rest: m[1].trim(), ...d }
  }
  m = p.match(/^(.*?)\s+(\d{4})$/)
  if (m && validYear(m[2])) return { rest: m[1].trim(), month: null, year: validYear(m[2]) }
  return null
}

function parseRating(value) {
  const v = String(value ?? "").trim()
  if (!v) return null
  const stars = (v.match(/★/g) || []).length
  if (stars >= 1 && stars <= 5) return stars
  const n = parseInt(v, 10)
  return n >= 1 && n <= 5 ? n : null
}

function stripQuotes(text) {
  let t = String(text || "").trim()
  const pairs = [['"', '"'], ["“", "”"], ["«", "»"], ["„", "“"], ["'", "'"], ["‘", "’"]]
  for (const [a, b] of pairs) {
    if (t.length > 1 && t.startsWith(a) && t.endsWith(b)) { t = t.slice(a.length, -b.length).trim(); break }
  }
  return t
}

// "— Name, City/Country, Trip name, Month Year"
function parseAttribution(line) {
  let text = String(line || "").replace(/^[\s\-–—―~•*]+/, "").trim()
  let rating = null
  const starRun = text.match(/★{1,5}/)
  if (starRun) { rating = starRun[0].length; text = text.replace(/[★☆]+/g, " ").trim() }
  const rMatch = text.match(/(?:^|[\s,;|·(])([1-5])\s*(?:\/\s*5|stars?|estrellas?|étoiles?|etoiles?)(?=$|[\s,;|·)])/i)
  if (rMatch) { rating = rating || +rMatch[1]; text = text.replace(rMatch[0], " ").trim() }

  const parts = text.split(/\s*[,;|·]\s*/).map(p => p.trim()).filter(Boolean)
  let month = null
  let year = null
  for (let i = parts.length - 1; i >= 0; i--) {
    const d = parseDatePart(parts[i])
    if (d) { month = d.month; year = d.year; parts.splice(i, 1); break }
  }
  if (!year && parts.length) {
    const tail = splitTrailingDate(parts[parts.length - 1])
    if (tail) {
      month = tail.month
      year = tail.year
      if (tail.rest) parts[parts.length - 1] = tail.rest
      else parts.pop()
    }
  }

  let author_name = ""
  let location = ""
  let trip_title = ""
  if (parts.length === 1) author_name = parts[0]
  else if (parts.length === 2) { author_name = parts[0]; trip_title = parts[1] }
  else if (parts.length >= 3) {
    author_name = parts[0]
    trip_title = parts[parts.length - 1]
    location = parts.slice(1, -1).join(", ")
  }
  return { author_name, location, trip_title, month, year, rating }
}

const DASH_LINE = /^[-–—―~]\s*\S/

function splitBlock(block) {
  const lines = block.split("\n").map(l => l.trim()).filter(Boolean)
  if (!lines.length) return null
  for (let i = lines.length - 1; i >= 1; i--) {
    if (DASH_LINE.test(lines[i])) return { content: lines.slice(0, i).join("\n"), attribution: lines.slice(i).join(" ") }
  }
  const last = lines[lines.length - 1]
  // Same line: “Great trip!” — Name, City, Trip, May 2024
  const inline = last.match(/^(.*\S)\s+[–—―]\s+([^–—―]+)$/)
  if (inline && /,/.test(inline[2])) {
    return { content: [...lines.slice(0, -1), inline[1]].join("\n"), attribution: inline[2] }
  }
  // Last short line with commas and a year, without the dash
  if (lines.length > 1 && last.length <= 140 && /,/.test(last) && /\b\d{4}\b/.test(last)) {
    return { content: lines.slice(0, -1).join("\n"), attribution: last }
  }
  return { content: lines.join("\n"), attribution: "" }
}

export function parseReviewsText(text) {
  const blocks = String(text || "").replace(/\r\n?/g, "\n").split(/\n\s*\n+/).map(b => b.trim()).filter(Boolean)
  const out = []
  let pending = [] // paragraphs without an attribution yet (multi-paragraph review)
  blocks.forEach((block, idx) => {
    const parsed = splitBlock(block)
    if (!parsed) return
    const isLast = idx === blocks.length - 1
    if (!parsed.attribution && !isLast) {
      // Next block may carry the attribution: keep this paragraph and join it.
      const nextParsed = splitBlock(blocks[idx + 1])
      if (nextParsed?.attribution) { pending.push(parsed.content); return }
    }
    const content = stripQuotes([...pending, parsed.content].join("\n\n"))
    const joined = pending.length
    pending = []
    const attr = parsed.attribution ? parseAttribution(parsed.attribution) : { author_name: "", location: "", trip_title: "", month: null, year: null, rating: null }
    const notes = []
    if (joined) notes.push(`${joined + 1} paragraphs joined`)
    if (!parsed.attribution) notes.push("no “— Name, City, Trip, Month Year” line")
    out.push({ ...attr, content, notes })
  })
  return out
}

function parseCsvRows(text) {
  const src = String(text || "").replace(/^﻿/, "")
  const firstLine = src.split(/\r?\n/)[0] || ""
  const counts = { ",": (firstLine.match(/,/g) || []).length, ";": (firstLine.match(/;/g) || []).length, "\t": (firstLine.match(/\t/g) || []).length }
  const delim = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0 ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] : ","
  const rows = []
  let row = []
  let field = ""
  let inQuotes = false
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += ch
    } else if (ch === '"' && field === "") inQuotes = true
    else if (ch === delim) { row.push(field); field = "" }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++
      row.push(field); rows.push(row); row = []; field = ""
    } else field += ch
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row) }
  return rows.filter(r => r.some(c => String(c).trim() !== ""))
}

const CSV_ALIASES = {
  author_name: ["author_name", "author", "name", "full_name", "nombre", "nom"],
  location: ["location", "city", "country", "city_country", "city/country", "ciudad", "pais", "país", "ville", "pays"],
  trip_title: ["trip_title", "trip", "trip_name", "viaje", "voyage", "tour"],
  trip_slug: ["trip_slug", "slug"],
  month: ["month", "mes", "mois"],
  year: ["year", "año", "ano", "annee", "année"],
  date: ["date", "fecha"],
  content: ["content", "review", "text", "body", "comment", "texto", "reseña", "resena", "avis", "testimonial"],
  rating: ["rating", "stars", "score", "nota", "note"],
}

export function parseReviewsCsv(text) {
  const rows = parseCsvRows(text)
  if (rows.length < 2) return { rows: [], error: rows.length ? "The CSV only has a header row." : "" }
  const header = rows[0].map(h => String(h).trim().toLowerCase().replace(/[\s-]+/g, "_"))
  const col = {}
  for (const [field, aliases] of Object.entries(CSV_ALIASES)) {
    const idx = header.findIndex(h => aliases.includes(h))
    if (idx >= 0) col[field] = idx
  }
  if (col.content == null) {
    return { rows: [], error: "The first row must be a header with at least a “content” column (author_name, location, trip_title, month, year, content, rating)." }
  }
  const get = (r, field) => (col[field] != null ? String(r[col[field]] ?? "").trim() : "")
  const out = rows.slice(1).map(r => {
    const notes = []
    let month = null
    let year = validYear(get(r, "year"))
    const rawMonth = get(r, "month")
    if (rawMonth) {
      const n = parseInt(rawMonth, 10)
      month = /^\d+$/.test(rawMonth) && n >= 1 && n <= 12 ? MONTHS[n - 1] : monthFromWord(rawMonth)
      if (!month) notes.push(`month “${rawMonth}” not recognised`)
    }
    if (!year && get(r, "year")) notes.push(`year “${get(r, "year")}” not recognised`)
    if (!month && !year && get(r, "date")) {
      const d = parseDatePart(get(r, "date")) || splitTrailingDate(`x ${get(r, "date")}`)
      if (d) { month = d.month; year = d.year }
    }
    const rawRating = get(r, "rating")
    const rating = parseRating(rawRating)
    if (rawRating && rating == null) notes.push(`rating “${rawRating}” ignored (use 1–5)`)
    return {
      author_name: get(r, "author_name"),
      location: get(r, "location"),
      trip_title: get(r, "trip_title"),
      trip_slug: get(r, "trip_slug"),
      month,
      year,
      content: stripQuotes(get(r, "content")),
      rating,
      notes,
    }
  })
  return { rows: out, error: "" }
}

function reviewIssues(r) {
  const issues = []
  if (!r.content) issues.push({ level: "error", text: "no review text — skipped" })
  if (!r.author_name) issues.push({ level: "warn", text: "no name" })
  if (!r.trip_title) issues.push({ level: "warn", text: "no trip name" })
  if (!r.year) issues.push({ level: "warn", text: "no date" })
  for (const n of r.notes || []) issues.push({ level: "info", text: n })
  return issues
}

// Only send what we actually have, so optional columns stay untouched/default.
function compactPayload(obj) {
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined || v === "") continue
    out[k] = v
  }
  return out
}

// ─────────────────────────────────────────────────────────────
//  Small presentational pieces
// ─────────────────────────────────────────────────────────────
function Stars({ value, size = 13 }) {
  if (!value) return <span style={{ fontSize: "0.7rem", color: C.subtle }}>—</span>
  return (
    <span title={`${value}/5`} style={{ display: "inline-flex", gap: 1, color: "#F59E0B" }}>
      {[1, 2, 3, 4, 5].map(n => <Star key={n} size={size} fill={n <= value ? "#F59E0B" : "none"} strokeWidth={1.8} color={n <= value ? "#F59E0B" : "#D1D5DB"} />)}
    </span>
  )
}

function Avatar({ url, name, size = 40 }) {
  const initials = String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?"
  if (url) return <img src={fixImageUrl(url)} alt={name || "Reviewer"} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0, background: C.bg }} />
  return (
    <span style={{ width: size, height: size, borderRadius: "50%", background: "#E0E7FF", color: "#3730A3", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: size > 40 ? "1rem" : "0.75rem", fontWeight: 700, flexShrink: 0 }}>
      {initials}
    </span>
  )
}

function RatingPicker({ value, onChange }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <button type="button" onClick={() => onChange(null)} style={{ ...s.btnGhost, height: 30, padding: "0 10px", background: value ? "#fff" : "#EEF6FF", color: value ? C.mid : C.primary, borderColor: value ? C.border : "#BFDBFE" }}>
        No rating
      </button>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" onClick={() => onChange(n)} title={`${n} star${n > 1 ? "s" : ""}`} aria-label={`${n} star${n > 1 ? "s" : ""}`} style={{ ...s.btnIcon, padding: 3 }}>
          <Star size={22} fill={value && n <= value ? "#F59E0B" : "none"} color={value && n <= value ? "#F59E0B" : "#D1D5DB"} strokeWidth={1.6} />
        </button>
      ))}
    </div>
  )
}

function PhotoField({ value, name, uploading, onUpload, onRemove }) {
  const inputId = `review-photo-${useId()}`
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <Avatar url={value} name={name} size={56} />
      <input id={inputId} type="file" accept="image/*" style={{ display: "none" }} disabled={uploading} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onUpload(f) }} />
      <label htmlFor={inputId} style={{ ...s.btnGhost, cursor: uploading ? "wait" : "pointer" }}>
        <Upload size={13} /> {uploading ? "Uploading…" : value ? "Replace photo" : "Upload photo"}
      </label>
      {value && !uploading && (
        <button type="button" onClick={onRemove} style={{ ...s.btnGhost, color: C.redText }}><Trash2 size={13} /> Remove</button>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  Bulk import dialog
// ─────────────────────────────────────────────────────────────
const TEXT_EXAMPLE = `An unforgettable trip. Every visit was perfectly organised and the guides were outstanding.
— Laura Gómez, Madrid (Spain), Japan Architecture Trip, May 2024

“We saw buildings we would never have been able to visit on our own.”
— John Smith, London, Chicago Architecture, October 2023`

const CSV_EXAMPLE = `author_name,location,trip_title,month,year,content,rating
Laura Gómez,"Madrid, Spain",Japan Architecture Trip,May,2024,"An unforgettable trip. Every visit was perfectly organised.",5
John Smith,London,Chicago Architecture,10,2023,"We saw buildings we would never have been able to visit on our own.",`

function BulkImportModal({ show, onClose, onImported, showToast, trips }) {
  const [mode, setMode] = useState("text") // "text" | "csv"
  const [text, setText] = useState("")
  const [importActive, setImportActive] = useState(true)
  const [importing, setImporting] = useState(false)
  const fileInputId = `reviews-csv-${useId()}`

  const tripBySlugTitle = useMemo(() => {
    const map = new Map()
    for (const tr of trips || []) if (tr.title && tr.slug) map.set(tr.title.trim().toLowerCase(), tr.slug)
    return map
  }, [trips])

  const parsed = useMemo(() => {
    if (!text.trim()) return { rows: [], error: "" }
    const res = mode === "csv" ? parseReviewsCsv(text) : { rows: parseReviewsText(text), error: "" }
    return {
      error: res.error,
      rows: res.rows.map(r => {
        const slug = r.trip_slug || (r.trip_title ? tripBySlugTitle.get(r.trip_title.trim().toLowerCase()) || "" : "")
        return { ...r, trip_slug: slug, issues: reviewIssues(r) }
      }),
    }
  }, [text, mode, tripBySlugTitle])

  const valid = parsed.rows.filter(r => r.content)
  const skipped = parsed.rows.length - valid.length

  const reset = () => { setText(""); setImporting(false) }
  const close = () => { if (!importing) { reset(); onClose() } }

  const handleFile = (file) => {
    const reader = new FileReader()
    reader.onload = () => { setMode("csv"); setText(String(reader.result || "")) }
    reader.onerror = () => showToast("Could not read the file", false)
    reader.readAsText(file)
  }

  const handleImport = () => {
    if (!valid.length) return
    setImporting(true)
    const payload = valid.map(r => compactPayload({
      author_name: r.author_name,
      location: r.location,
      trip_title: r.trip_title,
      trip_slug: r.trip_slug,
      month: r.month,
      year: r.year,
      content: r.content,
      rating: r.rating,
      is_active: importActive,
      source: "manual",
    }))
    siteReviewsApi.bulk(payload)
      .then(res => {
        const n = res?.created ?? payload.length
        showToast(`Imported ${n} review${n === 1 ? "" : "s"}`)
        reset()
        onImported()
        onClose()
      })
      .catch(e => { showToast(e.message || "Import failed", false); setImporting(false) })
  }

  const tabBtn = (id, label) => (
    <button type="button" onClick={() => setMode(id)} style={{ padding: "8px 14px", border: "none", borderBottom: `2px solid ${mode === id ? C.primary : "transparent"}`, background: "none", color: mode === id ? C.primary : C.muted, fontWeight: 600, fontSize: "0.8rem", fontFamily: "inherit", cursor: "pointer" }}>
      {label}
    </button>
  )

  return (
    <Modal
      show={show}
      onClose={close}
      title="Bulk import reviews"
      width={980}
      footer={(
        <>
          <span style={{ marginRight: "auto", fontSize: "0.75rem", color: C.muted }}>
            {parsed.rows.length ? `${valid.length} ready to import${skipped ? ` · ${skipped} skipped (no text)` : ""}` : ""}
          </span>
          <Switch checked={importActive} onChange={setImportActive} label="Show on the website right away" />
          <button type="button" onClick={close} style={{ ...s.btnGhost, height: 40 }} disabled={importing}>Cancel</button>
          <button type="button" onClick={handleImport} disabled={!valid.length || importing} style={{ ...s.btnPrimary, opacity: !valid.length || importing ? 0.55 : 1 }}>
            {importing ? "Importing…" : `Import ${valid.length || ""} review${valid.length === 1 ? "" : "s"}`}
          </button>
        </>
      )}
    >
      <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 14 }}>
        {tabBtn("text", "Paste text")}
        {tabBtn("csv", "CSV")}
      </div>

      {mode === "text" ? (
        <div style={{ fontSize: "0.76rem", color: C.muted, lineHeight: 1.55, marginBottom: 10 }}>
          Separate reviews with a <strong>blank line</strong>. Each review is its text followed by a last line
          <code style={{ background: C.bg, padding: "1px 5px", borderRadius: 4, margin: "0 4px" }}>— Name, City/Country, Trip name, Month Year</code>
          (the date and city are optional; with only two parts the second one is taken as the trip name).
          {" "}<button type="button" onClick={() => setText(TEXT_EXAMPLE)} style={{ border: "none", background: "none", color: C.primary, cursor: "pointer", padding: 0, fontSize: "inherit", fontWeight: 600 }}>Insert an example</button>
        </div>
      ) : (
        <div style={{ fontSize: "0.76rem", color: C.muted, lineHeight: 1.55, marginBottom: 10, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span>
            Paste a CSV (or choose a .csv file) with the header row
            <code style={{ background: C.bg, padding: "1px 5px", borderRadius: 4, margin: "0 4px" }}>author_name,location,trip_title,month,year,content,rating</code>
            — comma or semicolon separated; month as a name or 1–12; rating 1–5 or empty.
          </span>
          <input id={fileInputId} type="file" accept=".csv,text/csv,text/plain" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) handleFile(f) }} />
          <label htmlFor={fileInputId} style={{ ...s.btnGhost, height: 30 }}><FileUp size={13} /> Choose .csv file</label>
          <button type="button" onClick={() => setText(CSV_EXAMPLE)} style={{ border: "none", background: "none", color: C.primary, cursor: "pointer", padding: 0, fontSize: "inherit", fontWeight: 600 }}>Insert an example</button>
        </div>
      )}

      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={mode === "csv" ? CSV_EXAMPLE : TEXT_EXAMPLE}
        spellCheck={false}
        style={{ ...s.textarea, minHeight: 170, fontFamily: mode === "csv" ? "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" : "inherit", fontSize: "0.78rem", lineHeight: 1.5 }}
      />

      {parsed.error && <div style={{ marginTop: 12 }}><Notice tone="error">{parsed.error}</Notice></div>}

      {parsed.rows.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>Preview — check it before importing</div>
          <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "auto", maxHeight: 320 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
              <thead style={{ position: "sticky", top: 0, zIndex: 1 }}>
                <tr>
                  {["#", "Name", "City / Country", "Trip", "Date", "Rating", "Review", "Notes"].map(h => <th key={h} style={s.th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {parsed.rows.map((r, i) => {
                  const skip = !r.content
                  return (
                    <tr key={i} style={{ opacity: skip ? 0.5 : 1, background: skip ? C.redBg : undefined }}>
                      <td style={{ ...s.td, color: C.subtle }}>{i + 1}</td>
                      <td style={{ ...s.td, fontWeight: 600, color: C.dark }}>{r.author_name || "—"}</td>
                      <td style={s.td}>{r.location || "—"}</td>
                      <td style={s.td}>
                        {r.trip_title || "—"}
                        {r.trip_slug && <div style={{ fontSize: "0.66rem", color: C.greenText, display: "flex", alignItems: "center", gap: 3 }}><Link2 size={10} /> {r.trip_slug}</div>}
                      </td>
                      <td style={{ ...s.td, whiteSpace: "nowrap" }}>{[r.month, r.year].filter(Boolean).join(" ") || "—"}</td>
                      <td style={s.td}><Stars value={r.rating} size={11} /></td>
                      <td style={{ ...s.td, maxWidth: 300 }}>
                        <div style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", fontStyle: "italic" }} title={r.content}>{r.content || "—"}</div>
                      </td>
                      <td style={{ ...s.td, fontSize: "0.7rem" }}>
                        {r.issues.length === 0 ? <span style={{ color: C.greenText }}>OK</span> : r.issues.map((iss, k) => (
                          <div key={k} style={{ color: iss.level === "error" ? C.redText : iss.level === "warn" ? C.yellowText : C.muted }}>{iss.text}</div>
                        ))}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────
//  Main manager
// ─────────────────────────────────────────────────────────────
function sortReviews(list) {
  return list
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      const sa = Number.isFinite(Number(a.r.sort_order)) && a.r.sort_order !== null ? Number(a.r.sort_order) : Infinity
      const sb = Number.isFinite(Number(b.r.sort_order)) && b.r.sort_order !== null ? Number(b.r.sort_order) : Infinity
      return sa === sb ? a.i - b.i : sa - sb
    })
    .map(x => x.r)
}

function toPayload(r) {
  return {
    author_name: r.author_name || "",
    location: r.location || "",
    trip_title: r.trip_title || "",
    trip_slug: r.trip_slug || null,
    month: r.month || null,
    year: r.year ? Number(r.year) : null,
    content: r.content || "",
    photo_url: r.photo_url || null,
    rating: r.rating ? Number(r.rating) : null,
    is_active: r.is_active !== false,
  }
}

// Is the website showing Google's reviews next to these, from which Google API,
// and if not, why (GET /site-reviews/google-status).
function GoogleReviewsNotice({ status }) {
  const { configured = {}, active, reviews_listed: listed = 0, rating_only: starsOnly = 0, rating, total, error } = status
  const anyConfigured = configured.business_profile || configured.places
  if (active) {
    const api = active === "business_profile"
      ? "Google Business Profile API (all reviews)"
      : "Google Places API (Google gives at most 5 reviews per request, so up to 10)"
    return (
      <Notice tone="info">
        <strong>Google reviews: connected</strong> via {api}. The website shows {listed} Google review{listed === 1 ? "" : "s"} together with the reviews below, newest first by review date
        {starsOnly ? ` (${starsOnly} star-only rating${starsOnly === 1 ? "" : "s"} without text not shown)` : ""}.
        {total ? ` Google total: ${total} reviews${rating ? `, rating ${Number(rating).toFixed(1)}` : ""}.` : ""}
        {error ? ` Last refresh failed (${error}); showing the last copy received.` : ""}
      </Notice>
    )
  }
  if (anyConfigured) {
    return (
      <Notice tone="error">
        <strong>Google reviews are configured but Google did not answer</strong>{error ? `: ${error}` : ""}. The website shows only the reviews below until it does.
      </Notice>
    )
  }
  return (
    <Notice tone="warn">
      <strong>Google reviews are not connected.</strong> The website shows only the reviews below. To show Google&apos;s reviews the server needs either a Google Business Profile API connection (all reviews) or a Google Places API key + Place ID (Google returns at most 5–10 reviews).
    </Notice>
  )
}

export default function TripsReviewsManager() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const admin = isAdmin()
  const [toast, showToast, closeToast] = useToast()

  // Website order mode (Company & email settings → Reviews order):
  // "newest" | "manual" | null while unknown (loading, or the setting is not
  // available on the server yet — then no banner is shown).
  const [orderMode, setOrderMode] = useState(null)
  useEffect(() => {
    let alive = true
    siteSettingsApi.get("reviews")
      .then(res => { if (alive) setOrderMode(res?.value?.order === "manual" ? "manual" : "newest") })
      .catch(() => { if (alive) setOrderMode(null) })
    return () => { alive = false }
  }, [])

  // Google reviews connection (client feedback 02/12 §1.2): null while unknown
  // or when the server doesn't have the endpoint yet (then nothing is shown).
  const [google, setGoogle] = useState(null)
  useEffect(() => {
    let alive = true
    siteReviewsApi.googleStatus()
      .then(res => { if (alive && res?.configured) setGoogle(res) })
      .catch(() => { if (alive) setGoogle(null) })
    return () => { alive = false }
  }, [])

  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [editing, setEditing] = useState(null) // null = closed, {} = new, review = edit
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [bulkOpen, setBulkOpen] = useState(false)
  const [trips, setTrips] = useState(null)

  const [dragIndex, setDragIndex] = useState(null)
  const [overIndex, setOverIndex] = useState(null)
  const [reordering, setReordering] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setLoadError("")
    siteReviewsApi.list({ includeInactive: true })
      .then(res => setReviews(sortReviews(Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [])))
      .catch(e => { setReviews([]); setLoadError(e.message || "Could not load reviews") })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  // Live updates: a review created/edited/deleted by another admin refreshes the list.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "review.created" || event_type === "review.updated" || event_type === "review.deleted") load()
    })
    return unsubscribe
  }, [load])

  // Trips list for the optional "link to trip page" select (loaded once, lazily).
  const ensureTrips = useCallback(() => {
    if (trips !== null) return
    setTrips([])
    websiteTripsApi.list()
      .then(list => setTrips((list || []).filter(tr => tr.slug).sort((a, b) => String(a.title).localeCompare(String(b.title)))))
      .catch(() => setTrips([]))
  }, [trips])

  const openCreate = () => {
    setForm(EMPTY_FORM())
    setEditing({})
    ensureTrips()
  }

  const openEdit = (r) => {
    if (!admin) return
    setForm({
      author_name: r.author_name || "",
      location: r.location || "",
      trip_title: r.trip_title || "",
      trip_slug: r.trip_slug || "",
      month: r.month || "",
      year: r.year ? String(r.year) : "",
      content: r.content || "",
      photo_url: r.photo_url || "",
      rating: r.rating || null,
      is_active: r.is_active !== false,
    })
    setEditing(r)
    ensureTrips()
  }

  const closeModal = useCallback(() => { if (!saving) setEditing(null) }, [saving])

  const handleSave = () => {
    if (!form.content.trim()) { showToast("The review text is required", false); return }
    if (!form.author_name.trim() && !form.trip_title.trim()) { showToast("Add at least the name or the trip name", false); return }
    if (form.year && !validYear(form.year)) { showToast("Enter a valid year (e.g. 2024)", false); return }
    setSaving(true)
    const payload = toPayload({
      ...form,
      author_name: form.author_name.trim(),
      location: form.location.trim(),
      trip_title: form.trip_title.trim(),
      content: form.content.trim(),
    })
    const isEdit = !!editing?.id
    const p = isEdit ? siteReviewsApi.update(editing.id, payload) : siteReviewsApi.create({ ...payload, source: "manual" })
    p.then(() => { load(); setEditing(null); showToast(isEdit ? "Review updated" : "Review created") })
      .catch(e => showToast(e.message, false))
      .finally(() => setSaving(false))
  }

  const handleDelete = (r, e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete the review by “${r.author_name || r.trip_title || "this traveller"}”? This cannot be undone.`)) return
    siteReviewsApi.delete(r.id)
      .then(() => { load(); showToast("Review deleted") })
      .catch(err => showToast(err.message, false))
  }

  const handleToggleActive = (r) => {
    const next = !(r.is_active !== false)
    setReviews(list => list.map(x => (x.id === r.id ? { ...x, is_active: next } : x)))
    siteReviewsApi.update(r.id, toPayload({ ...r, is_active: next }))
      .then(() => showToast(next ? "Review shown on the website" : "Review hidden from the website"))
      .catch(err => {
        setReviews(list => list.map(x => (x.id === r.id ? { ...x, is_active: !next } : x)))
        showToast(err.message || "Could not update the review", false)
      })
  }

  const commitOrder = (next) => {
    const previous = reviews
    setReviews(next.map((r, i) => ({ ...r, sort_order: i })))
    setReordering(true)
    siteReviewsApi.reorder(next.map(r => r.id))
      .then(() => showToast("Order saved"))
      .catch(err => { setReviews(previous); showToast(err.message || "Could not save the new order", false) })
      .finally(() => setReordering(false))
  }

  const move = (from, to) => {
    if (from == null || to == null || from === to || to < 0 || to >= reviews.length) return
    const next = [...reviews]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    commitOrder(next)
  }

  const handlePhotoUpload = (file) => {
    setUploading(true)
    uploadsApi.upload(file)
      .then(res => {
        if (!res?.url) throw new Error("Upload failed")
        setForm(f => ({ ...f, photo_url: res.url }))
      })
      .catch(err => showToast(err.message || "Upload failed", false))
      .finally(() => setUploading(false))
  }

  const activeCount = reviews.filter(r => r.is_active !== false).length
  const hiddenCount = reviews.length - activeCount
  const canDrag = admin && !reordering && reviews.length > 1

  return (
    <div style={{ maxWidth: 980 }}>
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title={t("nav.trips_review", "Trips Review")}
        subtitle={orderMode === "newest"
          ? "Reviews shown in the Reviews section of the trips website. Hidden reviews stay here but are not shown on the website."
          : "Reviews shown in the Reviews section of the trips website, in this order. Drag a row (or use the arrows) to reorder; hidden reviews stay here but are not shown on the website."}
        action={admin ? (
          <>
            <button type="button" onClick={() => { setBulkOpen(true); ensureTrips() }} style={{ ...s.btnGhost, height: 40 }}>
              <FileUp size={14} /> Bulk import
            </button>
            <button type="button" onClick={openCreate} style={s.btnPrimary}>
              <Plus size={15} /> {t("content.new_trip_review", "New Trip Review")}
            </button>
          </>
        ) : null}
      />

      {orderMode && (
        <Notice
          tone={orderMode === "newest" ? "warn" : "info"}
          action={admin ? (
            <button type="button" onClick={() => navigate("/site-settings#reviews-order")} style={{ ...s.btnGhost, height: 30 }}>
              Change order mode
            </button>
          ) : null}
        >
          {orderMode === "newest" ? (
            <><strong>Website order: Newest first (by review date).</strong> The drag-and-drop order below only applies in Manual mode — switch to “Manual order” in Database → Company &amp; email settings to use it.</>
          ) : (
            <><strong>Website order: Manual.</strong> The website shows the reviews in the order below (drag a row or use the arrows).</>
          )}
        </Notice>
      )}

      {google && <GoogleReviewsNotice status={google} />}

      {loadError && (
        <Notice tone="error" action={<button type="button" onClick={load} style={s.btnGhost}>Retry</button>}>
          Could not load reviews: {loadError}
        </Notice>
      )}

      {!loading && reviews.length > 0 && (
        <div style={{ fontSize: "0.75rem", color: C.muted, marginBottom: 8 }}>
          {reviews.length} review{reviews.length === 1 ? "" : "s"} · {activeCount} shown on the website{hiddenCount ? ` · ${hiddenCount} hidden` : ""}
          {reordering && <span style={{ marginLeft: 8, color: C.primary }}>Saving order…</span>}
        </div>
      )}

      <div style={s.cardFlat}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>{t("actions.loading", "Loading…")}</div>
        ) : reviews.length === 0 && loadError ? (
          <div style={{ padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>—</div>
        ) : reviews.length === 0 ? (
          <div style={{ padding: "48px 24px", textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 10, color: C.subtle }}><Star size={36} strokeWidth={1.5} /></div>
            <div style={{ fontWeight: 600, color: C.mid, marginBottom: 6 }}>{t("content.no_trips_reviews", "No trip reviews yet")}</div>
            {admin && <div style={{ fontSize: "0.83rem", color: C.subtle }}>Add one with “New Trip Review”, or paste many at once with “Bulk import”.</div>}
          </div>
        ) : reviews.map((r, idx) => {
          const active = r.is_active !== false
          const isOver = overIndex === idx && dragIndex !== null && dragIndex !== idx
          return (
            <div
              key={r.id}
              draggable={canDrag}
              onDragStart={e => { setDragIndex(idx); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(r.id)) } catch { /* ignore */ } }}
              onDragOver={e => { if (dragIndex === null) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (overIndex !== idx) setOverIndex(idx) }}
              onDrop={e => { e.preventDefault(); const from = dragIndex; setDragIndex(null); setOverIndex(null); move(from, idx) }}
              onDragEnd={() => { setDragIndex(null); setOverIndex(null) }}
              onClick={() => openEdit(r)}
              style={{
                display: "flex", alignItems: "flex-start", gap: 12, padding: "14px 16px",
                borderBottom: `1px solid ${C.bg}`,
                borderTop: isOver && dragIndex > idx ? `2px solid ${C.primary}` : "2px solid transparent",
                boxShadow: isOver && dragIndex < idx ? `inset 0 -2px 0 ${C.primary}` : "none",
                background: dragIndex === idx ? "#F3F4F6" : active ? "#fff" : "#FAFAFA",
                cursor: admin ? "pointer" : "default",
              }}
            >
              {admin && (
                <span title="Drag to reorder" style={{ color: C.subtle, cursor: canDrag ? "grab" : "default", paddingTop: 10, display: "flex" }} onClick={e => e.stopPropagation()}>
                  <GripVertical size={16} />
                </span>
              )}
              <div style={{ opacity: active ? 1 : 0.5, display: "flex", gap: 12, flex: 1, minWidth: 0 }}>
                <Avatar url={r.photo_url} name={r.author_name || r.trip_title} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, color: C.dark, fontSize: "0.86rem" }}>{r.author_name || <span style={{ color: C.subtle, fontWeight: 500 }}>No name</span>}</span>
                    {r.location && <span style={{ fontSize: "0.76rem", color: C.muted }}>{r.location}</span>}
                    {r.rating ? <Stars value={r.rating} size={12} /> : null}
                    {r.source === "google" && <Badge color="blue">Google</Badge>}
                    {!active && <Badge color="gray">Hidden</Badge>}
                  </div>
                  <div style={{ fontSize: "0.76rem", color: C.mid, marginTop: 2 }}>
                    {r.trip_title || <span style={{ color: C.subtle }}>No trip</span>}
                    {(r.month || r.year) && <span style={{ color: C.muted }}> · {[r.month, r.year].filter(Boolean).join(" ")}</span>}
                    {r.trip_slug && <span style={{ color: C.subtle }}> · /{r.trip_slug}</span>}
                  </div>
                  <div style={{ fontSize: "0.8rem", color: C.muted, fontStyle: "italic", marginTop: 6, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    “{r.content}”
                  </div>
                </div>
              </div>
              {admin && (
                <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                  <Switch checked={active} onChange={() => handleToggleActive(r)} label={active ? "Active" : "Hidden"} title={active ? "Shown on the website — click to hide" : "Hidden — click to show on the website"} />
                  <button type="button" onClick={() => move(idx, idx - 1)} disabled={idx === 0 || reordering} style={{ ...s.btnIcon, opacity: idx === 0 ? 0.3 : 1 }} title="Move up" aria-label="Move up"><ArrowUp size={15} /></button>
                  <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === reviews.length - 1 || reordering} style={{ ...s.btnIcon, opacity: idx === reviews.length - 1 ? 0.3 : 1 }} title="Move down" aria-label="Move down"><ArrowDown size={15} /></button>
                  <button type="button" onClick={(e) => handleDelete(r, e)} style={{ ...s.btnIcon, color: C.red }} title={t("actions.delete", "Delete")} aria-label="Delete"><Trash2 size={15} /></button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Create / edit */}
      <Modal
        show={editing !== null}
        onClose={closeModal}
        width={640}
        title={editing?.id ? t("content.edit_trip_review", "Edit Trip Review") : t("content.new_trip_review", "New Trip Review")}
        footer={(
          <>
            <span style={{ marginRight: "auto" }}>
              <Switch checked={form.is_active} onChange={v => setForm(f => ({ ...f, is_active: v }))} label={form.is_active ? "Active (shown on the website)" : "Hidden"} />
            </span>
            <button type="button" onClick={closeModal} style={{ ...s.btnGhost, height: 40 }}>{t("actions.cancel", "Cancel")}</button>
            <button type="button" onClick={handleSave} disabled={saving || uploading} style={{ ...s.btnPrimary, opacity: saving || uploading ? 0.6 : 1 }}>
              {saving ? t("actions.saving", "Saving…") : editing?.id ? t("content.update_review", "Update Review") : t("content.create_review", "Create Review")}
            </button>
          </>
        )}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
          <FormRow label="Name">
            <input type="text" style={s.input} value={form.author_name} onChange={e => setForm(f => ({ ...f, author_name: e.target.value }))} placeholder="e.g. Laura Gómez" />
          </FormRow>
          <FormRow label="Country / city">
            <input type="text" style={s.input} value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Madrid, Spain" />
          </FormRow>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
          <FormRow label="Trip name">
            <input type="text" style={s.input} value={form.trip_title} onChange={e => setForm(f => ({ ...f, trip_title: e.target.value }))} placeholder="e.g. Japan Architecture Trip" />
          </FormRow>
          <FormRow label="Link to a trip page (optional)">
            <select
              style={{ ...s.input, cursor: "pointer" }}
              value={form.trip_slug}
              onChange={e => {
                const slug = e.target.value
                const trip = (trips || []).find(tr => tr.slug === slug)
                setForm(f => ({ ...f, trip_slug: slug, trip_title: f.trip_title || trip?.title || "" }))
              }}
            >
              <option value="">— Not linked —</option>
              {(trips || []).map(tr => <option key={tr.slug} value={tr.slug}>{tr.title}</option>)}
              {form.trip_slug && !(trips || []).some(tr => tr.slug === form.trip_slug) && <option value={form.trip_slug}>{form.trip_slug}</option>}
            </select>
          </FormRow>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
          <FormRow label="Month">
            <select style={{ ...s.input, cursor: "pointer" }} value={form.month} onChange={e => setForm(f => ({ ...f, month: e.target.value }))}>
              <option value="">—</option>
              {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
              {form.month && !MONTHS.includes(form.month) && <option value={form.month}>{form.month}</option>}
            </select>
          </FormRow>
          <FormRow label="Year">
            <input type="number" min={1990} max={2100} style={s.input} value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))} placeholder={String(new Date().getFullYear())} />
          </FormRow>
        </div>
        {/* Client 06/12: the trips website shows reviews without dates. */}
        <div style={{ fontSize: "0.74rem", color: C.muted, margin: "-6px 0 12px" }}>
          Month and year only set the order (newest first) — the website does not display them.
        </div>
        <FormRow label="Review text">
          <textarea style={{ ...s.textarea, minHeight: 130 }} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} placeholder="What the traveller said…" />
        </FormRow>
        <FormRow label="Photo (optional)">
          <PhotoField
            value={form.photo_url}
            name={form.author_name}
            uploading={uploading}
            onUpload={handlePhotoUpload}
            onRemove={() => setForm(f => ({ ...f, photo_url: "" }))}
          />
        </FormRow>
        <FormRow label="Rating (optional)">
          <RatingPicker value={form.rating} onChange={v => setForm(f => ({ ...f, rating: v }))} />
        </FormRow>
        {editing?.source === "google" && (
          <Notice tone="info">This review was imported from Google.</Notice>
        )}
      </Modal>

      <BulkImportModal
        show={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onImported={load}
        showToast={showToast}
        trips={trips}
      />
    </div>
  )
}
