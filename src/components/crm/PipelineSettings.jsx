// Opportunities → Settings → Pipeline (platform tests 25/11 §3.1): add, rename,
// recolor, describe, reorder (drag & drop) and delete pipeline stages. A stage
// that still has opportunities can only be deleted after choosing where they go.
import { useEffect, useState } from "react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Pencil, Trash2, Plus, Check, X } from "lucide-react"
import { crmApi } from "../../lib/api"
import { Modal, Notice, s as ui, C } from "../adminUi"
import { StagePill } from "./crmShared"

const NAME_MAX = 40
const DESC_MAX = 200
const inputStyle = { height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", color: "#374151" }

function StageRow({ stage, editing, onEdit, onCancel, onSave, onDelete, busy }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: stage.id })
  const [name, setName] = useState(stage.name)
  const [desc, setDesc] = useState(stage.description || "")
  const [color, setColor] = useState(stage.color_code || "#E0F2FE")
  useEffect(() => { setName(stage.name); setDesc(stage.description || ""); setColor(stage.color_code || "#E0F2FE") }, [stage, editing])

  return (
    <div
      ref={setNodeRef}
      data-testid={`stage-row-${stage.name}`}
      style={{
        transform: CSS.Transform.toString(transform), transition,
        display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: isDragging ? "#EFF6FF" : "#fff",
        border: `1px solid ${isDragging ? C.primary : C.border}`, borderRadius: 8, boxShadow: isDragging ? "0 8px 20px rgba(0,0,0,0.12)" : "none",
        position: "relative", zIndex: isDragging ? 2 : 1,
      }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Drag to reorder ${stage.name}`}
        title="Drag to reorder"
        style={{ ...ui.btnIcon, cursor: isDragging ? "grabbing" : "grab", touchAction: "none", color: C.subtle }}
      >
        <GripVertical size={16} />
      </button>
      {editing ? (
        <>
          <input type="color" value={color} onChange={e => setColor(e.target.value)} aria-label="Stage colour" style={{ width: 32, height: 32, border: "none", padding: 0, background: "none", cursor: "pointer", flexShrink: 0 }} />
          <div style={{ position: "relative", width: 200 }}>
            <input autoFocus value={name} maxLength={NAME_MAX} onChange={e => setName(e.target.value)} aria-label="Stage name"
              onKeyDown={e => { if (e.key === "Enter") onSave({ name, description: desc, color_code: color }); if (e.key === "Escape") onCancel() }}
              style={{ ...inputStyle, width: "100%", paddingRight: 34 }} />
            <span style={{ position: "absolute", right: 8, top: 10, fontSize: "0.68rem", color: C.subtle }}>{NAME_MAX - name.length}</span>
          </div>
          <div style={{ position: "relative", flex: 1 }}>
            <input value={desc} maxLength={DESC_MAX} onChange={e => setDesc(e.target.value)} placeholder="Stage description" aria-label="Stage description"
              style={{ ...inputStyle, width: "100%", paddingRight: 40 }} />
            <span style={{ position: "absolute", right: 8, top: 10, fontSize: "0.68rem", color: C.subtle }}>{DESC_MAX - desc.length}</span>
          </div>
          <button type="button" disabled={busy} onClick={() => onSave({ name, description: desc, color_code: color })} style={{ ...ui.btnGhost, borderColor: C.primary, color: C.primary }}><Check size={14} /> Save</button>
          <button type="button" onClick={onCancel} style={ui.btnGhost}><X size={14} /> Cancel</button>
        </>
      ) : (
        <>
          <span style={{ width: 22, height: 22, borderRadius: "50%", background: stage.color_code || "#E0F2FE", border: "1px solid rgba(0,0,0,0.12)", flexShrink: 0 }} />
          <div style={{ width: 200 }}><StagePill stage={stage} /></div>
          <div style={{ flex: 1, fontSize: "0.82rem", color: C.muted, minWidth: 0 }}>{stage.description || <span style={{ color: C.subtle }}>No description</span>}</div>
          <span title="Opportunities in this stage" style={{ fontSize: "0.75rem", fontWeight: 600, color: C.mid, minWidth: 110, textAlign: "right" }}>
            {stage.opportunity_count ?? 0} opportunit{(stage.opportunity_count ?? 0) === 1 ? "y" : "ies"}
          </span>
          <button type="button" onClick={onEdit} title="Rename / recolor" aria-label={`Edit ${stage.name}`} style={ui.btnIcon}><Pencil size={15} /></button>
          <button type="button" onClick={onDelete} title="Delete stage" aria-label={`Delete ${stage.name}`} style={{ ...ui.btnIcon, color: C.red }}><Trash2 size={15} /></button>
        </>
      )}
    </div>
  )
}

export default function PipelineSettings({ onBack, onChanged, notify }) {
  const [stages, setStages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newStage, setNewStage] = useState({ name: "", description: "", color_code: "#FEF3C7" })
  const [deleting, setDeleting] = useState(null) // stage with opportunities
  const [moveTo, setMoveTo] = useState("")

  const say = (msg, ok = true) => { if (notify) notify(msg, ok) }

  const load = () => {
    setLoading(true)
    return crmApi.listPipelineStages()
      .then(rows => { setStages(Array.isArray(rows) ? rows : []); setError("") })
      .catch(e => setError(e.message || "Could not load the stages"))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const changed = () => { load(); if (onChanged) onChanged() }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = async ({ active, over }) => {
    if (!over || active.id === over.id) return
    const oldIndex = stages.findIndex(st => st.id === active.id)
    const newIndex = stages.findIndex(st => st.id === over.id)
    const before = stages
    const next = arrayMove(stages, oldIndex, newIndex)
    setStages(next)
    try {
      const saved = await crmApi.reorderPipelineStages(next.map(st => st.id))
      if (Array.isArray(saved)) setStages(saved)
      say("Stage order saved")
      if (onChanged) onChanged()
    } catch (e) {
      setStages(before)
      say(e.message || "Could not save the new order", false)
    }
  }

  const saveStage = async (stage, data) => {
    if (!data.name.trim()) { say("Enter a stage name", false); return }
    setBusy(true)
    try {
      await crmApi.updatePipelineStage(stage.id, { name: data.name.trim(), description: data.description, color_code: data.color_code })
      setEditingId(null)
      say(`Stage “${data.name.trim()}” saved`)
      changed()
    } catch (e) {
      say(e.message || "Could not save the stage", false)
    } finally {
      setBusy(false)
    }
  }

  const askDelete = async (stage) => {
    if ((stage.opportunity_count || 0) > 0) {
      setDeleting(stage)
      setMoveTo(stages.find(st => st.id !== stage.id)?.id || "")
      return
    }
    if (!window.confirm(`Delete the stage “${stage.name}”?`)) return
    try {
      await crmApi.deletePipelineStage(stage.id)
      say(`Stage “${stage.name}” deleted`)
      changed()
    } catch (e) {
      say(e.message || "Could not delete the stage", false)
    }
  }

  const confirmDeleteMove = async () => {
    if (!deleting || !moveTo) return
    setBusy(true)
    try {
      await crmApi.deletePipelineStage(deleting.id, moveTo)
      const target = stages.find(st => st.id === moveTo)
      say(`Stage “${deleting.name}” deleted — ${deleting.opportunity_count} opportunit${deleting.opportunity_count === 1 ? "y" : "ies"} moved to “${target?.name}”`)
      setDeleting(null)
      changed()
    } catch (e) {
      say(e.message || "Could not delete the stage", false)
    } finally {
      setBusy(false)
    }
  }

  const addStage = async () => {
    if (!newStage.name.trim()) { say("Enter a stage name", false); return }
    setBusy(true)
    try {
      await crmApi.createPipelineStage({ name: newStage.name.trim(), description: newStage.description.trim() || null, color_code: newStage.color_code })
      say(`Stage “${newStage.name.trim()}” added`)
      setNewStage({ name: "", description: "", color_code: "#FEF3C7" })
      setAdding(false)
      changed()
    } catch (e) {
      say(e.message || "Could not add the stage", false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ background: "#fff", padding: "24px 32px", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: "auto", boxSizing: "border-box" }}>
      <button type="button" onClick={onBack} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, marginBottom: 20, cursor: "pointer", color: C.primary, fontSize: "0.9rem", fontWeight: 600, fontFamily: "inherit" }}>
        ← Opportunities
      </button>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 20px 0" }}>Settings</h1>
      <div style={{ borderBottom: `2px solid ${C.primary}`, alignSelf: "flex-start", paddingBottom: 8, marginBottom: 24, fontSize: "0.9rem", fontWeight: 600, color: C.primary }}>Pipeline</div>
      <h3 style={{ margin: "0 0 6px 0", fontSize: "1rem", fontWeight: 600, color: "#4B5563" }}>Stages</h3>
      <p style={{ margin: "0 0 16px 0", fontSize: "0.8rem", color: C.muted, maxWidth: 820 }}>
        Drag the handle to change the order of the board columns. The <b>Booked</b> stage is used automatically: an opportunity moves there when its booking is confirmed or paid (if it is renamed or deleted, a new “Booked” stage is created when needed).
      </p>
      {error && <Notice tone="error">{error}</Notice>}
      {loading && !stages.length ? (
        <div style={{ color: C.subtle, fontSize: "0.85rem" }}>Loading stages…</div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={stages.map(st => st.id)} strategy={verticalListSortingStrategy}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 980 }}>
              {stages.map(stage => (
                <StageRow
                  key={stage.id}
                  stage={stage}
                  busy={busy}
                  editing={editingId === stage.id}
                  onEdit={() => setEditingId(stage.id)}
                  onCancel={() => setEditingId(null)}
                  onSave={(data) => saveStage(stage, data)}
                  onDelete={() => askDelete(stage)}
                />
              ))}
              {!stages.length && <div style={{ color: C.subtle, fontSize: "0.85rem" }}>No stages yet — add the first one below.</div>}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {adding ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16, maxWidth: 980, padding: "10px 12px", border: `1px dashed ${C.primary}`, borderRadius: 8 }}>
          <input type="color" value={newStage.color_code} onChange={e => setNewStage({ ...newStage, color_code: e.target.value })} aria-label="New stage colour" style={{ width: 32, height: 32, border: "none", padding: 0, background: "none", cursor: "pointer" }} />
          <input autoFocus value={newStage.name} maxLength={NAME_MAX} onChange={e => setNewStage({ ...newStage, name: e.target.value })} placeholder="Stage name" aria-label="New stage name"
            onKeyDown={e => { if (e.key === "Enter") addStage() }} style={{ ...inputStyle, width: 200 }} />
          <input value={newStage.description} maxLength={DESC_MAX} onChange={e => setNewStage({ ...newStage, description: e.target.value })} placeholder="Stage description" aria-label="New stage description" style={{ ...inputStyle, flex: 1 }} />
          <button type="button" disabled={busy} onClick={addStage} style={{ ...ui.btnGhost, borderColor: C.primary, color: C.primary }}>Save</button>
          <button type="button" onClick={() => setAdding(false)} style={ui.btnGhost}>Cancel</button>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 18, background: "none", border: "none", color: C.primary, fontSize: "0.9rem", fontWeight: 600, cursor: "pointer", padding: 0, fontFamily: "inherit", alignSelf: "flex-start" }}>
          <span style={{ width: 20, height: 20, borderRadius: "50%", background: C.primary, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={14} /></span> Add new stage
        </button>
      )}

      <Modal
        show={!!deleting}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete “${deleting.name}”` : ""}
        width={460}
        footer={<>
          <button type="button" onClick={() => setDeleting(null)} style={ui.btnGhost}>Cancel</button>
          <button type="button" disabled={busy || !moveTo} onClick={confirmDeleteMove} style={{ ...ui.btnPrimary, background: C.red }}>Move &amp; delete</button>
        </>}
      >
        {deleting && (
          <div style={{ fontSize: "0.85rem", color: C.mid }}>
            <p style={{ marginTop: 0 }}>
              This stage still has <b>{deleting.opportunity_count}</b> opportunit{deleting.opportunity_count === 1 ? "y" : "ies"}. Choose the stage {deleting.opportunity_count === 1 ? "it" : "they"} will move to:
            </p>
            <select value={moveTo} onChange={e => setMoveTo(e.target.value)} aria-label="Move opportunities to" style={{ ...inputStyle, width: "100%" }}>
              {stages.filter(st => st.id !== deleting.id).map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
            </select>
          </div>
        )}
      </Modal>
    </div>
  )
}
