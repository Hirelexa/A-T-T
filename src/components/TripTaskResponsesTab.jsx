import { useState, useEffect, useCallback, useMemo } from "react"
import * as XLSX from "xlsx"
import { Search, RefreshCw, Copy, Send, ChevronDown, ChevronRight, Lock, LockOpen, ExternalLink, Check, X } from "lucide-react"
import { taskResponsesApi } from "../lib/api"
import { C, s, Badge, Notice, copyText, fmtDay, fmtDateTime } from "./adminUi"

// Participant tasks are answered from the private "My trip tasks" link that is
// emailed per booking whenever a stage unlocks. This tab shows those answers.

const DEFAULT_STAGES = [
  { key: "registration", label: "Registration" },
  { key: "post_deposit", label: "After deposit" },
  { key: "health_medical", label: "Health & medical" },
  { key: "pre_departure", label: "Pre-departure" },
]

const BOOKING_STATUS_COLOR = { pending: "gray", confirmed: "blue", completed: "green", cancelled: "red" }

function tripSlugFor(title, fallback) {
  const v = String(title || "").trim()
  return v ? v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") : String(fallback)
}

// Plain-text value of one response, used for both the table and the export.
function answerText(task, r) {
  if (!r) return ""
  const type = String(task?.task_type || "").toLowerCase()
  if (r.fileUrl) return r.fileUrl
  if (r.text != null && String(r.text).trim() !== "") {
    if (type === "date") {
      const d = new Date(r.text)
      return Number.isNaN(d.getTime()) ? String(r.text) : d.toISOString().slice(0, 10)
    }
    return String(r.text)
  }
  if (r.completed) return "Done"
  return ""
}

function AnswerCell({ task, r }) {
  if (!r) return <span style={{ color: C.subtle }}>—</span>
  const type = String(task?.task_type || "").toLowerCase()
  if (r.fileUrl) {
    const name = decodeURIComponent(String(r.fileUrl).split("?")[0].split("/").pop() || "file")
    return (
      <a href={r.fileUrl} target="_blank" rel="noreferrer" style={{ color: C.primary, display: "inline-flex", alignItems: "center", gap: 4, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        <ExternalLink size={12} /> {name}
      </a>
    )
  }
  if (r.text != null && String(r.text).trim() !== "") {
    if (type === "date") return <span>{fmtDay(r.text)}</span>
    return <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{String(r.text)}</span>
  }
  if (type === "checkbox" || type === "confirm" || type === "boolean" || r.completed != null) {
    return r.completed
      ? <span style={{ color: C.greenText, display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 600 }}><Check size={14} /> Done</span>
      : <span style={{ color: C.subtle, display: "inline-flex", alignItems: "center", gap: 4 }}><X size={14} /> Not yet</span>
  }
  return <span style={{ color: C.subtle }}>—</span>
}

function ProgressBar({ done = 0, total = 0 }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 150 }}>
      <div style={{ flex: 1, height: 6, borderRadius: 6, background: C.border, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? C.green : C.primary, transition: "width 0.2s" }} />
      </div>
      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.mid, whiteSpace: "nowrap" }}>{done}/{total}</span>
    </div>
  )
}

