import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { RefreshCw, Save, Plus, Trash2, Building2, Mail, BellRing, Star, Undo2, CalendarClock, FileText, ExternalLink, Upload, Bot } from "lucide-react"
import BrevoSidebarLayout from "../components/BrevoSidebarLayout"
import { siteSettingsApi, mediaUploadsApi, seoApi } from "../lib/api"
import { C, s, Toast, useToast, Badge, PageHeader, Notice, Switch, FormRow } from "../components/adminUi"
import CancellationTermsEditor from "../components/CancellationTermsEditor"
import { formatDate } from "../utils/dates"

// Dates as DD/MM/YYYY (client request).
const fmtDay = (d) => formatDate(d, "—")

// Company & email settings (Database → Company & email settings). Each card
// is one key of the we_travel settings store (GET/PUT /settings/{key}).

const DEFAULT_TEAM_EMAIL = "info@artchitectours.com"
const UPCOMING_DAYS = 60
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const COMPANY_FIELDS = ["name", "legalName", "phone", "email", "address", "website", "license", "licenceNumber"]

// The two versions of the company details in use today (Nov 2026), so the
// client can pick one. `fill` is what "Use this version" puts in the form.
const COMPANY_VERSIONS = [
  {
    id: "emails",
    where: "Automatic emails (footer)",
    text: "Artchitectours S.L. · C/ Cifuentes 25, 08031 Barcelona, Spain · +34 93 178 00 20",
    fill: { legalName: "Artchitectours S.L.", address: "C/ Cifuentes 25, 08031 Barcelona, Spain", phone: "+34 93 178 00 20" },
  },
  {
    id: "website",
    where: "Contact page & privacy text",
    text: "Phone +34 935 196 690 · the privacy text names “Arquitectura Lúdica S.L.” (the website's search-engine data gives C/ Trafalgar 10, 2º Piso 2C, 08010 Barcelona)",
    fill: { legalName: "Arquitectura Lúdica S.L.", address: "C/ Trafalgar 10, 2º Piso 2C, 08010 Barcelona, Spain", phone: "+34 935 196 690" },
  },
]

function str(v) {
  return typeof v === "string" ? v : v == null ? "" : String(v)
}

// Keep every value in the shape this page edits, whatever the server sends.
const NORMALIZE = {
  company: (v) => Object.fromEntries(COMPANY_FIELDS.map(k => [k, str(v?.[k])])),
  notifications: (v) => {
    const list = Array.isArray(v?.teamEmails) ? v.teamEmails.map(e => str(e).trim()).filter(Boolean) : null
    return { teamEmails: list && list.length ? list : (v && Array.isArray(v.teamEmails) ? [] : [DEFAULT_TEAM_EMAIL]) }
  },
  reminders: (v) => ({ paymentEnabled: v?.paymentEnabled === true, departureEnabled: v?.departureEnabled === true }),
  // showTourReviews replaced includeTourReviews on 06/12 (default off now).
  reviews: (v) => ({ order: v?.order === "manual" ? "manual" : "newest", showTourReviews: v?.showTourReviews === true }),
  // Booking defaults (platform tests 25/11 #2.15): lead time + cancellation
  // table used for new trips / "Make your own trip" and on trip pages.
  booking: (v) => ({
    leadDays: Number.isFinite(Number(v?.leadDays)) && v?.leadDays !== "" && v?.leadDays != null ? Number(v.leadDays) : 90,
    // Balance due = departure date minus this many days (client feedback 26/11).
    balanceDueDays: Number.isFinite(Number(v?.balanceDueDays)) && v?.balanceDueDays !== "" && v?.balanceDueDays != null ? Number(v.balanceDueDays) : 30,
    cancellationTerms: Array.isArray(v?.cancellationTerms)
      ? v.cancellationTerms.map(r => ({ period: str(r?.period), charge: str(r?.charge) }))
      : DEFAULT_CANCELLATION_TERMS.map(r => ({ ...r })),
    cancellationNote: v && "cancellationNote" in v ? str(v.cancellationNote) : DEFAULT_CANCELLATION_NOTE,
    // QA 12/12 #3: the travel insurance clauses PDF linked from the insurance
    // add-on of the "Make your own trip" booking form ("" = none).
    insuranceClausesUrl: str(v?.insuranceClausesUrl),
  }),
}

const MAX_PDF_MB = 20

