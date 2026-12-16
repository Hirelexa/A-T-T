// City / country landing page editor — SEO Management Phase 2.
// Backend: app/seo_landing.py (GET/PATCH /admin/seo/landing/:id, /status,
// /translate). One page per site (Trips | Tours) and city (Admin →
// Destinations) or country; each language has its own slugs, H1,
// introduction, breadcrumb label and status. Metadata of each language is the
// SEO row of its own path (SeoEditor `paths`), the hero alt text is stored on
// the media library row (PUT /admin/seo/media).
import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowLeft, ExternalLink, Image as ImageIcon, Languages, Save, Trash2 } from "lucide-react"
import { seoApi } from "../lib/api"
import { getTripsSiteOrigin } from "../lib/siteUrls"
import { C, s, Badge, Notice, Toast, useToast } from "./adminUi"
import SeoEditor from "./SeoEditor"
import MediaPicker from "./MediaPicker"
import SeoBlocksEditor from "./SeoBlocksEditor"
import SeoMappingEditor from "./SeoMappingEditor"
import SeoHistoryTab from "./SeoHistoryTab"
import RichTextEditor from "../features/my-trips/components/RichTextEditor"

export const LANG_LABEL = { en: "English", es: "Spanish", fr: "French", pt: "Portuguese", ca: "Catalan" }
export const SITE_LANGS = { trips: ["en", "es", "fr"], tours: ["en", "es", "fr", "pt", "ca"] }
const SCHEMA_CHOICES = {
  city: [
    ["BreadcrumbList", "Breadcrumbs (BreadcrumbList)"],
    ["TouristDestination", "City as a tourist destination (TouristDestination)"],
    ["ItemList", "List of the trips / tours shown (ItemList)"],
    ["FAQPage", "Questions and answers of the FAQ blocks (FAQPage)"],
  ],
  country: [
    ["BreadcrumbList", "Breadcrumbs (BreadcrumbList)"],
    ["ItemList", "List of the city pages / trips shown (ItemList)"],
    ["FAQPage", "Questions and answers of the FAQ blocks (FAQPage)"],
  ],
}
const TABS = ["General", "Content", "Blocks", "SEO", "Media", "Mapping", "Schema", "Languages", "Publish", "History"]
const STATUS_COLOR = { draft: "gray", review: "yellow", published: "green", archived: "purple" }

const errorMessage = (err) => err?.message || "Something went wrong"

/** Public URL of `path` in `locale` on the page's website. */
export function landingUrl(site, locale, path) {
  if (site === "tours") {
    const origin = String(import.meta.env.VITE_TOURS_SITE_URL || "https://architectural-canvas-three.vercel.app").replace(/\/+$/, "")
    return `${origin}${locale === "en" ? "" : `/${locale}`}${path}`
  }
  const env = { es: import.meta.env.VITE_TRIPS_SITE_URL_ES, fr: import.meta.env.VITE_TRIPS_SITE_URL_FR }
  const fallback = { es: "https://att-spanish.vercel.app", fr: "https://att-french.vercel.app" }
  const origin = locale === "en" ? getTripsSiteOrigin() : (env[locale] || fallback[locale] || getTripsSiteOrigin())
  return `${String(origin).replace(/\/+$/, "")}${path}`
}

export function ScoreBadge({ score }) {
  if (!score) return null
  const color = score.total >= 80 ? "green" : score.total >= 50 ? "yellow" : "red"
  return <Badge color={color} title="Internal readiness score — not a Google ranking">{score.total}/100</Badge>
}

/** Editable copy of the language versions. */
function toDraft(page) {
  const out = {}
  for (const [loc, v] of Object.entries(page?.locales || {})) {
    out[loc] = {
      country_slug: v.country_slug || "", city_slug: v.city_slug || "", h1: v.h1 || "",
      intro: v.intro || "", breadcrumb_label: v.breadcrumb_label || "", status: v.status || "draft",
      machine_translated: !!v.machine_translated,
    }
  }
  return out
}

