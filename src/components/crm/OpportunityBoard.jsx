// Opportunities board (platform tests 25/11 §3.1): one column per pipeline
// stage; drag a card to another column to change its stage (pointer, touch
// and keyboard). Clicking a card opens it.
import { useState } from "react"
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core"
import { Eye, MoreVertical, Mail } from "lucide-react"
import { formatDate } from "../../utils/dates"
import { StagePill, fmtMoney, initials } from "./crmShared"

function CardBody({ card, overlay }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${overlay ? "#2563EB" : "#E5E7EB"}`, borderRadius: 8, padding: 14, boxShadow: overlay ? "0 12px 28px rgba(0,0,0,0.18)" : "none", cursor: overlay ? "grabbing" : "grab" }}>
      <div style={{ fontSize: "0.78rem", color: "#6B7280", marginBottom: 6, display: "flex", alignItems: "center", gap: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        <Mail size={13} style={{ flexShrink: 0 }} /> {card.contact?.email || card.email || "No email"}
      </div>
      <div style={{ fontSize: "0.92rem", fontWeight: 600, color: "#111827", marginBottom: 6, lineHeight: 1.35 }}>{card.title}</div>
      {card.contact_name && <div style={{ fontSize: "0.78rem", color: "#4B5563", marginBottom: 6 }}>{card.contact_name}</div>}
      {(card.value != null || card.source) && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          {card.value != null && <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#166534", background: "#DCFCE7", borderRadius: 4, padding: "2px 6px" }}>{fmtMoney(card.value)}</span>}
          {card.source && <span style={{ fontSize: "0.72rem", color: "#4B5563", background: "#F3F4F6", borderRadius: 4, padding: "2px 6px" }}>{card.source}</span>}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{card.created_at ? `Created ${formatDate(card.created_at)}` : ""}</span>
        <span title={card.assigned_to_name ? `Owner: ${card.assigned_to_name}` : "No owner"} style={{ width: 24, height: 24, borderRadius: "50%", background: card.assigned_to_name ? "#DBEAFE" : "#F3F4F6", color: card.assigned_to_name ? "#1D4ED8" : "#9CA3AF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.62rem", fontWeight: 700 }}>
          {card.assigned_to_name ? initials(card.assigned_to_name) : "—"}
        </span>
      </div>
    </div>
  )
}

function DraggableCard({ card, onOpen }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: card.id, data: { stageId: card.stage_id } })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-testid={`opp-card-${card.id}`}
      aria-roledescription="Draggable opportunity"
      aria-label={`${card.title} — press space to move`}
      onClick={() => onOpen(card)}
      style={{ opacity: isDragging ? 0.35 : 1, touchAction: "manipulation", position: "relative" }}
    >
      <CardBody card={card} />
      <button
        type="button"
        onPointerDown={e => e.stopPropagation()}
        onClick={e => { e.stopPropagation(); onOpen(card) }}
        title="Open"
        aria-label={`Open ${card.title}`}
        style={{ position: "absolute", top: 10, right: 10, width: 24, height: 24, borderRadius: "50%", background: "#F3F4F6", border: "1px solid #E5E7EB", color: "#6B7280", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0 }}
      >
        <Eye size={12} />
      </button>
    </div>
  )
}

function Column({ stage, cards, onOpen, headerExtra, total }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id })
  return (
    <div style={{ width: 320, flexShrink: 0, display: "flex", flexDirection: "column", maxHeight: "100%" }} data-testid={`stage-col-${stage.name}`}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <StagePill stage={stage} />
          <span style={{ fontSize: "0.85rem", color: "#6B7280", fontWeight: 600 }}>{cards.length}</span>
          {total > 0 && <span style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>{fmtMoney(total)}</span>}
        </div>
        {headerExtra}
      </div>
      <div
        ref={setNodeRef}
        style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, padding: 6, minHeight: 120, borderRadius: 10, background: isOver ? "#EFF6FF" : "#F9FAFB", outline: isOver ? "2px dashed #2563EB" : "1px dashed transparent", transition: "background 0.15s" }}
      >
        {cards.map(card => <DraggableCard key={card.id} card={card} onOpen={onOpen} />)}
        {!cards.length && <div style={{ fontSize: "0.78rem", color: "#9CA3AF", textAlign: "center", padding: "24px 8px" }}>Drop opportunities here</div>}
      </div>
    </div>
  )
}

export default function OpportunityBoard({ stages, opportunities, onMove, onOpen, onOpenSettings }) {
  const [activeId, setActiveId] = useState(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  )
  const active = activeId ? opportunities.find(o => o.id === activeId) : null
  const collision = (args) => {
    const hits = pointerWithin(args)
    return hits.length ? hits : rectIntersection(args)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={({ active: a }) => setActiveId(a.id)}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={({ active: a, over }) => {
        setActiveId(null)
        if (!over) return
        const opp = opportunities.find(o => o.id === a.id)
        if (opp && over.id !== opp.stage_id) onMove(opp, over.id)
      }}
    >
      <div style={{ flex: 1, overflowX: "auto", minHeight: 0 }}>
        <div style={{ display: "flex", gap: 16, height: "100%", minWidth: "max-content", alignItems: "stretch" }}>
          {stages.map(stage => {
            const cards = opportunities.filter(o => o.stage_id === stage.id)
            const total = cards.reduce((sum, o) => sum + (Number(o.value) || 0), 0)
            return (
              <Column
                key={stage.id}
                stage={stage}
                cards={cards}
                total={total}
                onOpen={onOpen}
                headerExtra={onOpenSettings ? (
                  <button type="button" onClick={onOpenSettings} title="Edit stages (Settings)" aria-label={`Edit stage ${stage.name}`} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF", padding: 2 }}>
                    <MoreVertical size={16} />
                  </button>
                ) : null}
              />
            )
          })}
          {!stages.length && <div style={{ color: "#9CA3AF", fontSize: "0.9rem", padding: 24 }}>No pipeline stages yet — open Settings to add them.</div>}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>{active ? <div style={{ width: 300 }}><CardBody card={active} overlay /></div> : null}</DragOverlay>
    </DndContext>
  )
}