function BookingCard({ booking, stages, tasksByStage, expanded, onToggle, onCopy, onResend, resending }) {
  const responsesByTask = useMemo(() => {
    const map = new Map()
    for (const r of booking.responses || []) {
      const k = String(r.taskId)
      if (!map.has(k)) map.set(k, [])
      map.get(k).push(r)
    }
    return map
  }, [booking.responses])

  const participants = Array.isArray(booking.participants) ? booking.participants : []
  const multi = participants.length > 1

  return (
    <div style={{ ...s.cardFlat, marginBottom: 12 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", flexWrap: "wrap", cursor: "pointer" }} onClick={onToggle}>
        <span style={{ color: C.muted, display: "flex" }}>{expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
        <div style={{ flex: "2 1 220px", minWidth: 0 }}>
          <div style={{ fontWeight: 700, color: C.dark, fontSize: "0.88rem" }}>{booking.contactName || booking.contactEmail || "—"}</div>
          <div style={{ fontSize: "0.74rem", color: C.muted }}>
            {booking.contactEmail || ""}{booking.bookingRef ? ` · Ref ${booking.bookingRef}` : ""}
          </div>
        </div>
        <div style={{ flex: "2 1 200px", minWidth: 0, fontSize: "0.76rem", color: C.mid }}>
          <div style={{ fontSize: "0.66rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase", letterSpacing: "0.05em" }}>Participants ({participants.length})</div>
          <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {participants.length ? participants.map(p => p.name || p.email).filter(Boolean).join(", ") : "—"}
          </div>
        </div>
        <div>{booking.status ? <Badge color={BOOKING_STATUS_COLOR[booking.status] || "gray"}>{booking.status}</Badge> : null}</div>
        <div style={{ flex: "1 1 160px" }}><ProgressBar done={booking.progress?.done || 0} total={booking.progress?.total || 0} /></div>
        <div style={{ display: "flex", gap: 6 }} onClick={e => e.stopPropagation()}>
          <button type="button" onClick={onCopy} disabled={!booking.link} style={{ ...s.btnGhost, height: 32, opacity: booking.link ? 1 : 0.5 }} title={booking.link || "No private link yet"}>
            <Copy size={13} /> Copy link
          </button>
          <button type="button" onClick={onResend} disabled={resending} style={{ ...s.btnGhost, height: 32, opacity: resending ? 0.6 : 1 }} title={`Email the private link to ${booking.contactEmail || "the contact"} again`}>
            <Send size={13} /> {resending ? "Sending…" : "Resend email"}
          </button>
        </div>
      </div>

      {/* Stage chips */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "0 18px 12px 48px" }}>
        {stages.map(st => {
          const info = booking.stages?.[st.key] || {}
          return info.unlocked ? (
            <Badge key={st.key} color="green" title={info.unlockedAt ? `Unlocked ${fmtDateTime(info.unlockedAt)}` : "Unlocked"}>
              <LockOpen size={11} /> {st.label}{info.unlockedAt ? ` · ${fmtDay(info.unlockedAt)}` : ""}
            </Badge>
          ) : (
            <Badge key={st.key} color="gray" title={st.unlockRule ? `Unlocks: ${st.unlockRule}` : "Locked"}>
              <Lock size={11} /> {st.label}{st.unlockRule ? ` · ${st.unlockRule}` : " · locked"}
            </Badge>
          )
        })}
      </div>

      {/* Answers */}
      {expanded && (
        <div style={{ borderTop: `1px solid ${C.border}`, overflowX: "auto" }}>
          {stages.every(st => !(tasksByStage[st.key] || []).length) ? (
            <div style={{ padding: 20, fontSize: "0.8rem", color: C.subtle }}>This trip has no participant tasks.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
              <thead>
                <tr>
                  <th style={{ ...s.th, width: "38%" }}>Task</th>
                  <th style={s.th}>Answer</th>
                  <th style={{ ...s.th, width: 150 }}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {stages.map(st => {
                  const tasks = tasksByStage[st.key] || []
                  if (!tasks.length) return null
                  const unlocked = !!booking.stages?.[st.key]?.unlocked
                  return [
                    <tr key={`${st.key}-h`}>
                      <td colSpan={3} style={{ ...s.td, background: "#FCFCFD", fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em", padding: "8px 14px" }}>
                        {st.label} {!unlocked && <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0, color: C.subtle }}>— not unlocked yet</span>}
                      </td>
                    </tr>,
                    ...tasks.map(task => {
                      const rs = responsesByTask.get(String(task.id)) || []
                      const latest = rs.reduce((acc, r) => (!acc || (r.updatedAt && r.updatedAt > acc) ? r.updatedAt : acc), null)
                      return (
                        <tr key={task.id}>
                          <td style={s.td}>
                            <div style={{ fontWeight: 600, color: C.dark }}>
                              {task.title}{task.is_mandatory && <span style={{ color: C.red }} title="Mandatory"> *</span>}
                            </div>
                            {task.description && <div style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 2 }}>{task.description}</div>}
                          </td>
                          <td style={s.td}>
                            {rs.length === 0 ? (
                              <span style={{ color: C.subtle }}>{unlocked ? "No answer yet" : "—"}</span>
                            ) : rs.map((r, i) => (
                              <div key={i} style={{ marginBottom: i < rs.length - 1 ? 6 : 0 }}>
                                {(multi || rs.length > 1) && r.participantName && (
                                  <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.muted, marginRight: 6 }}>{r.participantName}:</span>
                                )}
                                <AnswerCell task={task} r={r} />
                              </div>
                            ))}
                          </td>
                          <td style={{ ...s.td, fontSize: "0.72rem", color: C.subtle, whiteSpace: "nowrap" }}>{latest ? fmtDateTime(latest) : ""}</td>
                        </tr>
                      )
                    }),
                  ]
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

export default function TripTaskResponsesTab({ tripId, tripTitle, showToast }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [expanded, setExpanded] = useState({})
  const [resendingId, setResendingId] = useState(null)

  const notify = useCallback((msg, ok = true) => {
    if (showToast) showToast(msg, ok ? "success" : "error")
  }, [showToast])

  const load = useCallback(() => {
    setLoading(true)
    setError("")
    taskResponsesApi.list(tripId)
      .then(res => setData(res || null))
      .catch(e => { setData(null); setError(e.message || "Could not load participant tasks") })
      .finally(() => setLoading(false))
  }, [tripId])

  useEffect(() => { load() }, [load])

  const stages = useMemo(() => (Array.isArray(data?.stages) && data.stages.length ? data.stages : DEFAULT_STAGES), [data])
  const tasks = useMemo(() => (Array.isArray(data?.tasks) ? data.tasks : []), [data])
  const bookings = useMemo(() => (Array.isArray(data?.bookings) ? data.bookings : []), [data])

  const tasksByStage = useMemo(() => {
    const map = {}
    for (const st of stages) map[st.key] = []
    for (const task of tasks) {
      const key = task.stage && map[task.stage] ? task.stage : stages[0]?.key
      if (key) map[key].push(task)
    }
    return map
  }, [stages, tasks])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return bookings
    return bookings.filter(b => {
      const hay = [b.contactName, b.contactEmail, b.bookingRef, ...(b.participants || []).flatMap(p => [p.name, p.email])]
        .filter(Boolean).join(" ").toLowerCase()
      return hay.includes(q)
    })
  }, [bookings, search])

  const allExpanded = filtered.length > 0 && filtered.every(b => expanded[b.bookingId] ?? filtered.length <= 3)
  const isExpanded = (b) => expanded[b.bookingId] ?? filtered.length <= 3
  const setAll = (value) => setExpanded(Object.fromEntries(filtered.map(b => [b.bookingId, value])))

  const handleCopy = async (b) => {
    if (!b.link) { notify("This booking has no private link yet", false); return }
    const ok = await copyText(b.link)
    notify(ok ? "Private link copied" : `Copy failed — link: ${b.link}`, ok)
  }

  const handleResend = (b) => {
    setResendingId(b.bookingId)
    taskResponsesApi.sendLink(tripId, b.bookingId)
      .then(res => {
        if (res?.sent) notify(`Link emailed to ${b.contactEmail || "the contact"}`)
        else notify("The email could not be sent — use “Copy link” to send it yourself", false)
        if (res?.link && res.link !== b.link) {
          setData(prev => prev ? { ...prev, bookings: prev.bookings.map(x => x.bookingId === b.bookingId ? { ...x, link: res.link } : x) } : prev)
        }
      })
      .catch(e => notify(e.message || "The email could not be sent", false))
      .finally(() => setResendingId(null))
  }

  const handleExport = () => {
    const orderedTasks = stages.flatMap(st => (tasksByStage[st.key] || []).map(task => ({ task, stage: st })))
    const headers = [
      "Booking ref", "Booking status", "Contact name", "Contact email", "Participants",
      ...stages.map(st => `Stage: ${st.label}`),
      "Progress",
      ...orderedTasks.map(({ task, stage }) => `[${stage.label}] ${task.title}${task.is_mandatory ? " *" : ""}`),
      "Private link",
    ]
    const rows = filtered.map(b => {
      const byTask = new Map()
      for (const r of b.responses || []) {
        const k = String(r.taskId)
        if (!byTask.has(k)) byTask.set(k, [])
        byTask.get(k).push(r)
      }
      const multi = (b.participants || []).length > 1
      return [
        b.bookingRef || b.bookingId || "",
        b.status || "",
        b.contactName || "",
        b.contactEmail || "",
        (b.participants || []).map(p => [p.name, p.email && `<${p.email}>`].filter(Boolean).join(" ")).join("; "),
        ...stages.map(st => {
          const info = b.stages?.[st.key]
          if (!info?.unlocked) return "Locked"
          return info.unlockedAt ? `Unlocked ${String(info.unlockedAt).slice(0, 10)}` : "Unlocked"
        }),
        `${b.progress?.done || 0}/${b.progress?.total || 0}`,
        ...orderedTasks.map(({ task }) => (byTask.get(String(task.id)) || [])
          .map(r => {
            const v = answerText(task, r)
            if (!v) return ""
            return (multi || (byTask.get(String(task.id)) || []).length > 1) && r.participantName ? `${r.participantName}: ${v}` : v
          })
          .filter(Boolean)
          .join("\n")),
        b.link || "",
      ]
    })
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Participant tasks")
    XLSX.writeFile(wb, `participant-tasks-${tripSlugFor(tripTitle, tripId)}.xlsx`)
  }

  return (
    <div>
      <Notice tone="info">
        Participants answer these from the private “My trip tasks” link emailed when each stage unlocks.
      </Notice>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", width: 320, maxWidth: "100%" }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: C.subtle, display: "flex" }}><Search size={16} /></span>
          <input type="text" placeholder="Search contact, participant or ref…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...s.input, paddingLeft: 36 }} />
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {filtered.length > 0 && (
            <button type="button" onClick={() => setAll(!allExpanded)} style={s.btnGhost}>{allExpanded ? "Collapse all" : "Expand all"}</button>
          )}
          <button type="button" onClick={load} style={s.btnGhost}><RefreshCw size={14} /> Refresh</button>
          <button type="button" onClick={handleExport} disabled={!filtered.length} style={{ ...s.btnGhost, background: "#10B981", color: "#fff", borderColor: "#10B981", opacity: filtered.length ? 1 : 0.5 }}>
            Export (.xlsx) ↗
          </button>
        </div>
      </div>

      {error ? (
        <Notice tone="error" action={<button type="button" onClick={load} style={s.btnGhost}>Retry</button>}>
          Could not load participant tasks: {error}
        </Notice>
      ) : loading ? (
        <div style={{ ...s.cardFlat, padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>Loading participant tasks…</div>
      ) : bookings.length === 0 ? (
        <div style={{ ...s.cardFlat, padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>
          No bookings for this trip yet.{tasks.length === 0 ? " This trip also has no participant tasks — add them in the trip editor (Tasks step)." : ""}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ ...s.cardFlat, padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>No bookings match your search.</div>
      ) : (
        <>
          {tasks.length === 0 && (
            <Notice tone="warn">This trip has no participant tasks yet — add them in the trip editor (Tasks step).</Notice>
          )}
          {filtered.map(b => (
            <BookingCard
              key={b.bookingId}
              booking={b}
              stages={stages}
              tasksByStage={tasksByStage}
              expanded={isExpanded(b)}
              onToggle={() => setExpanded(prev => ({ ...prev, [b.bookingId]: !isExpanded(b) }))}
              onCopy={() => handleCopy(b)}
              onResend={() => handleResend(b)}
              resending={resendingId === b.bookingId}
            />
          ))}
        </>
      )}
    </div>
  )
}
