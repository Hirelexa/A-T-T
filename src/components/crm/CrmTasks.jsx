// CRM tasks (platform tests 25/11 §3.2): create / edit / assign / complete /
// reopen / delete, the "Tasks" view with filters, and the due-today / overdue
// counters used as in-app reminders.
import { useCallback, useEffect, useMemo, useState } from "react"
import { CheckCircle2, Circle, Pencil, Trash2, RefreshCw, Download } from "lucide-react"
import { crmApi } from "../../lib/api"
import DateInput from "../DateInput"
import { formatDate, isoDateToUtcMidnight, todayISO } from "../../utils/dates"
import { Notice, s as ui, C } from "../adminUi"
import { StaffUserSelect, useStaffUsers, downloadCsv } from "./crmShared"

const field = { height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", color: "#374151", background: "#fff" }

export function dueState(task, today = todayISO()) {
  if (!task?.due_on || task.completed) return null
  if (task.due_on < today) return "overdue"
  if (task.due_on === today) return "today"
  return null
}

/** {open, overdue, due_today, mine_*} for the in-app reminder badges. */
export function useTaskSummary(refreshKey) {
  const [summary, setSummary] = useState(null)
  const load = useCallback(() => {
    crmApi.taskSummary(todayISO()).then(setSummary).catch(() => setSummary(null))
  }, [])
  useEffect(() => { load() }, [load, refreshKey])
  useEffect(() => {
    const t = setInterval(load, 5 * 60 * 1000)
    return () => clearInterval(t)
  }, [load])
  return [summary, load]
}

export function TaskBadge({ summary, style }) {
  if (!summary) return null
  const n = (summary.overdue || 0) + (summary.due_today || 0)
  if (!n) return null
  return (
    <span title={`${summary.overdue || 0} overdue · ${summary.due_today || 0} due today`} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 20, height: 20, padding: "0 6px", borderRadius: 10, background: summary.overdue ? "#EF4444" : "#F59E0B", color: "#fff", fontSize: "0.7rem", fontWeight: 700, ...style }}>
      {n}
    </span>
  )
}

