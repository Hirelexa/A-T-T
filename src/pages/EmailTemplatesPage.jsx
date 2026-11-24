import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { Save, RotateCcw, Send, RefreshCw, Bold, Italic, Underline, Heading3, Heading4, Pilcrow, Link2, List, ListOrdered, Quote, CornerDownLeft, Mail, Users } from "lucide-react"
import BrevoSidebarLayout from "../components/BrevoSidebarLayout"
import { emailTemplatesApi, authApi } from "../lib/api"
import { C, s, Toast, useToast, Badge, PageHeader, Notice, Switch } from "../components/adminUi"

const LANGS = [
  { code: "en", short: "EN", label: "English" },
  { code: "es", short: "ES", label: "Español" },
  { code: "fr", short: "FR", label: "Français" },
]

const RECIPIENT_LABEL = {
  customer: "The customer (traveller / person who filled the form)",
  team: "The Artchitectours team (internal notification)",
}

// Formatting helpers for the HTML body textarea: [label, icon, before, after].
// Only these tags survive the server-side sanitizer.
const FORMAT_BUTTONS = [
  ["Bold", Bold, "<strong>", "</strong>"],
  ["Italic", Italic, "<em>", "</em>"],
  ["Underline", Underline, "<u>", "</u>"],
  ["Heading", Heading3, "<h3>", "</h3>"],
  ["Subheading", Heading4, "<h4>", "</h4>"],
  ["Paragraph", Pilcrow, "<p>", "</p>"],
  ["Link", Link2, '<a href="https://">', "</a>"],
  ["Bulleted list", List, "<ul>\n  <li>", "</li>\n</ul>"],
  ["Numbered list", ListOrdered, "<ol>\n  <li>", "</li>\n</ol>"],
  ["Quote", Quote, "<blockquote>", "</blockquote>"],
  ["Line break", CornerDownLeft, "<br>", ""],
]

