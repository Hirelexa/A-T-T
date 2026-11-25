import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  ArrowLeft, ChevronDown, ChevronRight, Mail, FileText, User, Tag, X,
  CalendarCheck, Megaphone, Zap, ClipboardList, Briefcase, Send, Inbox,
} from "lucide-react"
import { useLanguage } from "../../../i18n"
import { brevoContactsApi } from "../../../lib/brevoApi"
import { inquiriesApi } from "../../../lib/api"
import { formatDate, formatDateTime } from "../../../utils/dates"
import ContactFormModal from "./ContactFormModal"
import { InlineMessage } from "./ui"
import {
  fieldKey, fieldLabel, formatFieldValue, groupFields, groupLabel, isEmpty,
  resolveFieldValue, toList, computeAge, otherAttributeKeys,
} from "./contactFields"

const money = (n) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(n)

const humanize = (s) => String(s || "").replace(/[_-]+/g, " ").replace(/^\w/, c => c.toUpperCase())

function describeEvent(e, t) {
  const d = e.detail || {}
  const type = e.event_type || ""
  switch (type) {
    case "contact_created":
      return { icon: User, title: t("contacts.timeline.created", "Contact created"), sub: d.source ? `${t("contacts.source", "Source")}: ${d.source}` : "" }
    case "subscribed":
      return { icon: Mail, title: t("contacts.timeline.subscribed", "Subscribed to the newsletter"), sub: d.source || "" }
    case "resubscribed":
      return { icon: Mail, title: t("contacts.timeline.resubscribed", "Subscribed again to the newsletter"), sub: d.source || "" }
    case "unsubscribed":
      return { icon: Mail, title: t("contacts.timeline.unsubscribed", "Unsubscribed"), sub: "" }
    case "form_submitted":
      return { icon: ClipboardList, title: t("contacts.timeline.form_submitted", "Form submitted"), sub: d.form_name || "" }
    case "campaign_sent":
      return { icon: Megaphone, title: t("contacts.timeline.campaign_sent", "Campaign email sent"), sub: d.campaign_name || "" }
    case "campaign_opened":
      return { icon: Megaphone, title: t("contacts.timeline.campaign_opened", "Campaign email opened"), sub: d.campaign_name || "" }
    case "campaign_clicked":
      return { icon: Megaphone, title: t("contacts.timeline.campaign_clicked", "Campaign link clicked"), sub: [d.campaign_name, d.url].filter(Boolean).join(" · ") }
    default:
      break
  }
  if (e.source === "automation") {
    const status = type.replace(/^automation_/, "")
    const label = status === "sent" ? t("contacts.timeline.automation_sent", "Automation step sent")
      : status === "failed" ? t("contacts.timeline.automation_failed", "Automation step failed")
      : t("contacts.timeline.automation_skipped", "Automation step skipped")
    return { icon: Zap, title: label, sub: [d.automation_name, typeof d.detail === "string" ? d.detail : ""].filter(Boolean).join(" · ") }
  }
  if (e.source === "booking") {
    const parts = [d.trip_title, d.total_price != null ? money(d.total_price) : null, d.departure_date ? `${t("contacts.departure", "Departure")} ${formatDate(d.departure_date)}` : null]
    return { icon: CalendarCheck, title: `${t("contacts.timeline.booking", "Booking")} · ${humanize(d.status || type.replace(/^booking_/, ""))}`, sub: parts.filter(Boolean).join(" · ") }
  }
  if (e.source === "crm") {
    return { icon: Briefcase, title: humanize(type), sub: d.description || "" }
  }
  return { icon: FileText, title: humanize(type), sub: "" }
}

function Section({ title, open, onToggle, action, children }) {
  return (
    <div>
      <div className="w-full px-6 py-3.5 flex items-center justify-between hover:bg-gray-50/50">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-left flex-1 bg-transparent border-none outline-none cursor-pointer"
        >
          {open ? <ChevronDown size={14} className="text-gray-400" /> : <ChevronRight size={14} className="text-gray-400" />}
          <span className="font-bold text-gray-900">{title}</span>
        </button>
        {action}
      </div>
      {open && <div className="px-6 pb-4 space-y-2.5 text-gray-600 font-medium">{children}</div>}
    </div>
  )
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-3 py-0.5">
      <span className="text-gray-400 shrink-0">{label}</span>
      <span className="text-gray-800 text-right break-words min-w-0">{children}</span>
    </div>
  )
}

