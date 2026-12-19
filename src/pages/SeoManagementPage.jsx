// SEO Management — SEO Phase 2 (Admin → SEO, Master User).
// Tabs: Overview · City Landing Pages · Country Landing Pages · Trip & Tour SEO
// · URL Redirects · Media (image alt texts) · Robots. Backend:
// routers/v1/seo.py (/admin/seo/*). Per-page metadata of the other pages stays
// in Admin → Content (SeoEditor, Phase 1).
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ExternalLink, Plus, RefreshCw, Save, Search, Trash2 } from "lucide-react"
import { DashboardShell } from "../components/DashboardShell"
import { seoApi } from "../lib/api"
import { C, s, Badge, Modal, Notice, PageHeader, Toast, useToast } from "../components/adminUi"
import SeoEditor from "../components/SeoEditor"
import SeoLandingEditor, { LANG_LABEL, SITE_LANGS, ScoreBadge, landingUrl } from "../components/SeoLandingEditor"
import SeoDashboardTab from "../components/SeoDashboardTab"
import SeoRolesTab from "../components/SeoRolesTab"

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "overview", label: "Overview" },
  { id: "cities", label: "City Landing Pages" },
  { id: "countries", label: "Country Landing Pages" },
  { id: "trips", label: "Trip & Tour SEO" },
  { id: "redirects", label: "URL Redirects" },
  { id: "media", label: "Media" },
  { id: "robots", label: "Robots" },
  { id: "activity", label: "Activity" },
  { id: "roles", label: "Roles", permission: "permissions" },
]
// The shell body is overflow:hidden at viewport height: the page scrolls itself.
const SCROLL = { flex: 1, minWidth: 0, overflowY: "auto" }
const STATUS_COLOR = { draft: "gray", review: "yellow", published: "green", archived: "purple" }
const errorMessage = (err) => err?.message || "Something went wrong"

function SiteToggle({ site, onChange }) {
  return (
    <div style={{ display: "inline-flex", border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden" }}>
      {[["trips", "Trips site"], ["tours", "Tours site"]].map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)} data-testid={`site-${v}`}
          style={{ padding: "7px 14px", border: "none", background: site === v ? C.primary : "#fff", color: site === v ? "#fff" : C.mid, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer", fontFamily: "inherit" }}>
          {l}
        </button>
      ))}
    </div>
  )
}

/** Modal with the Phase 1 SEO editor for one URL. */
function SeoModal({ target, onClose }) {
  return (
    <Modal show={!!target} onClose={onClose} title={target?.label || "SEO"} width={860}>
      {target && <SeoEditor site={target.site} path={target.path} label={target.label} embedded />}
    </Modal>
  )
}