// Upload / replace / remove one PDF; the URL is kept in the section's draft
// and saved with the section's Save button.
function PdfField({ id, value, onChange, showToast }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const pick = async (e) => {
    const file = e.target.files?.[0]
    if (inputRef.current) inputRef.current.value = ""
    if (!file) return
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "")
    const sizeMb = (file.size || 0) / (1024 * 1024)
    if (!isPdf) { showToast(`Unsupported format (${file.name}). Upload a PDF file.`, false); return }
    if (sizeMb > MAX_PDF_MB) { showToast(`File too large (${sizeMb.toFixed(1)} MB). PDFs can be at most ${MAX_PDF_MB} MB.`, false); return }
    setBusy(true)
    try {
      const { url } = await mediaUploadsApi.uploadFile(file)
      onChange(url)
      showToast("PDF uploaded — click Save to publish it")
    } catch (err) {
      showToast(`PDF upload failed: ${err?.message || "unknown error"}`, false)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      {value ? (
        <a href={value} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.8rem", fontWeight: 600, color: C.primary, maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <FileText size={15} /> {decodeURIComponent(value.split("/").pop() || "Insurance clauses.pdf")} <ExternalLink size={12} />
        </a>
      ) : (
        <span style={{ fontSize: "0.8rem", color: C.subtle }}>No PDF — the website shows “Insurance clauses available on request”.</span>
      )}
      <input ref={inputRef} id={id} type="file" accept="application/pdf,.pdf" hidden onChange={pick} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} style={{ ...s.btnGhost, display: "inline-flex", alignItems: "center", gap: 6 }}>
        <Upload size={14} /> {busy ? "Uploading…" : value ? "Replace PDF" : "Upload PDF"}
      </button>
      {value && !busy && (
        <button type="button" onClick={() => onChange("")} style={{ background: "none", border: "none", color: C.red, fontWeight: 600, fontSize: "0.78rem", cursor: "pointer", fontFamily: "inherit" }}>
          Remove
        </button>
      )}
    </div>
  )
}

const DEFAULT_CANCELLATION_TERMS = [
  { period: "More than 90 days", charge: "15%" },
  { period: "65 to 90 days", charge: "25%" },
  { period: "32 to 64 days", charge: "75%" },
  { period: "15 to 31 days", charge: "85%" },
  { period: "7 to 14 days", charge: "95%" },
  { period: "Less than 7 days", charge: "100%" },
]
const DEFAULT_CANCELLATION_NOTE = "*Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full/partial refunds under service provider conditions."

function errorText(e) {
  if (e?.status === 404) return "Not available on the server yet (404) — the backend update must be deployed first."
  if (e?.status === 401 || e?.status === 403) return "Your account is not allowed to change these settings (admin only)."
  return e?.message || "Request failed"
}

// One settings key: loads it, keeps a draft, saves it.
function useSetting(key) {
  const normalize = NORMALIZE[key]
  const [state, setState] = useState(() => ({ loading: true, error: "", missing: false, saved: normalize(null) }))
  const [draft, setDraft] = useState(() => normalize(null))
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setState(st => ({ ...st, loading: true, error: "" }))
    siteSettingsApi.get(key)
      .then(res => {
        const value = normalize(res && typeof res === "object" && "value" in res ? res.value : res)
        setState({ loading: false, error: "", missing: false, saved: value })
        setDraft(value)
      })
      .catch(e => {
        if (e?.status === 404) {
          // Never saved yet (or the server has no settings yet): show the defaults.
          const value = normalize(null)
          setState({ loading: false, error: "", missing: true, saved: value })
          setDraft(value)
        } else {
          setState(st => ({ ...st, loading: false, error: errorText(e) }))
        }
      })
  }, [key, normalize])

  useEffect(() => { load() }, [load])

  const save = useCallback((value) => {
    setSaving(true)
    return siteSettingsApi.update(key, value)
      .then(res => {
        const next = normalize(res && typeof res === "object" && "value" in res ? res.value : value)
        setState({ loading: false, error: "", missing: false, saved: next })
        setDraft(next)
        return next
      })
      .finally(() => setSaving(false))
  }, [key, normalize])

  const dirty = JSON.stringify(draft) !== JSON.stringify(state.saved)
  return { ...state, draft, setDraft, save, saving, dirty, reload: load }
}

function fmtMoney(amount, currency) {
  if (amount === null || amount === undefined || amount === "") return "—"
  const n = Number(amount)
  if (!Number.isFinite(n)) return str(amount)
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: str(currency || "EUR").toUpperCase() }).format(n)
  } catch {
    return `${n.toFixed(2)} ${str(currency)}`.trim()
  }
}

