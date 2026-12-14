// Landing page content blocks — SEO Management Phase 3 (Blocks tab of the
// landing page editor). Backend: app/seo_blocks.py. The page holds the ordered
// block list (type, visibility, heading level, layout, settings); each
// language holds the texts of the blocks. Drag the handle to reorder.
import { useEffect, useMemo, useState } from "react"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core"
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Image as ImageIcon, Plus, RotateCcw, Save, Trash2 } from "lucide-react"
import { seoApi } from "../lib/api"
import { C, s, Badge, Notice } from "./adminUi"
import MediaPicker from "./MediaPicker"
import RichTextEditor from "../features/my-trips/components/RichTextEditor"

const LANG_LABEL = { en: "English", es: "Spanish", fr: "French", pt: "Portuguese", ca: "Catalan" }
const LAYOUTS = [["default", "Default"], ["grid", "Grid"], ["carousel", "Carousel"], ["wide", "Full width"], ["split", "Text + image"]]
const VARIANTS = { custom: "Custom text", heritage: "Heritage", best_time: "Best time to visit", travel_info: "Travel information", events: "Events" }
const FIELD_LABEL = { title: "Title", subtitle: "Subtitle", body: "Text", image: "Image", video_url: "YouTube / Vimeo address", cta_label: "Button label", cta_url: "Button link (/make-your-own-trip, /contact…)", link: "Link" }
const ITEM_NAME = { landmarks: "Landmark", experts: "Expert", gallery: "Image", faq: "Question" }
const ITEM_LABEL = { faq: { title: "Question", body: "Answer" }, experts: { title: "Name", subtitle: "Role" } }
const DATA_HELP = {
  breadcrumbs: "Home › Destinations › (country) › this page. Always shown.",
  hero: "The hero image (Media tab) and the page title. Optional subtitle per language.",
  intro: "The H1 and introduction of the Content tab.",
  featured_tours: "The trips / tours of the Mapping tab, in that order.",
  upcoming_trips: "Departures of this place's trips that can still be booked online (booking closes the trip's lead days — 90 by default — before departure). Hidden when there are none.",
  related_destinations: "Other published landing pages: a country lists its cities, a city its country's other cities first.",
  testimonials: "Verified reviews only (Content → Reviews and reviews of travellers who booked a trip of this page). Hidden when there are none.",
  related_articles: "Blog posts tagged with this city (Admin → Blog posts).",
  city_section: "Shown from Admin → Content → City Pages for this city; edit the texts there.",
}
const errorMessage = (err) => err?.message || "Something went wrong"
const newId = () => Math.random().toString(36).slice(2, 12)

function typeLabel(block, types, sections) {
  const base = types.find(t => t.type === block.type)?.label || block.type
  if (block.type === "rich_text" && block.binding?.variant && block.binding.variant !== "custom") return `${base} — ${VARIANTS[block.binding.variant]}`
  if (block.type === "city_section") return `City page — ${sections?.[block.binding?.section] || block.binding?.section}`
  return base
}

function SortableRow({ block, label, selected, mandatory, empty, onSelect, onToggle, onRemove }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1,
      display: "flex", alignItems: "center", gap: 6, padding: "8px 8px", marginBottom: 6, borderRadius: 8, cursor: "pointer",
      border: `1px solid ${selected ? C.primary : C.border}`, background: selected ? "#EEF6FF" : "#fff" }}
      onClick={onSelect} data-testid={`block-row-${block.type}`}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} style={{ ...s.btnIcon, cursor: "grab" }} aria-label="Drag to reorder" onClick={e => e.stopPropagation()}><GripVertical size={15} /></button>
      <span style={{ flex: 1, fontSize: "0.8rem", fontWeight: 600, color: block.visible ? C.dark : C.subtle }}>{label}</span>
      {empty && <Badge color="yellow" title="No texts in this language">empty</Badge>}
      {!mandatory && (
        <>
          <button type="button" style={s.btnIcon} aria-label={block.visible ? "Hide" : "Show"} onClick={e => { e.stopPropagation(); onToggle() }}>{block.visible ? <Eye size={14} /> : <EyeOff size={14} />}</button>
          <button type="button" style={{ ...s.btnIcon, color: C.red }} aria-label="Remove" onClick={e => { e.stopPropagation(); onRemove() }}><Trash2 size={14} /></button>
        </>
      )}
    </div>
  )
}