export default function SeoLandingEditor({ id, onBack, me = null }) {
  // Phase 5: what the signed-in user may do (the API enforces it as well).
  const can = (p) => !me || (me.permissions || []).includes(p)
  const [page, setPage] = useState(null)
  const [draft, setDraft] = useState({})
  const [tab, setTab] = useState("General")
  const [lang, setLang] = useState("en")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [notes, setNotes] = useState([])
  const [error, setError] = useState("")
  const [perf, setPerf] = useState({})
  const [live, setLive] = useState(null) // Phase 6: score of the unsaved texts
  const [toast, showToast, closeToast] = useToast()

  const apply = useCallback((res) => {
    setPage(res)
    setDraft(toDraft(res))
    if (res?.notes?.length) setNotes(res.notes)
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    seoApi.landingGet(id)
      .then(apply)
      .catch(err => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [id, apply])
  useEffect(() => { load() }, [load])

  const original = useMemo(() => toDraft(page), [page])
  const dirty = JSON.stringify(original) !== JSON.stringify(draft)
  const langs = (SITE_LANGS[page?.site] || ["en"]).filter(l => draft[l])
  const name = page ? (page.destination?.name || page.country) : ""
  const paths = useMemo(() => Object.fromEntries(Object.entries(page?.locales || {}).map(([l, v]) => [l, v.path])), [page])

  const setField = (loc, field, value) => setDraft(d => ({ ...d, [loc]: { ...d[loc], [field]: value } }))

  // Live score: the unsaved H1 / introduction of this language, scored by the
  // backend (nothing saved), shortly after typing stops.
  useEffect(() => {
    if (!page || !draft[lang] || JSON.stringify(draft[lang]) === JSON.stringify(original[lang])) { setLive(null); return undefined }
    const t = setTimeout(() => {
      seoApi.scorePreview(id, { locale: lang, texts: { h1: draft[lang].h1, intro: draft[lang].intro } })
        .then(setLive).catch(() => setLive(null))
    }, 700)
    return () => clearTimeout(t)
  }, [draft, lang, id, page, original])

  const run = async (fn, okMsg) => {
    setBusy(true)
    setError("")
    try {
      const res = await fn()
      if (res && res.id) apply(res)
      if (okMsg) showToast(okMsg)
      return res
    } catch (err) {
      setError(errorMessage(err))
      return null
    } finally {
      setBusy(false)
    }
  }

  const saveContent = () => {
    const locales = {}
    for (const [loc, v] of Object.entries(draft)) {
      if (JSON.stringify(v) === JSON.stringify(original[loc])) continue
      locales[loc] = page.page_type === "city" ? v : { ...v, city_slug: undefined }
    }
    if (!Object.keys(locales).length) { showToast("Nothing to save — no changes."); return }
    return run(() => seoApi.landingUpdate(id, { locales }), "Saved. The website shows it within a few minutes.")
  }

  const setStatus = async (status) => {
    if (dirty && !window.confirm("You have unsaved changes. Change the status without them?")) return
    if (status === "draft" && page.status === "published" &&
        !window.confirm("Unpublish this page? Its URLs answer 404 again (Tours: the old city URL works again).")) return
    await run(() => seoApi.landingStatus(id, status), status === "published" ? "Published." : `Status: ${status}.`)
  }
  // Phase 5 workflow actions: submit / approve / return (with a comment) / publish.
  const act = async (action, okMsg, body) => {
    if (dirty && !window.confirm("You have unsaved changes. Continue without them?")) return
    await run(() => seoApi.landingAction(id, action, body), okMsg)
  }
  const returnForCorrection = async () => {
    const comment = window.prompt("What needs correcting? (sent back to the editor)")
    if (comment && comment.trim()) await act("return", "Returned for correction.", { comment })
  }
  const openPreview = async (locale) => {
    try {
      const res = await seoApi.preview(id, locale)
      window.open(`${landingUrl(page.site, locale, res.path)}?preview=${encodeURIComponent(res.token)}`, "_blank", "noopener")
      showToast(`Preview link valid until ${new Date(res.expires_at).toLocaleTimeString("en-GB")}.`)
    } catch (err) {
      setError(err?.message || "Preview failed")
    }
  }
  const checkMobile = async (locale) => {
    setBusy(true); setError("")
    try {
      const res = await seoApi.performance(id, locale)
      setPerf(p => ({ ...p, [locale]: res }))
      apply(await seoApi.landingGet(id))
    } catch (err) {
      setError(err?.message || "PageSpeed check failed")
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div style={{ padding: 40, color: C.subtle }}>Loading the landing page…</div>
  if (!page) return <Notice tone="error">{error || "Landing page not found."}</Notice>

  const tabBtn = (t) => (
    <button key={t} type="button" onClick={() => setTab(t)} data-testid={`landing-tab-${t.toLowerCase()}`}
      style={{ padding: "8px 14px", border: "none", borderBottom: tab === t ? `2px solid ${C.primary}` : "2px solid transparent", background: "none", color: tab === t ? C.primary : C.muted, fontWeight: 600, fontSize: "0.8rem", cursor: "pointer", fontFamily: "inherit" }}>
      {t}
    </button>
  )
  const langBar = (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
      {langs.map(l => (
        <button key={l} type="button" onClick={() => setLang(l)}
          style={{ padding: "5px 12px", fontSize: "0.75rem", fontWeight: 700, borderRadius: 6, border: "none", cursor: "pointer", background: lang === l ? "#FF6B5A" : "#e5e5ea", color: lang === l ? "#fff" : "#48484a" }}>
          {LANG_LABEL[l]}{draft[l]?.status === "published" ? " ●" : ""}
        </button>
      ))}
    </div>
  )
  const cur = draft[lang] || draft.en

  return (
    <div>
      <Toast {...(toast || {})} onClose={closeToast} />
      <button type="button" onClick={onBack} style={{ ...s.btnGhost, marginBottom: 16 }}><ArrowLeft size={14} /> All landing pages</button>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
        <h1 style={{ ...s.pageTitle, margin: 0 }}>{name}</h1>
        <Badge color="blue">{page.site === "tours" ? "Tours site" : "Trips site"}</Badge>
        <Badge>{page.page_type === "city" ? `City · ${page.country}` : "Country"}</Badge>
        <Badge color={STATUS_COLOR[page.status]}>{page.status}</Badge>
        <ScoreBadge score={live || page.scores?.[lang] || page.score} />
        {live && <span style={{ fontSize: "0.7rem", color: C.muted }}>live score of the unsaved texts ({LANG_LABEL[lang]}) — internal, not a Google ranking</span>}
        <div style={{ flex: 1 }} />
        {dirty && <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#B45309" }}>● Unsaved</span>}
        <button type="button" style={s.btnPrimary} disabled={busy || !dirty} onClick={saveContent} data-testid="landing-save"><Save size={14} /> Save</button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {notes.length > 0 && <Notice>{notes.map(n => <div key={n}>{n}</div>)}</Notice>}
      {page.status === "draft" && page.workflow?.review_comment && (
        <Notice tone="warn">Returned for correction: “{page.workflow.review_comment}”</Notice>
      )}
      {page.status === "review" && (
        <Notice>In review{page.workflow?.submitted_by ? ` (submitted by ${page.workflow.submitted_by})` : ""}
          {page.workflow?.approved_by ? ` · approved by ${page.workflow.approved_by}` : " · waiting for approval"}.</Notice>
      )}
      {page.status === "published" && !can("publish") && (
        <Notice tone="warn">This page is live: only a Publisher can change it.</Notice>
      )}

      <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 20, flexWrap: "wrap" }}>{TABS.map(tabBtn)}</div>

      {tab === "General" && (
        <div style={s.card}>
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <tbody>
              {[
                ["Website", page.site === "tours" ? "Tours (architectural tours)" : "Trips (architecture trips)"],
                ["Type", page.page_type === "city" ? "City landing page" : "Country landing page"],
                ...(page.destination ? [["City (Admin → Destinations)", `${page.destination.name} · ${page.country}`]] : [["Country", page.country]]),
                ["Status", page.status],
                ["Trips / tours linked", String(page.mapped_trips ?? 0)],
                ["Published", page.published_at ? new Date(page.published_at).toLocaleString() : "—"],
              ].map(([k, v]) => (
                <tr key={k}><td style={{ ...s.td, width: 240, fontWeight: 600 }}>{k}</td><td style={s.td}>{v}</td></tr>
              ))}
            </tbody>
          </table>
          <h3 style={{ fontSize: "0.85rem", margin: "20px 0 8px" }}>Addresses</h3>
          {Object.entries(page.locales).map(([l, v]) => (
            <div key={l} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: "0.8rem", padding: "4px 0" }}>
              <Badge>{LANG_LABEL[l]}</Badge>
              <code>{v.path}</code>
              <Badge color={v.status === "published" ? "green" : "gray"}>{v.status}</Badge>
              {page.status === "published" && v.status === "published" && (
                <a href={landingUrl(page.site, l, v.path)} target="_blank" rel="noreferrer" style={{ color: C.primary, display: "inline-flex", alignItems: "center", gap: 4 }}>View <ExternalLink size={12} /></a>
              )}
            </div>
          ))}
          <p style={{ fontSize: "0.75rem", color: C.muted, marginTop: 14, lineHeight: 1.5 }}>
            Changing a slug of a published language moves its SEO settings to the new address and redirects (301) the old one automatically.
            {page.site === "tours" && page.page_type === "city" && " Publishing redirects (301) the city's current page /destinations/<city> here; unpublishing restores it."}
          </p>
        </div>
      )}

      {tab === "Content" && (
        <div style={s.card}>
          {langBar}
          {cur?.machine_translated && (
            <Notice tone="warn" action={<button type="button" style={s.btnGhost} onClick={() => setField(lang, "machine_translated", false)}>Mark as reviewed</button>}>
              Machine-translated — check the {LANG_LABEL[lang]} texts before publishing this language.
            </Notice>
          )}
          <div style={{ display: "grid", gridTemplateColumns: page.page_type === "city" ? "1fr 1fr" : "1fr", gap: 16 }}>
            <div>
              <label style={s.label}>Country slug</label>
              <input style={s.input} value={cur.country_slug} onChange={e => setField(lang, "country_slug", e.target.value.toLowerCase())} />
            </div>
            {page.page_type === "city" && (
              <div>
                <label style={s.label}>City slug</label>
                <input style={s.input} value={cur.city_slug} onChange={e => setField(lang, "city_slug", e.target.value.toLowerCase())} />
              </div>
            )}
          </div>
          <div style={{ fontSize: "0.72rem", color: C.subtle, margin: "6px 0 16px" }}>
            Address: <code>/destinations/{cur.country_slug}{page.page_type === "city" ? `/${cur.city_slug}` : ""}</code> — lower-case letters, digits and hyphens.
          </div>
          <label style={s.label}>H1 heading</label>
          <input style={{ ...s.input, marginBottom: 16 }} value={cur.h1} onChange={e => setField(lang, "h1", e.target.value)} data-testid="landing-h1" />
          <label style={s.label}>Breadcrumb label</label>
          <input style={{ ...s.input, marginBottom: 16 }} value={cur.breadcrumb_label} onChange={e => setField(lang, "breadcrumb_label", e.target.value)} />
          <label style={s.label}>Introduction (original text for this {page.page_type}, 300+ characters)</label>
          <RichTextEditor value={cur.intro} onChange={v => setField(lang, "intro", v)} minHeight={180} ariaLabel="Introduction" />
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 16 }}>
            <label style={{ ...s.label, margin: 0 }}>This language</label>
            <select style={{ ...s.input, width: 220 }} value={cur.status} onChange={e => setField(lang, "status", e.target.value)}>
              <option value="draft">Draft (not on the website)</option>
              <option value="published">Publish with the page</option>
            </select>
          </div>
        </div>
      )}

      {tab === "SEO" && (
        <div>
          {dirty && <Notice tone="warn">Save the content first: the SEO settings belong to each language's saved address.</Notice>}
          <SeoEditor site={page.site} path={paths.en} paths={paths} label={`${name} landing page`} />
        </div>
      )}

      {tab === "Media" && <MediaTab page={page} langs={langs} onChange={apply} run={run} />}

      {tab === "Blocks" && (
        <div>
          {dirty && <Notice tone="warn">Save the Content tab first: the blocks are saved on their own.</Notice>}
          <SeoBlocksEditor page={page} onSaved={(res, msg) => { apply(res); showToast(msg) }} />
        </div>
      )}

      {tab === "Mapping" && <SeoMappingEditor page={page} onSaved={(res, msg) => { apply(res); showToast(msg) }} />}

      {tab === "Schema" && (
        <div style={s.card}>
          <p style={{ fontSize: "0.78rem", color: C.muted, marginTop: 0, lineHeight: 1.5 }}>
            Structured data for search engines. <strong>WebPage</strong> is always included; the others describe what the page visibly shows.
          </p>
          {SCHEMA_CHOICES[page.page_type].map(([key, labelText]) => {
            const on = (page.schema_types || []).includes(key)
            return (
              <label key={key} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: "0.82rem", padding: "6px 0" }}>
                <input type="checkbox" checked={on} disabled={busy}
                  onChange={() => run(() => seoApi.landingUpdate(id, { schema_types: on ? page.schema_types.filter(t => t !== key) : [...new Set(["WebPage", ...(page.schema_types || []), key])] }), "Saved.")} />
                {labelText}
              </label>
            )
          })}
        </div>
      )}

      {tab === "Languages" && (
        <div style={s.card}>
          {(SITE_LANGS[page.site] || []).map(l => {
            const v = page.locales[l]
            return (
              <div key={l} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: `1px solid ${C.bg}`, flexWrap: "wrap" }}>
                <strong style={{ width: 110, fontSize: "0.82rem" }}>{LANG_LABEL[l]}</strong>
                {v ? (
                  <>
                    <code style={{ fontSize: "0.75rem" }}>{v.path}</code>
                    <Badge color={v.status === "published" ? "green" : "gray"}>{v.status}</Badge>
                    {v.machine_translated && <Badge color="yellow">machine-translated</Badge>}
                    <div style={{ flex: 1 }} />
                    {l !== "en" && <button type="button" style={s.btnGhost} disabled={busy} onClick={() => window.confirm(`Replace the ${LANG_LABEL[l]} texts with a machine translation of the English ones? It is saved as a draft for review.`) && run(() => seoApi.landingTranslate(id, l), "Translated — review it in Content.")}><Languages size={13} /> Translate from English</button>}
                    {l !== "en" && <button type="button" style={{ ...s.btnGhost, color: C.red }} disabled={busy} onClick={() => window.confirm(`Remove the ${LANG_LABEL[l]} version?`) && run(() => seoApi.landingUpdate(id, { locales: { [l]: null } }), "Language removed.")}><Trash2 size={13} /> Remove</button>}
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: "0.78rem", color: C.subtle }}>Not created</span>
                    <div style={{ flex: 1 }} />
                    <button type="button" style={s.btnGhost} disabled={busy} onClick={() => run(() => seoApi.landingTranslate(id, l), `${LANG_LABEL[l]} created (machine translation, draft).`)}><Languages size={13} /> Create by translating English</button>
                    <button type="button" style={s.btnGhost} disabled={busy} onClick={() => run(() => seoApi.landingUpdate(id, { locales: { [l]: { h1: "" } } }), `${LANG_LABEL[l]} created (empty draft).`)}>Create empty</button>
                  </>
                )}
              </div>
            )
          })}
          <p style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 12 }}>A new language uses the English slugs until you change them in Content. Machine translations are never published unreviewed.</p>
        </div>
      )}

      {tab === "History" && <SeoHistoryTab page={page} canRollback={can("rollback")} onRestored={(res, msg) => { apply(res); showToast(msg) }} />}

      {tab === "Publish" && (
        <div style={s.card}>
          <h3 style={{ fontSize: "0.9rem", marginTop: 0 }}>Checks</h3>
          {page.validation?.errors?.length ? (
            <Notice tone="error">{page.validation.errors.map(e => <div key={e}>✕ {e}</div>)}</Notice>
          ) : <Notice>Ready to publish: no blocking problems.</Notice>}
          {page.validation?.warnings?.length > 0 && <Notice tone="warn">{page.validation.warnings.map(w => <div key={w}>! {w}</div>)}</Notice>}
          <h3 style={{ fontSize: "0.9rem" }}>Readiness score per language <span style={{ fontWeight: 400, color: C.subtle, fontSize: "0.75rem" }}>(internal — not a Google ranking)</span></h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
            {Object.entries(page.scores || {}).map(([l, sc]) => (
              <div key={l} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><strong style={{ fontSize: "0.8rem" }}>{LANG_LABEL[l]}</strong><ScoreBadge score={sc} /></div>
                {sc.items.map(i => (
                  <div key={i.key} style={{ fontSize: "0.72rem", color: i.ok ? C.greenText : C.muted, padding: "2px 0" }}>{i.ok ? "✓" : "○"} {i.label} ({i.points})</div>
                ))}
              </div>
            ))}
          </div>
          <h3 style={{ fontSize: "0.9rem", marginTop: 20 }}>Preview and mobile check</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {can("preview") && Object.keys(page.locales).map(l => (
              <button key={l} type="button" style={s.btnGhost} onClick={() => openPreview(l)} data-testid={`landing-preview-${l}`}>Preview {LANG_LABEL[l]}</button>
            ))}
            {page.status === "published" && can("edit") && Object.entries(page.locales).filter(([, v]) => v.status === "published").map(([l]) => (
              <button key={`m-${l}`} type="button" style={s.btnGhost} disabled={busy} onClick={() => checkMobile(l)}>Mobile check {l.toUpperCase()}{perf[l]?.score != null ? ` · ${perf[l].score}/100` : ""}</button>
            ))}
          </div>
          <p style={{ fontSize: "0.72rem", color: C.subtle }}>Preview links show the page as it is now, drafts included, never indexed, and expire. The mobile check runs PageSpeed Insights on the live page.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 20 }}>
            {page.status === "draft" && can("edit") && <button type="button" style={s.btnGhost} disabled={busy} onClick={() => act("submit", "Submitted for review.")} data-testid="landing-submit">Submit for review</button>}
            {page.status === "review" && can("approve") && !page.workflow?.approved_at && <button type="button" style={s.btnGhost} disabled={busy} onClick={() => act("approve", "Approved.")} data-testid="landing-approve">Approve</button>}
            {page.status === "review" && can("approve") && <button type="button" style={s.btnGhost} disabled={busy} onClick={returnForCorrection} data-testid="landing-return">Return for correction</button>}
            {page.status !== "published" && can("publish") && <button type="button" style={s.btnPrimary} disabled={busy || (me?.workflow?.requireReview && !(page.status === "review" && page.workflow?.approved_at))} onClick={() => act("publish", "Published.")} data-testid="landing-publish">Publish</button>}
            {page.status === "published" && can("publish") && <button type="button" style={s.btnGhost} disabled={busy} onClick={() => setStatus("draft")}>Unpublish</button>}
            {page.status !== "archived" && page.status !== "published" && can("publish") && <button type="button" style={s.btnGhost} disabled={busy} onClick={() => setStatus("archived")}>Archive</button>}
            {page.status !== "published" && can("publish") && (
              <button type="button" style={{ ...s.btnGhost, color: C.red }} disabled={busy}
                onClick={async () => { if (window.confirm("Delete this landing page and its language versions?")) { const ok = await run(() => seoApi.landingDelete(id)); if (ok) onBack() } }}>
                <Trash2 size={13} /> Delete
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/** Hero image (media library) and its alt text / caption per language. */
function MediaTab({ page, langs, onChange, run }) {
  const [picker, setPicker] = useState(false)
  const [texts, setTexts] = useState(() => ({ alt: { ...(page.hero?.alt || {}) }, caption: { ...(page.hero?.caption || {}) } }))
  useEffect(() => { setTexts({ alt: { ...(page.hero?.alt || {}) }, caption: { ...(page.hero?.caption || {}) } }) }, [page.hero, page.hero_image])

  const pick = async (urls) => {
    setPicker(false)
    const url = Array.isArray(urls) ? urls[0] : urls
    if (url) await run(() => seoApi.landingUpdate(page.id, { hero_image: url }), "Hero image saved.")
  }
  const saveTexts = async () => {
    const res = await run(() => seoApi.mediaSave({ url: page.hero_image, ...texts }), "Image texts saved.")
    if (res) {
      const fresh = await run(() => seoApi.landingGet(page.id)) // score / checks use the new alt texts
      if (fresh) onChange(fresh)
    }
  }
  return (
    <div style={s.card}>
      <MediaPicker open={picker} onClose={() => setPicker(false)} onSelect={pick} title="Hero image" />
      <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ width: 320, maxWidth: "100%" }}>
          {page.hero_image
            ? <img src={page.hero_image} alt={texts.alt.en || ""} style={{ width: "100%", borderRadius: 8, border: `1px solid ${C.border}` }} />
            : <div style={{ height: 180, border: `1px dashed ${C.border}`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: C.subtle }}><ImageIcon size={28} /></div>}
          <button type="button" style={{ ...s.btnGhost, marginTop: 10 }} onClick={() => setPicker(true)}>{page.hero_image ? "Change image" : "Choose image"}</button>
        </div>
        {page.hero_image && (
          <div style={{ flex: 1, minWidth: 280 }}>
            {langs.map(l => (
              <div key={l} style={{ marginBottom: 12 }}>
                <label style={s.label}>Alt text — {LANG_LABEL[l]}</label>
                <input style={s.input} value={texts.alt[l] || ""} placeholder="Describe the image (required to publish)"
                  onChange={e => setTexts(t => ({ ...t, alt: { ...t.alt, [l]: e.target.value } }))} />
                <input style={{ ...s.input, marginTop: 6, height: 34 }} value={texts.caption[l] || ""} placeholder="Caption (optional)"
                  onChange={e => setTexts(t => ({ ...t, caption: { ...t.caption, [l]: e.target.value } }))} />
              </div>
            ))}
            <button type="button" style={s.btnPrimary} onClick={saveTexts}><Save size={14} /> Save image texts</button>
            <p style={{ fontSize: "0.72rem", color: C.subtle, lineHeight: 1.5 }}>The texts belong to the image: they are used wherever the website shows it (Admin → SEO → Media).</p>
          </div>
        )}
      </div>
    </div>
  )
}