function SectionCard({ id, icon: Icon, title, subtitle, children, status }) {
  return (
    <section id={id} style={{ ...s.card, scrollMarginTop: 16 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: "#EEF6FF", color: C.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={17} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 style={{ margin: "0 0 3px", fontSize: "0.98rem", fontWeight: 700, color: C.dark, fontFamily: "inherit" }}>{title}</h2>
          {subtitle && <div style={{ fontSize: "0.78rem", color: C.muted, lineHeight: 1.5 }}>{subtitle}</div>}
        </div>
        {status}
      </div>
      {children}
    </section>
  )
}

/**
 * SEO Management Phase 1 — extra robots.txt rules per website. Only used on
 * the production domain (VITE_SEO_INDEXABLE + the VITE_SITE_URL host); every
 * other host (the *.vercel.app alias, previews) always answers disallow-all.
 */
function RobotsCard({ showToast }) {
  const [value, setValue] = useState(null)
  const [saved, setSaved] = useState(null)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    seoApi.getSettings()
      .then(v => { setValue(v); setSaved(v) })
      .catch(err => setError(err?.status === 404 ? "The server does not have the SEO Management update yet." : (err?.message || "error")))
  }, [])
  const dirty = value && saved && JSON.stringify(value) !== JSON.stringify(saved)
  const save = () => {
    setSaving(true)
    seoApi.saveSettings(value)
      .then(v => { setValue(v); setSaved(v); showToast("robots.txt rules saved — live within the hour (robots.txt is cached 1 h).") })
      .catch(err => showToast(err?.message || "Save failed", false))
      .finally(() => setSaving(false))
  }
  return (
    <SectionCard id="robots" icon={Bot} title="Search engines — robots.txt" subtitle="Extra rules added to each website's robots.txt (after the built-in rules, which already keep login, booking and payment pages out). Previews and the *.vercel.app addresses are never indexed, whatever is typed here.">
      {error && <Notice tone="error">Could not load the robots.txt rules: {error}</Notice>}
      {!value && !error && <div style={{ fontSize: "0.78rem", color: C.subtle }}>Loading…</div>}
      {value && (
        <>
          {[["trips", "Trips website"], ["tours", "Tours website"]].map(([site, label]) => (
            <FormRow key={site} label={label} hint="One rule per line, e.g. “Disallow: /private/” or a block starting with “User-agent: GPTBot”. Sitemap lines are added automatically.">
              <textarea
                data-testid={`robots-${site}`}
                style={{ ...s.textarea, minHeight: 80, fontFamily: "monospace", fontSize: "0.78rem" }}
                value={value[site]?.robotsExtra || ""}
                placeholder="No extra rules"
                onChange={e => setValue(v => ({ ...v, [site]: { ...(v[site] || {}), robotsExtra: e.target.value } }))}
              />
            </FormRow>
          ))}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" disabled={!dirty || saving} onClick={() => setValue(saved)} style={s.btnGhost}><Undo2 size={14} /> Discard changes</button>
            <button type="button" disabled={!dirty || saving} onClick={save} style={{ ...s.btnPrimary, opacity: dirty ? 1 : 0.55 }}><Save size={14} /> {saving ? "Saving…" : dirty ? "Save" : "Saved"}</button>
          </div>
        </>
      )}
    </SectionCard>
  )
}

function LoadState({ setting, label }) {
  if (setting.loading) return <div style={{ fontSize: "0.78rem", color: C.subtle, marginBottom: 12 }}>Loading…</div>
  if (setting.error) {
    return (
      <Notice tone="error" action={<button type="button" onClick={setting.reload} style={s.btnGhost}>Retry</button>}>
        Could not load the {label}: {setting.error}
      </Notice>
    )
  }
  if (setting.missing) {
    return <div style={{ fontSize: "0.74rem", color: C.subtle, marginBottom: 12 }}>Not saved yet — showing the defaults.</div>
  }
  return null
}

function SaveBar({ setting, onSave, onDiscard, disabled, hint }) {
  // A value never saved on the server can be saved as-is (e.g. the defaults).
  const canSave = !disabled && !setting.saving && !setting.loading && !setting.error && (setting.dirty || setting.missing)
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
      {hint && <span style={{ marginRight: "auto", fontSize: "0.72rem", color: C.subtle }}>{hint}</span>}
      {setting.dirty && !setting.saving && (
        <button type="button" onClick={onDiscard} style={s.btnGhost}><Undo2 size={14} /> Discard changes</button>
      )}
      <button type="button" onClick={onSave} disabled={!canSave} style={{ ...s.btnPrimary, opacity: canSave ? 1 : 0.55 }}>
        <Save size={14} /> {setting.saving ? "Saving…" : (setting.dirty || setting.missing) ? "Save" : "Saved"}
      </button>
    </div>
  )
}