/** Texts of one block in one language. */
function ContentForm({ spec, value, onChange, lang, pickImage }) {
  const set = (f, v) => onChange({ ...value, [f]: v })
  const items = value.items || []
  const setItem = (i, f, v) => onChange({ ...value, items: items.map((it, j) => j === i ? { ...it, [f]: v } : it) })
  const moveItem = (i, d) => { const next = [...items]; const [it] = next.splice(i, 1); next.splice(i + d, 0, it); onChange({ ...value, items: next }) }
  const field = (f, val, onSet, key, label) => {
    if (f === "body") return <div key={key} style={{ marginBottom: 12 }}><label style={s.label}>{label}</label><RichTextEditor value={val || ""} onChange={onSet} compact minHeight={90} ariaLabel={label} /></div>
    if (f === "image") return (
      <div key={key} style={{ marginBottom: 12 }}>
        <label style={s.label}>{label}</label>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {val ? <img src={val} alt="" style={{ width: 96, height: 64, objectFit: "cover", borderRadius: 6, border: `1px solid ${C.border}` }} /> : <div style={{ width: 96, height: 64, borderRadius: 6, border: `1px dashed ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.subtle }}><ImageIcon size={18} /></div>}
          <button type="button" style={s.btnGhost} onClick={() => pickImage(onSet)}>{val ? "Change" : "Choose image"}</button>
          {val && <button type="button" style={{ ...s.btnGhost, color: C.red }} onClick={() => onSet("")}>Remove</button>}
        </div>
        {val && <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 4 }}>Alt text per language: Admin → SEO → Media (required to publish).</div>}
      </div>
    )
    return <div key={key} style={{ marginBottom: 12 }}><label style={s.label}>{label}</label><input style={s.input} value={val || ""} onChange={e => onSet(e.target.value)} /></div>
  }
  return (
    <div>
      {(spec.fields || []).map(f => field(f, value[f], v => set(f, v), f, `${FIELD_LABEL[f] || f} (${LANG_LABEL[lang]})`))}
      {(spec.items || []).length > 0 && (
        <div>
          {items.map((it, i) => (
            <div key={i} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: 12, marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <strong style={{ fontSize: "0.78rem", flex: 1 }}>{ITEM_NAME[spec.type] || "Item"} {i + 1}</strong>
                <button type="button" style={s.btnIcon} disabled={i === 0} onClick={() => moveItem(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                <button type="button" style={s.btnIcon} disabled={i === items.length - 1} onClick={() => moveItem(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                <button type="button" style={{ ...s.btnIcon, color: C.red }} onClick={() => onChange({ ...value, items: items.filter((_, j) => j !== i) })} aria-label="Remove"><Trash2 size={14} /></button>
              </div>
              {spec.items.map(f => field(f, it[f], v => setItem(i, f, v), f, ITEM_LABEL[spec.type]?.[f] || FIELD_LABEL[f] || f))}
            </div>
          ))}
          <button type="button" style={s.btnGhost} onClick={() => onChange({ ...value, items: [...items, {}] })} data-testid="block-add-item"><Plus size={13} /> Add {String(ITEM_NAME[spec.type] || "item").toLowerCase()}</button>
        </div>
      )}
    </div>
  )
}

export default function SeoBlocksEditor({ page, onSaved, onDirty }) {
  const types = page.block_types || []
  const langs = Object.keys(page.locales || {})
  const initial = useMemo(() => ({
    blocks: (page.blocks || []).map(b => ({ ...b, binding: { ...(b.binding || {}) } })),
    content: Object.fromEntries(langs.map(l => [l, JSON.parse(JSON.stringify(page.locales[l]?.blocks || {}))])),
  }), [page]) // langs derive from page
  const [blocks, setBlocks] = useState(initial.blocks)
  const [content, setContent] = useState(initial.content)
  const [selected, setSelected] = useState(initial.blocks[0]?.id)
  const [lang, setLang] = useState("en")
  const [adding, setAdding] = useState("")
  const [picker, setPicker] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => { setBlocks(initial.blocks); setContent(initial.content) }, [initial])

  const dirty = JSON.stringify({ blocks, content }) !== JSON.stringify(initial)
  useEffect(() => { onDirty && onDirty(dirty) }, [dirty, onDirty])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const block = blocks.find(b => b.id === selected)
  const spec = block ? { ...(types.find(t => t.type === block.type) || {}), type: block.type } : null
  const group = spec?.group

  const update = (id, patch) => setBlocks(list => list.map(b => b.id === id ? { ...b, ...patch } : b))
  const add = () => {
    if (!adding) return
    const [type, section] = adding.split(":")
    const b = { id: newId(), type, visible: true, heading_level: 2, layout: "default", binding: section ? { section } : (type === "rich_text" ? { variant: "custom" } : {}) }
    const at = Math.max(0, blocks.findIndex(x => x.id === selected) + 1) || blocks.length
    setBlocks(list => [...list.slice(0, at), b, ...list.slice(at)])
    setSelected(b.id)
    setAdding("")
  }
  const save = async (reset = false) => {
    setBusy(true); setError("")
    try {
      const locales = {}
      for (const l of langs) if (JSON.stringify(content[l]) !== JSON.stringify(initial.content[l])) locales[l] = { blocks: content[l] }
      const res = await seoApi.landingUpdate(page.id, reset ? { blocks: null } : { blocks, ...(Object.keys(locales).length ? { locales } : {}) })
      onSaved(res, reset ? "Back to the default block list." : "Blocks saved. The website shows them within a few minutes.")
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const isEmpty = (b) => {
    const t = types.find(x => x.type === b.type)
    if (t?.group !== "content" || b.type === "enquiry_cta") return false
    const e = content[lang]?.[b.id] || {}
    return !(e.title || e.body || e.video_url || (e.items || []).length)
  }

  return (
    <div style={s.card}>
      <MediaPicker open={!!picker} onClose={() => setPicker(null)} onSelect={(urls) => { const u = Array.isArray(urls) ? urls[0] : urls; if (u && picker) picker(u); setPicker(null) }} title="Block image" />
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
        {langs.map(l => (
          <button key={l} type="button" onClick={() => setLang(l)} style={{ padding: "5px 12px", fontSize: "0.75rem", fontWeight: 700, borderRadius: 6, border: "none", cursor: "pointer", background: lang === l ? "#FF6B5A" : "#e5e5ea", color: lang === l ? "#fff" : "#48484a" }}>{LANG_LABEL[l]}</button>
        ))}
        <div style={{ flex: 1 }} />
        {page.blocks_default && <Badge>Default block list</Badge>}
        {!page.blocks_default && <button type="button" style={s.btnGhost} disabled={busy} onClick={() => window.confirm("Go back to the default block list? Own blocks and their texts are removed.") && save(true)}><RotateCcw size={13} /> Default list</button>}
        <button type="button" style={s.btnPrimary} disabled={busy || !dirty} onClick={() => save(false)} data-testid="blocks-save"><Save size={14} /> Save blocks</button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 1fr) 2fr", gap: 20, alignItems: "start" }}>
        <div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
            if (!over || active.id === over.id) return
            setBlocks(list => arrayMove(list, list.findIndex(b => b.id === active.id), list.findIndex(b => b.id === over.id)))
          }}>
            <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
              {blocks.map(b => (
                <SortableRow key={b.id} block={b} label={typeLabel(b, types, page.city_sections)} selected={b.id === selected}
                  mandatory={types.find(t => t.type === b.type)?.mandatory} empty={isEmpty(b)}
                  onSelect={() => setSelected(b.id)} onToggle={() => update(b.id, { visible: !b.visible })}
                  onRemove={() => { setBlocks(list => list.filter(x => x.id !== b.id)); if (selected === b.id) setSelected(null) }} />
              ))}
            </SortableContext>
          </DndContext>
          <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
            <select style={{ ...s.input, height: 36 }} value={adding} onChange={e => setAdding(e.target.value)} data-testid="block-add-type">
              <option value="">Add a block…</option>
              {types.filter(t => !t.mandatory && t.type !== "city_section").map(t => <option key={t.type} value={t.type}>{t.label}</option>)}
              {Object.entries(page.city_sections || {}).map(([k, label]) => <option key={k} value={`city_section:${k}`}>City page — {label}</option>)}
            </select>
            <button type="button" style={{ ...s.btnGhost, height: 36 }} disabled={!adding} onClick={add} data-testid="block-add"><Plus size={13} /> Add</button>
          </div>
        </div>
        <div>
          {!block ? <div style={{ color: C.subtle, fontSize: "0.82rem" }}>Choose a block on the left.</div> : (
            <div>
              <h3 style={{ margin: "0 0 10px", fontSize: "0.95rem" }}>{typeLabel(block, types, page.city_sections)}</h3>
              {DATA_HELP[block.type] && <p style={{ fontSize: "0.76rem", color: C.muted, marginTop: 0, lineHeight: 1.5 }}>{DATA_HELP[block.type]}</p>}
              {!["breadcrumbs", "city_section"].includes(block.type) && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
                  <div><label style={s.label}>Heading</label>
                    <select style={{ ...s.input, width: 110 }} value={block.heading_level} onChange={e => update(block.id, { heading_level: Number(e.target.value) })}><option value={2}>H2</option><option value={3}>H3</option></select></div>
                  <div><label style={s.label}>Layout</label>
                    <select style={{ ...s.input, width: 150 }} value={block.layout} onChange={e => update(block.id, { layout: e.target.value })}>{LAYOUTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
                  {spec.limit && <div><label style={s.label}>How many</label>
                    <input type="number" min={1} max={24} style={{ ...s.input, width: 100 }} value={block.binding.limit || ""} onChange={e => update(block.id, { binding: { ...block.binding, limit: Number(e.target.value) || undefined } })} /></div>}
                  {block.type === "rich_text" && <div><label style={s.label}>Kind</label>
                    <select style={{ ...s.input, width: 190 }} value={block.binding.variant || "custom"} onChange={e => update(block.id, { binding: { ...block.binding, variant: e.target.value } })}>{Object.entries(VARIANTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>}
                </div>
              )}
              {(group === "content" || (spec.fields || []).length > 0) && block.type !== "intro" && (
                <ContentForm spec={spec} lang={lang} value={content[lang]?.[block.id] || {}} pickImage={(cb) => setPicker(() => cb)}
                  onChange={v => setContent(c => ({ ...c, [lang]: { ...(c[lang] || {}), [block.id]: v } }))} />
              )}
              {block.type === "enquiry_cta" && <p style={{ fontSize: "0.72rem", color: C.subtle }}>Empty = the website's own button ({page.site === "tours" ? "Contact us" : "Make your own trip"}), translated.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
