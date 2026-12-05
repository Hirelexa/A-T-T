import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronDown, ChevronRight, Search, Globe, EyeOff } from "lucide-react"
import { seoApi, uploadsApi } from "../lib/api"
import { getTripsSiteOrigin, normalizeSitePath } from "../lib/siteUrls"
import ImageDropzone from "./ImageDropzone"

// SEO of one Trips website URL (client feedback 05/12, contract C5).
// Stored in the trips CMS page "seo", section "path:<path>", per language:
//   title → meta title (shown as-is), subtitle → meta description,
//   image_url → social share image, body → keywords (comma separated);
//   media_json {"noindex": bool} → same in every language.
// Empty fields keep the page's built-in value on the website.
//
// Props: path (site path, e.g. "/trips"), label (page name),
//        collapsible (card that opens on click — loads only once opened),
//        defaultOpen, embedded (no card chrome, e.g. inside a modal).

const C = {
  primary: "#2563EB", coral: "#FF6B5A",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#16A34A", red: "#DC2626", amber: "#B45309",
}
const LANGS = [
  { code: "ENG", label: "English" },
  { code: "ESP", label: "Spanish" },
  { code: "FRA", label: "French" },
]
const TEXT_FIELDS = ["title", "subtitle", "body", "image_url"]
const EMPTY = { title: "", subtitle: "", body: "", image_url: "" }
const TITLE_MAX = 60
const DESC_MAX = 160

const st = {
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "20px 24px", marginBottom: 20 },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical", minHeight: 72 },
  btnPrimary: { height: 38, padding: "0 18px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost: { height: 34, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  help: { fontSize: "0.72rem", color: C.subtle, marginTop: 4, lineHeight: 1.45 },
}

export const seoSectionKey = (path) => `path:${normalizeSitePath(path)}`

