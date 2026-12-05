import React, { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, ArrowUp, ArrowDown, ArrowLeftRight, Trash2 } from "lucide-react"
import AutoGrowTextarea from "../../components/AutoGrowTextarea"

/**
 * "What's included" editor (client 2.1): Included / Not included lists that can
 * be reordered by drag & drop (handle; mouse, touch and keyboard: focus the
 * handle, Space to lift, arrows to move, Space to drop, Esc to cancel), and
 * items can be dragged from one list to the other. ↑ / ↓ and ⇄ buttons do the
 * same without dragging. Every change calls onChange({ inclusions, exclusions })
 * with NEW objects (never mutated in place), so undo history stays intact.
 */
const LISTS = [
  { key: "inclusions", label: "What's Included List", addLabel: "+ Add included item", newText: "New inclusion item", prefix: "inc" },
  { key: "exclusions", label: "What's Not Included List", addLabel: "+ Add not included item", newText: "New exclusion item", prefix: "exc" },
]

const newId = (prefix) => `${prefix}-${Math.random().toString(36).substring(2, 9)}`

function normalize(list, prefix) {
  return (Array.isArray(list) ? list : []).map(it => (typeof it === "string" ? { id: newId(prefix), text: it } : { ...it, id: it.id || newId(prefix) }))
}

const iconBtn = {
  width: 28, height: 28, borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff",
  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280", flexShrink: 0, padding: 0,
}

// The item text wraps onto several lines instead of being cut off by a
// one-line input in the narrow sidebar (client feedback 05/12 #5).
function wrappingTextStyle(inputStyle) {
  return { ...inputStyle, height: undefined, minHeight: 42, padding: "10px 12px", lineHeight: 1.45, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }
}

function Row({ item, listKey, index, count, inputStyle, onText, onMove, onSwap, onDelete, overlay = false }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, data: { listKey } })
  const style = {
    display: "flex", gap: 6, alignItems: "flex-start",
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging && !overlay ? 0.35 : 1,
    background: overlay ? "#fff" : undefined,
    boxShadow: overlay ? "0 10px 24px rgba(15,23,42,0.18)" : undefined,
    borderRadius: 8,
  }
  return (
    <div ref={overlay ? undefined : setNodeRef} style={style} data-testid={`${listKey}-row`} data-item-id={item.id}>
      <button
        type="button"
        ref={overlay ? undefined : setActivatorNodeRef}
        {...(overlay ? {} : attributes)}
        {...(overlay ? {} : listeners)}
        aria-label={`Drag to reorder: ${item.text || "item"}`}
        title="Drag to reorder or move to the other list"
        className="incl-drag-handle"
        style={{ ...iconBtn, marginTop: 7, border: "none", background: "transparent", cursor: overlay || isDragging ? "grabbing" : "grab", touchAction: "none" }}
      >
        <GripVertical size={16} />
      </button>
      <AutoGrowTextarea
        singleLine
        value={item.text || ""}
        onChange={e => onText(e.target.value)}
        style={{ ...wrappingTextStyle(inputStyle), flex: 1, minWidth: 0 }}
        aria-label={listKey === "inclusions" ? "Included item" : "Not included item"}
      />
      <button type="button" style={{ ...iconBtn, marginTop: 7, opacity: index === 0 ? 0.35 : 1 }} disabled={index === 0} onClick={() => onMove(-1)} title="Move up" aria-label="Move up"><ArrowUp size={14} /></button>
      <button type="button" style={{ ...iconBtn, marginTop: 7, opacity: index === count - 1 ? 0.35 : 1 }} disabled={index === count - 1} onClick={() => onMove(1)} title="Move down" aria-label="Move down"><ArrowDown size={14} /></button>
      <button type="button" style={{ ...iconBtn, marginTop: 7 }} onClick={onSwap} title={listKey === "inclusions" ? "Move to Not included" : "Move to Included"} aria-label="Move to the other list"><ArrowLeftRight size={14} /></button>
      <button type="button" style={{ ...iconBtn, marginTop: 7, color: "#EF4444" }} onClick={onDelete} title="Delete" aria-label="Delete"><Trash2 size={14} /></button>
    </div>
  )
}

function DroppableList({ id, children, isOver }) {
  const { setNodeRef } = useDroppable({ id })
  return (
    <div ref={setNodeRef} data-testid={`${id}-list`} style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 40, padding: 4, margin: -4, borderRadius: 8, background: isOver ? "#EFF6FF" : "transparent", transition: "background 0.15s" }}>
      {children}
    </div>
  )
}