export default function SeoManagementPage() {
  const { tab = "dashboard", id } = useParams()
  const navigate = useNavigate()
  const [site, setSite] = useState("trips")
  const [me, setMe] = useState(null)
  const [meError, setMeError] = useState("")
  const go = (t, sub) => navigate(`/seo/${t}${sub ? `/${encodeURIComponent(sub)}` : ""}`)
  useEffect(() => { seoApi.me().then(setMe).catch(err => setMeError(errorMessage(err))) }, [])
  const can = (p) => (me?.permissions || []).includes(p)

  if (meError) {
    return (
      <DashboardShell>
      <div style={SCROLL}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}><Notice tone="error">{meError}</Notice></div>
      </div>
    </DashboardShell>
    )
  }
  if (tab === "landing" && id) {
    return (
      <DashboardShell>
      <div style={SCROLL}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px" }}>
          <SeoLandingEditor id={id} me={me} onBack={() => navigate(-1)} />
        </div>
      </div>
    </DashboardShell>
    )
  }
  return (
    <DashboardShell>
      <div style={SCROLL}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px" }}>
        <PageHeader title="SEO" subtitle={`Landing pages, search-engine checks, redirects and image texts of the Trips and Tours websites.${me?.role_name ? ` Your role: ${me.role_name}.` : ""}`}
          action={<SiteToggle site={site} onChange={setSite} />} />
        <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 20, flexWrap: "wrap" }}>
          {TABS.filter(t => !t.permission || can(t.permission)).map(t => (
            <button key={t.id} type="button" onClick={() => go(t.id)} data-testid={`seo-tab-${t.id}`}
              style={{ padding: "9px 14px", border: "none", borderBottom: tab === t.id ? `2px solid ${C.primary}` : "2px solid transparent", background: "none", color: tab === t.id ? C.primary : C.muted, fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", fontFamily: "inherit" }}>
              {t.label}
            </button>
          ))}
        </div>
        {tab === "dashboard" && <SeoDashboardTab site={site} onOpen={(lid) => go("landing", lid)} />}
        {tab === "overview" && <OverviewTab site={site} />}
        {tab === "activity" && <ActivityTab site={site} />}
        {tab === "roles" && can("permissions") && <SeoRolesTab me={me} onWorkflowChange={(w) => setMe(m => ({ ...m, workflow: w }))} />}
        {tab === "cities" && <LandingList site={site} type="city" canCreate={can("create")} onOpen={(lid) => go("landing", lid)} />}
        {tab === "countries" && <LandingList site={site} type="country" canCreate={can("create")} onOpen={(lid) => go("landing", lid)} />}
        {tab === "trips" && <TripsToursTab site={site} />}
        {tab === "redirects" && <RedirectsTab site={site} canEdit={can("redirects")} />}
        {tab === "media" && <MediaTab site={site} />}
        {tab === "robots" && (
          <div style={s.card}>
            <p style={{ fontSize: "0.85rem", color: C.mid, marginTop: 0, lineHeight: 1.6 }}>
              robots.txt of each website: the safe defaults are built in (private pages blocked, sitemap listed, previews never indexed).
              Extra rules per site are edited in <strong>Site settings → Search engines — robots.txt</strong>.
            </p>
            <button type="button" style={s.btnPrimary} onClick={() => navigate("/site-settings")}>Open Site settings</button>
          </div>
        )}
      </div>
      </div>
    </DashboardShell>
  )
}

// ─────────────────────────────────────────────────────────── Overview

function Stat({ label, value, tone }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 16px" }}>
      <div style={{ fontSize: "1.4rem", fontWeight: 700, color: tone === "bad" && value ? C.red : C.dark }}>{value}</div>
      <div style={{ fontSize: "0.72rem", color: C.muted, marginTop: 2 }}>{label}</div>
    </div>
  )
}

function Section({ title, count, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ ...s.cardFlat, marginBottom: 12 }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={{ width: "100%", textAlign: "left", padding: "12px 16px", border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 700, color: C.dark, display: "flex", gap: 8 }}>
        <span>{open ? "▾" : "▸"}</span>{title}<Badge color={count ? "yellow" : "green"}>{count}</Badge>
      </button>
      {open && <div style={{ padding: "0 16px 14px", maxHeight: 420, overflowY: "auto" }}>{children}</div>}
    </div>
  )
}

