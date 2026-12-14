// Trips / tours of a landing page — SEO Management Phase 3 (Mapping tab).
// Automatic: the published trips (Trips site) or tours (Tours site) linked to
// the city / country in Admin → Destinations. By hand: pinned ones first, in
// the order set here (drag), and excluded ones never shown.
import { useEffect, useMemo, useState } from "react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Pin, Save, X } from "lucide-react"
import { seoApi } from "../lib/api"
import { C, s, Badge, Notice } from "./adminUi"

const errorMessage = (err) => err?.message || "Something went wrong"

function PinnedRow({ slug, title, onUnpin }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({ id: slug })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", border: `1px solid ${C.border}`, borderRadius: 8, marginBottom: 6, background: "#fff" }}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} style={{ ...s.btnIcon, cursor: "grab" }} aria-label="Drag to reorder"><GripVertical size={14} /></button>
      <span style={{ flex: 1, fontSize: "0.8rem" }}>{title || slug}</span>
      <button type="button" style={s.btnIcon} onClick={onUnpin} aria-label="Unpin"><X size={14} /></button>
    </div>
  )
}

export default function SeoMappingEditor({ page, onSaved }) {
  const word = page.site === "tours" ? "tours" : "trips"
  const [all, setAll] = useState([])
  const [pinned, setPinned] = useState(page.mapping?.pinned || [])
  const [excluded, setExcluded] = useState(page.mapping?.excluded || [])
  const [q, setQ] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => { setPinned(page.mapping?.pinned || []); setExcluded(page.mapping?.excluded || []) }, [page.mapping])
  useEffect(() => { seoApi.tripsTours({ site: page.site }).then(r => setAll(r.items || [])).catch(err => setError(errorMessage(err))) }, [page.site])
  const title = useMemo(() => Object.fromEntries(all.map(t => [t.slug, t.title])), [all])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const dirty = JSON.stringify({ pinned, excluded }) !== JSON.stringify({ pinned: page.mapping?.pinned || [], excluded: page.mapping?.excluded || [] })
  const auto = page.auto_trips || []
  const result = [...pinned.filter(x => !excluded.includes(x)), ...auto.filter(x => !excluded.includes(x) && !pinned.includes(x))]
  const matches = q.trim().length >= 2 ? all.filter(t => `${t.title} ${t.slug}`.toLowerCase().includes(q.toLowerCase()) && !pinned.includes(t.slug)).slice(0, 12) : []

  const save = async () => {
    setBusy(true); setError("")
    try {
      onSaved(await seoApi.landingUpdate(page.id, { mapping: { pinned, excluded } }), "Mapping saved.")
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div style={s.card}>
      {error && <Notice tone="error">{error}</Notice>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div>
          <h3 style={{ fontSize: "0.88rem", marginTop: 0 }}>Shown on the page <Badge>{result.length}</Badge></h3>
          <p style={{ fontSize: "0.74rem", color: C.muted, marginTop: 0, lineHeight: 1.5 }}>Pinned {word} first (drag to order), then the ones linked to {page.page_type === "city" ? page.destination?.name : `a city of ${page.country}`} in Admin → Destinations.</p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
            if (over && active.id !== over.id) setPinned(p => arrayMove(p, p.indexOf(active.id), p.indexOf(over.id)))
          }}>
            <SortableContext items={pinned} strategy={verticalListSortingStrategy}>
              {pinned.map(slug => <PinnedRow key={slug} slug={slug} title={title[slug]} onUnpin={() => setPinned(p => p.filter(x => x !== slug))} />)}
            </SortableContext>
          </DndContext>
          {auto.filter(x => !pinned.includes(x)).map(slug => (
            <div key={slug} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", borderBottom: `1px solid ${C.bg}`, opacity: excluded.includes(slug) ? 0.5 : 1 }}>
              <span style={{ flex: 1, fontSize: "0.8rem", textDecoration: excluded.includes(slug) ? "line-through" : "none" }}>{title[slug] || slug}</span>
              <Badge>automatic</Badge>
              {excluded.includes(slug)
                ? <button type="button" style={{ ...s.btnGhost, height: 28 }} onClick={() => setExcluded(e => e.filter(x => x !== slug))}>Include</button>
                : <button type="button" style={{ ...s.btnGhost, height: 28 }} onClick={() => setExcluded(e => [...e, slug])} data-testid={`exclude-${slug}`}>Exclude</button>}
            </div>
          ))}
          {!auto.length && !pinned.length && <div style={{ fontSize: "0.78rem", color: C.subtle }}>No {word} linked yet.</div>}
        </div>
        <div>
          <h3 style={{ fontSize: "0.88rem", marginTop: 0 }}>Pin a {word.slice(0, -1)}</h3>
          <input style={s.input} placeholder={`Search ${word}…`} value={q} onChange={e => setQ(e.target.value)} data-testid="mapping-search" />
          {matches.map(t => (
            <div key={t.slug} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: `1px solid ${C.bg}` }}>
              <span style={{ flex: 1, fontSize: "0.8rem" }}>{t.title}<span style={{ color: C.subtle, fontSize: "0.7rem", marginLeft: 6 }}>{t.status}</span></span>
              <button type="button" style={{ ...s.btnGhost, height: 28 }} onClick={() => { setPinned(p => [...p, t.slug]); setExcluded(e => e.filter(x => x !== t.slug)) }} data-testid={`pin-${t.slug}`}><Pin size={12} /> Pin</button>
            </div>
          ))}
          <p style={{ fontSize: "0.72rem", color: C.subtle, lineHeight: 1.5 }}>Unpublished {word} are never shown, even when pinned.</p>
        </div>
      </div>
      <button type="button" style={{ ...s.btnPrimary, marginTop: 16 }} disabled={busy || !dirty} onClick={save} data-testid="mapping-save"><Save size={14} /> Save mapping</button>
    </div>
  )
}
