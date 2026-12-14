// SEO of one public URL — SEO Management Phase 1.
// Stored in the backend table seo_pages, one row per site + path + language
// (GET/PUT /admin/seo/pages). Each language has its own meta title and
// description, canonical, robots index / follow, sitemap inclusion, Open Graph
// title / description / image, social card type and editorial keywords
// (never published). Empty fields keep the page's built-in value.
//
// Props: path (site path, e.g. "/trips"), site ("trips" | "tours"),
//        label (page name), collapsible (card that opens on click — loads only
//        once opened), defaultOpen, embedded (no card chrome, e.g. in a modal).
//        paths (SEO Phase 2, landing pages): { en: "/destinations/spain/x",
//        es: "/destinations/espana/x" } — each language at its own path; only
//        the languages listed are shown.
import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronDown, ChevronRight, Search, Globe, EyeOff, Languages } from "lucide-react"
import { seoApi, uploadsApi } from "../lib/api"
import { getTripsSiteOrigin, normalizeSitePath } from "../lib/siteUrls"
import ImageDropzone from "./ImageDropzone"

const C = {
  primary: "#2563EB", coral: "#FF6B5A",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#16A34A", red: "#DC2626", amber: "#B45309",
}
const ALL_LANGS = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "pt", label: "Portuguese" },
  { code: "ca", label: "Catalan" },
]
// Languages each website publishes (Trips: one deployment per language).
const SITE_LANGS = { trips: ["en", "es", "fr"], tours: ["en", "es", "fr", "pt", "ca"] }
export const TITLE_RANGE = [30, 60]
export const DESC_RANGE = [70, 160]
const TEXT = ["title", "description", "canonical_url", "og_title", "og_description", "og_image", "twitter_card", "keyword_primary"]
const LISTS = ["keywords_secondary", "keywords_longtail"]
const BOOLS = ["robots_index", "robots_follow", "sitemap_include"]
const ROBOTS = ["robots_index", "robots_follow", "sitemap_include"]
const EMPTY = {
  title: "", description: "", canonical_url: "", og_title: "", og_description: "", og_image: "",
  twitter_card: "", keyword_primary: "", keywords_secondary: "", keywords_longtail: "",
  robots_index: true, robots_follow: true, sitemap_include: true,
}