export default function SiteSettingsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [toast, showToast, closeToast] = useToast()

  const company = useSetting("company")
  const notifications = useSetting("notifications")
  const reminders = useSetting("reminders")
  const reviews = useSetting("reviews")
  const booking = useSetting("booking")

  const [upcoming, setUpcoming] = useState({ loading: true, error: "", missing: false, rows: [] })
  const loadUpcoming = useCallback(() => {
    setUpcoming(u => ({ ...u, loading: true, error: "" }))
    siteSettingsApi.upcomingReminders(UPCOMING_DAYS)
      .then(res => {
        const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setUpcoming({ loading: false, error: "", missing: false, rows })
      })
      .catch(e => setUpcoming({ loading: false, error: e?.status === 404 ? "" : errorText(e), missing: e?.status === 404, rows: [] }))
  }, [])
  useEffect(() => { loadUpcoming() }, [loadUpcoming])

  const refreshAll = () => {
    company.reload(); notifications.reload(); reminders.reload(); reviews.reload(); booking.reload(); loadUpcoming()
  }

  // /site-settings#reviews-order (link from Content → Reviews) scrolls to that card.
  const scrolled = useRef(false)
  const anyLoading = company.loading || notifications.loading || reminders.loading || reviews.loading
  useEffect(() => {
    if (scrolled.current || anyLoading || !location.hash) return
    scrolled.current = true
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [anyLoading, location.hash])

  const serverMissing = [company, notifications, reminders, reviews].every(x => x.missing) && upcoming.missing

  // ── a) Company ──
  const companyErrors = useMemo(() => {
    const d = company.draft
    const errs = {}
    if (d.email.trim() && !EMAIL_RE.test(d.email.trim())) errs.email = "Enter a valid email address."
    if (d.website.trim() && !/^https?:\/\/[^\s.]+\.\S+$/i.test(d.website.trim())) errs.website = "Enter the full address, starting with https://"
    return errs
  }, [company.draft])

  const setCompanyField = (k, v) => company.setDraft(d => ({ ...d, [k]: v }))
  const applyVersion = (version) => company.setDraft(d => ({
    ...d,
    ...version.fill,
    name: d.name.trim() ? d.name : "Artchitectours",
    email: d.email.trim() ? d.email : DEFAULT_TEAM_EMAIL,
  }))
  const saveCompany = () => {
    if (Object.keys(companyErrors).length) { showToast("Check the highlighted fields", false); return }
    const value = Object.fromEntries(COMPANY_FIELDS.map(k => [k, company.draft[k].trim()]))
    company.save(value)
      .then(() => showToast("Company details saved"))
      .catch(e => showToast(errorText(e), false))
  }

  // ── b) Notification recipients ──
  const [newEmail, setNewEmail] = useState("")
  const [emailError, setEmailError] = useState("")
  const teamEmails = notifications.draft.teamEmails
  const addEmail = () => {
    const email = newEmail.trim()
    if (!email) return
    if (!EMAIL_RE.test(email)) { setEmailError("Enter a valid email address."); return }
    if (teamEmails.some(e => e.toLowerCase() === email.toLowerCase())) { setEmailError("This address is already in the list."); return }
    notifications.setDraft(d => ({ ...d, teamEmails: [...d.teamEmails, email] }))
    setNewEmail("")
    setEmailError("")
  }
  const removeEmail = (email) => notifications.setDraft(d => ({ ...d, teamEmails: d.teamEmails.filter(e => e !== email) }))
  const saveNotifications = () => {
    if (!teamEmails.length) { showToast("Add at least one address", false); return }
    notifications.save({ teamEmails })
      .then(() => showToast("Notification recipients saved"))
      .catch(e => showToast(errorText(e), false))
  }

  // ── c) Reminders (switches save straight away) ──
  const toggleReminder = (field, next, label) => {
    if (next && !window.confirm(`Turn on ${label.toLowerCase()}?\n\nFrom now on the booking contacts in the list below will receive this automatic email. Check the list first.`)) return
    const value = { ...reminders.saved, [field]: next }
    reminders.setDraft(value)
    reminders.save(value)
      .then(() => { showToast(`${label} ${next ? "turned on" : "turned off"}`); loadUpcoming() })
      .catch(e => { reminders.setDraft(reminders.saved); showToast(errorText(e), false) })
  }

  const upcomingRows = useMemo(
    () => [...upcoming.rows].sort((a, b) => str(a.sendOn).localeCompare(str(b.sendOn)) || str(a.bookingRef).localeCompare(str(b.bookingRef))),
    [upcoming.rows],
  )

  // ── d) Reviews order ──
  const saveReviews = () => {
    reviews.save({ order: reviews.draft.order, showTourReviews: reviews.draft.showTourReviews === true })
      .then(v => showToast(v.order === "manual" ? "Reviews now follow your manual order" : "Reviews now show newest first"))
      .catch(e => showToast(errorText(e), false))
  }
  const openReviewsManager = () => {
    try { localStorage.setItem("artch.content_module", "trips") } catch { /* ignore */ }
    navigate("/content/reviews")
  }

  // ── e) Booking defaults ──
  const bookingErrors = useMemo(() => {
    const d = booking.draft
    const errs = {}
    const lead = Number(d.leadDays)
    if (!Number.isFinite(lead) || lead < 0 || lead > 730 || !Number.isInteger(lead)) errs.leadDays = "Enter a whole number of days (0–730)."
    const balanceDays = Number(d.balanceDueDays)
    if (d.balanceDueDays === "" || !Number.isFinite(balanceDays) || balanceDays < 0 || balanceDays > 365 || !Number.isInteger(balanceDays)) errs.balanceDueDays = "Enter a whole number of days (0–365)."
    if (d.cancellationTerms.some(r => !r.period.trim() || !r.charge.trim())) errs.terms = "Fill in both columns of every row (or remove the empty row)."
    return errs
  }, [booking.draft])
  const saveBooking = () => {
    if (Object.keys(bookingErrors).length) { showToast("Check the booking defaults", false); return }
    const d = booking.draft
    booking.save({
      leadDays: Number(d.leadDays),
      balanceDueDays: Number(d.balanceDueDays),
      cancellationTerms: d.cancellationTerms.map(r => ({ period: r.period.trim(), charge: r.charge.trim() })),
      cancellationNote: d.cancellationNote.trim(),
      insuranceClausesUrl: str(d.insuranceClausesUrl).trim(),
    })
      .then(() => showToast("Booking defaults saved"))
      .catch(e => showToast(errorText(e), false))
  }

  const reminderRows = [
    { field: "paymentEnabled", label: "Payment reminders", title: "Payment reminders (7 days before a payment is due)", help: "Emails the booking contact 7 days before each pending payment (deposit or instalment) is due." },
    { field: "departureEnabled", label: "Pre-departure reminders", title: "Pre-departure reminders (7 days before departure)", help: "Emails the booking contact 7 days before the trip starts." },
  ]

  return (
    <BrevoSidebarLayout activeId="site-settings">
      <Toast {...toast} onClose={closeToast} />
      <div style={{ maxWidth: 1000 }}>
        <PageHeader
          title="Company & email settings"
          subtitle="Company details for the automatic emails, who receives website enquiries, automatic reminders, the booking defaults (lead time, cancellation table) and the order of the reviews on the trips website."
          action={<button type="button" onClick={refreshAll} style={s.btnGhost}><RefreshCw size={14} /> Refresh</button>}
        />

        {serverMissing && (
          <Notice tone="warn">
            These settings are not available on the server yet. You can review the defaults below; saving will work once the backend update is deployed.
          </Notice>
        )}

        {/* a) Company details */}
        <SectionCard id="company" icon={Building2} title="Company details" subtitle="Used in the footer of every automatic email (booking confirmations, payment emails, PDF downloads…).">
          <LoadState setting={company} label="company details" />
          <div style={{ padding: "12px 14px", borderRadius: 6, background: "#FBF7EE", border: "1px solid #FAE6B8", color: "#875F10", fontSize: "0.78rem", lineHeight: 1.5, marginBottom: 18 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Two versions are in use today — choose one and save it here:</div>
            {COMPANY_VERSIONS.map(v => (
              <div key={v.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "6px 0", borderTop: "1px dashed #F3DDA6" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{v.where}:</strong> {v.text}
                </div>
                <button type="button" onClick={() => applyVersion(v)} disabled={company.loading} style={{ ...s.btnGhost, height: 28, fontSize: "0.7rem", flexShrink: 0 }}>Use this version</button>
              </div>
            ))}
            <div style={{ paddingTop: 6, borderTop: "1px dashed #F3DDA6" }}>
              <strong>Licence number — three different numbers are in use today:</strong> GC-002148 (Trips footer and Legal note), GC-002939 (About → Booking conditions), GC-002758 (email footer). Enter the right one in “Licence number” below: every one of those places then shows it. Until it is set, each keeps the number it shows today.
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", columnGap: 16 }}>
            <FormRow label="Company name (brand)">
              <input style={s.input} value={company.draft.name} onChange={e => setCompanyField("name", e.target.value)} placeholder="Artchitectours" />
            </FormRow>
            <FormRow label="Legal name">
              <input style={s.input} value={company.draft.legalName} onChange={e => setCompanyField("legalName", e.target.value)} placeholder="e.g. Artchitectours S.L." />
            </FormRow>
            <FormRow label="Phone">
              <input style={s.input} value={company.draft.phone} onChange={e => setCompanyField("phone", e.target.value)} placeholder="+34 …" />
            </FormRow>
            <FormRow label="Email" hint={companyErrors.email}>
              <input type="email" style={{ ...s.input, borderColor: companyErrors.email ? C.red : C.border }} value={company.draft.email} onChange={e => setCompanyField("email", e.target.value)} placeholder={DEFAULT_TEAM_EMAIL} />
            </FormRow>
            <FormRow label="Address">
              <input style={s.input} value={company.draft.address} onChange={e => setCompanyField("address", e.target.value)} placeholder="Street, postcode, city, country" />
            </FormRow>
            <FormRow label="Website" hint={companyErrors.website}>
              <input style={{ ...s.input, borderColor: companyErrors.website ? C.red : C.border }} value={company.draft.website} onChange={e => setCompanyField("website", e.target.value)} placeholder="https://www.artchitectours.com" />
            </FormRow>
          </div>
          <FormRow label="Licence number" hint="The travel agency licence number (e.g. GC-002148), one value for the whole platform: Trips footer, Legal note, About → Booking conditions ({licence} in the texts) and the email footer. Empty = each place keeps the number it shows today.">
            <input style={s.input} value={company.draft.licenceNumber} onChange={e => setCompanyField("licenceNumber", e.target.value)} placeholder="e.g. GC-002148" />
          </FormRow>
          <FormRow label="Licence text (email footer)" hint="e.g. “Official License: GC-002758 · Licensed & Insured Architectural Travel Operator”. Shown under the company details in the emails; when a licence number is set above, the code in this text is replaced by it.">
            <textarea style={{ ...s.textarea, minHeight: 64 }} value={company.draft.license} onChange={e => setCompanyField("license", e.target.value)} />
          </FormRow>
          <SaveBar setting={company} onSave={saveCompany} onDiscard={() => company.setDraft(company.saved)} />
        </SectionCard>

        {/* b) Team notification recipients */}
        <SectionCard id="notifications" icon={Mail} title="Who receives contact-form enquiries" subtitle="Every enquiry sent from the trips website's contact form is emailed to these addresses.">
          <LoadState setting={notifications} label="notification recipients" />
          {teamEmails.length === 0 ? (
            <Notice tone="warn">No address yet — add at least one, otherwise nobody is notified of new enquiries.</Notice>
          ) : (
            <ul style={{ listStyle: "none", margin: "0 0 14px", padding: 0, border: `1px solid ${C.border}`, borderRadius: 6 }}>
              {teamEmails.map((email, i) => (
                <li key={email} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderTop: i ? `1px solid ${C.bg}` : "none", fontSize: "0.82rem", color: C.dark }}>
                  <Mail size={14} color={C.subtle} />
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{email}</span>
                  <button type="button" onClick={() => removeEmail(email)} style={{ ...s.btnIcon, color: C.red }} title={`Remove ${email}`} aria-label={`Remove ${email}`}>
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}>
              <input
                type="email"
                value={newEmail}
                onChange={e => { setNewEmail(e.target.value); if (emailError) setEmailError("") }}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addEmail() } }}
                placeholder="name@artchitectours.com"
                aria-label="Email address to add"
                style={{ ...s.input, borderColor: emailError ? C.red : C.border }}
              />
              {emailError && <div style={{ fontSize: "0.72rem", color: C.redText, marginTop: 4 }}>{emailError}</div>}
            </div>
            <button type="button" onClick={addEmail} disabled={!newEmail.trim()} style={{ ...s.btnGhost, height: 40 }}><Plus size={14} /> Add</button>
          </div>
          <SaveBar setting={notifications} onSave={saveNotifications} onDiscard={() => { notifications.setDraft(notifications.saved); setEmailError("") }} disabled={!teamEmails.length} hint={`Default: ${DEFAULT_TEAM_EMAIL}`} />
        </SectionCard>

        {/* c) Automatic reminders */}
        <SectionCard id="reminders" icon={BellRing} title="Automatic reminders" subtitle="Both are OFF by default. While a switch is off, nothing is sent. The reminder texts can be edited in Email templates.">
          <LoadState setting={reminders} label="reminder settings" />
          <div style={{ display: "grid", gap: 10, marginBottom: 20 }}>
            {reminderRows.map(r => {
              const on = reminders.draft[r.field]
              return (
                <div key={r.field} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", border: `1px solid ${C.border}`, borderRadius: 8, background: on ? "#F0FDF4" : C.white }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "0.84rem", fontWeight: 600, color: C.dark }}>{r.title}</div>
                    <div style={{ fontSize: "0.74rem", color: C.muted, marginTop: 2, lineHeight: 1.45 }}>{r.help}</div>
                  </div>
                  <Badge color={on ? "green" : "gray"}>{on ? "On" : "Off — nothing is sent"}</Badge>
                  <Switch
                    checked={on}
                    disabled={reminders.loading || reminders.saving || !!reminders.error}
                    onChange={next => toggleReminder(r.field, next, r.label)}
                    title={on ? `Turn off ${r.label.toLowerCase()}` : `Turn on ${r.label.toLowerCase()}`}
                  />
                </div>
              )
            })}
          </div>

          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: "0.86rem", fontWeight: 700, color: C.dark }}>Who would receive a reminder in the next {UPCOMING_DAYS} days</div>
              <div style={{ fontSize: "0.72rem", color: C.subtle }}>Shown whether the switches are on or off, so you can check who would be emailed before switching them on.</div>
            </div>
            <button type="button" onClick={loadUpcoming} disabled={upcoming.loading} style={{ ...s.btnGhost, height: 30 }}><RefreshCw size={13} /> Refresh list</button>
          </div>
          {upcoming.error && (
            <Notice tone="error" action={<button type="button" onClick={loadUpcoming} style={s.btnGhost}>Retry</button>}>
              Could not load the upcoming reminders: {upcoming.error}
            </Notice>
          )}
          <div style={s.cardFlat}>
            {upcoming.loading ? (
              <div style={{ padding: 28, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>Loading…</div>
            ) : upcoming.missing ? (
              <div style={{ padding: 28, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>This list appears once the server update is deployed.</div>
            ) : upcomingRows.length === 0 ? (
              <div style={{ padding: 28, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>
                {upcoming.error ? "—" : `Nobody would receive a reminder in the next ${UPCOMING_DAYS} days.`}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={s.th}>Type</th>
                      <th style={s.th}>Booking ref</th>
                      <th style={s.th}>Trip</th>
                      <th style={s.th}>Contact</th>
                      <th style={s.th}>Send date</th>
                      <th style={s.th}>Due / departure</th>
                      <th style={{ ...s.th, textAlign: "right" }}>Amount</th>
                      <th style={s.th}>Already sent?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingRows.map((r, i) => {
                      const isPayment = r.type === "payment"
                      return (
                        <tr key={`${r.type}-${r.bookingId || r.bookingRef || i}-${r.dueDate || i}`}>
                          <td style={s.td}><Badge color={isPayment ? "blue" : "purple"}>{isPayment ? "Payment" : "Pre-departure"}</Badge></td>
                          <td style={{ ...s.td, fontWeight: 600, color: C.dark, whiteSpace: "nowrap" }}>{r.bookingRef || "—"}</td>
                          <td style={s.td}>{r.tripName || "—"}</td>
                          <td style={s.td}>
                            <div style={{ color: C.dark }}>{r.contactName || "—"}</div>
                            {r.contactEmail && <div style={{ fontSize: "0.72rem", color: C.subtle }}>{r.contactEmail}</div>}
                          </td>
                          <td style={{ ...s.td, whiteSpace: "nowrap" }}>{fmtDay(r.sendOn)}</td>
                          <td style={{ ...s.td, whiteSpace: "nowrap" }}>{fmtDay(r.dueDate)}</td>
                          <td style={{ ...s.td, textAlign: "right", whiteSpace: "nowrap" }}>{isPayment ? fmtMoney(r.amount, r.currency) : "—"}</td>
                          <td style={s.td}>{r.alreadySent ? <Badge color="green">Sent</Badge> : <Badge>Not yet</Badge>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </SectionCard>

        {/* e) Booking defaults (platform tests 25/11 #2.15) */}
        <SectionCard id="booking-defaults" icon={CalendarClock} title="Booking defaults" subtitle="Lead time and cancellation table used by default: prefilled on new “Make your own trip” trips, used by trips that have no policy of their own, and shown on the trips website (Price / Terms).">
          <LoadState setting={booking} label="booking defaults" />
          <FormRow label="Booking lead time (days)" hint="Bookings close this many days before departure. Default 90.">
            <input
              id="booking-lead-days"
              type="number"
              min={0}
              max={730}
              value={booking.draft.leadDays}
              onChange={e => booking.setDraft(d => ({ ...d, leadDays: e.target.value === "" ? "" : Number(e.target.value) }))}
              aria-label="Booking lead time (days)"
              style={{ ...s.input, width: 120 }}
            />
            {bookingErrors.leadDays && <div style={{ fontSize: "0.74rem", color: C.red, marginTop: 4 }}>{bookingErrors.leadDays}</div>}
          </FormRow>
          <FormRow label="Balance due (days before departure)" hint="The balance of a booking is due this many days before departure (never before the booking date). The deposit is due at booking. Default 30.">
            <input
              id="booking-balance-due-days"
              type="number"
              min={0}
              max={365}
              value={booking.draft.balanceDueDays}
              onChange={e => booking.setDraft(d => ({ ...d, balanceDueDays: e.target.value === "" ? "" : Number(e.target.value) }))}
              aria-label="Balance due (days before departure)"
              style={{ ...s.input, width: 120 }}
            />
            {bookingErrors.balanceDueDays && <div style={{ fontSize: "0.74rem", color: C.red, marginTop: 4 }}>{bookingErrors.balanceDueDays}</div>}
          </FormRow>
          <div style={{ fontSize: "0.8rem", fontWeight: 600, color: C.dark, margin: "6px 0 8px" }}>Cancellation policy</div>
          <CancellationTermsEditor
            idPrefix="settings-cancel"
            terms={booking.draft.cancellationTerms}
            note={booking.draft.cancellationNote}
            onChange={patch => booking.setDraft(d => ({ ...d, ...patch }))}
          />
          {bookingErrors.terms && <div style={{ fontSize: "0.74rem", color: C.red, marginTop: 6 }}>{bookingErrors.terms}</div>}
          <div style={{ marginTop: 16 }}>
            <FormRow label="Insurance clauses (PDF)" hint="Linked from the Travel insurance add-on (category “Insurance”) of the “Make your own trip” booking form. Upload the PDF, then click Save.">
              <PdfField
                id="booking-insurance-clauses"
                value={booking.draft.insuranceClausesUrl}
                onChange={url => booking.setDraft(d => ({ ...d, insuranceClausesUrl: url }))}
                showToast={showToast}
              />
            </FormRow>
          </div>
          <SaveBar
            setting={booking}
            onSave={saveBooking}
            onDiscard={() => booking.setDraft(booking.saved)}
            disabled={Object.keys(bookingErrors).length > 0}
            hint={<button type="button" onClick={() => booking.setDraft(NORMALIZE.booking(null))} style={{ background: "none", border: "none", padding: 0, color: C.primary, fontWeight: 600, fontSize: "0.74rem", cursor: "pointer", fontFamily: "inherit" }}>Reset to the Booking conditions table</button>}
          />
        </SectionCard>

        {/* d) Reviews order */}
        <SectionCard id="reviews-order" icon={Star} title="Reviews order on the website" subtitle="Order of the reviews in the Reviews section of the trips website.">
          <LoadState setting={reviews} label="reviews order" />
          <div role="radiogroup" aria-label="Reviews order" style={{ display: "grid", gap: 8, marginBottom: 8 }}>
            {[
              { value: "newest", label: "Newest first (by review date)", help: "The most recent reviews (by month and year) are shown first. Default." },
              { value: "manual", label: "Manual order (drag and drop in Content → Reviews)", help: "The website follows the order you set by dragging the reviews." },
            ].map(opt => {
              const checked = reviews.draft.order === opt.value
              return (
                <label key={opt.value} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", border: `1px solid ${checked ? C.primary : C.border}`, background: checked ? "#EEF6FF" : C.white, borderRadius: 8, cursor: "pointer" }}>
                  <input type="radio" name="reviews-order" value={opt.value} checked={checked} onChange={() => reviews.setDraft(d => ({ ...d, order: opt.value }))} style={{ marginTop: 3 }} />
                  <span>
                    <span style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, color: C.dark }}>{opt.label}</span>
                    <span style={{ display: "block", fontSize: "0.74rem", color: C.muted, marginTop: 2 }}>{opt.help}</span>
                  </span>
                </label>
              )
            })}
          </div>
          {/* The Tours site testimonials can also appear on the trips website —
              off since the client's 06/12 request ("display only travel reviews"). */}
          <label style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", border: `1px solid ${C.border}`, background: C.white, borderRadius: 8, cursor: "pointer", marginBottom: 8 }}>
            <input
              type="checkbox"
              checked={reviews.draft.showTourReviews === true}
              onChange={e => reviews.setDraft(d => ({ ...d, showTourReviews: e.target.checked }))}
              style={{ marginTop: 3 }}
            />
            <span>
              <span style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, color: C.dark }}>Also show the Tours reviews</span>
              <span style={{ display: "block", fontSize: "0.74rem", color: C.muted, marginTop: 2 }}>Off: the trips Reviews section shows only the travel reviews of Content → Reviews (the client's choice, 06/12). On: the testimonials entered for the Tours website are added, ordered by the date they were entered. No date is displayed on the website either way.</span>
            </span>
          </label>
          <SaveBar
            setting={reviews}
            onSave={saveReviews}
            onDiscard={() => reviews.setDraft(reviews.saved)}
            hint={<button type="button" onClick={openReviewsManager} style={{ background: "none", border: "none", padding: 0, color: C.primary, fontWeight: 600, fontSize: "0.74rem", cursor: "pointer", fontFamily: "inherit" }}>Open Content → Reviews</button>}
          />
        </SectionCard>

        <RobotsCard showToast={showToast} />
      </div>
    </BrevoSidebarLayout>
  )
}