/** Create / edit form. `task` = existing task (edit) or null (create). */
export function TaskEditor({ task, users, opportunities, defaultOpportunityId, onSubmit, onCancel, busy }) {
  const [title, setTitle] = useState(task?.title || "")
  const [due, setDue] = useState(task?.due_on || "")
  const [assignee, setAssignee] = useState(task?.assigned_to || "")
  const [oppId, setOppId] = useState(task ? (task.opportunity_id || "") : (defaultOpportunityId || ""))
  const [err, setErr] = useState("")
  const submit = () => {
    if (!title.trim()) { setErr("Enter a task title"); return }
    setErr("")
    onSubmit({
      title: title.trim(),
      due_date: due ? isoDateToUtcMidnight(due) : null,
      assigned_to: assignee || null,
      opportunity_id: oppId || null,
    })
  }
  return (
    <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, display: "flex", flexDirection: "column", gap: 8, background: "#fff" }}>
      <input autoFocus value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === "Enter") submit() }} placeholder="Task title" aria-label="Task title" style={{ ...field, borderColor: err ? "#EF4444" : "#E5E7EB" }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 150px" }}>
          <DateInput value={due} onChange={e => setDue(e.target.value)} aria-label="Due date" placeholder="Due DD/MM/YYYY" style={{ ...field, width: "100%" }} />
        </div>
        <StaffUserSelect value={assignee} onChange={v => setAssignee(v || "")} users={users} ariaLabel="Assigned to" placeholder="Unassigned" style={{ flex: "1 1 170px" }} />
        {opportunities && opportunities.length > 0 && (
          <select value={oppId} onChange={e => setOppId(e.target.value)} aria-label="Opportunity" style={{ ...field, flex: "1 1 170px" }}>
            <option value="">No opportunity</option>
            {opportunities.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
          </select>
        )}
      </div>
      {err && <div style={{ color: "#EF4444", fontSize: "0.75rem" }}>{err}</div>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        {onCancel && <button type="button" onClick={onCancel} style={ui.btnGhost}>Cancel</button>}
        <button type="button" disabled={busy} onClick={submit} style={{ ...ui.btnPrimary, height: 36, background: "#22C55E" }}>{task ? "Save task" : "Save Task"}</button>
      </div>
    </div>
  )
}

export function TaskItem({ task, onToggle, onEdit, onDelete, onOpenContact, onOpenOpportunity, showContact = false, today }) {
  const state = dueState(task, today)
  return (
    <div data-testid={`task-${task.title}`} style={{ border: `1px solid ${state === "overdue" ? "#FCA5A5" : "#E5E7EB"}`, background: state === "overdue" ? "#FEF2F2" : "#fff", borderRadius: 8, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
      <button type="button" onClick={() => onToggle(task)} title={task.completed ? "Reopen" : "Mark as done"} aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`} style={{ ...ui.btnIcon, color: task.completed ? "#16A34A" : "#9CA3AF", padding: 2 }}>
        {task.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: "0.85rem", color: task.completed ? "#9CA3AF" : "#374151", textDecoration: task.completed ? "line-through" : "none", fontWeight: 500 }}>{task.title}</div>
        <div style={{ fontSize: "0.72rem", color: "#6B7280", marginTop: 2, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ color: state === "overdue" ? "#B91C1C" : state === "today" ? "#B45309" : "#6B7280", fontWeight: state ? 700 : 400 }}>
            {task.due_on ? `Due ${formatDate(task.due_on)}` : "No due date"}{state === "overdue" ? " · Overdue" : state === "today" ? " · Today" : ""}
          </span>
          <span>· {task.assigned_to_name || "Unassigned"}</span>
          {showContact && task.contact_name && (
            onOpenContact
              ? <button type="button" onClick={() => onOpenContact(task)} style={{ background: "none", border: "none", padding: 0, color: C.primary, cursor: "pointer", fontSize: "0.72rem" }}>· {task.contact_name}</button>
              : <span>· {task.contact_name}</span>
          )}
          {task.opportunity_title && (
            onOpenOpportunity
              ? <button type="button" onClick={() => onOpenOpportunity(task)} style={{ background: "none", border: "none", padding: 0, color: C.primary, cursor: "pointer", fontSize: "0.72rem" }}>· {task.opportunity_title}</button>
              : <span>· {task.opportunity_title}</span>
          )}
          {task.completed && task.completed_at && <span>· Done {formatDate(task.completed_at)}</span>}
        </div>
      </div>
      {onEdit && <button type="button" onClick={() => onEdit(task)} title="Edit" aria-label={`Edit ${task.title}`} style={ui.btnIcon}><Pencil size={14} /></button>}
      {onDelete && <button type="button" onClick={() => onDelete(task)} title="Delete" aria-label={`Delete ${task.title}`} style={{ ...ui.btnIcon, color: C.red }}><Trash2 size={14} /></button>}
    </div>
  )
}

/** Shared create/update/toggle/delete handlers for a list of tasks. */
export function useTaskActions({ setTasks, notify, onChanged }) {
  const say = (m, ok = true) => notify && notify(m, ok)
  const replace = (t) => setTasks(prev => prev.map(x => (x.id === t.id ? t : x)))
  return {
    toggle: async (task) => {
      try {
        const t = await crmApi.updateTask(task.id, { completed: !task.completed })
        replace(t)
        say(t.completed ? "Task completed" : "Task reopened")
        onChanged && onChanged()
      } catch (e) { say(e.message || "Could not update the task", false) }
    },
    update: async (task, data) => {
      try {
        const t = await crmApi.updateTask(task.id, data)
        replace(t)
        say("Task saved")
        onChanged && onChanged()
        return t
      } catch (e) { say(e.message || "Could not save the task", false); return null }
    },
    remove: async (task) => {
      if (!window.confirm(`Delete the task “${task.title}”?`)) return
      try {
        await crmApi.deleteTask(task.id)
        setTasks(prev => prev.filter(x => x.id !== task.id))
        say("Task deleted")
        onChanged && onChanged()
      } catch (e) { say(e.message || "Could not delete the task", false) }
    },
  }
}

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "due_today", label: "Due today" },
  { value: "done", label: "Done" },
  { value: "all", label: "All" },
]

/** The CRM "Tasks" view: every task, with filters and links back to the contact / opportunity. */
export function CrmTasksPanel({ contacts = [], opportunities = [], onOpenContact, onOpenOpportunity, notify, onChanged, onBack }) {
  const users = useStaffUsers()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [filters, setFilters] = useState({ status: "open", assigned_to: "", due_from: "", due_to: "", contact_id: "", opportunity_id: "", q: "" })
  const [editing, setEditing] = useState(null)
  const today = todayISO()

  const load = useCallback(() => {
    setLoading(true)
    crmApi.listAllTasks({ ...filters, today })
      .then(rows => { setTasks(Array.isArray(rows) ? rows : []); setError("") })
      .catch(e => setError(e.message || "Could not load the tasks"))
      .finally(() => setLoading(false))
  }, [filters, today])
  useEffect(() => { load() }, [load])

  const actions = useTaskActions({ setTasks, notify, onChanged: () => { load(); onChanged && onChanged() } })
  const set = (k, v) => setFilters(f => ({ ...f, [k]: v }))
  const counts = useMemo(() => ({
    overdue: tasks.filter(t => dueState(t, today) === "overdue").length,
    today: tasks.filter(t => dueState(t, today) === "today").length,
  }), [tasks, today])

  const exportCsv = () => downloadCsv(`crm-tasks-${today}.csv`,
    ["Task", "Status", "Due (DD/MM/YYYY)", "Assigned to", "Contact", "Contact email", "Opportunity", "Completed on"],
    tasks.map(t => [t.title, t.completed ? "Done" : dueState(t, today) === "overdue" ? "Overdue" : "Open", formatDate(t.due_on), t.assigned_to_name || "", t.contact_name || "", t.contact_email || "", t.opportunity_title || "", formatDate(t.completed_at)]))

  return (
    <div style={{ background: "#fff", padding: 24, borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", minHeight: 0, boxSizing: "border-box" }}>
      {onBack && (
        <button type="button" onClick={onBack} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, marginBottom: 16, cursor: "pointer", color: C.primary, fontSize: "0.9rem", fontWeight: 600, fontFamily: "inherit" }}>← Opportunities</button>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Tasks</h1>
          <div style={{ fontSize: "0.8rem", color: C.muted, marginTop: 4 }}>
            {tasks.length} task{tasks.length === 1 ? "" : "s"} · <span style={{ color: counts.overdue ? "#B91C1C" : C.muted, fontWeight: counts.overdue ? 700 : 400 }}>{counts.overdue} overdue</span> · <span style={{ color: counts.today ? "#B45309" : C.muted, fontWeight: counts.today ? 700 : 400 }}>{counts.today} due today</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={load} style={ui.btnGhost}><RefreshCw size={14} /> Refresh</button>
          <button type="button" onClick={exportCsv} disabled={!tasks.length} style={ui.btnGhost}><Download size={14} /> Export CSV</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <div role="tablist" aria-label="Task status" style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
          {STATUS_OPTIONS.map(o => (
            <button key={o.value} type="button" role="tab" aria-selected={filters.status === o.value} onClick={() => set("status", o.value)}
              style={{ height: 36, padding: "0 12px", border: "none", borderRight: "1px solid #E5E7EB", background: filters.status === o.value ? C.primary : "#fff", color: filters.status === o.value ? "#fff" : C.mid, fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              {o.label}
            </button>
          ))}
        </div>
        <select value={filters.assigned_to} onChange={e => set("assigned_to", e.target.value)} aria-label="Filter by assignee" style={field}>
          <option value="">Anyone</option>
          <option value="me">Assigned to me</option>
          <option value="unassigned">Unassigned</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: "0.75rem", color: C.muted }}>Due</span>
          <div style={{ width: 150 }}><DateInput value={filters.due_from} onChange={e => set("due_from", e.target.value)} aria-label="Due from" placeholder="From" style={{ ...field, width: "100%" }} /></div>
          <span style={{ color: C.subtle }}>→</span>
          <div style={{ width: 150 }}><DateInput value={filters.due_to} onChange={e => set("due_to", e.target.value)} aria-label="Due to" placeholder="To" style={{ ...field, width: "100%" }} /></div>
        </div>
        <select value={filters.contact_id} onChange={e => set("contact_id", e.target.value)} aria-label="Filter by contact" style={{ ...field, maxWidth: 200 }}>
          <option value="">All contacts</option>
          {contacts.map(c => <option key={c.id} value={c.id}>{`${c.first_name || ""} ${c.last_name || ""}`.trim() || c.email}</option>)}
        </select>
        <select value={filters.opportunity_id} onChange={e => set("opportunity_id", e.target.value)} aria-label="Filter by opportunity" style={{ ...field, maxWidth: 220 }}>
          <option value="">All opportunities</option>
          {opportunities.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
        </select>
        <input value={filters.q} onChange={e => set("q", e.target.value)} placeholder="Search tasks" aria-label="Search tasks" style={{ ...field, width: 180 }} />
        <button type="button" onClick={() => setFilters({ status: "open", assigned_to: "", due_from: "", due_to: "", contact_id: "", opportunity_id: "", q: "" })} style={{ background: "none", border: "none", color: C.primary, fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" }}>Clear filters</button>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, minHeight: 0 }}>
        {loading && !tasks.length ? <div style={{ color: C.subtle, fontSize: "0.85rem" }}>Loading tasks…</div> : null}
        {!loading && !tasks.length && <div style={{ color: C.subtle, fontSize: "0.85rem", padding: "32px 0", textAlign: "center" }}>No tasks match these filters.</div>}
        {tasks.map(task => (
          editing === task.id ? (
            <TaskEditor key={task.id} task={task} users={users} opportunities={opportunities.filter(o => o.contact_id === task.contact_id)}
              onCancel={() => setEditing(null)} onSubmit={async (data) => { if (await actions.update(task, data)) setEditing(null) }} />
          ) : (
            <TaskItem key={task.id} task={task} today={today} showContact onToggle={actions.toggle} onEdit={t => setEditing(t.id)} onDelete={actions.remove}
              onOpenContact={onOpenContact ? (t) => onOpenContact(t.contact_id) : null}
              onOpenOpportunity={onOpenOpportunity ? (t) => onOpenOpportunity(t.opportunity_id) : null} />
          )
        ))}
      </div>
    </div>
  )
}