function OverviewTab({ site }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [seoTarget, setSeoTarget] = useState(null)

  const load = useCallback((refresh) => {
    setLoading(true)
    setError("")
    seoApi.overview(site, refresh)
      .then(setData)
      .catch(err => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [site])
  useEffect(() => { load(false) }, [load])

  const edit = (path) => setSeoTarget({ site, path, label: path })
  if (loading && !data) return <div style={{ padding: 30, color: C.subtle }}>Checking the {site} website…</div>
  if (error) return <Notice tone="error">{error}</Notice>
  if (!data) return null
  const lp = data.landing_pages || {}
  return (
    <div>
      <SeoModal target={seoTarget} onClose={() => { setSeoTarget(null); load(true) }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: "0.75rem", color: C.muted }}>
          {data.inventory.pages} pages ({data.inventory.source === "sitemap" ? "from the website's sitemap.xml" : "from the database — website not reachable"}) · languages {data.inventory.locales.map(l => l.toUpperCase()).join(", ")} · {new Date(data.generated_at).toLocaleString()}
        </span>
        <button type="button" style={s.btnGhost} onClick={() => load(true)} disabled={loading}><RefreshCw size={13} /> {loading ? "Checking…" : "Check again"}</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12, marginBottom: 20 }}>
        <Stat label="Pages using built-in title / description (any language)" value={data.missing_meta.count} />
        <Stat label="Duplicate meta titles" value={data.duplicate_titles.length} tone="bad" />
        <Stat label="Duplicate meta descriptions" value={data.duplicate_descriptions.length} tone="bad" />
        <Stat label="Duplicate landing H1s" value={data.duplicate_h1.length} tone="bad" />
        <Stat label="noindex pages" value={data.noindex.length} />
        <Stat label="Images without English alt text" value={data.missing_alt.by_locale.en ?? 0} tone="bad" />
        <Stat label="Broken internal links" value={data.broken_links.length} tone="bad" />
        <Stat label="Links through a redirect" value={data.redirected_links.length} tone="bad" />
        <Stat label="Landing pages published / total" value={`${lp.published || 0} / ${Object.values(lp).reduce((a, b) => a + b, 0)}`} />
      </div>
      <Section title="Pages using the built-in title or description" count={data.missing_meta.count}>
        <p style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 0 }}>Not an error: these pages show their built-in texts. Give the important ones their own.</p>
        {data.missing_meta.items.map(m => (
          <div key={m.path} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: "0.78rem", padding: "4px 0" }}>
            <code style={{ flex: 1 }}>{m.path}</code>
            <span style={{ color: C.muted }}>{m.locales.map(l => l.toUpperCase()).join(" ")}</span>
            <button type="button" style={{ ...s.btnGhost, height: 28 }} onClick={() => edit(m.path)}>Edit SEO</button>
          </div>
        ))}
      </Section>
      {[["Duplicate meta titles", data.duplicate_titles], ["Duplicate meta descriptions", data.duplicate_descriptions], ["Duplicate landing page H1s", data.duplicate_h1]].map(([title, list]) => (
        <Section key={title} title={title} count={list.length}>
          {list.map(d => (
            <div key={`${d.locale}${d.value}`} style={{ fontSize: "0.78rem", padding: "6px 0", borderBottom: `1px solid ${C.bg}` }}>
              <Badge>{d.locale.toUpperCase()}</Badge> “{d.value}”
              <div style={{ marginTop: 4 }}>{d.paths.map(p => <button key={p} type="button" onClick={() => edit(p)} style={{ ...s.btnGhost, height: 26, marginRight: 6, marginTop: 4 }}>{p}</button>)}</div>
            </div>
          ))}
        </Section>
      ))}
      <Section title="noindex pages" count={data.noindex.length}>
        {data.noindex.map(n => <div key={`${n.path}${n.locale}`} style={{ fontSize: "0.78rem", padding: "3px 0" }}><code>{n.path}</code> <Badge>{n.locale.toUpperCase()}</Badge></div>)}
      </Section>
      <Section title="Images without English alt text" count={data.missing_alt.items.length}>
        <p style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 0 }}>Per language: {Object.entries(data.missing_alt.by_locale).map(([l, n]) => `${l.toUpperCase()} ${n}`).join(" · ")} of {data.missing_alt.images} images. Add them in the Media tab.</p>
        {data.missing_alt.items.map(m => <div key={m.url} style={{ fontSize: "0.75rem", padding: "3px 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.where} — <span style={{ color: C.subtle }}>{m.url}</span></div>)}
      </Section>
      <Section title="Broken internal links (CMS content)" count={data.broken_links.length}>
        {data.broken_links.map(b => <div key={`${b.link}${b.where}`} style={{ fontSize: "0.78rem", padding: "3px 0" }}><code>{b.link}</code> <span style={{ color: C.muted }}>in {b.where}</span></div>)}
      </Section>
      <Section title="Internal links that go through a redirect" count={data.redirected_links.length}>
        {data.redirected_links.map(b => <div key={`${b.link}${b.where}`} style={{ fontSize: "0.78rem", padding: "3px 0" }}><code>{b.link}</code> → <code>{b.target}</code> <span style={{ color: C.muted }}>in {b.where}</span></div>)}
      </Section>
    </div>
  )
}

// ─────────────────────────────────────────────────────────── Landing pages

function CreateLandingModal({ show, site, type, onClose, onCreated }) {
  const [options, setOptions] = useState(null)
  const [choice, setChoice] = useState("")
  const [filter, setFilter] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  useEffect(() => {
    if (!show) return
    setChoice(""); setFilter(""); setError("")
    seoApi.landingOptions().then(setOptions).catch(err => setError(errorMessage(err)))
  }, [show])
  const items = useMemo(() => {
    if (!options) return []
    const q = filter.trim().toLowerCase()
    if (type === "country") return options.countries.filter(c => !q || c.toLowerCase().includes(q)).map(c => ({ value: c, label: c }))
    return options.cities
      .filter(c => site === "tours" ? ["tours", "both", null, ""].includes(c.type) : ["trips", "both"].includes(c.type) || !c.type)
      .filter(c => !q || `${c.name} ${c.country}`.toLowerCase().includes(q))
      .map(c => ({ value: c.id, label: `${c.country} → ${c.name}` }))
  }, [options, filter, type, site])
  const create = async () => {
    setBusy(true); setError("")
    try {
      const res = await seoApi.landingCreate({ site, page_type: type, ...(type === "city" ? { destination_id: choice } : { country: choice }) })
      onCreated(res.id)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal show={show} onClose={onClose} title={`New ${type} landing page — ${site === "tours" ? "Tours" : "Trips"} site`}
      footer={<><button type="button" style={s.btnGhost} onClick={onClose}>Cancel</button><button type="button" style={s.btnPrimary} disabled={!choice || busy} onClick={create} data-testid="landing-create-confirm">Create draft</button></>}>
      {error && <Notice tone="error">{error}</Notice>}
      <input style={{ ...s.input, marginBottom: 10 }} placeholder={type === "city" ? "Search a city…" : "Search a country…"} value={filter} onChange={e => setFilter(e.target.value)} />
      <select style={{ ...s.input, height: 220 }} size={10} value={choice} onChange={e => setChoice(e.target.value)} data-testid="landing-create-select">
        {items.map(i => <option key={i.value} value={i.value}>{i.label}</option>)}
      </select>
      <p style={{ fontSize: "0.72rem", color: C.subtle, lineHeight: 1.5 }}>
        {type === "city" ? "Cities come from Admin → Destinations." : "Countries are the ones of Admin → Destinations."} The page starts as an English draft at
        <code> /destinations/&lt;country&gt;{type === "city" ? "/<city>" : ""}</code>; nothing is public until you publish it.
      </p>
    </Modal>
  )
}

function LandingList({ site, type, onOpen, canCreate = true }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState("")
  const [q, setQ] = useState("")
  const [error, setError] = useState("")
  const [creating, setCreating] = useState(false)
  const load = useCallback(() => {
    setLoading(true)
    seoApi.landingList({ site, type, status })
      .then(res => setItems(res.items || []))
      .catch(err => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [site, type, status])
  useEffect(() => { load() }, [load])
  const shown = items.filter(i => !q || `${i.destination?.name || ""} ${i.country}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <CreateLandingModal show={creating} site={site} type={type} onClose={() => setCreating(false)} onCreated={(lid) => { setCreating(false); onOpen(lid) }} />
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ position: "relative", flex: "1 1 240px" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: 13, color: C.subtle }} />
          <input style={{ ...s.input, paddingLeft: 30 }} placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <select style={{ ...s.input, width: 170 }} value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["draft", "review", "published", "archived"].map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        {canCreate && <button type="button" style={s.btnPrimary} onClick={() => setCreating(true)} data-testid="landing-create"><Plus size={14} /> Create</button>}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{[type === "city" ? "City" : "Country", "Languages", "Status", "Score", "Updated", ""].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {loading && !items.length && <tr><td style={s.td} colSpan={6}>Loading…</td></tr>}
            {!loading && !shown.length && <tr><td style={{ ...s.td, color: C.subtle }} colSpan={6}>No {type} landing pages on the {site} site yet.</td></tr>}
            {shown.map(i => (
              <tr key={i.id} style={{ cursor: "pointer" }} onClick={() => onOpen(i.id)}>
                <td style={s.td}><strong>{i.destination?.name || i.country}</strong>{type === "city" && <div style={{ fontSize: "0.72rem", color: C.subtle }}>{i.country}</div>}</td>
                <td style={s.td}>{(SITE_LANGS[site] || []).filter(l => i.locales[l]).map(l => <Badge key={l} color={i.locales[l].status === "published" ? "green" : "gray"} style={{ marginRight: 4 }}>{l.toUpperCase()}</Badge>)}</td>
                <td style={s.td}><Badge color={STATUS_COLOR[i.status]}>{i.status}</Badge></td>
                <td style={s.td}><ScoreBadge score={i.score} /></td>
                <td style={s.td}>{i.updated_at ? new Date(i.updated_at).toLocaleDateString("en-GB") : "—"}</td>
                <td style={s.td} onClick={e => e.stopPropagation()}>
                  {i.status === "published" && i.locales.en && <a href={landingUrl(site, "en", i.locales.en.path)} target="_blank" rel="noreferrer" style={{ color: C.primary }} title="View on the website"><ExternalLink size={14} /></a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────── Trip & Tour SEO

function TripsToursTab({ site }) {
  const [items, setItems] = useState([])
  const [q, setQ] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [target, setTarget] = useState(null)
  const load = useCallback(() => {
    setLoading(true)
    seoApi.tripsTours({ site })
      .then(res => setItems(res.items || []))
      .catch(err => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [site])
  useEffect(() => { load() }, [load])
  const shown = items.filter(i => !q || `${i.title} ${i.slug}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <SeoModal target={target} onClose={() => { setTarget(null); load() }} />
      <input style={{ ...s.input, marginBottom: 14, maxWidth: 360 }} placeholder={`Search ${site === "tours" ? "tours" : "trips"}…`} value={q} onChange={e => setQ(e.target.value)} />
      {error && <Notice tone="error">{error}</Notice>}
      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{[site === "tours" ? "Tour" : "Trip", "Address", "Own title + description", ""].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {loading && !items.length && <tr><td style={s.td} colSpan={4}>Loading…</td></tr>}
            {shown.map(i => (
              <tr key={i.id}>
                <td style={s.td}><strong>{i.title}</strong><div style={{ fontSize: "0.72rem", color: C.subtle }}>{i.status}</div></td>
                <td style={s.td}><code style={{ fontSize: "0.74rem" }}>{i.path}</code></td>
                <td style={s.td}>{i.locales.map(l => <Badge key={l} color={i.seo_locales.includes(l) ? "green" : "gray"} style={{ marginRight: 4 }}>{l.toUpperCase()}</Badge>)}</td>
                <td style={s.td}><button type="button" style={{ ...s.btnGhost, height: 30 }} onClick={() => setTarget({ site, path: i.path, label: i.title })}>Edit SEO</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: "0.72rem", color: C.subtle }}>Green = the language has its own meta title and description; grey = the website's built-in texts (from the {site === "tours" ? "tour" : "trip"}'s content).</p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────── Redirects

const EMPTY_REDIRECT = { source: "", target: "", code: 301, locale: "" }

function RedirectsTab({ site, canEdit = true }) {
  const [items, setItems] = useState([])
  const [q, setQ] = useState("")
  const [form, setForm] = useState(EMPTY_REDIRECT)
  const [editing, setEditing] = useState(null)
  const [notes, setNotes] = useState([])
  const [error, setError] = useState("")
  const [toast, showToast, closeToast] = useToast()
  const load = useCallback(() => {
    seoApi.redirects({ site }).then(res => setItems(res.items || [])).catch(err => setError(errorMessage(err)))
  }, [site])
  useEffect(() => { load(); setForm(EMPTY_REDIRECT); setEditing(null) }, [load])
  const save = async () => {
    setError(""); setNotes([])
    try {
      const res = await seoApi.redirectSave({ site, ...form, locale: form.locale || null }, editing)
      setNotes(res.notes || [])
      setForm(EMPTY_REDIRECT); setEditing(null)
      showToast("Redirect saved. The website applies it within 5 minutes.")
      load()
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  const remove = async (r) => {
    if (!window.confirm(`Delete the redirect ${r.source} → ${r.target}?`)) return
    try { await seoApi.redirectDelete(r.id); load() } catch (err) { setError(errorMessage(err)) }
  }
  const shown = items.filter(r => !q || `${r.source} ${r.target}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <Toast {...(toast || {})} onClose={closeToast} />
      {!canEdit && <Notice>Your role can see the redirects; an SEO Manager or Publisher changes them.</Notice>}
      {canEdit && <div style={s.card}>
        <h3 style={{ margin: "0 0 12px", fontSize: "0.9rem" }}>{editing ? "Edit redirect" : "New redirect"}</h3>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1fr 1fr auto", gap: 10, alignItems: "end" }}>
          <div><label style={s.label}>From (old address)</label><input style={s.input} placeholder="/old-page" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} data-testid="redirect-source" /></div>
          <div><label style={s.label}>To (page or full https:// address)</label><input style={s.input} placeholder="/new-page" value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} data-testid="redirect-target" /></div>
          <div><label style={s.label}>Type</label><select style={s.input} value={form.code} onChange={e => setForm(f => ({ ...f, code: Number(e.target.value) }))}><option value={301}>301 permanent</option><option value={302}>302 temporary</option></select></div>
          <div><label style={s.label}>Language</label><select style={s.input} value={form.locale} onChange={e => setForm(f => ({ ...f, locale: e.target.value }))}><option value="">All</option>{(SITE_LANGS[site] || []).map(l => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}</select></div>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" style={s.btnPrimary} onClick={save} disabled={!form.source || !form.target} data-testid="redirect-save"><Save size={14} /> Save</button>
            {editing && <button type="button" style={s.btnGhost} onClick={() => { setEditing(null); setForm(EMPTY_REDIRECT) }}>Cancel</button>}
          </div>
        </div>
        <p style={{ fontSize: "0.72rem", color: C.subtle, margin: "8px 0 0", lineHeight: 1.5 }}>
          Addresses without the language prefix ({site === "tours" ? "/es/… is handled automatically" : "each language site applies its own and the “All” rules"}). Loops are refused and chains are shortened automatically.
        </p>
        {error && <div style={{ marginTop: 10 }}><Notice tone="error">{error}</Notice></div>}
        {notes.length > 0 && <div style={{ marginTop: 10 }}><Notice>{notes.map(n => <div key={n}>{n}</div>)}</Notice></div>}
      </div>}
      <input style={{ ...s.input, marginBottom: 14, maxWidth: 360 }} placeholder="Search redirects…" value={q} onChange={e => setQ(e.target.value)} />
      <div style={s.cardFlat}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{["From", "To", "Type", "Language", "Origin", ""].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
          <tbody>
            {!shown.length && <tr><td style={{ ...s.td, color: C.subtle }} colSpan={6}>No redirects.</td></tr>}
            {shown.map(r => (
              <tr key={r.id}>
                <td style={s.td}><code>{r.source}</code></td>
                <td style={s.td}><code>{r.target}</code></td>
                <td style={s.td}>{r.code}</td>
                <td style={s.td}>{r.locale ? r.locale.toUpperCase() : "All"}</td>
                <td style={s.td}><Badge>{{ manual: "typed", "slug-change": "URL change", "landing-page": "landing page", import: "imported" }[r.reason] || r.reason || "—"}</Badge></td>
                <td style={{ ...s.td, whiteSpace: "nowrap" }}>
                  <button type="button" style={{ ...s.btnGhost, height: 28 }} onClick={() => { setEditing(r.id); setForm({ source: r.source, target: r.target, code: r.code, locale: r.locale || "" }) }}>Edit</button>
                  <button type="button" style={{ ...s.btnIcon, color: C.red }} onClick={() => remove(r)} aria-label="Delete"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────── Media (alt texts)

function MediaTab({ site }) {
  const langs = SITE_LANGS[site]
  const [lang, setLang] = useState("en")
  const [missing, setMissing] = useState(true)
  const [q, setQ] = useState("")
  const [items, setItems] = useState([])
  const [edits, setEdits] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [toast, showToast, closeToast] = useToast()
  const load = useCallback(() => {
    setLoading(true)
    seoApi.media({ site, missing: missing ? lang : "", q })
      .then(res => { setItems(res.items || []); setEdits({}) })
      .catch(err => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [site, lang, missing, q])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])
  const save = async (item) => {
    try {
      await seoApi.mediaSave({ url: item.url, alt: { [lang]: edits[item.url] ?? "" } })
      showToast("Alt text saved.")
      setItems(list => list.map(i => i.url === item.url ? { ...i, alt: { ...i.alt, [lang]: edits[item.url] ?? "" } } : i))
    } catch (err) {
      setError(errorMessage(err))
    }
  }
  return (
    <div>
      <Toast {...(toast || {})} onClose={closeToast} />
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
        {langs.map(l => (
          <button key={l} type="button" onClick={() => setLang(l)} style={{ padding: "5px 12px", fontSize: "0.75rem", fontWeight: 700, borderRadius: 6, border: "none", cursor: "pointer", background: lang === l ? "#FF6B5A" : "#e5e5ea", color: lang === l ? "#fff" : "#48484a" }}>{LANG_LABEL[l]}</button>
        ))}
        <label style={{ fontSize: "0.78rem", display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={missing} onChange={e => setMissing(e.target.checked)} /> Only images without alt text</label>
        <input style={{ ...s.input, maxWidth: 260 }} placeholder="Search page or file…" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <p style={{ fontSize: "0.72rem", color: C.subtle, marginTop: 0 }}>Describe what the image shows (no “image of…”). Purely decorative images may stay empty. The text is used wherever the image appears.</p>
      {loading && !items.length && <div style={{ color: C.subtle, padding: 20 }}>Loading images…</div>}
      <div style={{ display: "grid", gap: 10 }}>
        {items.slice(0, 200).map(item => (
          <div key={item.url} style={{ display: "flex", gap: 12, alignItems: "center", background: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, padding: 10 }}>
            <img src={item.url} alt="" loading="lazy" style={{ width: 96, height: 64, objectFit: "cover", borderRadius: 6, flexShrink: 0, background: C.bg }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "0.72rem", color: C.muted, marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={item.usage.map(u => u.where).join("\n")}>
                {item.usage[0]?.where}{item.used > 1 ? ` + ${item.used - 1} more` : ""}
              </div>
              <input style={{ ...s.input, height: 34 }} placeholder={`Alt text (${LANG_LABEL[lang]})`} value={edits[item.url] ?? item.alt[lang] ?? ""}
                onChange={e => setEdits(x => ({ ...x, [item.url]: e.target.value }))} onKeyDown={e => e.key === "Enter" && save(item)} />
            </div>
            <button type="button" style={{ ...s.btnGhost, height: 34 }} disabled={edits[item.url] === undefined} onClick={() => save(item)}>Save</button>
          </div>
        ))}
      </div>
      {items.length > 200 && <p style={{ fontSize: "0.72rem", color: C.subtle }}>Showing the first 200 of {items.length} — search to narrow down.</p>}
    </div>
  )
}

// ─────────────────────────────────────────────────────────── Activity (audit log)

function ActivityTab({ site }) {
  const [items, setItems] = useState([])
  const [error, setError] = useState("")
  useEffect(() => { seoApi.audit({ site, limit: 300 }).then(r => setItems(r.items || [])).catch(err => setError(errorMessage(err))) }, [site])
  return (
    <div style={s.cardFlat}>
      {error && <Notice tone="error">{error}</Notice>}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead><tr>{["When", "Who", "What", "Item"].map(h => <th key={h} style={s.th}>{h}</th>)}</tr></thead>
        <tbody>
          {!items.length && <tr><td style={{ ...s.td, color: C.subtle }} colSpan={4}>No activity yet.</td></tr>}
          {items.map((a, i) => (
            <tr key={i}>
              <td style={{ ...s.td, whiteSpace: "nowrap" }}>{a.at ? new Date(a.at).toLocaleString("en-GB") : ""}</td>
              <td style={s.td}>{a.user || "—"}</td>
              <td style={s.td}><code style={{ fontSize: "0.74rem" }}>{a.action}</code>{a.detail?.comment ? ` — “${a.detail.comment}”` : ""}</td>
              <td style={{ ...s.td, fontSize: "0.74rem" }}>{a.entity_type} {a.entity_id}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