function parseJson(raw) {
  try {
    const v = raw ? JSON.parse(raw) : {}
    return v && typeof v === "object" && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

async function readSeoSection(path, lang) {
  try {
    const page = await seoApi.getAll(lang)
    return (page?.sections || []).find(s => s.section_key === seoSectionKey(path)) || null
  } catch (err) {
    if (err?.status === 404) return null // no SEO saved yet on any URL
    throw err
  }
}

function saveErrorMessage(err) {
  if (err?.status === 404 || err?.status === 405) {
    return "The server could not save this SEO entry (it needs the 05/12 backend update for per-URL SEO)."
  }
  return err?.message || "Save failed"
}

/**
 * Copies the SEO entry of `fromPath` to `toPath` (every language + noindex),
 * used after a page/trip URL changes. English first (it machine-translates
 * the other languages), then Spanish and French overwrite with their own text.
 * Returns true when something was copied. Never throws.
 */
export async function copySeoEntry(fromPath, toPath) {
  const from = normalizeSitePath(fromPath)
  const to = normalizeSitePath(toPath)
  if (from === to) return false
  try {
    let copied = false
    for (const { code } of LANGS) {
      const sec = await readSeoSection(from, code)
      if (!sec) return copied
      const data = {}
      for (const f of TEXT_FIELDS) if (sec[f]) data[f] = sec[f]
      if (code === "ENG" && sec.media_json) data.media_json = sec.media_json
      if (Object.keys(data).length === 0) continue
      await seoApi.savePath(to, data, code)
      copied = true
    }
    return copied
  } catch {
    return false
  }
}

function Counter({ value, max }) {
  const n = String(value || "").length
  const color = n === 0 ? C.subtle : n > max ? C.red : n > max - 10 ? C.amber : C.green
  return <span style={{ fontSize: "0.7rem", fontWeight: 600, color }}>{n}/{max}</span>
}

function GooglePreview({ title, description, path, label }) {
  const origin = getTripsSiteOrigin()
  const host = origin.replace(/^https?:\/\//, "")
  const crumbs = normalizeSitePath(path).split("/").filter(Boolean)
  const cut = (v, max) => (v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v)
  const shownTitle = title.trim() ? cut(title.trim(), TITLE_MAX + 5) : `${label || "Page"} (built-in title)`
  const shownDesc = description.trim() ? cut(description.trim(), DESC_MAX + 5) : "Built-in description of the page — or a text Google picks from the page when there is none."
  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 16px", background: C.white, fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.68rem", color: C.subtle, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700, marginBottom: 10, fontFamily: "inherit" }}>
        <Search size={12} /> Google result preview
      </div>
      <div style={{ fontSize: "0.78rem", color: "#202124", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {host}{crumbs.length ? ` › ${crumbs.join(" › ")}` : ""}
      </div>
      <div style={{ fontSize: "1.1rem", color: title.trim() ? "#1a0dab" : "#8a8fb3", lineHeight: 1.3, marginBottom: 3, fontStyle: title.trim() ? "normal" : "italic" }}>
        {shownTitle}
      </div>
      <div style={{ fontSize: "0.82rem", color: description.trim() ? "#4d5156" : C.subtle, lineHeight: 1.5, fontStyle: description.trim() ? "normal" : "italic" }}>
        {shownDesc}
      </div>
    </div>
  )
}

export default function SeoEditor({ path, label, collapsible = false, defaultOpen = false, embedded = false }) {
  const sitePath = normalizeSitePath(path)
  const [open, setOpen] = useState(!collapsible || defaultOpen)
  const [lang, setLang] = useState("ENG")
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(EMPTY)
  const [form, setForm] = useState(EMPTY)
  const [mediaJson, setMediaJson] = useState("")
  const [exists, setExists] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [savingNoindex, setSavingNoindex] = useState(false)
  const [status, setStatus] = useState(null) // { ok, msg }

  const noindex = !!parseJson(mediaJson).noindex
  const dirtyFields = useMemo(() => TEXT_FIELDS.filter(f => f !== "image_url" && (form[f] || "") !== (loaded[f] || "")), [form, loaded])
  const dirty = dirtyFields.length > 0

  const load = useCallback(() => {
    setLoading(true)
    setStatus(null)
    readSeoSection(sitePath, lang)
      .then(sec => {
        const values = sec ? Object.fromEntries(TEXT_FIELDS.map(f => [f, sec[f] || ""])) : EMPTY
        setLoaded(values)
        setForm(values)
        setMediaJson(sec?.media_json || "")
        setExists(!!sec)
      })
      .catch(err => setStatus({ ok: false, msg: `Could not load the SEO settings: ${err?.message || "error"}` }))
      .finally(() => setLoading(false))
  }, [sitePath, lang])

  useEffect(() => { if (open) load() }, [open, load])

  const switchLang = (code) => {
    if (code === lang) return
    if (dirty && !window.confirm("You have unsaved SEO changes in this language. Switch language and lose them?")) return
    setLang(code)
  }

  const setField = (name, value) => setForm(p => ({ ...p, [name]: value }))

  const handleSave = () => {
    if (!dirty) { setStatus({ ok: true, msg: "Nothing to save — no changes." }); return }
    // Only the fields that changed: saving English machine-translates every
    // field it receives into Spanish and French, so unchanged fields must not
    // overwrite their adjusted translations.
    const payload = Object.fromEntries(dirtyFields.map(f => [f, (form[f] || "").trim()]))
    setSaving(true)
    setStatus(null)
    seoApi.savePath(sitePath, payload, lang)
      .then(() => {
        setStatus({ ok: true, msg: lang === "ENG" ? "Saved — Spanish and French were machine-translated for the changed fields (check their tabs)." : `Saved (${LANGS.find(l => l.code === lang)?.label}).` })
        load()
      })
      .catch(err => setStatus({ ok: false, msg: saveErrorMessage(err) }))
      .finally(() => setSaving(false))
  }

  const handleImage = (file) => {
    if (file instanceof File) {
      setUploading(true)
      setStatus(null)
      uploadsApi.upload(file)
        .then(res => {
          if (!res?.url) throw new Error("Upload failed")
          return seoApi.savePath(sitePath, { image_url: res.url }, lang).then(() => res.url)
        })
        .then(url => {
          setForm(p => ({ ...p, image_url: url }))
          setLoaded(p => ({ ...p, image_url: url }))
          setExists(true)
          setStatus({ ok: true, msg: lang === "ENG" ? "Social image uploaded and saved (all languages)." : "Social image uploaded and saved for this language." })
        })
        .catch(err => setStatus({ ok: false, msg: saveErrorMessage(err) }))
        .finally(() => setUploading(false))
    } else {
      setUploading(true)
      seoApi.savePath(sitePath, { image_url: "" }, lang)
        .then(() => {
          setForm(p => ({ ...p, image_url: "" }))
          setLoaded(p => ({ ...p, image_url: "" }))
          setStatus({ ok: true, msg: "Social image removed — the page's built-in image is used." })
        })
        .catch(err => setStatus({ ok: false, msg: saveErrorMessage(err) }))
        .finally(() => setUploading(false))
    }
  }

  const handleNoindex = (checked) => {
    const previous = mediaJson
    const next = JSON.stringify({ ...parseJson(mediaJson), noindex: checked })
    // Optimistic: the switch moves at once and goes back if saving fails.
    setMediaJson(next)
    setSavingNoindex(true)
    setStatus(null)
    seoApi.savePath(sitePath, { media_json: next }, lang)
      .then(() => {
        setExists(true)
        setStatus({ ok: true, msg: checked ? "Saved — search engines are asked not to index this URL (all languages)." : "Saved — this URL can be indexed again (all languages)." })
      })
      .catch(err => { setMediaJson(previous); setStatus({ ok: false, msg: saveErrorMessage(err) }) })
      .finally(() => setSavingNoindex(false))
  }

  const header = (
    <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%" }}>
      {collapsible && (open ? <ChevronDown size={18} color={C.muted} style={{ flexShrink: 0 }} /> : <ChevronRight size={18} color={C.muted} style={{ flexShrink: 0 }} />)}
      <Search size={16} color={C.primary} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: "0.9rem", color: C.dark }}>
        SEO — search engines & social sharing
        <span style={{ fontWeight: 500, fontFamily: "monospace", fontSize: "0.76rem", color: C.muted, marginLeft: 8 }}>{sitePath}</span>
      </span>
      {open && noindex && <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.7rem", fontWeight: 700, color: C.amber, background: "#FEF3C7", padding: "2px 8px", borderRadius: 12 }}><EyeOff size={12} /> Hidden from search</span>}
      {open && dirty && <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.amber }}>● Unsaved</span>}
    </div>
  )

  const body = (
    <div style={{ marginTop: embedded ? 0 : 16 }}>
      <div style={{ fontSize: "0.75rem", color: C.muted, lineHeight: 1.5, marginBottom: 14 }}>
        How <strong>{label || sitePath}</strong> appears in Google and when the link is shared (WhatsApp, Facebook, LinkedIn…). <strong>Leave a field empty to keep the page's built-in value</strong> — only what you type here replaces it.
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {LANGS.map(l => (
          <button
            key={l.code}
            type="button"
            onClick={() => switchLang(l.code)}
            style={{ padding: "5px 12px", fontSize: "0.75rem", fontWeight: 700, borderRadius: 6, border: "none", cursor: "pointer", background: lang === l.code ? C.coral : "#e5e5ea", color: lang === l.code ? "#fff" : "#48484a" }}
          >
            {l.label}
          </button>
        ))}
        <span style={{ fontSize: "0.72rem", color: C.subtle, marginLeft: 6 }}>
          {lang === "ENG" ? "English is the source: saving machine-translates the changed fields into Spanish and French." : "Changes here apply to this language only."}
        </span>
      </div>

      {loading ? (
        <div style={{ padding: 24, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>Loading SEO settings…</div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <label style={st.label} htmlFor={`seo-title-${sitePath}`}>Meta title ({lang})</label>
              <Counter value={form.title} max={TITLE_MAX} />
            </div>
            <input id={`seo-title-${sitePath}`} type="text" style={st.input} value={form.title} placeholder="Empty = built-in title" onChange={e => setField("title", e.target.value)} />
            <div style={st.help}>Shown exactly as typed (nothing is added after it). Aim for 50–60 characters.</div>
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <label style={st.label} htmlFor={`seo-desc-${sitePath}`}>Meta description ({lang})</label>
              <Counter value={form.subtitle} max={DESC_MAX} />
            </div>
            <textarea id={`seo-desc-${sitePath}`} style={st.textarea} value={form.subtitle} placeholder="Empty = built-in description" onChange={e => setField("subtitle", e.target.value)} />
            <div style={st.help}>The text under the title in Google results. Aim for 120–160 characters.</div>
          </div>
          <div>
            <label style={st.label} htmlFor={`seo-kw-${sitePath}`}>Keywords ({lang}, optional)</label>
            <input id={`seo-kw-${sitePath}`} type="text" style={st.input} value={form.body} placeholder="e.g. architecture trip, Japan, guided tour" onChange={e => setField("body", e.target.value)} />
            <div style={st.help}>Comma separated. Google ignores them for ranking; some other tools still read them.</div>
          </div>

          <GooglePreview title={form.title} description={form.subtitle} path={sitePath} label={label} />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
            {dirty && <span style={{ fontSize: "0.74rem", fontWeight: 600, color: C.amber }}>Unsaved changes in {LANGS.find(l => l.code === lang)?.label}</span>}
            <button type="button" onClick={() => setForm(p => ({ ...p, title: "", subtitle: "", body: "" }))} disabled={saving || (!form.title && !form.subtitle && !form.body)} style={{ ...st.btnGhost, opacity: (!form.title && !form.subtitle && !form.body) ? 0.5 : 1 }} title="Empties the texts of this language (then press Save)">
              Use built-in texts
            </button>
            <button type="button" onClick={handleSave} disabled={saving} style={{ ...st.btnPrimary, background: dirty ? C.primary : "#93C5FD" }}>
              {saving ? "Saving…" : `Save ${LANGS.find(l => l.code === lang)?.label} SEO`}
            </button>
          </div>

          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
            <label style={st.label}>Social share image ({lang})</label>
            <div style={{ maxWidth: 420 }}>
              <ImageDropzone
                value={form.image_url}
                module="trips"
                compact
                prompt="Drag & drop the share image here"
                uploading={uploading}
                label="Social share image"
                onChange={handleImage}
              />
            </div>
            <div style={st.help}>Saved as soon as it is uploaded. Best size 1200 × 630 px. Uploading in English applies to every language; upload in a language tab to use a different picture there. Empty = the page's built-in image.</div>
          </div>

          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: C.dark, cursor: savingNoindex ? "wait" : "pointer", fontWeight: 600 }}>
              <input type="checkbox" checked={noindex} disabled={savingNoindex} onChange={e => handleNoindex(e.target.checked)} />
              Hide from search engines (noindex)
            </label>
            <div style={st.help}>Same in every language, saved immediately. The page stays online for visitors with the link; Google is asked not to list it.</div>
          </div>

          {!exists && !status && <div style={{ ...st.help, marginTop: -4 }}><Globe size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />No SEO saved for this URL yet — the website uses its built-in values.</div>}
        </div>
      )}

      {status && (
        <div role="status" style={{ marginTop: 12, fontSize: "0.76rem", fontWeight: 600, color: status.ok ? C.green : C.red, lineHeight: 1.45 }}>
          {status.msg}
        </div>
      )}
    </div>
  )

  if (embedded) return body

  return (
    <div style={{ ...st.card, padding: collapsible && !open ? "14px 24px" : st.card.padding }} data-testid="seo-editor">
      {collapsible ? (
        <button
          type="button"
          onClick={() => {
            if (open && dirty && !window.confirm("Close the SEO card and lose the unsaved changes?")) return
            setOpen(o => !o)
          }}
          aria-expanded={open}
          style={{ display: "block", width: "100%", background: "none", border: "none", padding: 0, margin: 0, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}
        >
          {header}
        </button>
      ) : header}
      {open && body}
    </div>
  )
}