const st = {
  card: { background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "20px 24px", marginBottom: 20 },
  label: { fontSize: "0.75rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.82rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical", minHeight: 72 },
  btnPrimary: { height: 38, padding: "0 18px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost: { height: 34, padding: "0 14px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  help: { fontSize: "0.72rem", color: C.subtle, marginTop: 4, lineHeight: 1.45 },
  section: { borderTop: `1px solid ${C.border}`, paddingTop: 14 },
}

const siteOrigin = (site) =>
  site === "tours"
    ? String(import.meta.env.VITE_TOURS_SITE_URL || "https://architectural-canvas-three.vercel.app").replace(/\/+$/, "")
    : getTripsSiteOrigin()

/** Row from the API → form values (lists as comma text, robots defaults on). */
function toForm(row) {
  if (!row) return { ...EMPTY }
  const out = { ...EMPTY }
  for (const f of TEXT) out[f] = row[f] || ""
  for (const f of LISTS) out[f] = (row[f] || []).join(", ")
  for (const f of BOOLS) out[f] = row[f] === null || row[f] === undefined ? true : !!row[f]
  return out
}

/** Form → API payload: empty text = null (built-in value), true booleans = null (default). */
export function toPayload(form) {
  const out = {}
  for (const f of TEXT) out[f] = (form[f] || "").trim() || null
  for (const f of LISTS) {
    const list = String(form[f] || "").split(",").map(v => v.trim()).filter(Boolean)
    out[f] = list.length ? list : null
  }
  for (const f of BOOLS) out[f] = form[f] ? null : false
  if (out.robots_index === false) out.sitemap_include = null
  return out
}

/** Length advice for the meta title / description (never blocking). */
export function lengthAdvice(value, [min, max]) {
  const n = String(value || "").trim().length
  if (!n) return { n, tone: "empty" }
  if (n > max) return { n, tone: "long" }
  if (n < min) return { n, tone: "short" }
  return { n, tone: "ok" }
}

function Counter({ value, range }) {
  const { n, tone } = lengthAdvice(value, range)
  const color = { empty: C.subtle, ok: C.green, short: C.amber, long: C.red }[tone]
  return <span style={{ fontSize: "0.7rem", fontWeight: 600, color }}>{n} / {range[0]}–{range[1]}</span>
}

function errorMessage(err) {
  if (err?.status === 404 || err?.status === 405) return "The server does not have the SEO Management update yet."
  return err?.message || "Save failed"
}

/**
 * Copies every language of `fromPath` to `toPath` (Trips site), used after a
 * page / trip URL changes. Returns true when something was copied. Never throws.
 */
export async function copySeoEntry(fromPath, toPath, site = "trips") {
  const from = normalizeSitePath(fromPath)
  const to = normalizeSitePath(toPath)
  if (from === to) return false
  try {
    const res = await seoApi.getPage(site, from)
    let copied = false
    for (const [locale, row] of Object.entries(res?.locales || {})) {
      if (!row) continue
      const data = {}
      for (const f of [...TEXT, ...LISTS, ...BOOLS, "breadcrumb_label", "schema_types", "page_type"]) {
        if (row[f] !== null && row[f] !== undefined) data[f] = row[f]
      }
      if (!Object.keys(data).length) continue
      await seoApi.save({ site, path: to, locale, ...data })
      copied = true
    }
    return copied
  } catch {
    return false
  }
}

function GooglePreview({ title, description, path, label, site }) {
  const host = siteOrigin(site).replace(/^https?:\/\//, "")
  const crumbs = normalizeSitePath(path).split("/").filter(Boolean)
  const cut = (v, max) => (v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v)
  const shownTitle = title.trim() ? cut(title.trim(), TITLE_RANGE[1] + 5) : `${label || "Page"} (built-in title)`
  const shownDesc = description.trim() ? cut(description.trim(), DESC_RANGE[1] + 5) : "Built-in description of the page — or a text Google picks from the page when there is none."
  return (
    <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 16px", background: C.white, fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.68rem", color: C.subtle, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700, marginBottom: 10, fontFamily: "inherit" }}>
        <Search size={12} /> Google result preview
      </div>
      <div style={{ fontSize: "0.78rem", color: "#202124", marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {host}{crumbs.length ? ` › ${crumbs.join(" › ")}` : ""}
      </div>
      <div style={{ fontSize: "1.1rem", color: title.trim() ? "#1a0dab" : "#8a8fb3", lineHeight: 1.3, marginBottom: 3, fontStyle: title.trim() ? "normal" : "italic" }}>{shownTitle}</div>
      <div style={{ fontSize: "0.82rem", color: description.trim() ? "#4d5156" : C.subtle, lineHeight: 1.5, fontStyle: description.trim() ? "normal" : "italic" }}>{shownDesc}</div>
    </div>
  )
}

function Toggle({ checked, onChange, disabled, children, help }) {
  return (
    <div>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: disabled ? C.subtle : C.dark, cursor: disabled ? "not-allowed" : "pointer", fontWeight: 600 }}>
        <input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
        {children}
      </label>
      {help && <div style={{ ...st.help, marginLeft: 24 }}>{help}</div>}
    </div>
  )
}