const ALLOWED_TAGS = new Set(["p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "a", "h3", "h4", "blockquote"])

// Tags in the draft that the server would strip when saving.
function disallowedTags(html) {
  const out = new Set()
  for (const m of String(html || "").matchAll(/<\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/g)) {
    const tag = m[1].toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) out.add(tag)
  }
  return [...out]
}

// `source` returned by the preview endpoint
const PREVIEW_SOURCE = {
  "built-in": { label: "Built-in design — what is sent today", color: "purple" },
  default: { label: "Default text — what is sent today", color: "gray" },
  custom: { label: "Your saved text — what is sent today", color: "blue" },
  draft: { label: "Unsaved draft", color: "yellow" },
  disabled: { label: "Disabled — not sent in this language", color: "red" },
}

const VAR_RE = /\{([a-zA-Z0-9_]+)\}/g

function usedVariables(text) {
  const out = new Set()
  for (const m of String(text || "").matchAll(VAR_RE)) out.add(m[1])
  return out
}

function langStatus(tpl, code) {
  const l = tpl?.languages?.[code]
  if (!l) return { customized: false, enabled: true }
  return { customized: !!l.customized, enabled: l.enabled !== false }
}

function LangBadge({ short, status }) {
  const title = `${short}: ${status.customized ? "customized text" : "default text"}${status.enabled ? "" : " — disabled (not sent)"}`
  const style = status.enabled
    ? status.customized
      ? { background: "#DBEAFE", color: "#1E40AF", border: "1px solid #BFDBFE" }
      : { background: "#fff", color: C.muted, border: `1px solid ${C.border}` }
    : { background: C.redBg, color: C.redText, border: "1px solid #FCA5A5", textDecoration: "line-through" }
  return (
    <span title={title} style={{ ...style, fontSize: "0.62rem", fontWeight: 700, padding: "1px 5px", borderRadius: 4, letterSpacing: "0.03em" }}>
      {short}
    </span>
  )
}

export default function EmailTemplatesPage() {
  const [toast, showToast, closeToast] = useToast()

  const [templates, setTemplates] = useState([])
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState("")

  const [selectedKey, setSelectedKey] = useState(null)
  const [lang, setLang] = useState("en")

  const [detail, setDetail] = useState(null) // server state for selectedKey + lang
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState("")
  const [draft, setDraft] = useState({ subject: "", bodyHtml: "", enabled: true })
  const [draftFor, setDraftFor] = useState("") // `${key}:${lang}` the draft belongs to

  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState("")

  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [testTo, setTestTo] = useState(() => authApi.getUser()?.email || "")
  const [testing, setTesting] = useState(false)

  const subjectRef = useRef(null)
  const bodyRef = useRef(null)
  const lastFocus = useRef("body")
  const detailSeq = useRef(0)
  const previewSeq = useRef(0)

  const template = useMemo(() => templates.find(tp => tp.key === selectedKey) || null, [templates, selectedKey])
  const currentId = selectedKey ? `${selectedKey}:${lang}` : ""
  const draftReady = !!selectedKey && draftFor === currentId && !!detail

  const textDirty = draftReady && (
    draft.subject !== (detail.subject || "") ||
    draft.bodyHtml !== (detail.bodyHtml || "")
  )
  const dirty = textDirty || (draftReady && draft.enabled !== (detail.enabled !== false))
  const builtinDesign = !!(detail?.builtinDesign ?? template?.builtinDesign)

  // ── Load the template list ──
  const loadList = useCallback(() => {
    setListLoading(true)
    setListError("")
    emailTemplatesApi.list()
      .then(res => {
        const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
        setTemplates(data)
        setSelectedKey(prev => (prev && data.some(tp => tp.key === prev)) ? prev : (data[0]?.key || null))
      })
      .catch(e => { setTemplates([]); setListError(e.message || "Could not load email templates") })
      .finally(() => setListLoading(false))
  }, [])

  useEffect(() => { loadList() }, [loadList])

  // The template + language on screen right now (read from async callbacks,
  // so a slow save/reset never overwrites the editor of another email).
  const currentIdRef = useRef("")
  currentIdRef.current = currentId

  // Keep the list badges in sync with what the server says.
  const syncListBadges = useCallback((data, key, code) => {
    setTemplates(prev => prev.map(tp => tp.key !== key ? tp : {
      ...tp,
      languages: {
        ...(tp.languages || {}),
        [code]: { ...(tp.languages?.[code] || {}), customized: !!data?.customized, enabled: data?.enabled !== false, subject: data?.subject || "" },
      },
    }))
  }, [])

  // ── Load one template in one language ──
  const applyDetail = useCallback((data, key, code) => {
    syncListBadges(data, key, code)
    if (currentIdRef.current !== `${key}:${code}`) return
    setDetail(data)
    setDraft({ subject: data?.subject || "", bodyHtml: data?.bodyHtml || "", enabled: data?.enabled !== false })
    setDraftFor(`${key}:${code}`)
  }, [syncListBadges])

  const loadDetail = useCallback(() => {
    if (!selectedKey) return
    const seq = ++detailSeq.current
    const key = selectedKey
    const code = lang
    setDetailLoading(true)
    setDetailError("")
    setPreview(null)
    setPreviewError("")
    emailTemplatesApi.get(key, code)
      .then(data => { if (seq === detailSeq.current) applyDetail(data, key, code) })
      .catch(e => {
        if (seq !== detailSeq.current) return
        setDetail(null)
        setDraftFor("")
        setDetailError(e.message || "Could not load this template")
      })
      .finally(() => { if (seq === detailSeq.current) setDetailLoading(false) })
  }, [selectedKey, lang, applyDetail])

  useEffect(() => { loadDetail() }, [loadDetail])

  // ── Live preview (debounced) ──
  // Without edits we ask for the email exactly as it is sent today (for
  // booking/payment emails that can be their richer built-in design); with
  // edits we send the draft so the preview follows the typing.
  useEffect(() => {
    if (!draftReady) return undefined
    const seq = ++previewSeq.current
    const key = selectedKey
    const code = lang
    const body = textDirty ? { subject: draft.subject, bodyHtml: draft.bodyHtml } : {}
    const handle = setTimeout(() => {
      setPreviewLoading(true)
      emailTemplatesApi.preview(key, code, body)
        .then(res => {
          if (seq !== previewSeq.current) return
          setPreview(res || null)
          setPreviewError("")
        })
        .catch(e => { if (seq === previewSeq.current) setPreviewError(e.message || "Preview unavailable") })
        .finally(() => { if (seq === previewSeq.current) setPreviewLoading(false) })
    }, 600)
    return () => clearTimeout(handle)
  }, [draftReady, selectedKey, lang, textDirty, draft.subject, draft.bodyHtml, detail])

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!dirty) return undefined
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [dirty])

  const confirmDiscard = () => !dirty || window.confirm("You have unsaved changes in this email. Discard them?")

  const selectTemplate = (key) => {
    if (key === selectedKey || !confirmDiscard()) return
    setSelectedKey(key)
  }

  const selectLang = (code) => {
    if (code === lang || !confirmDiscard()) return
    setLang(code)
  }

  // ── Editing helpers ──
  const insertIntoField = (field, before, after = "") => {
    const isSubject = field === "subject"
    const el = isSubject ? subjectRef.current : bodyRef.current
    const prop = isSubject ? "subject" : "bodyHtml"
    const value = draft[prop] || ""
    const start = el && typeof el.selectionStart === "number" ? el.selectionStart : value.length
    const end = el && typeof el.selectionEnd === "number" ? el.selectionEnd : value.length
    const selected = value.slice(start, end)
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    setDraft(d => ({ ...d, [prop]: next }))
    const caretStart = start + before.length
    const caretEnd = caretStart + selected.length
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      try { el.setSelectionRange(caretStart, caretEnd) } catch { /* ignore */ }
    })
  }

  const insertVariable = (name) => {
    insertIntoField(lastFocus.current === "subject" ? "subject" : "body", `{${name}}`)
  }

  const variables = useMemo(() => {
    const list = detail?.variables?.length ? detail.variables : (template?.variables || [])
    return Array.isArray(list) ? list : []
  }, [detail, template])

  const badTags = useMemo(() => (draftReady ? disallowedTags(draft.bodyHtml) : []), [draftReady, draft.bodyHtml])

  const unknownVars = useMemo(() => {
    if (!draftReady) return []
    const known = new Set(variables)
    const used = new Set([...usedVariables(draft.subject), ...usedVariables(draft.bodyHtml)])
    return [...used].filter(v => !known.has(v))
  }, [draftReady, variables, draft.subject, draft.bodyHtml])

  // ── Actions ──
  const handleSave = () => {
    if (!draftReady) return
    if (!draft.subject.trim()) { showToast("The subject can't be empty", false); return }
    if (!draft.bodyHtml.trim()) { showToast("The email body can't be empty", false); return }
    const key = selectedKey
    const code = lang
    setSaving(true)
    emailTemplatesApi.update(key, code, { subject: draft.subject, bodyHtml: draft.bodyHtml, enabled: draft.enabled })
      .then(data => {
        applyDetail(data, key, code)
        showToast("Email template saved")
      })
      .catch(e => showToast(e.message || "Save failed", false))
      .finally(() => setSaving(false))
  }

  const handleReset = () => {
    if (!draftReady) return
    const langLabel = LANGS.find(l => l.code === lang)?.label || lang
    if (!window.confirm(`Reset the ${langLabel} version of “${template?.name || selectedKey}” to the default text? Your customized subject and body will be lost.`)) return
    const key = selectedKey
    const code = lang
    setResetting(true)
    emailTemplatesApi.reset(key, code)
      .then(data => {
        applyDetail(data, key, code)
        showToast("Reset to the default text")
      })
      .catch(e => showToast(e.message || "Reset failed", false))
      .finally(() => setResetting(false))
  }

  const handleDiscard = () => {
    if (!detail) return
    setDraft({ subject: detail.subject || "", bodyHtml: detail.bodyHtml || "", enabled: detail.enabled !== false })
  }

  const handleTest = () => {
    const to = testTo.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { showToast("Enter a valid email address for the test", false); return }
    setTesting(true)
    // Unedited → the email exactly as it is sent today; edited → the draft.
    emailTemplatesApi.test(selectedKey, lang, textDirty ? { to, subject: draft.subject, bodyHtml: draft.bodyHtml } : { to })
      .then(res => {
        if (res?.sent) showToast(res.detail || `Test email sent to ${to}`)
        else showToast(res?.detail || "The test email could not be sent", false)
      })
      .catch(e => showToast(e.message || "The test email could not be sent", false))
      .finally(() => setTesting(false))
  }

  // ── Grouped list ──
  const groups = useMemo(() => {
    const map = new Map()
    for (const tp of templates) {
      const cat = tp.category || "Other"
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat).push(tp)
    }
    return [...map.entries()]
  }, [templates])

  const langLabel = LANGS.find(l => l.code === lang)?.label || lang

  return (
    <BrevoSidebarLayout activeId="email-templates">
      <Toast {...toast} onClose={closeToast} />
      <PageHeader
        title="Automatic email templates"
        subtitle="The emails the website sends by itself (booking confirmations, PDF downloads, payment reminders…). Edit the subject and text per language; the Artchitectours header, footer and styling are added automatically."
        action={<button type="button" onClick={loadList} style={s.btnGhost}><RefreshCw size={14} /> Refresh</button>}
      />

      {listError && (
        <Notice tone="error" action={<button type="button" onClick={loadList} style={s.btnGhost}>Retry</button>}>
          Email templates are not available right now: {listError}
        </Notice>
      )}

      <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
        {/* ── Template list ── */}
        <aside style={{ width: 290, flexShrink: 0, ...s.cardFlat, position: "sticky", top: 0, maxHeight: "calc(100vh - 140px)", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: "0.66rem", color: C.muted }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><LangBadge short="EN" status={{ customized: true, enabled: true }} /> customized</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><LangBadge short="EN" status={{ customized: false, enabled: true }} /> default</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><LangBadge short="EN" status={{ customized: false, enabled: false }} /> off</span>
          </div>
          <div style={{ overflowY: "auto", flex: 1 }}>
            {listLoading ? (
              <div style={{ padding: 24, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>Loading…</div>
            ) : templates.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>{listError ? "—" : "No templates found."}</div>
            ) : groups.map(([category, items]) => (
              <div key={category}>
                <div style={{ padding: "10px 14px 6px", fontSize: "0.66rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase", letterSpacing: "0.06em", background: C.bg, borderBottom: `1px solid ${C.border}` }}>{category}</div>
                {items.map(tp => {
                  const active = tp.key === selectedKey
                  return (
                    <button
                      key={tp.key}
                      type="button"
                      onClick={() => selectTemplate(tp.key)}
                      style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 14px", border: "none", borderBottom: `1px solid ${C.bg}`, borderLeft: `3px solid ${active ? C.primary : "transparent"}`, background: active ? "#EEF6FF" : "#fff", cursor: "pointer", fontFamily: "inherit" }}
                    >
                      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: active ? C.primary : C.dark, marginBottom: 5 }}>{tp.name || tp.key}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                        {LANGS.map(l => <LangBadge key={l.code} short={l.short} status={langStatus(tp, l.code)} />)}
                        <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.64rem", color: C.subtle }}>
                          {tp.recipient === "team" ? <><Users size={11} /> team</> : <><Mail size={11} /> customer</>}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* ── Editor ── */}
        <section style={{ flex: 1, minWidth: 0 }}>
          {!selectedKey ? (
            <div style={{ ...s.card, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>
              {listLoading ? "Loading…" : listError ? "The editor opens once the templates load." : "Select an email on the left to edit it."}
            </div>
          ) : (
            <>
              {/* What / when / who */}
              <div style={{ ...s.card, padding: 20, marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ margin: "0 0 4px", fontSize: "1.05rem", fontWeight: 700, color: C.dark }}>{template?.name || selectedKey}</h2>
                    {template?.description && <div style={{ fontSize: "0.8rem", color: C.muted, lineHeight: 1.5 }}>{template.description}</div>}
                  </div>
                  <code style={{ fontSize: "0.68rem", color: C.subtle, background: C.bg, padding: "2px 6px", borderRadius: 4 }}>{selectedKey}</code>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, marginTop: 14 }}>
                  <div style={{ background: C.bg, borderRadius: 6, padding: "10px 12px" }}>
                    <div style={{ fontSize: "0.66rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3 }}>When it's sent</div>
                    <div style={{ fontSize: "0.8rem", color: C.mid, lineHeight: 1.45 }}>{template?.trigger || "—"}</div>
                  </div>
                  <div style={{ background: C.bg, borderRadius: 6, padding: "10px 12px" }}>
                    <div style={{ fontSize: "0.66rem", fontWeight: 700, color: C.subtle, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3 }}>Sent to</div>
                    <div style={{ fontSize: "0.8rem", color: C.mid, lineHeight: 1.45 }}>{RECIPIENT_LABEL[template?.recipient] || template?.recipient || "—"}</div>
                  </div>
                </div>
              </div>

              {/* Language tabs */}
              <div style={{ display: "flex", gap: 4, borderBottom: `1px solid ${C.border}`, marginBottom: 16 }}>
                {LANGS.map(l => {
                  const active = l.code === lang
                  const st = langStatus(template, l.code)
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => selectLang(l.code)}
                      style={{ padding: "9px 16px", border: "none", borderBottom: `2px solid ${active ? C.primary : "transparent"}`, background: "none", color: active ? C.primary : C.muted, fontWeight: 600, fontSize: "0.82rem", fontFamily: "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
                    >
                      {l.label}
                      <span style={{ fontSize: "0.62rem", fontWeight: 600, color: !st.enabled ? C.redText : st.customized ? "#1E40AF" : C.subtle }}>
                        {!st.enabled ? "off" : st.customized ? "custom" : "default"}
                      </span>
                    </button>
                  )
                })}
              </div>

              {detailError ? (
                <Notice tone="error" action={<button type="button" onClick={loadDetail} style={s.btnGhost}>Retry</button>}>
                  Could not load the {langLabel} version: {detailError}
                </Notice>
              ) : !draftReady ? (
                <div style={{ ...s.card, textAlign: "center", color: C.subtle, fontSize: "0.85rem" }}>{detailLoading ? "Loading…" : "—"}</div>
              ) : (
                <>
                  {/* Status + enabled */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      {detail.customized
                        ? <Badge color="blue">Customized {langLabel} text</Badge>
                        : <Badge color="gray">Using the default {langLabel} text</Badge>}
                      {dirty && <Badge color="yellow">Unsaved changes</Badge>}
                    </div>
                    <Switch
                      checked={draft.enabled}
                      onChange={(v) => setDraft(d => ({ ...d, enabled: v }))}
                      label={draft.enabled ? `Sending in ${langLabel}` : `Not sent in ${langLabel}`}
                      title="When off, this email is not sent to people whose language is this one."
                    />
                  </div>
                  {!draft.enabled && (
                    <Notice tone="warn">This email is switched off for {langLabel}: nobody receives it in this language until you turn it back on and save.</Notice>
                  )}
                  {builtinDesign && !detail.customized && (
                    <Notice tone="info">
                      This email currently goes out with its <strong>built-in design</strong> (richer layout with the booking / payment details), shown in the preview. If you save your own text for {langLabel}, the email switches to the standard branded layout with your text; “Reset to default” brings the built-in design back.
                    </Notice>
                  )}

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: 16, alignItems: "start" }}>
                    {/* Edit column */}
                    <div style={{ ...s.card, padding: 18, marginBottom: 0 }}>
                      <label style={s.label}>Subject</label>
                      <input
                        ref={subjectRef}
                        type="text"
                        value={draft.subject}
                        onFocus={() => { lastFocus.current = "subject" }}
                        onChange={e => setDraft(d => ({ ...d, subject: e.target.value }))}
                        style={{ ...s.input, marginBottom: 14 }}
                        placeholder={detail.defaultSubject || "Subject"}
                      />

                      <label style={s.label}>Insert a variable <span style={{ fontWeight: 400, color: C.subtle }}>(goes where the cursor is, in the subject or the body)</span></label>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                        {variables.length === 0 ? (
                          <span style={{ fontSize: "0.75rem", color: C.subtle }}>This email has no variables.</span>
                        ) : variables.map(v => {
                          const sample = detail.sampleData?.[v]
                          return (
                            <button
                              key={v}
                              type="button"
                              onMouseDown={e => e.preventDefault()} // keep the cursor where it is
                              onClick={() => insertVariable(v)}
                              title={sample != null && sample !== "" ? `Example: ${sample}` : `Inserts {${v}}`}
                              style={{ border: `1px solid #BFDBFE`, background: "#EFF6FF", color: "#1E40AF", borderRadius: 14, padding: "3px 10px", fontSize: "0.72rem", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", cursor: "pointer" }}
                            >
                              {`{${v}}`}
                            </button>
                          )
                        })}
                      </div>

                      <label style={s.label}>Body (HTML)</label>
                      <div style={{ display: "flex", gap: 2, flexWrap: "wrap", border: `1px solid ${C.border}`, borderBottom: "none", borderRadius: "6px 6px 0 0", padding: 4, background: C.bg }}>
                        {FORMAT_BUTTONS.map(([label, Icon, before, after]) => (
                          <button
                            key={label}
                            type="button"
                            title={label}
                            aria-label={label}
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => insertIntoField("body", before, after)}
                            style={{ ...s.btnIcon, padding: 5, color: C.mid }}
                          >
                            <Icon size={15} />
                          </button>
                        ))}
                      </div>
                      <textarea
                        ref={bodyRef}
                        value={draft.bodyHtml}
                        onFocus={() => { lastFocus.current = "body" }}
                        onChange={e => setDraft(d => ({ ...d, bodyHtml: e.target.value }))}
                        spellCheck={false}
                        style={{ ...s.textarea, minHeight: 380, borderRadius: "0 0 6px 6px", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: "0.76rem", lineHeight: 1.55 }}
                      />
                      <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 6, lineHeight: 1.45 }}>
                        Only the message content goes here — the logo, header, footer and brand styling are added automatically. Variables like <code>{"{first_name}"}</code> are replaced with the real data when the email is sent.
                        {" "}Allowed formatting: paragraphs, line breaks, bold, italic, underline, strikethrough, lists, links, headings (h3/h4) and quotes — anything else is removed when saving.
                      </div>
                      {badTags.length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          <Notice tone="warn">
                            These tags are not allowed and will be removed when saving: {badTags.map(tg => `<${tg}>`).join(", ")}.
                          </Notice>
                        </div>
                      )}
                      {unknownVars.length > 0 && (
                        <div style={{ marginTop: 10 }}>
                          <Notice tone="warn">
                            Unknown variable{unknownVars.length > 1 ? "s" : ""}: {unknownVars.map(v => `{${v}}`).join(", ")} — {unknownVars.length > 1 ? "they" : "it"} will not be replaced. Use the variable buttons above.
                          </Notice>
                        </div>
                      )}
                    </div>

                    {/* Preview column */}
                    <div style={{ ...s.cardFlat, display: "flex", flexDirection: "column" }}>
                      <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>Preview with sample data</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          {previewLoading && <span style={{ fontSize: "0.7rem", color: C.subtle }}>Updating…</span>}
                          {!previewError && preview?.source && (
                            <Badge color={PREVIEW_SOURCE[preview.source]?.color || "gray"}>{PREVIEW_SOURCE[preview.source]?.label || preview.source}</Badge>
                          )}
                        </span>
                      </div>
                      <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}`, fontSize: "0.8rem", color: C.dark, background: C.bg }}>
                        <span style={{ color: C.subtle, marginRight: 6 }}>Subject:</span>
                        <strong>{preview?.subject ?? draft.subject}</strong>
                      </div>
                      {previewError ? (
                        <div style={{ padding: 16 }}>
                          <Notice tone="warn">Preview unavailable: {previewError}</Notice>
                        </div>
                      ) : preview?.html ? (
                        <iframe
                          title="Email preview"
                          sandbox=""
                          srcDoc={preview.html}
                          style={{ width: "100%", height: 640, border: "none", background: "#fff", opacity: previewLoading ? 0.6 : 1, transition: "opacity 0.15s" }}
                        />
                      ) : (
                        <div style={{ padding: 40, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>{previewLoading ? "Rendering preview…" : "No preview yet."}</div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ ...s.card, padding: 16, marginTop: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", position: "sticky", bottom: 0, zIndex: 5, boxShadow: "0 -4px 12px rgba(0,0,0,0.04)" }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" onClick={handleSave} disabled={!dirty || saving} style={{ ...s.btnPrimary, opacity: !dirty || saving ? 0.55 : 1, cursor: !dirty || saving ? "default" : "pointer" }}>
                        <Save size={15} /> {saving ? "Saving…" : `Save ${langLabel}`}
                      </button>
                      {dirty && (
                        <button type="button" onClick={handleDiscard} style={{ ...s.btnGhost, height: 40 }}>Discard changes</button>
                      )}
                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={!detail.customized || resetting}
                        title={detail.customized ? "Go back to the built-in text for this language" : "This language already uses the default text"}
                        style={{ ...s.btnGhost, height: 40, color: detail.customized ? C.redText : C.subtle, opacity: resetting ? 0.6 : 1, cursor: detail.customized ? "pointer" : "default" }}
                      >
                        <RotateCcw size={14} /> {resetting ? "Resetting…" : "Reset to default"}
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <input
                        type="email"
                        value={testTo}
                        onChange={e => setTestTo(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") handleTest() }}
                        placeholder="you@example.com"
                        style={{ ...s.input, width: 230 }}
                        aria-label="Send a test to"
                      />
                      <button type="button" onClick={handleTest} disabled={testing} style={{ ...s.btnGhost, height: 40, opacity: testing ? 0.6 : 1 }} title="Sends what is in the editor now (saved or not), filled with sample data">
                        <Send size={14} /> {testing ? "Sending…" : "Send test email"}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </BrevoSidebarLayout>
  )
}
