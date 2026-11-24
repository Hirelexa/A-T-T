// Icon picker for CMS fields that hold an icon (Club benefit cards, Services
// cards, Passport card…). The stored value is either a lucide icon NAME
// ("Ticket", "Building2" — the trips website maps it to the same icon) or, for
// a custom icon, an image URL.
import { useState, useId } from "react"
import * as Lucide from "lucide-react"
import { Upload, Trash2, Link2 } from "lucide-react"
import { uploadsApi, fixImageUrl } from "../lib/api"
import { C, s, Modal } from "./adminUi"

export const ICON_NAMES = [
  "Building2", "Users", "Compass", "Award", "Ticket", "Hotel", "Map", "MapPin", "BookOpen", "Search",
  "Briefcase", "Presentation", "Handshake", "Plane", "Landmark", "CalendarDays", "Stamp", "Globe", "Key", "Star",
  "Sparkles", "ShieldCheck", "Camera", "PenTool", "Route", "GraduationCap", "Mic", "FileText", "Bus", "TrainFront",
]

// Static member accesses (never Lucide[name]) so the bundler keeps only these
// icons. An icon the installed lucide-react doesn't export resolves to
// undefined and is shown as its name in a box instead of crashing.
const ICON_COMPONENTS = {
  Building2: Lucide.Building2,
  Users: Lucide.Users,
  Compass: Lucide.Compass,
  Award: Lucide.Award,
  Ticket: Lucide.Ticket,
  Hotel: Lucide.Hotel,
  Map: Lucide.Map,
  MapPin: Lucide.MapPin,
  BookOpen: Lucide.BookOpen,
  Search: Lucide.Search,
  Briefcase: Lucide.Briefcase,
  Presentation: Lucide.Presentation,
  Handshake: Lucide.Handshake,
  Plane: Lucide.Plane,
  Landmark: Lucide.Landmark,
  CalendarDays: Lucide.CalendarDays,
  Stamp: Lucide.Stamp,
  Globe: Lucide.Globe,
  Key: Lucide.Key,
  Star: Lucide.Star,
  Sparkles: Lucide.Sparkles,
  ShieldCheck: Lucide.ShieldCheck,
  Camera: Lucide.Camera,
  PenTool: Lucide.PenTool,
  Route: Lucide.Route,
  GraduationCap: Lucide.GraduationCap,
  Mic: Lucide.Mic,
  FileText: Lucide.FileText,
  Bus: Lucide.Bus,
  TrainFront: Lucide.TrainFront,
}

/** True when the stored value is an image URL rather than an icon name. */
export function isIconImageValue(value) {
  const v = String(value || "").trim()
  if (!v) return false
  return /^(https?:)?\/\//i.test(v) || v.startsWith("/") || v.startsWith("data:image") || /\.(png|jpe?g|gif|svg|webp|avif)(\?|#|$)/i.test(v)
}

function iconComponent(name) {
  const Comp = Object.prototype.hasOwnProperty.call(ICON_COMPONENTS, name) ? ICON_COMPONENTS[name] : null
  return Comp && (typeof Comp === "function" || typeof Comp === "object") ? Comp : null
}

/** Renders a stored icon value: lucide icon, custom image, or the raw name in a box. */
export function IconGlyph({ value, size = 22, color = C.dark }) {
  const v = String(value || "").trim()
  if (!v) return <span style={{ fontSize: "0.62rem", color: C.subtle }}>—</span>
  if (isIconImageValue(v)) {
    return <img src={fixImageUrl(v)} alt="" style={{ width: size + 6, height: size + 6, objectFit: "contain", display: "block" }} />
  }
  const Comp = iconComponent(v)
  if (Comp) return <Comp size={size} color={color} strokeWidth={1.75} aria-hidden="true" />
  return (
    <span title={v} style={{ display: "inline-block", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: `1px dashed ${C.border}`, borderRadius: 4, padding: "2px 4px", fontSize: "0.6rem", fontWeight: 600, color: C.muted, background: C.white }}>
      {v}
    </span>
  )
}

const TABS = [
  { id: "icons", label: "Icons" },
  { id: "image", label: "Custom image" },
]

/**
 * value: icon name or image URL ("" = none). onChange(nextValue) is called once
 * per choice (the caller saves it). `busy` disables the controls while saving.
 */