export default function SeoEditor({ path, paths = null, site = "trips", label, collapsible = false, defaultOpen = false, embedded = false }) {
  const langs = ALL_LANGS.filter(l => (SITE_LANGS[site] || SITE_LANGS.trips).includes(l.code) && (!paths || paths[l.code]))
  const [open, setOpen] = useState(!collapsible || defaultOpen)
  const [lang, setLang] = useState("en")
  const pathFor = useCallback((code) => normalizeSitePath((paths && paths[code]) || path), [paths, path])
  const sitePath = pathFor(lang)
  const pathsKey = paths ? JSON.stringify(paths) : ""
  const [rows, setRows] = useState({})
  const [form, setForm] = useState({ ...EMPTY })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [robotsAll, setRobotsAll] = useState(true)
  const [status, setStatus] = useState(null) // { ok, msg, warnings? }

  const loaded = useMemo(() => toForm(rows[lang]), [rows, lang])
  const dirty = useMemo(() => Object.keys(EMPTY).some(k => String(form[k]) !== String(loaded[k])), [form, loaded])
  const exists = !!rows[lang]
  const noindex = !form.robots_index
  const langLabel = langs.find(l => l.code === lang)?.label || lang

  const load = useCallback(() => {
    setLoading(true)
    // One request per distinct path; each language keeps the row of its own path.
    const wanted = paths ? langs.map(l => l.code) : null
    const distinct = paths ? [...new Set(wanted.map(pathFor))] : [normalizeSitePath(path)]
    Promise.all(distinct.map(p => seoApi.getPage(site, p).then(res => [p, res?.locales || {}])))
      .then(results => {
        if (!paths) { setRows(results[0][1]); return }
        const byPath = Object.fromEntries(results)
        setRows(Object.fromEntries(wanted.map(code => [code, byPath[pathFor(code)]?.[code] || null]).filter(([, r]) => r)))
      })
      .catch(err => setStatus({ ok: false, msg: `Could not load the SEO settings: ${errorMessage(err)}` }))
      .finally(() => setLoading(false))
  }, [site, path, pathsKey]) // pathsKey: the paths object by value

  useEffect(() => { if (open) load() }, [open, load])
  useEffect(() => { setForm(loaded) }, [loaded])

  const switchLang = (code) => {
    if (code === lang) return
    if (dirty && !window.confirm("You have unsaved SEO changes in this language. Switch language and lose them?")) return
    setStatus(null)
    setLang(code)
  }
  const setField = (name, value) => setForm(p => ({ ...p, [name]: value }))

  const handleSave = async () => {
    if (!dirty && rows[lang]?.status !== "draft") { setStatus({ ok: true, msg: "Nothing to save — no changes." }); return }
    setSaving(true)
    setStatus(null)
    try {
      const payload = toPayload(form)
      // Saving = reviewed: a machine-translated draft (Phase 4) becomes public.
      const res = await seoApi.save({ site, path: sitePath, locale: lang, ...payload, status: "published" })
      // Index / follow / sitemap usually apply to every language.
      const robotsChanged = ROBOTS.some(f => form[f] !== loaded[f])
      if (robotsAll && robotsChanged) {
        const robots = Object.fromEntries(ROBOTS.map(f => [f, payload[f]]))
        for (const l of langs) if (l.code !== lang) await seoApi.save({ site, path: pathFor(l.code), locale: l.code, ...robots })
      }
      setStatus({
        ok: true,
        msg: `Saved (${langLabel})${robotsAll && robotsChanged ? " — search-engine settings applied to every language" : ""}. The website shows it within a few minutes.`,
        warnings: res?.warnings || [],
      })
      load()
    } catch (err) {
      setStatus({ ok: false, msg: errorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!window.confirm(`Remove the ${langLabel} SEO of this URL? The website goes back to its built-in values in ${langLabel}.`)) return
    setSaving(true)
    try {
      await seoApi.remove(site, sitePath, lang)
      setStatus({ ok: true, msg: `${langLabel} SEO removed — built-in values are used.` })
      load()
    } catch (err) {
      setStatus({ ok: false, msg: errorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const handleTranslate = async () => {
    const en = toForm(rows.en)
    const fields = { title: en.title, description: en.description, og_title: en.og_title, og_description: en.og_description }
    if (!Object.values(fields).some(v => v.trim())) { setStatus({ ok: false, msg: "No English SEO texts to translate yet — save the English version first." }); return }
    setTranslating(true)
    try {
      const res = await seoApi.translate(lang, fields)
      setForm(p => ({ ...p, ...Object.fromEntries(Object.entries(res?.fields || {}).filter(([, v]) => v)) }))
      setStatus({ ok: true, msg: `Machine translation filled in — review the ${langLabel} texts, then press Save. Nothing is published until you save.` })
    } catch (err) {
      setStatus({ ok: false, msg: errorMessage(err) })
    } finally {
      setTranslating(false)
    }
  }

  const handleImage = (file) => {
    if (!(file instanceof File)) { setField("og_image", ""); return }
    setUploading(true)
    setStatus(null)
    uploadsApi.upload(file)
      .then(res => {
        if (!res?.url) throw new Error("Upload failed")
        setField("og_image", res.url)
        setStatus({ ok: true, msg: "Image uploaded — press Save to use it." })
      })
      .catch(err => setStatus({ ok: false, msg: err?.message || "Upload failed" }))
      .finally(() => setUploading(false))
  }

  const header = (
    <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%" }}>
      {collapsible && (open ? <ChevronDown size={18} color={C.muted} style={{ flexShrink: 0 }} /> : <ChevronRight size={18} color={C.muted} style={{ flexShrink: 0 }} />)}
      <Search size={16} color={C.primary} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: "0.9rem", color: C.dark }}>
        SEO — search engines & social sharing
        <span style={{ fontWeight: 500, fontFamily: "monospace", fontSize: "0.76rem", color: C.muted, marginLeft: 8 }}>{site === "tours" ? "Tours" : "Trips"} {sitePath}</span>
      </span>
      {open && noindex && <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.7rem", fontWeight: 700, color: C.amber, background: "#FEF3C7", padding: "2px 8px", borderRadius: 12 }}><EyeOff size={12} /> noindex</span>}
      {open && dirty && <span style={{ fontSize: "0.7rem", fontWeight: 700, color: C.amber }}>● Unsaved</span>}
    </div>
  )

  const field = (name, labelText, { placeholder, help, area, range } = {}) => (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <label style={st.label} htmlFor={`seo-${name}-${sitePath}`}>{labelText}</label>
        {range && <Counter value={form[name]} range={range} />}
      </div>
      {area
        ? <textarea id={`seo-${name}-${sitePath}`} style={st.textarea} value={form[name]} placeholder={placeholder} onChange={e => setField(name, e.target.value)} />
        : <input id={`seo-${name}-${sitePath}`} type="text" style={st.input} value={form[name]} placeholder={placeholder} onChange={e => setField(name, e.target.value)} />}
      {help && <div style={st.help}>{help}</div>}
    </div>
  )

  const body = (
    <div style={{ marginTop: embedded ? 0 : 16 }}>
      <div style={{ fontSize: "0.75rem", color: C.muted, lineHeight: 1.5, marginBottom: 14 }}>
        How <strong>{label || sitePath}</strong> appears in Google and when the link is shared. <strong>Leave a field empty to keep the page's built-in value.</strong> Each language is saved on its own.
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {langs.map(l => (
          <button key={l.code} type="button" onClick={() => switchLang(l.code)} data-testid={`seo-lang-${l.code}`}
            style={{ padding: "5px 12px", fontSize: "0.75rem", fontWeight: 700, borderRadius: 6, border: "none", cursor: "pointer", background: lang === l.code ? C.coral : "#e5e5ea", color: lang === l.code ? "#fff" : "#48484a" }}>
            {l.label}{rows[l.code] ? " ✓" : ""}
          </button>
        ))}
        {lang !== "en" && (
          <button type="button" onClick={handleTranslate} disabled={translating} style={{ ...st.btnGhost, height: 28, display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Languages size={13} /> {translating ? "Translating…" : "Translate from English"}
          </button>
        )}
      </div>

      {!loading && rows[lang]?.status === "draft" && (
        <div style={{ padding: "8px 12px", borderRadius: 6, background: "#FEF3C7", color: C.amber, fontSize: "0.76rem", marginBottom: 12 }} data-testid="seo-draft-notice">
          Machine-translated draft — not on the website yet. Review the {langLabel} texts and press Save.
        </div>
      )}
      {loading ? (
        <div style={{ padding: 24, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>Loading SEO settings…</div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {field("title", `Meta title (${langLabel})`, { placeholder: "Empty = built-in title", range: TITLE_RANGE, help: "Shown exactly as typed. Recommended 30–60 characters." })}
          {field("description", `Meta description (${langLabel})`, { placeholder: "Empty = built-in description", area: true, range: DESC_RANGE, help: "The text under the title in Google. Recommended 70–160 characters." })}
          <GooglePreview title={form.title} description={form.description} path={sitePath} label={label} site={site} />
          {field("canonical_url", "Canonical URL (optional)", { placeholder: `Empty = this page (${siteOrigin(site)}${sitePath === "/" ? "/" : sitePath})`, help: "Only when another address is the main version of this content. Must be a full https:// address." })}

          <div style={{ ...st.section, display: "grid", gap: 10 }}>
            <Toggle checked={form.robots_index} onChange={v => setField("robots_index", v)} help="Off = noindex: the page stays online but search engines are asked not to list it.">Show in search engines (index)</Toggle>
            <Toggle checked={form.robots_follow} onChange={v => setField("robots_follow", v)} help="Off = nofollow: search engines don't follow the links on this page.">Follow the links of this page (follow)</Toggle>
            <Toggle checked={form.robots_index && form.sitemap_include} disabled={!form.robots_index} onChange={v => setField("sitemap_include", v)} help={form.robots_index ? "Off = left out of sitemap.xml." : "A noindex page is never in the sitemap."}>Include in the sitemap</Toggle>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.74rem", color: C.muted }}>
              <input type="checkbox" checked={robotsAll} onChange={e => setRobotsAll(e.target.checked)} />
              Apply these three settings to every language
            </label>
          </div>

          <div style={{ ...st.section, display: "grid", gap: 16 }}>
            {field("og_title", `Social title (${langLabel})`, { placeholder: "Empty = meta title", help: "Title when the link is shared (Facebook, LinkedIn, WhatsApp…)." })}
            {field("og_description", `Social description (${langLabel})`, { placeholder: "Empty = meta description", area: true })}
            <div>
              <label style={st.label}>Social image ({langLabel})</label>
              <div style={{ maxWidth: 420 }}>
                <ImageDropzone value={form.og_image} module={site} compact prompt="Drag & drop the share image here" uploading={uploading} label="Social share image" onChange={handleImage} />
              </div>
              <div style={st.help}>Recommended 1200 × 630 px. Empty = the page's built-in image.</div>
            </div>
            <div>
              <label style={st.label} htmlFor={`seo-card-${sitePath}`}>Social card type</label>
              <select id={`seo-card-${sitePath}`} style={{ ...st.input, cursor: "pointer" }} value={form.twitter_card} onChange={e => setField("twitter_card", e.target.value)}>
                <option value="">Large image (default)</option>
                <option value="summary_large_image">Large image</option>
                <option value="summary">Summary (small image)</option>
              </select>
            </div>
          </div>

          <div style={{ ...st.section, display: "grid", gap: 16 }}>
            <div style={{ fontSize: "0.74rem", color: C.muted }}>Keywords — editorial planning only. <strong>Never published</strong> (no meta keywords tag).</div>
            {field("keyword_primary", "Primary keyword", { placeholder: "e.g. architecture tours barcelona" })}
            {field("keywords_secondary", "Secondary keywords", { placeholder: "Comma separated" })}
            {field("keywords_longtail", "Long-tail keywords", { placeholder: "Comma separated" })}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
            {exists && <button type="button" onClick={handleReset} disabled={saving} style={st.btnGhost}>Remove {langLabel} SEO</button>}
            <button type="button" onClick={handleSave} disabled={saving} style={{ ...st.btnPrimary, background: dirty ? C.primary : "#93C5FD" }}>
              {saving ? "Saving…" : `Save ${langLabel} SEO`}
            </button>
          </div>
          {!exists && !status && <div style={{ ...st.help, marginTop: -4 }}><Globe size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />No {langLabel} SEO saved for this URL — the website uses its built-in values.</div>}
        </div>
      )}

      {status && (
        <div role="status" style={{ marginTop: 12, fontSize: "0.76rem", fontWeight: 600, color: status.ok ? C.green : C.red, lineHeight: 1.45 }}>
          {status.msg}
          {(status.warnings || []).map((w, i) => <div key={i} style={{ color: C.amber, fontWeight: 600 }}>⚠ {w}</div>)}
        </div>
      )}
    </div>
  )

  if (embedded) return body

  return (
    <div style={{ ...st.card, padding: collapsible && !open ? "14px 24px" : st.card.padding }} data-testid="seo-editor">
      {collapsible ? (
        <button type="button" aria-expanded={open}
          onClick={() => { if (open && dirty && !window.confirm("Close the SEO card and lose the unsaved changes?")) return; setOpen(o => !o) }}
          style={{ display: "block", width: "100%", background: "none", border: "none", padding: 0, margin: 0, cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
          {header}
        </button>
      ) : header}
      {open && body}
    </div>
  )
}