export default function InclusionsDnd({ inclusions, exclusions, onChange, inputStyle, labelStyle }) {
  const [lists, setLists] = useState(() => ({ inclusions: normalize(inclusions, "inc"), exclusions: normalize(exclusions, "exc") }))
  const [activeId, setActiveId] = useState(null)
  const [overList, setOverList] = useState(null)
  const draggingRef = useRef(false)
  const startRef = useRef(null)

  // Follow outside changes (undo/redo, clear section) while not dragging.
  useEffect(() => {
    if (draggingRef.current) return
    setLists({ inclusions: normalize(inclusions, "inc"), exclusions: normalize(exclusions, "exc") })
  }, [inclusions, exclusions])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const commit = (next) => {
    setLists(next)
    onChange({ inclusions: next.inclusions, exclusions: next.exclusions })
  }

  const findList = (id, src = lists) => {
    if (id === "inclusions" || id === "exclusions") return id
    if (src.inclusions.some(i => i.id === id)) return "inclusions"
    if (src.exclusions.some(i => i.id === id)) return "exclusions"
    return null
  }

  const activeItem = useMemo(() => {
    if (!activeId) return null
    return lists.inclusions.find(i => i.id === activeId) || lists.exclusions.find(i => i.id === activeId) || null
  }, [activeId, lists])

  const handleDragStart = ({ active }) => {
    draggingRef.current = true
    startRef.current = lists
    setActiveId(active.id)
  }

  // Cross-list move while hovering, so the item visibly joins the other list.
  const handleDragOver = ({ active, over }) => {
    if (!over) { setOverList(null); return }
    const from = findList(active.id)
    const to = findList(over.id)
    setOverList(to)
    if (!from || !to || from === to) return
    setLists(prev => {
      const fromItems = prev[from]
      const toItems = prev[to]
      const moving = fromItems.find(i => i.id === active.id)
      if (!moving) return prev
      const overIndex = toItems.findIndex(i => i.id === over.id)
      const insertAt = overIndex >= 0 ? overIndex : toItems.length
      return {
        ...prev,
        [from]: fromItems.filter(i => i.id !== active.id),
        [to]: [...toItems.slice(0, insertAt), { ...moving }, ...toItems.slice(insertAt)],
      }
    })
  }

  const handleDragEnd = ({ active, over }) => {
    draggingRef.current = false
    setActiveId(null)
    setOverList(null)
    if (!over) {
      setLists(startRef.current || lists)
      return
    }
    const listKey = findList(active.id)
    let next = lists
    if (listKey) {
      const items = lists[listKey]
      const oldIndex = items.findIndex(i => i.id === active.id)
      const newIndex = items.findIndex(i => i.id === over.id)
      if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
        next = { ...lists, [listKey]: arrayMove(items, oldIndex, newIndex) }
      }
    }
    const before = startRef.current
    const changed = !before || JSON.stringify(before) !== JSON.stringify(next)
    if (changed) commit(next)
    else setLists(next)
  }

  const handleDragCancel = () => {
    draggingRef.current = false
    setActiveId(null)
    setOverList(null)
    if (startRef.current) setLists(startRef.current)
  }

  const setText = (listKey, id, text) => commit({ ...lists, [listKey]: lists[listKey].map(i => (i.id === id ? { ...i, text } : i)) })
  const move = (listKey, index, dir) => {
    const items = lists[listKey]
    const target = index + dir
    if (target < 0 || target >= items.length) return
    commit({ ...lists, [listKey]: arrayMove(items, index, target) })
  }
  const swap = (listKey, id) => {
    const other = listKey === "inclusions" ? "exclusions" : "inclusions"
    const moving = lists[listKey].find(i => i.id === id)
    if (!moving) return
    commit({ ...lists, [listKey]: lists[listKey].filter(i => i.id !== id), [other]: [...lists[other], { ...moving }] })
  }
  const remove = (listKey, id) => commit({ ...lists, [listKey]: lists[listKey].filter(i => i.id !== id) })
  const add = (def) => commit({ ...lists, [def.key]: [...lists[def.key], { id: newId(def.prefix), text: def.newText }] })

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      accessibility={{
        screenReaderInstructions: { draggable: "To pick up an item, press Space or Enter. Use the arrow keys to move it, within its list or to the other list. Press Space or Enter again to drop it, or Escape to cancel." },
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {LISTS.map(def => (
          <div key={def.key}>
            <label style={labelStyle}>{def.label}</label>
            <SortableContext id={def.key} items={lists[def.key].map(i => i.id)} strategy={verticalListSortingStrategy}>
              <DroppableList id={def.key} isOver={Boolean(activeId) && overList === def.key}>
                {lists[def.key].map((item, i) => (
                  <Row
                    key={item.id}
                    item={item}
                    listKey={def.key}
                    index={i}
                    count={lists[def.key].length}
                    inputStyle={inputStyle}
                    onText={(text) => setText(def.key, item.id, text)}
                    onMove={(dir) => move(def.key, i, dir)}
                    onSwap={() => swap(def.key, item.id)}
                    onDelete={() => remove(def.key, item.id)}
                  />
                ))}
                {lists[def.key].length === 0 && (
                  <div style={{ fontSize: "0.78rem", color: "#94A3B8", padding: "8px 10px", border: "1px dashed #E5E7EB", borderRadius: 8 }}>Empty — drag an item here or add one.</div>
                )}
              </DroppableList>
            </SortableContext>
            <button
              type="button"
              onClick={() => add(def)}
              style={{ width: "100%", height: 38, marginTop: 8, border: "1px dashed #E5E7EB", borderRadius: 8, background: "#fff", color: "#2563EB", cursor: "pointer", fontWeight: 600, fontSize: "0.82rem" }}
            >
              {def.addLabel}
            </button>
          </div>
        ))}
      </div>
      {/* In a portal on <body>, so the floating copy follows the pointer even
          inside the scrolling, fixed-position editor sidebar. */}
      {typeof document !== "undefined" && createPortal(
        <DragOverlay zIndex={5000} dropAnimation={{ duration: 180, easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)" }}>
          {activeItem ? (
            <div style={{ display: "flex", gap: 6, alignItems: "center", background: "#fff", borderRadius: 8, boxShadow: "0 12px 28px rgba(15,23,42,0.22)", padding: 4, cursor: "grabbing", fontFamily: "inherit" }}>
              <GripVertical size={16} color="#475569" />
              <div style={{ ...wrappingTextStyle(inputStyle), flex: 1, background: "#fff" }}>{activeItem.text}</div>
            </div>
          ) : null}
        </DragOverlay>,
        document.body
      )}
      <style>{`.incl-drag-handle:active{cursor:grabbing}.incl-drag-handle:focus-visible{outline:2px solid #2563EB;outline-offset:1px}`}</style>
    </DndContext>
  )
}