export default function IconPicker({ value, onChange, busy = false, allowClear = true }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState("icons")
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState("")
  const [urlDraft, setUrlDraft] = useState("")
  const fileId = `icon-upload-${useId()}`

  const v = String(value || "").trim()
  const isImage = isIconImageValue(v)
  const known = !isImage && !!iconComponent(v)

  const openPicker = () => {
    setTab(isImage ? "image" : "icons")
    setUrlDraft(isImage ? v : "")
    setUploadError("")
    setOpen(true)
  }

  const choose = (next) => {
    setOpen(false)
    if (next !== v) onChange(next)
  }

  const handleFile = (file) => {
    if (!file) return
    setUploading(true)
    setUploadError("")
    uploadsApi.upload(file)
      .then(res => {
        if (!res?.url) throw new Error("Upload failed")
        choose(res.url)
      })
      .catch(err => setUploadError(err.message || "Upload failed"))
      .finally(() => setUploading(false))
  }

  let description = "No icon chosen"
  if (isImage) description = "Custom image"
  else if (known) description = "Icon"
  else if (v) description = "Not in the icon list (the website may not show it) — choose one from the list"

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", background: C.white }}>
        <div style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 8, background: C.bg, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <IconGlyph value={v} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: "0.8rem", fontWeight: 600, color: v ? C.dark : C.subtle, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={v}>
            {isImage ? decodeURIComponent(v.split("/").pop() || v) : (v || "—")}
          </div>
          <div style={{ fontSize: "0.7rem", color: v && !isImage && !known ? C.yellowText : C.subtle, lineHeight: 1.35 }}>{description}</div>
        </div>
        <button type="button" onClick={openPicker} disabled={busy} style={{ ...s.btnGhost, height: 32 }}>
          {v ? "Change icon" : "Choose icon"}
        </button>
        {allowClear && v && (
          <button type="button" onClick={() => onChange("")} disabled={busy} style={{ ...s.btnIcon, color: C.red }} title="Remove icon" aria-label="Remove icon">
            <Trash2 size={15} />
          </button>
        )}
      </div>

      <Modal show={open} onClose={() => { if (!uploading) setOpen(false) }} title="Choose an icon" width={720}>
        <div role="tablist" style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 16 }}>
          {TABS.map(tb => (
            <button
              key={tb.id}
              type="button"
              role="tab"
              aria-selected={tab === tb.id}
              onClick={() => setTab(tb.id)}
              style={{ border: "none", background: "none", cursor: "pointer", padding: "8px 12px", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, color: tab === tb.id ? C.primary : C.muted, borderBottom: `2px solid ${tab === tb.id ? C.primary : "transparent"}`, marginBottom: -1 }}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {tab === "icons" ? (
          <>
            <div style={{ fontSize: "0.75rem", color: C.muted, marginBottom: 12 }}>Click an icon to use it. The website draws it in its own colours.</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))", gap: 8 }}>
              {ICON_NAMES.map(name => {
                const selected = name === v
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => choose(name)}
                    title={name}
                    aria-pressed={selected}
                    style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 78, padding: "10px 6px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", border: `1px solid ${selected ? C.primary : C.border}`, background: selected ? "#EEF6FF" : C.white, color: C.dark }}
                  >
                    <IconGlyph value={name} size={24} color={selected ? C.primary : C.dark} />
                    <span style={{ fontSize: "0.66rem", fontWeight: 600, color: selected ? C.primary : C.mid, wordBreak: "break-word", textAlign: "center" }}>{name}</span>
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <div>
            <div style={{ fontSize: "0.75rem", color: C.muted, marginBottom: 12, lineHeight: 1.45 }}>
              Upload your own icon (a small square SVG or PNG with a transparent background works best — it is shown at icon size).
            </div>
            {isImage && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, border: `1px solid ${C.border}`, borderRadius: 8, marginBottom: 12, background: C.bg }}>
                <IconGlyph value={v} size={34} />
                <span style={{ fontSize: "0.72rem", color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Current: {v}</span>
              </div>
            )}
            <input id={fileId} type="file" accept="image/*,.svg" style={{ display: "none" }} disabled={uploading} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; handleFile(f) }} />
            <button type="button" onClick={() => document.getElementById(fileId)?.click()} disabled={uploading} style={{ ...s.btnPrimary, marginBottom: 16 }}>
              <Upload size={14} /> {uploading ? "Uploading…" : "Upload image"}
            </button>
            {uploadError && <div style={{ fontSize: "0.75rem", color: C.redText, marginBottom: 12 }}>{uploadError}</div>}
            <label style={s.label} htmlFor={`${fileId}-url`}>…or paste an image URL</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input id={`${fileId}-url`} type="url" value={urlDraft} onChange={e => setUrlDraft(e.target.value)} placeholder="https://…/icon.svg" style={s.input} />
              <button type="button" onClick={() => { const u = urlDraft.trim(); if (isIconImageValue(u)) choose(u); else setUploadError("Enter a full image URL (https://…)") }} disabled={!urlDraft.trim()} style={{ ...s.btnGhost, height: 40 }}>
                <Link2 size={14} /> Use URL
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