function Chips({ values }) {
  return (
    <span className="inline-flex flex-wrap justify-end gap-1">
      {values.map(v => (
        <span key={v} className="bg-blue-50 text-blue-700 text-[10px] px-1.5 py-0.5 rounded font-semibold border border-blue-100">{v}</span>
      ))}
    </span>
  )
}

export default function ContactDetailView({ contact, fields, lists, onContactChange }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("activity")
  const [expanded, setExpanded] = useState({ overview: true, identity: true })
  const [message, setMessage] = useState(null)
  const [showEdit, setShowEdit] = useState(false)

  // Status (inline)
  const [editingStatus, setEditingStatus] = useState(false)
  const [statusValue, setStatusValue] = useState(contact.status || "subscribed")

  // Tags (inline)
  const [addingTag, setAddingTag] = useState(false)
  const [tagInput, setTagInput] = useState("")
  const [savingTags, setSavingTags] = useState(false)

  // Timeline
  const [timeline, setTimeline] = useState([])
  const [timelineLoading, setTimelineLoading] = useState(true)
  const [timelineError, setTimelineError] = useState("")

  // Linked inquiries
  const [inquiries, setInquiries] = useState([])
  const [inquiriesLoading, setInquiriesLoading] = useState(true)

  // Message thread
  const [messages, setMessages] = useState([])
  const [messagesLoading, setMessagesLoading] = useState(true)
  const [messagesError, setMessagesError] = useState("")

  // Travel documents (contact_external_data)
  const [externalData, setExternalData] = useState(null)
  const [externalError, setExternalError] = useState("")
  const [editingExternal, setEditingExternal] = useState(false)
  const [externalForm, setExternalForm] = useState({})
  const [savingExternal, setSavingExternal] = useState(false)
  const [externalMessage, setExternalMessage] = useState(null)

  useEffect(() => { setStatusValue(contact.status || "subscribed") }, [contact.status])

  const loadTimeline = useCallback(() => {
    setTimelineLoading(true)
    setTimelineError("")
    brevoContactsApi.timeline(contact.id)
      .then(rows => setTimeline(Array.isArray(rows) ? rows : []))
      .catch(e => { setTimeline([]); setTimelineError(e.message || t("contacts.timeline.failed", "Could not load the activity.")) })
      .finally(() => setTimelineLoading(false))
  }, [contact.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadTimeline()

    setInquiriesLoading(true)
    inquiriesApi.byContact(contact.id)
      .then(rows => setInquiries(Array.isArray(rows) ? rows : []))
      .catch(() => setInquiries([]))
      .finally(() => setInquiriesLoading(false))

    setMessagesLoading(true)
    setMessagesError("")
    brevoContactsApi.listMessages(contact.id)
      .then(rows => setMessages(Array.isArray(rows) ? rows : []))
      .catch(e => { setMessages([]); setMessagesError(e.message || "") })
      .finally(() => setMessagesLoading(false))

    setExternalError("")
    brevoContactsApi.getExternalData(contact.id)
      .then(d => setExternalData(d || null))
      .catch(e => { setExternalData(null); setExternalError(e.message || "") })
  }, [contact.id, loadTimeline])

  const bookings = useMemo(() => {
    const byId = new Map()
    for (const e of timeline) {
      if (e.source !== "booking") continue
      const id = e.detail?.booking_id
      if (!id || byId.has(id)) continue // timeline is newest first
      byId.set(id, { id, ...e.detail, created_at: e.created_at })
    }
    return [...byId.values()]
  }, [timeline])

  const activeBookings = bookings.filter(b => b.status !== "cancelled")
  const totalBooked = activeBookings.reduce((sum, b) => sum + (Number(b.total_price) || 0), 0)
  const hasPrices = activeBookings.some(b => b.total_price != null)
  const lastBooking = bookings.reduce((latest, b) => (!latest || new Date(b.created_at) > new Date(latest)) ? b.created_at : latest, null)

  const fieldByKey = (k) => fields.find(f => fieldKey(f) === k) || { key: k, type: "text" }
  const valueOf = (k) => resolveFieldValue(contact, fieldByKey(k))

  const firstName = valueOf("first_name") || ""
  const lastName = valueOf("last_name") || ""
  const fullName = [firstName, lastName].filter(Boolean).join(" ") || contact.email || t("contacts.unnamed", "Unnamed contact")
  const initials = (firstName && lastName) ? `${firstName[0]}${lastName[0]}`.toUpperCase()
    : (firstName || contact.email || "C")[0].toUpperCase()
  const tags = Array.isArray(contact.tags) ? contact.tags : []

  const toggle = (sec) => setExpanded(prev => ({ ...prev, [sec]: !prev[sec] }))

  const saveContact = async (payload, successText) => {
    setMessage(null)
    const saved = await brevoContactsApi.update(contact.id, payload)
    onContactChange(saved)
    if (successText) setMessage({ type: "success", text: successText })
    return saved
  }

  const saveStatus = async () => {
    try {
      await saveContact({ status: statusValue }, t("contacts.saved", "Contact updated."))
      setEditingStatus(false)
    } catch (e) {
      setMessage({ type: "error", text: `${t("contacts.save_failed", "Could not save the contact")}: ${e.message}` })
    }
  }

  const saveTags = async (next) => {
    setSavingTags(true)
    try {
      await saveContact({ tags: next })
      setTagInput("")
      setAddingTag(false)
    } catch (e) {
      setMessage({ type: "error", text: `${t("contacts.save_failed", "Could not save the contact")}: ${e.message}` })
    } finally {
      setSavingTags(false)
    }
  }
  const addTag = () => {
    if (savingTags) return
    const tag = tagInput.trim()
    if (!tag) { setAddingTag(false); return }
    if (tags.some(x => x.toLowerCase() === tag.toLowerCase())) { setTagInput(""); setAddingTag(false); return }
    saveTags([...tags, tag])
  }

  const startEditExternal = () => {
    setExternalForm({
      passport_number: externalData?.passport_number || "",
      passport_expiry: externalData?.passport_expiry || "",
      nationality: externalData?.nationality || "",
      document_type: externalData?.document_type || "",
      notes: externalData?.notes || "",
    })
    setExternalMessage(null)
    setEditingExternal(true)
  }
  const saveExternal = async () => {
    setSavingExternal(true)
    setExternalMessage(null)
    try {
      const saved = await brevoContactsApi.updateExternalData(contact.id, externalForm)
      setExternalData(saved)
      setEditingExternal(false)
      setExternalMessage({ type: "success", text: t("contacts.docs.saved", "Travel documents saved.") })
      // The backend also merges these into the contact's attributes.
      brevoContactsApi.get(contact.id).then(onContactChange).catch(() => {})
    } catch (e) {
      setExternalMessage({ type: "error", text: `${t("contacts.docs.save_failed", "Could not save the travel documents")}: ${e.message}` })
    } finally {
      setSavingExternal(false)
    }
  }

  const renderFieldValue = (f) => {
    const key = fieldKey(f)
    const v = resolveFieldValue(contact, f)
    if (key === "marketing_opt_in") {
      if (contact.marketing_opt_in === undefined || contact.marketing_opt_in === null) return "—"
      return contact.marketing_opt_in
        ? `${t("common.yes", "Yes")}${contact.consent_at ? ` · ${formatDate(contact.consent_at)}` : ""}`
        : t("common.no", "No")
    }
    if (f.type === "multi") {
      const list = toList(v)
      return list.length ? <Chips values={list} /> : "—"
    }
    const text = formatFieldValue(f, v, t)
    if (key === "date_of_birth" && text) {
      const age = computeAge(v)
      return age !== null ? `${text} (${t("contacts.age_years", "{n} years").replace("{n}", age)})` : text
    }
    return text || "—"
  }

  const otherKeys = otherAttributeKeys(contact, fields)
  const editButton = (sec) => (
    <button
      type="button"
      onClick={() => { setShowEdit(true); setExpanded(p => ({ ...p, [sec]: true })) }}
      className="text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer bg-transparent border-none outline-none"
    >
      {t("actions.edit", "Edit")}
    </button>
  )

  const tabs = [
    { id: "activity", label: t("contacts.tab.activity", "Activity") },
    { id: "trips", label: t("contacts.tab.trips", "Trips & inquiries") },
    { id: "messages", label: t("contacts.tab.messages", "Messages") },
    { id: "documents", label: t("contacts.tab.documents", "Travel documents") },
  ]

  const docInput = (key, placeholder) => (
    <input
      type="text"
      placeholder={placeholder}
      value={externalForm[key] || ""}
      onChange={e => setExternalForm(f => ({ ...f, [key]: e.target.value }))}
      className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#2563EB]"
    />
  )

  return (
    <div className="flex flex-col lg:flex-row bg-white min-h-[85vh] border border-gray-200 rounded-xl overflow-hidden font-sans">

      {/* Left: profile */}
      <div className="w-full lg:w-[340px] lg:shrink-0 border-b lg:border-b-0 lg:border-r border-gray-200 flex flex-col bg-gray-50/15 overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-100">
          <button
            type="button"
            onClick={() => navigate("/brevo/contacts")}
            className="flex items-center gap-1.5 text-gray-500 hover:text-cyan-600 font-semibold text-xs cursor-pointer bg-transparent border-none outline-none"
          >
            <ArrowLeft size={16} />
            <span className="text-cyan-600 hover:underline">{t("nav.contacts", "Contacts")}</span>
          </button>
        </div>

        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-teal-50 border border-teal-100 flex items-center justify-center font-bold text-teal-700 text-xs shadow-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-gray-900 truncate">{fullName}</h2>
              <p className="text-gray-500 text-xs truncate">{contact.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowEdit(true)}
            className="px-2.5 py-1 text-[11px] font-bold border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0"
          >
            {t("actions.edit", "Edit")}
          </button>
        </div>

        {message && (
          <div className="px-6 pt-3">
            <InlineMessage message={message} onDismiss={() => setMessage(null)} />
          </div>
        )}

        <div className="flex-1 divide-y divide-gray-100 text-xs font-semibold text-gray-700">
          {/* Overview — real figures only */}
          <Section title={t("contacts.overview", "Overview")} open={!!expanded.overview} onToggle={() => toggle("overview")}>
            <div className="flex justify-between items-center gap-3 py-0.5">
              <span className="text-gray-400">{t("contacts.status", "Status")}</span>
              {editingStatus ? (
                <span className="flex items-center gap-1.5">
                  <select
                    value={statusValue}
                    onChange={e => setStatusValue(e.target.value)}
                    className="px-2 py-1 border border-gray-200 rounded-lg text-xs bg-white outline-none focus:border-[#2563EB]"
                  >
                    <option value="subscribed">{t("contacts.subscribed", "Subscribed")}</option>
                    <option value="unsubscribed">{t("contacts.unsubscribed", "Unsubscribed")}</option>
                  </select>
                  <button type="button" onClick={() => { setEditingStatus(false); setStatusValue(contact.status || "subscribed") }} className="px-2 py-1 text-[10px] font-semibold border border-gray-200 rounded hover:bg-gray-50 cursor-pointer">{t("actions.cancel", "Cancel")}</button>
                  <button type="button" onClick={saveStatus} className="px-2 py-1 text-[10px] font-semibold bg-[#2563EB] text-white rounded hover:bg-[#1D4ED8] cursor-pointer">{t("actions.save", "Save")}</button>
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <span className="text-gray-800 uppercase text-[10px] font-bold">{contact.status || "—"}</span>
                  <button type="button" onClick={() => setEditingStatus(true)} className="text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer">{t("actions.edit", "Edit")}</button>
                </span>
              )}
            </div>
            <Row label={t("contactFields.contact_type", "Contact type")}>{formatFieldValue(fieldByKey("contact_type"), valueOf("contact_type"), t) || "—"}</Row>
            <Row label={t("contacts.bookings", "Bookings")}>{timelineLoading ? "…" : bookings.length}</Row>
            {hasPrices && <Row label={t("contacts.amount_booked", "Amount booked")}>{money(totalBooked)}</Row>}
            <Row label={t("contacts.last_booking", "Last booking")}>{timelineLoading ? "…" : (lastBooking ? formatDate(lastBooking) : "—")}</Row>
            <Row label={t("contacts.created_at", "Created at")}>{contact.created_at ? formatDate(contact.created_at) : "—"}</Row>
            <Row label={t("contacts.source", "Source")}>{formatFieldValue(fieldByKey("source"), valueOf("source"), t) || "—"}</Row>
            <div className="flex justify-between items-start gap-3 py-0.5">
              <span className="text-gray-400 shrink-0">{t("contacts.tags", "Tags")}</span>
              <span className="flex flex-wrap justify-end gap-1 min-w-0">
                {tags.map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 bg-cyan-50 text-cyan-700 text-[10px] px-1.5 py-0.5 rounded font-semibold border border-cyan-100">
                    <Tag size={9} />{tag}
                    <button
                      type="button"
                      disabled={savingTags}
                      onClick={() => saveTags(tags.filter(x => x !== tag))}
                      className="text-cyan-500 hover:text-red-600 cursor-pointer"
                      aria-label={t("contacts.remove_tag", "Remove tag")}
                    >
                      <X size={9} />
                    </button>
                  </span>
                ))}
                {addingTag ? (
                  <input
                    autoFocus
                    value={tagInput}
                    disabled={savingTags}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") { e.preventDefault(); addTag() }
                      if (e.key === "Escape") { setTagInput(""); setAddingTag(false) }
                    }}
                    onBlur={addTag}
                    placeholder={t("contacts.tag_placeholder", "New tag")}
                    className="w-24 px-1.5 py-0.5 border border-gray-200 rounded text-[10px] outline-none focus:border-[#2563EB]"
                  />
                ) : (
                  <button type="button" onClick={() => setAddingTag(true)} className="text-[10px] text-cyan-600 font-bold border border-cyan-150 px-1.5 py-0.5 rounded hover:bg-cyan-50/50 cursor-pointer">
                    + {t("contacts.add_tag", "Add tag")}
                  </button>
                )}
              </span>
            </div>
          </Section>

          {/* Dictionary fields, grouped */}
          {groupFields(fields).map(({ group, fields: items }) => (
            <Section
              key={group}
              title={groupLabel(group, t)}
              open={!!expanded[group]}
              onToggle={() => toggle(group)}
              action={editButton(group)}
            >
              {items.map(f => (
                <Row key={fieldKey(f)} label={fieldLabel(f, t)}>{renderFieldValue(f)}</Row>
              ))}
            </Section>
          ))}

          {otherKeys.length > 0 && (
            <Section title={t("contacts.other_data", "Other stored data")} open={!!expanded.other} onToggle={() => toggle("other")}>
              <p className="text-[10px] text-gray-400 font-normal">{t("contacts.other_data_help", "Values from older imports or forms that are not in the field list.")}</p>
              {otherKeys.map(k => {
                const v = contact.attributes[k]
                const text = Array.isArray(v) ? v.join(", ") : (typeof v === "object" ? JSON.stringify(v) : String(v))
                return <Row key={k} label={k}>{text}</Row>
              })}
            </Section>
          )}
        </div>
      </div>

      {/* Right: tabs */}
      <div className="flex-1 min-w-0 flex flex-col bg-white">
        <div className="flex border-b border-gray-100 px-4 sm:px-8 bg-gray-50/30 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 sm:px-5 py-4 text-xs font-bold border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id ? "border-[#2563EB] text-[#2563EB]" : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 p-4 sm:p-8 overflow-y-auto">
          {activeTab === "activity" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">{t("contacts.tab.activity", "Activity")}</h3>
                <button type="button" onClick={loadTimeline} className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer">
                  {t("actions.refresh", "Refresh")}
                </button>
              </div>
              {timelineLoading ? (
                <div className="text-xs text-gray-400 italic">{t("actions.loading", "Loading…")}</div>
              ) : timelineError ? (
                <InlineMessage message={{ type: "error", text: timelineError }} />
              ) : timeline.length === 0 ? (
                <div className="text-center text-xs text-gray-400 font-semibold py-10">{t("contacts.timeline.empty", "No activity recorded yet.")}</div>
              ) : (
                <ol className="relative border-l border-gray-200 ml-4 pl-6 pb-2 space-y-6 text-xs font-semibold text-gray-700">
                  {timeline.map((e, i) => {
                    const { icon: Icon, title, sub } = describeEvent(e, t)
                    return (
                      <li key={`${e.source}-${e.event_type}-${e.created_at}-${i}`} className="relative">
                        <div className="absolute -left-[37px] top-0 w-8 h-8 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-400 shadow-sm">
                          <Icon size={14} />
                        </div>
                        <div className="flex items-start justify-between gap-4 pt-1.5">
                          <div className="min-w-0">
                            <div className="font-bold text-gray-800">{title}</div>
                            {sub && <div className="text-[11px] text-gray-500 font-medium mt-0.5 break-words">{sub}</div>}
                          </div>
                          <span className="text-[10px] text-gray-400 font-semibold whitespace-nowrap">{formatDateTime(e.created_at)}</span>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          )}

          {activeTab === "trips" && (
            <div className="space-y-8">
              <div>
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-3 mb-3">{t("contacts.bookings", "Bookings")}</h3>
                {timelineLoading ? (
                  <div className="text-xs text-gray-400 italic">{t("actions.loading", "Loading…")}</div>
                ) : bookings.length === 0 ? (
                  <div className="text-xs text-gray-400 italic">{t("contacts.no_bookings", "No bookings found for this email address.")}</div>
                ) : (
                  <ul className="divide-y divide-gray-100 border border-gray-150 rounded-xl overflow-hidden">
                    {bookings.map(b => (
                      <li key={b.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-gray-800 truncate">{b.trip_title || `${t("contacts.timeline.booking", "Booking")} ${String(b.id).slice(0, 8)}`}</div>
                          <div className="text-[11px] text-gray-500">
                            {[humanize(b.status), b.departure_date ? `${t("contacts.departure", "Departure")} ${formatDate(b.departure_date)}` : null, `${t("contacts.booked_on", "Booked")} ${formatDate(b.created_at)}`].filter(Boolean).join(" · ")}
                          </div>
                        </div>
                        {b.total_price != null && <span className="text-xs font-bold text-gray-800 whitespace-nowrap">{money(b.total_price)}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-3 mb-3">{t("contacts.inquiries", "Inquiries from this contact")}</h3>
                {inquiriesLoading ? (
                  <div className="text-xs text-gray-400 italic">{t("actions.loading", "Loading…")}</div>
                ) : inquiries.length === 0 ? (
                  <div className="text-xs text-gray-400 italic">{t("contacts.no_inquiries", "No linked inquiries.")}</div>
                ) : (
                  <ul className="divide-y divide-gray-100 border border-gray-150 rounded-xl overflow-hidden">
                    {inquiries.map(i => (
                      <li key={i.id} className="px-4 py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-gray-800">
                            {[i.formType || i.source, i.packageType].filter(Boolean).join(" · ") || t("contacts.inquiry", "Inquiry")}
                            {i.status && <span className="ml-2 text-[10px] font-semibold text-gray-400 uppercase">{i.status}</span>}
                          </div>
                          {i.message && <div className="text-[11px] text-gray-500 line-clamp-2 break-words">{i.message}</div>}
                        </div>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap">{i.createdAt ? formatDate(i.createdAt) : ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === "messages" && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider border-b border-gray-100 pb-3">{t("contacts.tab.messages", "Messages")}</h3>
              {messagesLoading ? (
                <div className="text-xs text-gray-400 italic">{t("actions.loading", "Loading…")}</div>
              ) : messagesError ? (
                <InlineMessage message={{ type: "error", text: messagesError }} />
              ) : messages.length === 0 ? (
                <div className="text-center text-xs text-gray-400 font-semibold py-10">{t("contacts.no_messages", "No messages with this contact yet.")}</div>
              ) : (
                <ul className="space-y-3">
                  {messages.map(m => {
                    const outbound = m.direction === "outbound"
                    return (
                      <li key={m.id} className={`border rounded-xl px-4 py-3 ${outbound ? "border-blue-100 bg-blue-50/40" : "border-gray-150 bg-gray-50/50"}`}>
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gray-700">
                            {outbound ? <Send size={12} /> : <Inbox size={12} />}
                            {outbound ? t("contacts.message_sent", "Sent") : t("contacts.message_received", "Received")}
                            {m.subject && <span className="font-semibold text-gray-500">· {m.subject}</span>}
                          </span>
                          <span className="text-[10px] text-gray-400 whitespace-nowrap">{formatDateTime(m.created_at)}</span>
                        </div>
                        <div className="text-xs text-gray-700 whitespace-pre-wrap break-words line-clamp-6">{m.body}</div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {activeTab === "documents" && (
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">{t("contacts.tab.documents", "Travel documents")}</h3>
                {!editingExternal && !externalError && (
                  <button type="button" onClick={startEditExternal} className="text-[11px] font-bold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer">
                    {externalData ? t("actions.edit", "Edit") : t("actions.add", "Add")}
                  </button>
                )}
              </div>
              <InlineMessage message={externalMessage} onDismiss={() => setExternalMessage(null)} />
              {externalError ? (
                <InlineMessage message={{ type: "error", text: externalError }} />
              ) : editingExternal ? (
                <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {docInput("passport_number", t("contacts.docs.passport_number", "Passport number"))}
                    {docInput("passport_expiry", t("contacts.docs.passport_expiry_placeholder", "Passport expiry (YYYY-MM-DD)"))}
                    {docInput("nationality", t("contacts.docs.nationality", "Nationality"))}
                    {docInput("document_type", t("contacts.docs.document_type", "Document type"))}
                  </div>
                  <textarea
                    placeholder={t("contacts.docs.notes", "Notes")}
                    value={externalForm.notes || ""}
                    onChange={e => setExternalForm(f => ({ ...f, notes: e.target.value }))}
                    rows={2}
                    className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#2563EB] resize-none"
                  />
                  <div className="flex justify-end gap-2 pt-1">
                    <button type="button" onClick={() => setEditingExternal(false)} className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg cursor-pointer">{t("actions.cancel", "Cancel")}</button>
                    <button type="button" onClick={saveExternal} disabled={savingExternal} className="px-3 py-1.5 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer">
                      {savingExternal ? t("actions.saving", "Saving...") : t("actions.save", "Save")}
                    </button>
                  </div>
                </div>
              ) : externalData ? (
                <div className="bg-gray-50/50 border border-gray-150 rounded-xl p-3 divide-y divide-gray-100 text-xs font-medium">
                  {[
                    ["passport_number", t("contacts.docs.passport_number", "Passport number")],
                    ["passport_expiry", t("contacts.docs.passport_expiry", "Passport expiry")],
                    ["nationality", t("contacts.docs.nationality", "Nationality")],
                    ["document_type", t("contacts.docs.document_type", "Document type")],
                    ["notes", t("contacts.docs.notes", "Notes")],
                  ].map(([k, label]) => (
                    <div key={k} className="grid grid-cols-[1.2fr_1.8fr] py-2 gap-2">
                      <span className="text-gray-400 font-bold uppercase tracking-wider text-[10px]">{label}</span>
                      <span className="text-gray-800 break-words whitespace-pre-wrap">{(k === "passport_expiry" ? formatDate(externalData[k], externalData[k]) : externalData[k]) || "—"}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-gray-400 italic">{t("contacts.docs.empty", "No travel documents on file.")}</div>
              )}
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <ContactFormModal
          contact={contact}
          fields={fields}
          lists={lists}
          onClose={() => setShowEdit(false)}
          onSaved={(saved) => {
            setShowEdit(false)
            if (saved) onContactChange(saved)
            setMessage({ type: "success", text: t("contacts.saved", "Contact updated.") })
          }}
        />
      )}
    </div>
  )
}
