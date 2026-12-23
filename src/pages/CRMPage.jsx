import { useState, useRef, useEffect, useCallback, useMemo } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpDown, ChevronDown, ChevronUp, SlidersHorizontal, Search, Lock, Pencil, Trash2, Eye, CheckCircle, X, ListChecks, Settings as SettingsIcon, Download, Plus, UserPlus, Plane, Mail, LayoutGrid, List as ListIcon, TriangleAlert, HelpCircle } from "lucide-react"
import OpportunitiesGuide from "../components/crm/OpportunitiesGuide"
import { crmApi, tripsApi, inquiriesApi, websiteTripsApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import { getEffectiveTripStatus } from "../features/my-trips/utils/tripUtils"
import ItinerariesPage from "./ItinerariesPage"
import DateInput from "../components/DateInput"
import { formatDate, formatDateTime, formatDateRange, todayISO } from "../utils/dates"
import { Toast, useToast } from "../components/adminUi"
import PipelineSettings from "../components/crm/PipelineSettings"
import OpportunityBoard from "../components/crm/OpportunityBoard"
import CrmMessagesPanel from "../components/crm/CrmMessagesPanel"
import ContactProfilePanel from "../components/crm/ContactProfilePanel"
import { CrmTasksPanel, TaskEditor, TaskItem, TaskBadge, useTaskActions, useTaskSummary } from "../components/crm/CrmTasks"
import { StaffUserSelect, useStaffUsers, downloadCsv, contactName, fmtMoney, StagePill } from "../components/crm/crmShared"

const CATEGORIES = [
  { id: "contacts",      label: "Contacts" },
  { id: "opportunities", label: "Opportunities" },
  { id: "tasks",         label: "Tasks" },
  { id: "inquiries",     label: "Inquiries" },
  { id: "itineraries",   label: "Itineraries" },
  { id: "library",       label: "Library" },
]

const CONTACT_SYSTEM_FIELDS = [
  { name: "First Name",    type: "Text Answer",  system: true },
  { name: "Last Name",     type: "Text Answer",  system: true },
  { name: "Email",         type: "Email",        system: true },
  { name: "Phone Number",  type: "Phone Number", system: true },
  { name: "Status",        type: "Dropdown",     system: true },
  { name: "Source",        type: "Text Answer",  system: true },
]

const OPP_SYSTEM_FIELDS = [
  { name: "Title",   type: "Text Answer", system: true },
  { name: "Stage",   type: "Dropdown",   system: true },
  { name: "Value",   type: "Number",     system: true },
  { name: "Source",  type: "Text Answer", system: true },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500, color: active ? "#2563EB" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

const inputBase = { width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, boxSizing: "border-box", fontFamily: "inherit", fontSize: "0.85rem", outline: "none", color: "#4B5563", background: "#fff" }
const labelBase = { display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#4B5563", marginBottom: 6, fontFamily: "inherit" }

const EMPTY_MORE_FILTERS = { stages: [], sources: [], createdFrom: "", createdTo: "", activityFrom: "", activityTo: "" }
const EMPTY_NEW_CONTACT = { first_name: "", last_name: "", email: "", phone: "" }

function Dropdown({ isOpen, onClose, children, style }) {
  const ref = useRef()
  useEffect(() => {
    const handleClick = (e) => {
      if (isOpen && ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [isOpen, onClose])

  if (!isOpen) return null
  return (
    <div ref={ref} onClick={e => e.stopPropagation()} style={{ position: "absolute", top: "100%", left: 0, marginTop: 8, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 50, ...style }}>
      {children}
    </div>
  )
}

function Badge({ label, color = "gray" }) {
  const map = {
    gray: ["#F3F4F6", "#4B5563"],
    green: ["#DCFCE7", "#166534"],
    red: ["#FEE2E2", "#991B1B"],
    yellow: ["#FEF9C3", "#78350F"],
    blue: ["#E0F2FE", "#075985"],
    purple: ["#EDE9FE", "#6D28D9"],
    orange: ["#FFEDD5", "#9A3412"]
  }
  const [bg, col] = map[color] || map.gray
  return (
    <span style={{ background: bg, color: col, padding: "3px 10px", borderRadius: 20, fontSize: "0.76rem", fontWeight: 600, fontFamily: "inherit", textTransform: "capitalize", whiteSpace: "nowrap" }}>
      {label}
    </span>
  )
}

const fmtDate = (dStr) => formatDate(dStr, "—")

// Checkbox list used by the "More Filters" panels.
function CheckList({ options, selected, onChange, empty = "Nothing to filter yet" }) {
  if (!options.length) return <div style={{ fontSize: "0.8rem", color: "#9CA3AF", padding: "6px 0" }}>{empty}</div>
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 140, overflowY: "auto", border: "1px solid #E5E7EB", borderRadius: 6, padding: 8 }}>
      {options.map(o => (
        <label key={o.value} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#4B5563", cursor: "pointer" }}>
          <input type="checkbox" checked={selected.includes(o.value)} onChange={e => onChange(e.target.checked ? [...selected, o.value] : selected.filter(v => v !== o.value))} style={{ width: 15, height: 15, accentColor: "#2563EB" }} />
          {o.label}
        </label>
      ))}
    </div>
  )
}

function DateRange({ from, to, onFrom, onTo, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ flex: 1 }}><DateInput value={from} max={to || undefined} onChange={e => onFrom(e.target.value)} aria-label={`${label} from`} placeholder="From" style={{ ...inputBase, height: 36 }} /></div>
      <span style={{ color: "#9CA3AF" }}>→</span>
      <div style={{ flex: 1 }}><DateInput value={to} min={from || undefined} onChange={e => onTo(e.target.value)} aria-label={`${label} to`} placeholder="To" style={{ ...inputBase, height: 36 }} /></div>
    </div>
  )
}

const localIsoDate = (value) => {
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// Is a timestamp (shown in local time) inside an ISO from/to day range?
const inRange = (value, from, to) => {
  if (!from && !to) return true
  const iso = value ? localIsoDate(value) : ""
  if (!iso) return false
  if (from && iso < from) return false
  if (to && iso > to) return false
  return true
}

// Client feedback 02/12 §1.6: form values are sent the way the database stores
// and compares them (trimmed strings; emails unique ignoring case and blanks).
const trimValues = (data) =>
  Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]))

export default function CRMPage({ embed = false, embeddedTab = null }) {
  const navigate = useNavigate()
  const { tab } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useLanguage()

  useEffect(() => {
    if (embed) return
    if (tab === "website-trips") {
      navigate("/catalogue/trips", { replace: true })
    } else if (tab === "itineraries") {
      navigate("/itineraries", { replace: true })
    } else if (tab === "library") {
      navigate("/itineraries/library", { replace: true })
    } else if (tab === "opportunities" && window.location.pathname.startsWith("/crm")) {
      navigate("/itineraries/opportunities" + window.location.search, { replace: true })
    }
  }, [tab, navigate, embed])

  const activeCategory = embeddedTab || tab || "contacts"
  const [view, setView] = useState("board")
  // Opportunities sub-views: the pipeline (board / list), Settings and Tasks.
  const [oppPanel, setOppPanel] = useState("pipeline")
  const [toast, notify, closeToast] = useToast()
  const staffUsers = useStaffUsers()
  const [summaryKey, setSummaryKey] = useState(0)
  const [taskSummary] = useTaskSummary(summaryKey)
  const bumpSummary = () => setSummaryKey(k => k + 1)

  // Backend Data States
  const [contacts, setContacts] = useState([])
  const [opportunities, setOpportunities] = useState([])
  const [pipelineStages, setPipelineStages] = useState([])
  const [loadError, setLoadError] = useState("")
  const [loaded, setLoaded] = useState(false)

  // Create Opportunity modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [newOppTitle, setNewOppTitle] = useState("")
  const [newOppContactId, setNewOppContactId] = useState("")
  const [newOppContactSearch, setNewOppContactSearch] = useState("")
  const [newOppContactMode, setNewOppContactMode] = useState("existing") // existing | new
  const [newOppNewContact, setNewOppNewContact] = useState(EMPTY_NEW_CONTACT)
  const [newOppStageId, setNewOppStageId] = useState("")
  const [newOppSource, setNewOppSource] = useState("")
  const [newOppValue, setNewOppValue] = useState("")
  const [newOppOwner, setNewOppOwner] = useState("")
  const [newOppTripId, setNewOppTripId] = useState("")
  const [newOppErrors, setNewOppErrors] = useState({})
  const [creatingOpp, setCreatingOpp] = useState(false)

  // Details View States
  const [selectedContactId, setSelectedContactId] = useState(null)
  const [selectedOpportunity, setSelectedOpportunity] = useState(null)
  const [opportunityDetailsTab, setOpportunityDetailsTab] = useState("activity")

  // Fields
  const [fieldsTab, setFieldsTab] = useState("contacts")
  const [isCreateFieldModalOpen, setIsCreateFieldModalOpen] = useState(false)
  const [fieldModalErrors, setFieldModalErrors] = useState({ name: false, type: false })
  const [newFieldData, setNewFieldData] = useState({ name: "", type: "" })

  const [activeDropdown, setActiveDropdown] = useState(null)

  // Search & filter state
  const [contactSearch, setContactSearch] = useState("")
  const [oppSearch, setOppSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  // Create Contact modal
  const [isCreateContactModalOpen, setIsCreateContactModalOpen] = useState(false)
  const [newContactData, setNewContactData] = useState({ first_name: "", last_name: "", email: "", phone: "", status: "Lead", source: "" })
  const [contactErrors, setContactErrors] = useState({ first_name: false, last_name: false, email: false })

  // Custom fields (local state, no backend yet)
  const [customContactFields, setCustomContactFields] = useState([])
  const [customOppFields, setCustomOppFields] = useState([])

  // Inquiries State
  const [inquiries, setInquiries] = useState([])
  const [inquiriesLoading, setInquiriesLoading] = useState(false)
  const [inquirySearch, setInquirySearch] = useState("")
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("")
  const [selectedInquiry, setSelectedInquiry] = useState(null)
  const [replySubject, setReplySubject] = useState("")
  const [replyBody, setReplyBody] = useState("")
  const [replySending, setReplySending] = useState(false)
  const [replySuccess, setReplySuccess] = useState(false)
  const [replyError, setReplyError] = useState(null)
  const [inquiryOppBusy, setInquiryOppBusy] = useState(false)

  const handleOpenInquiry = (inquiry) => {
    setSelectedInquiry(inquiry)
    const draft = inquiriesApi.replyDraft(inquiry)
    setReplySubject(draft.subject)
    setReplyBody(draft.body)
    setReplySending(false)
    setReplySuccess(false)
    setReplyError(null)
  }

  const handleSendInquiryReply = async () => {
    if (!replySubject.trim() || !replyBody.trim()) {
      setReplyError("Subject and Message body are required.")
      return
    }
    setReplySending(true)
    setReplyError(null)
    try {
      // 1. Dispatch custom reply email via SMTP gateway
      await crmApi.sendInquiryReply(selectedInquiry.email, replySubject, replyBody)
      setReplySuccess(true)

      // 2. Automatically update inquiry status to responded in database
      await inquiriesApi.update(selectedInquiry.id, "responded")

      // 3. Update active modal view status
      setSelectedInquiry(prev => prev ? { ...prev, status: "responded" } : null)

      // 4. Reload inquiries table list
      fetchInquiries()
    } catch (err) {
      console.error(err)
      setReplyError(err instanceof Error ? err.message : "Failed to send email reply.")
    } finally {
      setReplySending(false)
    }
  }

  // Website enquiry → contact + opportunity (first stage), message kept as a note.
  const handleInquiryToOpportunity = async (inquiry) => {
    if (!inquiry?.email) return
    setInquiryOppBusy(true)
    try {
      const opp = await crmApi.createOpportunityFromInquiry({
        email: inquiry.email,
        name: inquiry.name,
        phone: inquiry.phone || undefined,
        title: `${inquiry.city || inquiry.formType || "Enquiry"} – ${inquiry.name || inquiry.email}`,
        source: `Website enquiry${inquiry.formType ? ` (${inquiry.formType})` : ""}`,
        message: inquiry.message || undefined,
      })
      notify(`Opportunity “${opp.title}” is in the pipeline`)
      await fetchData()
    } catch (e) {
      notify(e.message || "Could not create the opportunity", false)
    } finally {
      setInquiryOppBusy(false)
    }
  }

  // Website Trips State (trip-service catalogue, powers the public trips site)
  const [websiteTrips, setWebsiteTrips] = useState([])
  const [websiteTripsLoading, setWebsiteTripsLoading] = useState(false)
  const [websiteTripSearch, setWebsiteTripSearch] = useState("")
  const [selectedWebsiteTrip, setSelectedWebsiteTrip] = useState(null)
  const [websiteTripsPage, setWebsiteTripsPage] = useState(1)
  const websiteTripsPageSize = 10

  // Trips integration
  const [allTrips, setAllTrips] = useState([])
  const [tripSearchInput, setTripSearchInput] = useState("")
  const [selectedTripIds, setSelectedTripIds] = useState([])          // opp filter
  const [selectedContactTripIds, setSelectedContactTripIds] = useState([]) // contact filter
  const [contactTripSearch, setContactTripSearch] = useState("")
  const [contactTrips, setContactTrips] = useState([])                // trips for selected contact
  const [isAddTripModalOpen, setIsAddTripModalOpen] = useState(false) // add trip to opp
  const [showOppGuide, setShowOppGuide] = useState(false) // "How it works" (Agathe feedback 05/12)
  const [addTripSearch, setAddTripSearch] = useState("")
  const [linkTripOpen, setLinkTripOpen] = useState(false)             // link trip to contact
  const [linkTripSearch, setLinkTripSearch] = useState("")
  const [linkTripId, setLinkTripId] = useState("")
  const [linkTripOppId, setLinkTripOppId] = useState("new")

  const [contactAmountFilter, setContactAmountFilter] = useState("")
  const [contactMoreFilters, setContactMoreFilters] = useState({ sources: [], createdFrom: "", createdTo: "" })
  const [contactPage, setContactPage] = useState(1)
  const [contactPageSize, setContactPageSize] = useState(25)

  const [oppSortBy, setOppSortBy] = useState("date-created-latest")
  const [selectedAssignees, setSelectedAssignees] = useState([])
  const [moreFilters, setMoreFilters] = useState(EMPTY_MORE_FILTERS)

  // Activity tab: timeline / notes / tasks (contact-scoped; the opportunity view resolves these via its linked contact)
  const [contactTimeline, setContactTimeline] = useState([])
  const [contactNotes, setContactNotes] = useState([])
  const [contactTasks, setContactTasks] = useState([])
  const [newNoteBody, setNewNoteBody] = useState("")
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [taskBusy, setTaskBusy] = useState(false)

  // Contact detail: edit modal
  const [isEditContactModalOpen, setIsEditContactModalOpen] = useState(false)
  const [editContactId, setEditContactId] = useState(null)
  const [editContactData, setEditContactData] = useState({ first_name: "", last_name: "", email: "", phone: "", status: "Lead", source: "" })
  const [editContactErrors, setEditContactErrors] = useState({ first_name: false, last_name: false, email: false })

  // Opportunity detail: edit modal
  const [isEditOppModalOpen, setIsEditOppModalOpen] = useState(false)
  const [editOppData, setEditOppData] = useState({ title: "", stage_id: "", source: "", value: "", assigned_to: "" })

  const selectedContact = contacts.find(c => c.id === selectedContactId)
  // Contact id backing the Activity tab — direct for the contact view, resolved via the linked contact for the opportunity view
  const activityContactId = selectedContactId || selectedOpportunity?.contact_id
  const today = todayISO()

  const sourceOptions = useMemo(() => {
    const set = new Set(opportunities.map(o => o.source).filter(Boolean))
    return [...set].sort().map(v => ({ value: v, label: v }))
  }, [opportunities])
  const contactSourceOptions = useMemo(() => {
    const set = new Set(contacts.map(c => c.source).filter(Boolean))
    return [...set].sort().map(v => ({ value: v, label: v }))
  }, [contacts])

  // Derived filtered lists
  const filteredContacts = contacts.filter(c => {
    const q = contactSearch.toLowerCase()
    const matchSearch = !q ||
      (c.first_name || "").toLowerCase().includes(q) ||
      (c.last_name  || "").toLowerCase().includes(q) ||
      (c.email      || "").toLowerCase().includes(q) ||
      (c.phone      || "").toLowerCase().includes(q)
    const matchStatus = !statusFilter || c.status === statusFilter
    const matchTrips = selectedContactTripIds.length === 0 ||
      (c.trip_ids || []).some(id => selectedContactTripIds.includes(id))
    const matchAmount = !contactAmountFilter || (c.total_booked || 0) >= Number(contactAmountFilter)
    const matchSource = contactMoreFilters.sources.length === 0 || contactMoreFilters.sources.includes(c.source)
    const matchCreated = inRange(c.created_at, contactMoreFilters.createdFrom, contactMoreFilters.createdTo)
    return matchSearch && matchStatus && matchTrips && matchAmount && matchSource && matchCreated
  })
  const contactPages = Math.max(1, Math.ceil(filteredContacts.length / contactPageSize))
  const pagedContacts = filteredContacts.slice((Math.min(contactPage, contactPages) - 1) * contactPageSize, Math.min(contactPage, contactPages) * contactPageSize)
  useEffect(() => { setContactPage(1) }, [contactSearch, statusFilter, selectedContactTripIds, contactAmountFilter, contactMoreFilters, contactPageSize])

  const clearContactFilters = () => {
    setContactSearch("")
    setSelectedContactTripIds([])
    setContactAmountFilter("")
    setStatusFilter("")
    setContactMoreFilters({ sources: [], createdFrom: "", createdTo: "" })
  }

  // trips visible in filter dropdowns (search filtered)
  const visibleFilterTrips = allTrips.filter(t =>
    !tripSearchInput || (t.title || "").toLowerCase().includes(tripSearchInput.toLowerCase())
  )
  const visibleContactFilterTrips = allTrips.filter(t =>
    !contactTripSearch || (t.title || "").toLowerCase().includes(contactTripSearch.toLowerCase())
  )

  const filteredOpportunities = [...opportunities].filter(o => {
    const q = oppSearch.toLowerCase()
    const matchSearch = !q ||
      (o.title || "").toLowerCase().includes(q) ||
      (o.contact?.email || "").toLowerCase().includes(q) ||
      (o.contact?.phone || "").toLowerCase().includes(q) ||
      (o.contact?.first_name || "").toLowerCase().includes(q) ||
      (o.contact?.last_name  || "").toLowerCase().includes(q)
    const matchTrips = selectedTripIds.length === 0 ||
      (o.trips || []).some(t => selectedTripIds.includes(t.id))
    const matchAssignees = selectedAssignees.length === 0 || selectedAssignees.includes(o.assigned_to || "unassigned")
    const matchStage = moreFilters.stages.length === 0 || moreFilters.stages.includes(o.stage_id)
    const matchSource = moreFilters.sources.length === 0 || moreFilters.sources.includes(o.source)
    const matchCreated = inRange(o.created_at, moreFilters.createdFrom, moreFilters.createdTo)
    const matchActivity = inRange(o.last_activity_at, moreFilters.activityFrom, moreFilters.activityTo)
    return matchSearch && matchTrips && matchAssignees && matchStage && matchSource && matchCreated && matchActivity
  }).sort((a, b) => {
    if (oppSortBy === 'date-created-latest') return new Date(b.created_at || 0) - new Date(a.created_at || 0)
    if (oppSortBy === 'date-created-earliest') return new Date(a.created_at || 0) - new Date(b.created_at || 0)
    if (oppSortBy === 'last-activity-latest') return new Date(b.last_activity_at || 0) - new Date(a.last_activity_at || 0)
    if (oppSortBy === 'last-activity-earliest') return new Date(a.last_activity_at || 0) - new Date(b.last_activity_at || 0)
    if (oppSortBy === 'value-highest') return (Number(b.value) || 0) - (Number(a.value) || 0)
    return 0
  })

  const clearFilters = () => {
    setOppSearch("")
    setOppSortBy("date-created-latest")
    setSelectedTripIds([])
    setSelectedAssignees([])
    setMoreFilters(EMPTY_MORE_FILTERS)
  }

  const moreFilterCount = (moreFilters.stages.length ? 1 : 0) + (moreFilters.sources.length ? 1 : 0) + ((moreFilters.createdFrom || moreFilters.createdTo) ? 1 : 0) + ((moreFilters.activityFrom || moreFilters.activityTo) ? 1 : 0)
  const contactMoreFilterCount = (contactMoreFilters.sources.length ? 1 : 0) + ((contactMoreFilters.createdFrom || contactMoreFilters.createdTo) ? 1 : 0)

  const sortLabels = {
     'date-created-latest': t("crm.sort_date_latest", "Date created: Latest"),
     'date-created-earliest': t("crm.sort_date_earliest", "Date created: Earliest"),
     'last-activity-latest': t("crm.sort_activity_latest", "Last activity: Latest"),
     'last-activity-earliest': t("crm.sort_activity_earliest", "Last activity: Earliest"),
     'value-highest': t("crm.sort_value_highest", "Value: Highest"),
  }

  // Fetch Data from Backend
  const fetchData = async () => {
    try {
      const [contactsData, oppsData, stagesData, tripsData] = await Promise.all([
        crmApi.listContacts(0, 2000),
        crmApi.listOpportunities(0, 2000),
        crmApi.listPipelineStages(),
        tripsApi.list().catch(() => []),
      ])
      setContacts(Array.isArray(contactsData) ? contactsData : [])
      setOpportunities(Array.isArray(oppsData) ? oppsData : [])
      setPipelineStages(Array.isArray(stagesData) ? stagesData : [])
      setAllTrips(Array.isArray(tripsData) ? tripsData : [])
      setLoadError("")
    } catch (error) {
      console.error("Failed to fetch CRM data:", error)
      setLoadError(error.message || "Could not load the CRM data")
    } finally {
      setLoaded(true)
    }
  }

  useEffect(() => { fetchData() }, [])

  // Keep the open opportunity in sync with the freshly loaded list.
  useEffect(() => {
    if (!selectedOpportunity) return
    const fresh = opportunities.find(o => o.id === selectedOpportunity.id)
    if (fresh && fresh !== selectedOpportunity) setSelectedOpportunity(fresh)
  }, [opportunities]) // eslint-disable-line react-hooks/exhaustive-deps

  // Deep links: ?opp=<id> opens an opportunity, ?contact=<id> a contact.
  useEffect(() => {
    if (!loaded) return
    const oppId = searchParams.get("opp")
    const contactId = searchParams.get("contact")
    if (oppId) {
      const found = opportunities.find(o => o.id === oppId)
      if (found) setSelectedOpportunity(found)
      else crmApi.getOpportunity(oppId).then(setSelectedOpportunity).catch(() => notify("That opportunity no longer exists", false))
    } else if (contactId) {
      setSelectedContactId(contactId)
    }
    if (oppId || contactId) {
      const next = new URLSearchParams(searchParams)
      next.delete("opp")
      next.delete("contact")
      setSearchParams(next, { replace: true })
    }
  }, [loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchInquiries = useCallback(() => {
    setInquiriesLoading(true)
    inquiriesApi.list()
      .then(res => setInquiries(res?.data || []))
      .catch(() => setInquiries([]))
      .finally(() => setInquiriesLoading(false))
  }, [])

  useEffect(() => {
    if (activeCategory === "inquiries") {
      fetchInquiries()
    }
  }, [activeCategory, fetchInquiries])

  const fetchWebsiteTrips = useCallback(() => {
    setWebsiteTripsLoading(true)
    websiteTripsApi.list()
      .then(rows => setWebsiteTrips(Array.isArray(rows) ? rows : []))
      .catch(() => setWebsiteTrips([]))
      .finally(() => setWebsiteTripsLoading(false))
  }, [])

  useEffect(() => {
    setWebsiteTripsPage(1)
  }, [websiteTripSearch])

  const filteredWebsiteTrips = useMemo(() => {
    const s = websiteTripSearch.toLowerCase()
    if (!s) return websiteTrips
    return websiteTrips.filter(t =>
      (t.title || "").toLowerCase().includes(s) ||
      (t.destination || "").toLowerCase().includes(s) ||
      (t.status || "").toLowerCase().includes(s)
    )
  }, [websiteTrips, websiteTripSearch])

  const websiteTripsTotalPages = Math.max(1, Math.ceil(filteredWebsiteTrips.length / websiteTripsPageSize))

  useEffect(() => {
    setWebsiteTripsPage(p => Math.min(p, websiteTripsTotalPages))
  }, [websiteTripsTotalPages])

  const paginatedWebsiteTrips = useMemo(() => {
    const start = (websiteTripsPage - 1) * websiteTripsPageSize
    return filteredWebsiteTrips.slice(start, start + websiteTripsPageSize)
  }, [filteredWebsiteTrips, websiteTripsPage])

  useEffect(() => {
    if (activeCategory === "website-trips") {
      fetchWebsiteTrips()
    }
  }, [activeCategory, fetchWebsiteTrips])

  // Live updates: a new "Get in Touch" submission, booking (or a change made by
  // another admin user) shows up here instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "contact.created" || event_type === "contact.updated") {
        fetchData()
        if (activeCategory === "inquiries") fetchInquiries()
      } else if (event_type === "booking.created" || event_type === "booking.updated") {
        fetchData()
      }
    })
    return unsubscribe
  }, [activeCategory, fetchInquiries])

  const openWebsiteTrip = (trip) => {
    setSelectedWebsiteTrip(trip)
    websiteTripsApi.get(trip.id)
      .then(full => setSelectedWebsiteTrip(full))
      .catch(() => {})
  }

  const handleDeleteWebsiteTrip = (trip) => {
    if (!window.confirm(`Delete trip "${trip.destination || ""}"? This cannot be undone.`)) return
    websiteTripsApi.delete(trip.id)
      .then(() => {
        if (selectedWebsiteTrip?.id === trip.id) setSelectedWebsiteTrip(null)
        fetchWebsiteTrips()
      })
      .catch(err => alert(err.message || "Failed to delete trip"))
  }

  const handleCompleteWebsiteTrip = (trip) => {
    if (!window.confirm(`Mark trip "${trip.destination || ""}" as completed? It will show under Completed on the trips site.`)) return
    websiteTripsApi.complete(trip.id)
      .then(() => fetchWebsiteTrips())
      .catch(err => alert(err.message || "Failed to complete trip"))
  }

  const handleUpdateInquiryStatus = (id, newStatus) => {
    inquiriesApi.update(id, newStatus)
      .then(() => {
        fetchInquiries()
      })
      .catch(err => alert(err.message || "Failed to update status"))
  }

  const handleDeleteInquiry = (id, name) => {
    if (!window.confirm(`Delete inquiry from "${name}"? This cannot be undone.`)) return
    inquiriesApi.delete(id)
      .then(() => {
        fetchInquiries()
      })
      .catch(err => alert(err.message || "Failed to delete inquiry"))
  }

  const loadContactTrips = useCallback((id) => {
    if (!id) { setContactTrips([]); return Promise.resolve() }
    return crmApi.listContactTrips(id)
      .then(data => setContactTrips(Array.isArray(data) ? data : []))
      .catch(() => setContactTrips([]))
  }, [])
  useEffect(() => { loadContactTrips(selectedContactId) }, [selectedContactId, loadContactTrips])

  const refreshTimeline = useCallback(() => {
    if (!activityContactId) return
    crmApi.getTimeline(activityContactId).then(tl => setContactTimeline(Array.isArray(tl) ? tl : [])).catch(() => {})
  }, [activityContactId])

  // Activity tab data: timeline, notes, tasks — keyed off the resolved contact id
  useEffect(() => {
    setNewNoteBody("")
    setIsAddTaskOpen(false)
    setEditingTaskId(null)
    if (!activityContactId) {
      setContactTimeline([])
      setContactNotes([])
      setContactTasks([])
      return
    }
    Promise.all([
      crmApi.getTimeline(activityContactId),
      crmApi.listNotes(activityContactId),
      crmApi.listTasks(activityContactId),
    ]).then(([timeline, notes, tasks]) => {
      setContactTimeline(Array.isArray(timeline) ? timeline : [])
      setContactNotes(Array.isArray(notes) ? notes : [])
      setContactTasks(Array.isArray(tasks) ? tasks : [])
    }).catch(() => {
      setContactTimeline([])
      setContactNotes([])
      setContactTasks([])
    })
  }, [activityContactId])

  const afterActivity = () => {
    refreshTimeline()
    bumpSummary()
    fetchData()
  }
  const taskActions = useTaskActions({ setTasks: setContactTasks, notify, onChanged: afterActivity })

  // ── Create Opportunity (an explicit contact is required) ──
  const resetCreateOpp = () => {
    setNewOppTitle("")
    setNewOppContactId("")
    setNewOppContactSearch("")
    setNewOppContactMode(contacts.length ? "existing" : "new")
    setNewOppNewContact(EMPTY_NEW_CONTACT)
    setNewOppStageId("")
    setNewOppSource("")
    setNewOppValue("")
    setNewOppOwner("")
    setNewOppTripId("")
    setNewOppErrors({})
  }
  const openCreateOpp = () => { resetCreateOpp(); setIsCreateModalOpen(true) }

  const handleCreateOpportunity = async () => {
    const errors = {}
    if (!newOppTitle.trim()) errors.title = "Enter an opportunity title"
    if (newOppContactMode === "existing" && !newOppContactId) errors.contact = "Choose the contact this opportunity is for"
    if (newOppContactMode === "new") {
      if (!newOppNewContact.first_name.trim()) errors.first_name = "Required"
      if (!newOppNewContact.last_name.trim()) errors.last_name = "Required"
      if (!/^\S+@\S+\.\S+$/.test(newOppNewContact.email.trim())) errors.email = "Enter a valid email"
    }
    setNewOppErrors(errors)
    if (Object.keys(errors).length) return
    setCreatingOpp(true)
    try {
      let contactId = newOppContactId
      if (newOppContactMode === "new") {
        const c = await crmApi.createContact({
          first_name: newOppNewContact.first_name.trim(),
          last_name: newOppNewContact.last_name.trim(),
          email: newOppNewContact.email.trim(),
          phone: newOppNewContact.phone.trim() || undefined,
          status: "Lead",
          source: newOppSource.trim() || "Manual",
        })
        contactId = c.id
      }
      const opp = await crmApi.createOpportunity({
        title: newOppTitle.trim(),
        contact_id: contactId,
        stage_id: newOppStageId || undefined,
        source: newOppSource.trim() || undefined,
        value: newOppValue === "" ? undefined : Number(newOppValue),
        assigned_to: newOppOwner || undefined,
        trip_id: newOppTripId || undefined,
      })
      setIsCreateModalOpen(false)
      notify(`Opportunity “${opp.title}” created`)
      await fetchData()
    } catch (error) {
      notify(error.message || "Could not create the opportunity", false)
    } finally {
      setCreatingOpp(false)
    }
  }

  // Board drag & drop / stage select: optimistic, reverted if the save fails.
  const handleMoveOpportunity = async (opp, stageId) => {
    const stage = pipelineStages.find(st => st.id === stageId)
    const before = opportunities
    setOpportunities(prev => prev.map(o => (o.id === opp.id ? { ...o, stage_id: stageId, stage: stage || o.stage } : o)))
    try {
      const updated = await crmApi.updateOpportunity(opp.id, { stage_id: stageId })
      setOpportunities(prev => prev.map(o => (o.id === opp.id ? updated : o)))
      if (selectedOpportunity?.id === opp.id) setSelectedOpportunity(updated)
      notify(`“${opp.title}” moved to ${stage?.name || "the new stage"}`)
      if (activityContactId === opp.contact_id) refreshTimeline()
      crmApi.listPipelineStages().then(rows => Array.isArray(rows) && setPipelineStages(rows)).catch(() => {})
    } catch (error) {
      setOpportunities(before)
      notify(error.message || "Could not move the opportunity", false)
    }
  }

  // Create Contact Handler
  const handleCreateContact = async () => {
    const errors = {
      first_name: !newContactData.first_name.trim(),
      last_name:  !newContactData.last_name.trim(),
      email:      !newContactData.email.trim(),
    }
    setContactErrors(errors)
    if (errors.first_name || errors.last_name || errors.email) return
    try {
      // 02/12: stored trimmed — the database keeps one contact per email
      // ignoring case and surrounding blanks (409 when it already exists).
      await crmApi.createContact(trimValues(newContactData))
      setIsCreateContactModalOpen(false)
      setNewContactData({ first_name: "", last_name: "", email: "", phone: "", status: "Lead", source: "" })
      setContactErrors({ first_name: false, last_name: false, email: false })
      notify("Contact created")
      fetchData()
    } catch (error) {
      notify(error.message || "Could not create the contact", false)
    }
  }

  // --- Activity tab: notes & tasks handlers ---
  const handleAddNote = async () => {
    if (!newNoteBody.trim() || !activityContactId) return
    try {
      const note = await crmApi.addNote(activityContactId, newNoteBody.trim(), selectedOpportunity?.id)
      setContactNotes(prev => [note, ...prev])
      setNewNoteBody("")
      notify("Note added")
      refreshTimeline()
      fetchData()
    } catch (error) {
      notify(error.message || "Could not add the note", false)
    }
  }

  const handleAddTask = async (data) => {
    if (!activityContactId) return
    setTaskBusy(true)
    try {
      const task = await crmApi.addTask(activityContactId, data)
      setContactTasks(prev => [task, ...prev])
      setIsAddTaskOpen(false)
      notify("Task added")
      afterActivity()
    } catch (error) {
      notify(error.message || "Could not add the task", false)
    } finally {
      setTaskBusy(false)
    }
  }

  // --- Contact detail: edit / delete / convert ---
  const openEditContact = (contact) => {
    if (!contact) return
    setEditContactId(contact.id)
    setEditContactData({
      first_name: contact.first_name || "",
      last_name:  contact.last_name || "",
      email:      contact.email || "",
      phone:      contact.phone || "",
      status:     contact.status || "Lead",
      source:     contact.source || "",
    })
    setEditContactErrors({ first_name: false, last_name: false, email: false })
    setIsEditContactModalOpen(true)
  }
  const openEditContactModal = () => openEditContact(selectedContact)
  const openEditContactForRow = (contact) => openEditContact(contact)

  const handleUpdateContact = async () => {
    const errors = {
      first_name: !editContactData.first_name.trim(),
      last_name:  !editContactData.last_name.trim(),
      email:      !editContactData.email.trim(),
    }
    setEditContactErrors(errors)
    if (errors.first_name || errors.last_name || errors.email) return
    try {
      await crmApi.updateContact(editContactId || selectedContactId, trimValues(editContactData))
      setIsEditContactModalOpen(false)
      notify("Contact saved")
      fetchData()
    } catch (error) {
      notify(error.message || "Could not save the contact", false)
    }
  }

  const handleDeleteContact = async () => {
    if (!selectedContactId) return
    if (!window.confirm("Delete this contact? Its opportunities, notes and tasks are deleted too. This cannot be undone.")) return
    try {
      await crmApi.deleteContact(selectedContactId)
      setSelectedContactId(null)
      notify("Contact deleted")
      fetchData()
    } catch (error) {
      notify(error.message || "Could not delete the contact", false)
    }
  }

  const handleDeleteContactForRow = async (contact) => {
    if (!window.confirm(`Are you sure you want to delete contact "${contact.first_name || ""} ${contact.last_name || ""}"? Its opportunities, notes and tasks are deleted too. This cannot be undone.`)) return
    try {
      await crmApi.deleteContact(contact.id)
      if (selectedContactId === contact.id) setSelectedContactId(null)
      notify("Contact deleted")
      fetchData()
    } catch (error) {
      notify(error.message || "Failed to delete contact", false)
    }
  }

  const handleConvertLead = async () => {
    if (!selectedContactId) return
    try {
      await crmApi.convertLead(selectedContactId)
      notify("Converted to customer")
      fetchData()
    } catch (error) {
      notify(error.message || "Could not convert the lead", false)
    }
  }

  // --- Opportunity detail: edit / delete / owner ---
  const openEditOppModal = () => {
    if (!selectedOpportunity) return
    setEditOppData({
      title:    selectedOpportunity.title || "",
      stage_id: selectedOpportunity.stage_id || "",
      source:   selectedOpportunity.source || "",
      value:    selectedOpportunity.value ?? "",
      assigned_to: selectedOpportunity.assigned_to || "",
    })
    setIsEditOppModalOpen(true)
  }

  const saveOpportunity = async (payload, message = "Opportunity saved") => {
    try {
      const updated = await crmApi.updateOpportunity(selectedOpportunity.id, payload)
      setSelectedOpportunity(updated)
      setOpportunities(prev => prev.map(o => (o.id === updated.id ? updated : o)))
      notify(message)
      refreshTimeline()
      return updated
    } catch (error) {
      notify(error.message || "Could not save the opportunity", false)
      return null
    }
  }

  const handleUpdateOpportunity = async () => {
    if (!editOppData.title.trim()) { notify("Enter an opportunity title", false); return }
    const ok = await saveOpportunity({
      title:    editOppData.title.trim(),
      stage_id: editOppData.stage_id || selectedOpportunity.stage_id,
      source:   editOppData.source || null,
      value:    editOppData.value === "" ? null : Number(editOppData.value),
      assigned_to: editOppData.assigned_to || null,
    })
    if (ok) { setIsEditOppModalOpen(false); fetchData() }
  }

  const handleDeleteOpportunity = async () => {
    if (!selectedOpportunity) return
    if (!window.confirm("Delete this opportunity? Its notes and tasks stay on the contact. This cannot be undone.")) return
    try {
      await crmApi.deleteOpportunity(selectedOpportunity.id)
      setSelectedOpportunity(null)
      notify("Opportunity deleted")
      fetchData()
    } catch (error) {
      notify(error.message || "Could not delete the opportunity", false)
    }
  }

  // --- Trips on an opportunity / contact ---
  const handleAddTripToOpp = async (trip) => {
    try {
      await crmApi.addOppTrip(selectedOpportunity.id, trip.id)
      setSelectedOpportunity(prev => ({ ...prev, trips: [...(prev.trips || []).filter(x => x.id !== trip.id), trip] }))
      setIsAddTripModalOpen(false)
      setAddTripSearch("")
      notify(`“${trip.title}” linked`)
      refreshTimeline()
      fetchData()
    } catch (error) {
      notify(error.message || "Could not link the trip", false)
    }
  }

  const handleRemoveTripFromOpp = async (trip) => {
    if (!window.confirm(`Remove “${trip.title}” from this opportunity?`)) return
    try {
      await crmApi.removeOppTrip(selectedOpportunity.id, trip.id)
      setSelectedOpportunity(prev => ({ ...prev, trips: (prev.trips || []).filter(x => x.id !== trip.id) }))
      notify("Trip removed")
      refreshTimeline()
      fetchData()
    } catch (error) {
      notify(error.message || "Could not remove the trip", false)
    }
  }

  const contactOpps = useMemo(
    () => opportunities.filter(o => o.contact_id === (selectedContactId || selectedOpportunity?.contact_id)),
    [opportunities, selectedContactId, selectedOpportunity],
  )

  const handleLinkTripToContact = async () => {
    if (!linkTripId || !selectedContactId) return
    try {
      const opp = await crmApi.linkContactTrip(selectedContactId, linkTripId, linkTripOppId === "new" ? {} : { opportunity_id: linkTripOppId })
      setLinkTripOpen(false)
      setLinkTripId("")
      setLinkTripSearch("")
      notify(`Trip linked through “${opp.title}”`)
      loadContactTrips(selectedContactId)
      refreshTimeline()
      fetchData()
    } catch (error) {
      notify(error.message || "Could not link the trip", false)
    }
  }

  // --- CSV exports (filtered lists) ---
  const exportOpportunities = () => {
    downloadCsv(`opportunities-${today}.csv`,
      ["Title", "Stage", "Contact", "Email", "Phone", "Owner", "Source", "Value (EUR)", "Trips", "Created (DD/MM/YYYY)", "Last activity (DD/MM/YYYY)"],
      filteredOpportunities.map(o => [o.title, o.stage?.name || "", o.contact_name || contactName(o.contact), o.contact?.email || o.email || "", o.contact?.phone || "", o.assigned_to_name || "", o.source || "", o.value ?? "", (o.trips || []).map(x => x.title).join("; "), formatDate(o.created_at), formatDate(o.last_activity_at)]))
    setActiveDropdown(null)
    notify(`${filteredOpportunities.length} opportunities exported`)
  }
  const exportContacts = () => {
    downloadCsv(`contacts-${today}.csv`,
      ["First name", "Last name", "Email", "Phone", "Status", "Source", "Number of trips", "Amount booked (EUR)", "Last booked (DD/MM/YYYY)", "Created (DD/MM/YYYY)"],
      filteredContacts.map(c => [c.first_name, c.last_name, c.email, c.phone || "", c.status, c.source || "", c.trips_count ?? 0, c.total_booked ?? 0, formatDate(c.last_booked_at), formatDate(c.created_at)]))
    setActiveDropdown(null)
    notify(`${filteredContacts.length} contacts exported`)
  }

  // --- Shared Activity tab content (used by both the contact and opportunity detail views) ---
  const renderActivityContent = () => {
    const oppChoices = contactOpps
    return (
    <div style={{ maxWidth: 820 }}>
      {/* Tasks */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h4 style={{ margin: 0, fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Tasks ({contactTasks.filter(x => !x.completed).length} open)</h4>
          <button onClick={() => { setIsAddTaskOpen(v => !v); setEditingTaskId(null) }} style={{ background: "none", border: "none", color: "#2563EB", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}>
            {isAddTaskOpen ? "Cancel" : "+ Add Task"}
          </button>
        </div>
        {isAddTaskOpen && (
          <div style={{ marginBottom: 12 }}>
            <TaskEditor users={staffUsers} opportunities={oppChoices} defaultOpportunityId={selectedOpportunity?.id} busy={taskBusy}
              onCancel={() => setIsAddTaskOpen(false)} onSubmit={handleAddTask} />
          </div>
        )}
        {contactTasks.length === 0 ? (
          <div style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>No tasks yet</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {contactTasks.map(task => (
              editingTaskId === task.id ? (
                <TaskEditor key={task.id} task={task} users={staffUsers} opportunities={oppChoices} busy={taskBusy}
                  onCancel={() => setEditingTaskId(null)}
                  onSubmit={async (data) => { if (await taskActions.update(task, data)) setEditingTaskId(null) }} />
              ) : (
                <TaskItem key={task.id} task={task} today={today} onToggle={taskActions.toggle} onEdit={x => { setEditingTaskId(x.id); setIsAddTaskOpen(false) }} onDelete={taskActions.remove} />
              )
            ))}
          </div>
        )}
      </div>

      {/* Notes */}
      <div style={{ marginBottom: 32 }}>
        <h4 style={{ margin: "0 0 12px 0", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Notes</h4>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <textarea
            value={newNoteBody}
            onChange={e => setNewNoteBody(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleAddNote() }}
            placeholder="Add a note… (Ctrl+Enter to save)"
            rows={2}
            style={{ flex: 1, padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", outline: "none", fontFamily: "inherit", resize: "vertical" }}
          />
          <button onClick={handleAddNote} style={{ height: 38, padding: "0 16px", background: "#22C55E", border: "none", color: "#fff", borderRadius: 6, fontWeight: 600, fontSize: "0.8rem", cursor: "pointer", alignSelf: "flex-start" }}>Add</button>
        </div>
        {contactNotes.length === 0 ? (
          <div style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>No notes yet</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {contactNotes.map(note => (
              <div key={note.id} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, background: "#F9FAFB" }}>
                <div style={{ fontSize: "0.85rem", color: "#4B5563", whiteSpace: "pre-wrap" }}>{note.body}</div>
                <div style={{ fontSize: "0.72rem", color: "#9CA3AF", marginTop: 4 }}>
                  {note.author_name || "System"}{note.created_at ? ` · ${formatDateTime(note.created_at)}` : ""}
                  {note.opportunity_id && note.opportunity_id !== selectedOpportunity?.id && opportunities.find(o => o.id === note.opportunity_id) ? ` · ${opportunities.find(o => o.id === note.opportunity_id).title}` : ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timeline */}
      <h4 style={{ margin: "0 0 16px 0", fontSize: "0.85rem", fontWeight: 600, color: "#4B5563" }}>Activity</h4>
      <div style={{ position: "relative", paddingLeft: 24, borderLeft: "2px solid #E5E7EB", display: "flex", flexDirection: "column", gap: 12 }}>
        {contactTimeline.length === 0 && (
          <div style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>No activity yet</div>
        )}
        {contactTimeline.map(entry => (
          <div key={entry.id} style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: -31, top: 2, background: "#fff", width: 12, height: 12, borderRadius: "50%", border: `2px solid ${selectedOpportunity && entry.opportunity_id === selectedOpportunity.id ? "#2563EB" : "#E5E7EB"}` }}></span>
            <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
                <div style={{ fontSize: "0.85rem", color: "#4B5563" }}>{entry.description}{entry.user_name ? <span style={{ color: "#9CA3AF" }}> · {entry.user_name}</span> : null}</div>
                <div style={{ fontSize: "0.75rem", color: "#9CA3AF", whiteSpace: "nowrap" }}>{formatDateTime(entry.created_at)}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
    )
  }

  const toggleDropdown = (id, e) => {
    e.stopPropagation()
    setActiveDropdown(activeDropdown === id ? null : id)
  }

  const handleCreateField = () => {
    const errors = { name: !newFieldData.name.trim(), type: !newFieldData.type }
    setFieldModalErrors(errors)
    if (!errors.name && !errors.type) {
      const field = { name: newFieldData.name.trim(), type: newFieldData.type, system: false, updated: formatDateTime(new Date()) }
      if (fieldsTab === "contacts") setCustomContactFields(prev => [...prev, field])
      else setCustomOppFields(prev => [...prev, field])
      setIsCreateFieldModalOpen(false)
      setNewFieldData({ name: "", type: "" })
      setFieldModalErrors({ name: false, type: false })
    }
  }

  const closeFieldModal = () => {
    setIsCreateFieldModalOpen(false)
    setNewFieldData({ name: "", type: "" })
    setFieldModalErrors({ name: false, type: false })
  }

  const tabBtn = (key, label, extra) => (
    <button key={key} onClick={() => setOpportunityDetailsTab(key)} style={{ background: "none", border: "none", borderBottom: opportunityDetailsTab === key ? "2px solid #2563EB" : "2px solid transparent", color: opportunityDetailsTab === key ? "#2563EB" : "#6B7280", fontWeight: 600, fontSize: "0.85rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>
      {label}{extra}
    </button>
  )

  const tripCard = (trip, actions) => (
    <div key={`${trip.relation || ""}-${trip.opportunity_id || ""}-${trip.id}`} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <div style={{ display: "flex", gap: 16, minWidth: 0 }}>
        <div style={{ width: 72, height: 72, borderRadius: 8, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
          {trip.cover_image
            ? <img src={trip.cover_image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}><Plane size={26} /></div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 0 }}>
          <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>{trip.title}</div>
          <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 4 }}>{trip.destination}</div>
          {(trip.start_date || trip.end_date) && <div style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{formatDateRange(trip.start_date, trip.end_date)}</div>}
          {trip.relation === "booked" && <div style={{ fontSize: "0.75rem", color: "#166534", marginTop: 4 }}>Booked{trip.booking_status ? ` · ${trip.booking_status}` : ""}</div>}
          {trip.relation === "opportunity" && <div style={{ fontSize: "0.75rem", color: "#1D4ED8", marginTop: 4 }}>Opportunity: {trip.opportunity_title}</div>}
        </div>
      </div>
      {actions}
    </div>
  )

  // Add trip to an opportunity — rendered inside the detail view.
  const addTripModal = (
    <AnimatePresence>
      {isAddTripModalOpen && selectedOpportunity && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsAddTripModalOpen(false)}>
          <div role="dialog" aria-label="Add Trip to Opportunity" style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxWidth: "94vw", maxHeight: "80vh", display: "flex", flexDirection: "column", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Add Trip to Opportunity</h2>
              <button onClick={() => setIsAddTripModalOpen(false)} aria-label="Close" style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={18} /></button>
            </div>
            <div style={{ position: "relative", marginBottom: 16 }}>
              <span style={{ position: "absolute", left: 12, top: 11, color: "#2563EB" }}><Search size={16} /></span>
              <input autoFocus value={addTripSearch} onChange={e => setAddTripSearch(e.target.value)} placeholder="Search trips by title or destination…" aria-label="Search trips" style={{ ...inputBase, paddingLeft: 36 }} />
            </div>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
              {(() => {
                const q = addTripSearch.toLowerCase()
                const rows = allTrips
                  .filter(tr => !q || (tr.title || "").toLowerCase().includes(q) || (tr.destination || "").toLowerCase().includes(q))
                  .filter(tr => !(selectedOpportunity.trips || []).some(ot => ot.id === tr.id))
                  .slice(0, 60)
                if (!rows.length) return <div style={{ textAlign: "center", padding: "32px 0", color: "#9CA3AF", fontSize: "0.9rem" }}>No trips found</div>
                return rows.map(trip => (
                  <button key={trip.id} onClick={() => handleAddTripToOpp(trip)} style={{ display: "flex", gap: 12, alignItems: "center", padding: 12, border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "#F0FDFE" }}
                    onMouseLeave={e => { e.currentTarget.style.background = "#fff" }}
                  >
                    <div style={{ width: 48, height: 48, borderRadius: 6, background: "#E5E7EB", overflow: "hidden", flexShrink: 0 }}>
                      {trip.cover_image
                        ? <img src={trip.cover_image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#9CA3AF" }}><Plane size={20} /></div>}
                    </div>
                    <div>
                      <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#374151" }}>{trip.title}</div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>{trip.destination}{trip.start_date ? ` · ${formatDate(trip.start_date)}` : ""}</div>
                    </div>
                  </button>
                ))
              })()}
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  )

  // --- RENDERING DETAIL VIEW ---
  if (selectedOpportunity) {
    const opp = selectedOpportunity
    const oppContact = contacts.find(c => c.id === opp.contact_id) || opp.contact
    const oppDetailContent = (
      <div style={{ display: "flex", flex: 1, height: "100%", width: "100%" }}>
        <Toast {...(toast || {})} onClose={closeToast} />
        <motion.main
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}
          style={{ flex: 1, display: "flex", overflow: "hidden", background: "#fff", fontFamily: "inherit" }}
        >

          {/* Left Sidebar Profile */}
          <div style={{ width: 340, flexShrink: 0, borderRight: "1px solid #E5E7EB", background: "#F9FAFB", display: "flex", flexDirection: "column", overflowY: "auto" }}>

            {/* Header */}
            <div style={{ padding: 24, borderBottom: "1px solid #E5E7EB" }}>
              <button onClick={() => setSelectedOpportunity(null)} style={{ background: "none", border: "none", color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: 0, marginBottom: 24 }}>
                ← Opportunities
              </button>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#374151", lineHeight: 1.4 }}>{opp.title}</h2>
                  <p style={{ margin: "8px 0 2px", fontSize: "0.85rem", color: "#4B5563" }}>{opp.contact_name || contactName(oppContact)}</p>
                  <p style={{ margin: "0 0 8px", fontSize: "0.82rem", color: "#6B7280", display: "flex", alignItems: "center", gap: 6 }}>
                    <Mail size={14} /> {opp.email || oppContact?.email || "No email"}
                  </p>
                  <button onClick={() => { const cid = opp.contact_id; setSelectedOpportunity(null); setOpportunityDetailsTab("activity"); setSelectedContactId(cid) }} style={{ background: "none", border: "none", color: "#2563EB", fontSize: "0.8rem", cursor: "pointer", padding: 0 }}>View contact</button>
                </div>
                <div style={{ position: "relative" }}>
                  <button onClick={(e) => toggleDropdown('oppActions', e)} aria-label="Opportunity actions" style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#6B7280", cursor: "pointer", padding: 0 }}>⋮</button>
                  <Dropdown isOpen={activeDropdown === 'oppActions'} onClose={() => setActiveDropdown(null)} style={{ width: 180, right: 0, left: 'auto' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                      <button onClick={() => { setActiveDropdown(null); openEditOppModal() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Opportunity</button>
                      <button onClick={() => { setActiveDropdown(null); handleDeleteOpportunity() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#EF4444', cursor: 'pointer', fontFamily: 'inherit' }}>Delete Opportunity</button>
                    </div>
                  </Dropdown>
                </div>
              </div>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>
              {/* Overview */}
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4B5563", marginBottom: 16 }}>Overview</div>
                <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: "12px 12px", fontSize: "0.85rem", alignItems: "center" }}>
                  <span style={{ color: "#6B7280" }}>Stage</span>
                  <select value={opp.stage_id || ""} onChange={e => handleMoveOpportunity(opp, e.target.value)} aria-label="Stage" style={{ ...inputBase, height: 34 }}>
                    {pipelineStages.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
                  </select>

                  <span style={{ color: "#6B7280" }}>Owner</span>
                  <StaffUserSelect value={opp.assigned_to} users={staffUsers} ariaLabel="Owner" onChange={v => saveOpportunity({ assigned_to: v }, v ? "Owner saved" : "Owner removed")} style={{ width: "100%" }} />

                  <span style={{ color: "#6B7280" }}>Source</span>
                  <span style={{ color: opp.source ? "#4B5563" : "#9CA3AF" }}>{opp.source || "Not set"}</span>

                  <span style={{ color: "#6B7280" }}>Value</span>
                  <span style={{ color: opp.value != null ? "#166534" : "#9CA3AF", fontWeight: opp.value != null ? 600 : 400 }}>{opp.value != null ? fmtMoney(opp.value) : "Not set"}</span>

                  <span style={{ color: "#6B7280" }}>Last Activity</span>
                  <span style={{ color: "#4B5563" }}>{formatDateTime(opp.last_activity_at, "-")}</span>

                  <span style={{ color: "#6B7280" }}>Created</span>
                  <span style={{ color: "#4B5563" }}>{formatDate(opp.created_at, "-")}</span>
                </div>
                <button onClick={openEditOppModal} style={{ marginTop: 14, background: "none", border: "none", padding: 0, color: "#2563EB", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}>Edit title, source or value</button>
              </div>

              {/* Linked trips */}
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4B5563", marginBottom: 12 }}>Trips ({(opp.trips || []).length})</div>
                {(opp.trips || []).length === 0 ? (
                  <div style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>No trip linked yet.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {(opp.trips || []).map(tr => <div key={tr.id} style={{ fontSize: "0.82rem", color: "#2563EB" }}>{tr.title}</div>)}
                  </div>
                )}
                <button onClick={() => { setOpportunityDetailsTab("trips"); setIsAddTripModalOpen(true) }} style={{ marginTop: 10, background: "none", border: "none", padding: 0, color: "#2563EB", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}>+ Add existing trip</button>
              </div>

              {/* Contact */}
              {oppContact && (
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4B5563", marginBottom: 12 }}>Contact</div>
                  <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: "10px 12px", fontSize: "0.82rem" }}>
                    <span style={{ color: "#6B7280" }}>Status</span><span style={{ color: "#4B5563" }}>{oppContact.status || "-"}</span>
                    <span style={{ color: "#6B7280" }}>Phone</span><span style={{ color: oppContact.phone ? "#4B5563" : "#9CA3AF" }}>{oppContact.phone || "Not set"}</span>
                    <span style={{ color: "#6B7280" }}>Opportunities</span><span style={{ color: "#4B5563" }}>{contactOpps.length}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Main Content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", minWidth: 0 }}>
            <div style={{ display: "flex", borderBottom: "1px solid #E5E7EB", padding: "0 24px", paddingTop: 16, gap: 24 }}>
              {tabBtn("activity", "Activity")}
              {tabBtn("messages", "Messages")}
              {tabBtn("trips", "Trips", ` (${(opp.trips || []).length})`)}
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: 32, background: "#fff" }}>
              {opportunityDetailsTab === 'activity' && renderActivityContent()}
              {opportunityDetailsTab === 'messages' && (
                <CrmMessagesPanel opportunity={opp} contact={oppContact} notify={notify} onSent={() => { refreshTimeline(); fetchData() }} />
              )}
              {opportunityDetailsTab === 'trips' && (
                 <div style={{ maxWidth: 1000 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                       <h3 style={{ margin: 0, fontSize: "0.9rem", color: "#4B5563" }}>Interested Trips ({(opp.trips || []).length})</h3>
                       <button onClick={() => setIsAddTripModalOpen(true)} style={{ height: 36, padding: "0 16px", border: "1px solid #2563EB", borderRadius: 6, background: "#fff", color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Add Existing Trip</button>
                    </div>
                    {(opp.trips || []).length === 0 && (
                      <div style={{ textAlign: "center", padding: "40px 0", color: "#9CA3AF", fontSize: "0.9rem" }}>
                        No trips linked yet. Click "Add Existing Trip" to link one.
                      </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {(opp.trips || []).map(trip => tripCard(trip, (
                        <button onClick={() => handleRemoveTripFromOpp(trip)} title="Remove from this opportunity" aria-label={`Remove ${trip.title}`} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 4 }}>
                          <Trash2 size={16} />
                        </button>
                      )))}
                    </div>
                 </div>
              )}
            </div>
          </div>
        </motion.main>

        {addTripModal}

        {/* Edit Opportunity Modal */}
        <AnimatePresence>
          {isEditOppModalOpen && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsEditOppModalOpen(false)}>
              <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 460, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Edit Opportunity</h2>
                  <button onClick={() => setIsEditOppModalOpen(false)} style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}><X size={18} /></button>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={labelBase}>Opportunity Title <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={editOppData.title} onChange={e => setEditOppData({ ...editOppData, title: e.target.value })} placeholder="Enter opportunity title" style={inputBase} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={labelBase}>Stage</label>
                    <select value={editOppData.stage_id} onChange={e => setEditOppData({ ...editOppData, stage_id: e.target.value })} style={inputBase}>
                      {pipelineStages.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelBase}>Owner</label>
                    <StaffUserSelect value={editOppData.assigned_to} users={staffUsers} onChange={v => setEditOppData({ ...editOppData, assigned_to: v || "" })} style={{ ...inputBase }} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
                  <div>
                    <label style={labelBase}>Source</label>
                    <input value={editOppData.source} onChange={e => setEditOppData({ ...editOppData, source: e.target.value })} placeholder="e.g. Referral, Website enquiry" list="crm-source-options" style={inputBase} />
                  </div>
                  <div>
                    <label style={labelBase}>Potential Value (€)</label>
                    <input type="number" min="0" value={editOppData.value} onChange={e => setEditOppData({ ...editOppData, value: e.target.value })} placeholder="0" style={inputBase} />
                  </div>
                </div>
                <datalist id="crm-source-options">{sourceOptions.map(o => <option key={o.value} value={o.value} />)}</datalist>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                  <button onClick={() => setIsEditOppModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #2563EB', color: '#2563EB', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                  <button onClick={handleUpdateOpportunity} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Save Changes</button>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
    )
    if (embed) return oppDetailContent
    return <DashboardShell>{oppDetailContent}</DashboardShell>
  }

  if (selectedContact || (selectedContactId && !loaded)) {
    if (!selectedContact) return embed ? <div style={{ padding: 32, color: "#9CA3AF" }}>Loading…</div> : <DashboardShell><div style={{ padding: 32, color: "#9CA3AF" }}>Loading…</div></DashboardShell>
    const linkTripChoices = allTrips.filter(tr => !linkTripSearch || (tr.title || "").toLowerCase().includes(linkTripSearch.toLowerCase())).slice(0, 80)
    const contactDetailContent = (
      <div style={{ display: "flex", flex: 1, height: "100%", width: "100%" }}>
        <Toast {...(toast || {})} onClose={closeToast} />
        {/* Contact Details Full Page View */}
        <motion.main
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}
          style={{ flex: 1, display: "flex", overflow: "hidden", background: "#fff", fontFamily: "inherit" }}
        >

          {/* Left Sidebar Profile */}
          <div style={{ width: 340, flexShrink: 0, borderRight: "1px solid #E5E7EB", background: "#F9FAFB", display: "flex", flexDirection: "column", overflowY: "auto" }}>

            {/* Header */}
            <div style={{ padding: 24, borderBottom: "1px solid #E5E7EB" }}>
              <button onClick={() => setSelectedContactId(null)} style={{ background: "none", border: "none", color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: 0, marginBottom: 24 }}>
                ← Contacts
              </button>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#fff", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem", fontWeight: 700, color: "#6B7280" }}>
                    {selectedContact.first_name ? (selectedContact.first_name[0] + (selectedContact.last_name?.[0] || "")).toUpperCase() : "NA"}
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827", textTransform: "uppercase" }}>
                      {selectedContact.first_name} {selectedContact.last_name}
                    </h2>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>{selectedContact.email}</p>
                  </div>
                </div>
                <div style={{ position: "relative" }}>
                  <button onClick={(e) => toggleDropdown('contactActions', e)} aria-label="Contact actions" style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#6B7280", cursor: "pointer", padding: 0 }}>⋮</button>
                  <Dropdown isOpen={activeDropdown === 'contactActions'} onClose={() => setActiveDropdown(null)} style={{ width: 190, right: 0, left: 'auto' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                      <button onClick={() => { setActiveDropdown(null); openEditContactModal() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Contact</button>
                      {selectedContact.status === 'Lead' && (
                        <button onClick={() => { setActiveDropdown(null); handleConvertLead() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#2563EB', cursor: 'pointer', fontFamily: 'inherit' }}>Convert to Customer</button>
                      )}
                      <button onClick={() => { setActiveDropdown(null); handleDeleteContact() }} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#EF4444', cursor: 'pointer', fontFamily: 'inherit' }}>Delete Contact</button>
                    </div>
                  </Dropdown>
                </div>
              </div>
            </div>

            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>
              {/* Overview */}
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4B5563", marginBottom: 16 }}>Overview</div>
                <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "12px 16px", fontSize: "0.85rem" }}>
                  <span style={{ color: "#6B7280" }}>Status</span>
                  <span style={{ color: "#111827" }}>{selectedContact.status}</span>

                  <span style={{ color: "#6B7280" }}>Number of Trips</span>
                  <span style={{ color: "#111827" }}>{selectedContact.trips_count ?? 0}</span>

                  <span style={{ color: "#6B7280" }}>Amount Booked</span>
                  <span style={{ color: "#111827", fontWeight: 600 }}>{selectedContact.total_booked ? fmtMoney(selectedContact.total_booked) : "-"}</span>

                  <span style={{ color: "#6B7280" }}>Last Booked at</span>
                  <span style={{ color: "#111827" }}>{formatDate(selectedContact.last_booked_at, "-")}</span>

                  <span style={{ color: "#6B7280" }}>Created at</span>
                  <span style={{ color: "#111827" }}>{formatDate(selectedContact.created_at, "-")}</span>

                  <span style={{ color: "#6B7280" }}>Source</span>
                  <span style={{ color: selectedContact.source ? "#111827" : "#9CA3AF" }}>{selectedContact.source || "Not set"}</span>
                </div>
              </div>

              {/* Contact details */}
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4B5563", marginBottom: 12 }}>Contact Details</div>
                <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "10px 16px", fontSize: "0.85rem" }}>
                  <span style={{ color: "#6B7280" }}>Phone</span><span style={{ color: selectedContact.phone ? "#111827" : "#9CA3AF" }}>{selectedContact.phone || "Not set"}</span>
                  {selectedContact.landline_phone && <><span style={{ color: "#6B7280" }}>Landline</span><span style={{ color: "#111827" }}>{selectedContact.landline_phone}</span></>}
                  {selectedContact.company && <><span style={{ color: "#6B7280" }}>Company</span><span style={{ color: "#111827" }}>{selectedContact.company}</span></>}
                  {selectedContact.job_title && <><span style={{ color: "#6B7280" }}>Job title</span><span style={{ color: "#111827" }}>{selectedContact.job_title}</span></>}
                  {(() => {
                    const c = selectedContact
                    const line1 = [c.address_street, c.address_number, c.address_floor].filter(Boolean).join(" ")
                    const line2 = [c.postal_code, c.city, c.province, c.country].filter(Boolean).join(", ")
                    const full = [line1, line2].filter(Boolean).join("\n")
                    return full ? <><span style={{ color: "#6B7280" }}>Address</span><span style={{ color: "#111827", whiteSpace: "pre-wrap" }}>{full}</span></> : null
                  })()}
                  {selectedContact.nationality && <><span style={{ color: "#6B7280" }}>Nationality</span><span style={{ color: "#111827" }}>{selectedContact.nationality}</span></>}
                  {selectedContact.date_of_birth && <><span style={{ color: "#6B7280" }}>Date of birth</span><span style={{ color: "#111827" }}>{formatDate(selectedContact.date_of_birth, "-")}</span></>}
                  {Array.isArray(selectedContact.interests) && selectedContact.interests.length > 0 && <><span style={{ color: "#6B7280" }}>Interests</span><span style={{ color: "#111827" }}>{selectedContact.interests.join(", ")}</span></>}
                  {selectedContact.address && <><span style={{ color: "#6B7280" }}>Address</span><span style={{ color: "#111827", whiteSpace: "pre-wrap" }}>{selectedContact.address}</span></>}
                </div>
                {selectedContact.description && <div style={{ fontSize: "0.82rem", color: "#4B5563", marginTop: 10, whiteSpace: "pre-wrap" }}>{selectedContact.description}</div>}
              </div>

              {/* Opportunities of the contact */}
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.85rem", color: "#4B5563", marginBottom: 12 }}>Opportunities ({contactOpps.length})</div>
                {contactOpps.length === 0 ? (
                  <div style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>No opportunity yet.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {contactOpps.map(o => (
                      <button key={o.id} onClick={() => { setSelectedContactId(null); setOpportunityDetailsTab("activity"); setSelectedOpportunity(o) }} style={{ textAlign: "left", background: "#fff", border: "1px solid #E5E7EB", borderRadius: 6, padding: "8px 10px", cursor: "pointer", fontFamily: "inherit" }}>
                        <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#2563EB" }}>{o.title}</div>
                        <div style={{ marginTop: 4, display: "flex", gap: 6, alignItems: "center" }}><StagePill stage={o.stage} style={{ fontSize: "0.7rem" }} />{o.value != null && <span style={{ fontSize: "0.72rem", color: "#166534" }}>{fmtMoney(o.value)}</span>}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Main Content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            <div style={{ display: "flex", borderBottom: "1px solid #E5E7EB", padding: "0 24px", paddingTop: 16, gap: 24 }}>
              {tabBtn("activity", "Activity")}
              {tabBtn("messages", "Messages")}
              {tabBtn("trips", "Trips", contactTrips.length > 0 ? ` (${contactTrips.length})` : "")}
              {tabBtn("profile", "Profile")}
            </div>

            <div style={{ padding: 32, flex: 1, overflowY: "auto" }}>
              {opportunityDetailsTab === 'profile' && (
                <ContactProfilePanel key={selectedContact.id} contact={selectedContact} notify={notify} onSaved={fetchData} />
              )}
              {opportunityDetailsTab === 'activity' && renderActivityContent()}
              {opportunityDetailsTab === 'messages' && (
                <CrmMessagesPanel contact={selectedContact} notify={notify} onSent={() => { refreshTimeline(); fetchData() }} />
              )}
              {opportunityDetailsTab === 'trips' && (
                <div style={{ maxWidth: 1000 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12 }}>
                    <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600, color: "#4B5563" }}>Trips ({contactTrips.length})</h3>
                    <button onClick={() => { setLinkTripOpen(true); setLinkTripId(""); setLinkTripOppId(contactOpps[0]?.id || "new") }} style={{ height: 36, padding: "0 16px", border: "1px solid #2563EB", borderRadius: 6, background: "#fff", color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Link a trip</button>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "#6B7280", marginBottom: 16 }}>Trips this contact booked, and trips linked to their opportunities.</div>
                  {contactTrips.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px 0", color: "#9CA3AF", fontSize: "0.9rem" }}>No booked or linked trips yet.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {contactTrips.map(trip => tripCard(trip, trip.relation === "opportunity" ? (
                        <button onClick={() => { const o = opportunities.find(x => x.id === trip.opportunity_id); if (o) { setSelectedContactId(null); setOpportunityDetailsTab("trips"); setSelectedOpportunity(o) } }} style={{ background: "none", border: "none", color: "#2563EB", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>Open opportunity</button>
                      ) : null))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.main>

        {/* Link a trip to the contact (through an opportunity) */}
        <AnimatePresence>
          {linkTripOpen && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setLinkTripOpen(false)}>
              <div role="dialog" aria-label="Link a trip" style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxWidth: "94vw", maxHeight: "85vh", display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#374151" }}>Link a trip to {contactName(selectedContact)}</h2>
                  <button onClick={() => setLinkTripOpen(false)} aria-label="Close" style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={18} /></button>
                </div>
                <div>
                  <label style={labelBase}>Through</label>
                  <select value={linkTripOppId} onChange={e => setLinkTripOppId(e.target.value)} aria-label="Through opportunity" style={inputBase}>
                    {contactOpps.map(o => <option key={o.id} value={o.id}>Opportunity: {o.title}</option>)}
                    <option value="new">A new opportunity “&lt;trip&gt; – {contactName(selectedContact)}”</option>
                  </select>
                </div>
                <input value={linkTripSearch} onChange={e => setLinkTripSearch(e.target.value)} placeholder="Search trips…" aria-label="Search trips to link" style={inputBase} />
                <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, minHeight: 120, maxHeight: 320 }}>
                  {linkTripChoices.map(tr => (
                    <label key={tr.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: `1px solid ${linkTripId === tr.id ? "#2563EB" : "#E5E7EB"}`, borderRadius: 6, cursor: "pointer", fontSize: "0.85rem", color: "#374151" }}>
                      <input type="radio" name="link-trip" checked={linkTripId === tr.id} onChange={() => setLinkTripId(tr.id)} />
                      <span style={{ flex: 1 }}>{tr.title}</span>
                      <span style={{ color: "#9CA3AF", fontSize: "0.75rem" }}>{tr.destination}</span>
                    </label>
                  ))}
                  {!linkTripChoices.length && <div style={{ color: "#9CA3AF", fontSize: "0.85rem", textAlign: "center", padding: 16 }}>No trips found</div>}
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button onClick={() => setLinkTripOpen(false)} style={{ height: 40, padding: "0 20px", background: "#fff", border: "1.5px solid #2563EB", color: "#2563EB", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                  <button disabled={!linkTripId} onClick={handleLinkTripToContact} style={{ height: 40, padding: "0 20px", background: linkTripId ? "#22C55E" : "#9CA3AF", border: "none", color: "#fff", borderRadius: 8, fontWeight: 600, cursor: linkTripId ? "pointer" : "not-allowed" }}>Link trip</button>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>

        {editContactModal()}
      </div>
    )
    if (embed) return contactDetailContent
    return <DashboardShell>{contactDetailContent}</DashboardShell>
  }

  function editContactModal() {
    return (
      <AnimatePresence>
        {isEditContactModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsEditContactModalOpen(false)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 480, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Edit Contact</h2>
                <button onClick={() => setIsEditContactModalOpen(false)} style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}><X size={18} /></button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ ...labelBase, color: editContactErrors.first_name ? '#F97316' : '#4B5563' }}>First Name <span style={{ color: '#F97316' }}>*</span></label>
                  <input autoFocus value={editContactData.first_name} onChange={e => setEditContactData({ ...editContactData, first_name: e.target.value })} placeholder="First name" style={{ ...inputBase, border: editContactErrors.first_name ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
                </div>
                <div>
                  <label style={{ ...labelBase, color: editContactErrors.last_name ? '#F97316' : '#4B5563' }}>Last Name <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={editContactData.last_name} onChange={e => setEditContactData({ ...editContactData, last_name: e.target.value })} placeholder="Last name" style={{ ...inputBase, border: editContactErrors.last_name ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ ...labelBase, color: editContactErrors.email ? '#F97316' : '#4B5563' }}>Email <span style={{ color: '#F97316' }}>*</span></label>
                <input value={editContactData.email} onChange={e => setEditContactData({ ...editContactData, email: e.target.value })} placeholder="email@example.com" style={{ ...inputBase, border: editContactErrors.email ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={labelBase}>Phone</label>
                  <input value={editContactData.phone} onChange={e => setEditContactData({ ...editContactData, phone: e.target.value })} placeholder="+1 234 567 890" style={inputBase} />
                </div>
                <div>
                  <label style={labelBase}>Status</label>
                  <select value={editContactData.status} onChange={e => setEditContactData({ ...editContactData, status: e.target.value })} style={inputBase}>
                    <option value="Lead">Lead</option>
                    <option value="Customer">Customer</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={labelBase}>Source</label>
                <input value={editContactData.source} onChange={e => setEditContactData({ ...editContactData, source: e.target.value })} placeholder="e.g. Brochure Download, Referral" style={inputBase} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button onClick={() => setIsEditContactModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #2563EB', color: '#2563EB', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                <button onClick={handleUpdateContact} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Save Changes</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    )
  }

  const openTaskOpp = (oppId) => {
    const o = opportunities.find(x => x.id === oppId)
    if (o) { setOpportunityDetailsTab("activity"); setSelectedOpportunity(o) }
  }
  const openTaskContact = (contactId) => { setOpportunityDetailsTab("activity"); setSelectedContactId(contactId) }

  // --- RENDERING MAIN VIEWS ---
  const mainContent = (
    <div style={{ display: "flex", flex: 1, minWidth: 0, overflow: "hidden", height: "100%" }}>
      <Toast {...(toast || {})} onClose={closeToast} />
      {!embed && (
        <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {(window.location.pathname.startsWith("/itineraries") || window.location.pathname.startsWith("/library")
            ? [
                { id: "itineraries", label: t("nav.itineraries", "Itineraries") },
                { id: "library",     label: t("nav.library", "Library") },
                { id: "opportunities", label: t("nav.opportunities", "Opportunities") },
                { id: "archived",    label: t("nav.archived_itineraries", "Archived Itineraries") },
              ]
            : CATEGORIES
          ).map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button
                  onClick={() => {
                    if (window.location.pathname.startsWith("/itineraries") || window.location.pathname.startsWith("/library")) {
                      navigate(cat.id === "itineraries" ? "/itineraries" : `/itineraries/${cat.id}`)
                    } else {
                      navigate(`/crm/${cat.id}`)
                    }
                  }}
                  style={s.sidebarBtn(active)}
                >
                  {t("nav." + cat.id.replace(/-/g, "_"), cat.label)}
                  {cat.id === "tasks" && <TaskBadge summary={taskSummary} />}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>
      )}

      {/* Main Container */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", display: "flex", flexDirection: "column", overflow: "hidden", background: "#F9FAFB" }}>
        
        {activeCategory === "tasks" ? (
          <CrmTasksPanel contacts={contacts} opportunities={opportunities} onOpenContact={openTaskContact} onOpenOpportunity={openTaskOpp} notify={notify} onChanged={() => { bumpSummary(); fetchData() }} />
        ) : activeCategory === "opportunities" && oppPanel === "settings" ? (
          <PipelineSettings onBack={() => setOppPanel("pipeline")} onChanged={fetchData} notify={notify} />
        ) : activeCategory === "opportunities" && oppPanel === "tasks" ? (
          <CrmTasksPanel contacts={contacts} opportunities={opportunities} onOpenContact={openTaskContact} onOpenOpportunity={openTaskOpp} notify={notify} onChanged={() => { bumpSummary(); fetchData() }} onBack={() => setOppPanel("pipeline")} />
        ) : activeCategory === "opportunities" ? (
          <div style={{ background: "#fff", padding: 24, borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", minHeight: 0, boxSizing: "border-box" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("nav.opportunities", "Opportunities")}</h1>
                <span style={{ fontSize: "0.8rem", color: "#9CA3AF" }}>{filteredOpportunities.length} of {opportunities.length}</span>
                <button type="button" onClick={() => setShowOppGuide(true)} data-testid="opp-guide-open" style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 30, padding: "0 10px", border: "1px solid #BFDBFE", borderRadius: 999, background: "#EFF6FF", color: "#1D4ED8", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" }}>
                  <HelpCircle size={14} /> {t("crm.how_it_works", "How it works")}
                </button>
              </div>
              <button onClick={openCreateOpp} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                {t("crm.create_opportunity", "Create Opportunity")}
              </button>
            </div>
            {loadError && <div style={{ background: "#FEE2E2", color: "#991B1B", borderRadius: 6, padding: "8px 12px", fontSize: "0.8rem", marginBottom: 12 }}>{loadError}</div>}
            <OpportunitiesGuide show={showOppGuide} onClose={() => setShowOppGuide(false)} />

            {/* Action Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
              <div style={{ position: "relative", width: 320, minWidth: 220, marginRight: "auto" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB" }}><Search size={16} /></span>
                <input
                  value={oppSearch}
                  onChange={e => setOppSearch(e.target.value)}
                  placeholder={t("crm.search_placeholder", "Search by name, email, or phone")}
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>

              <button onClick={() => setOppPanel("tasks")} title={taskSummary ? `${taskSummary.overdue} overdue · ${taskSummary.due_today} due today` : "Tasks"} style={{ height: 42, padding: "0 16px", border: "1px solid #2563EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                <ListChecks size={16} color="#2563EB" /> {t("crm.tasks", "Tasks")} <TaskBadge summary={taskSummary} />
              </button>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('moreActions', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #2563EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                  {t("crm.more_actions", "More Actions")} <ChevronDown size={16} color="#2563EB" />
                </button>
                <Dropdown isOpen={activeDropdown === 'moreActions'} onClose={() => setActiveDropdown(null)} style={{ width: 300, right: 0, left: 'auto', padding: "8px 0" }}>
                  <button onClick={exportOpportunities} style={{ width: "100%", padding: "10px 16px", background: "none", border: "none", textAlign: "left", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}><Download size={14} /> {t("crm.export_opportunities", "Export Opportunities")} (CSV) · {filteredOpportunities.length}</button>
                  <button onClick={exportContacts} style={{ width: "100%", padding: "10px 16px", background: "none", border: "none", textAlign: "left", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}><Download size={14} /> {t("crm.export_contacts", "Export Contacts")} (CSV) · {filteredContacts.length}</button>
                </Dropdown>
              </div>

              <button onClick={() => setOppPanel("settings")} style={{ height: 42, padding: "0 16px", border: "1px solid #2563EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontWeight: 500, display: "flex", alignItems: "center", gap: 8 }}>
                <SettingsIcon size={15} color="#2563EB" /> {t("crm.settings", "Settings")}
              </button>
            </div>

            {/* Action Row 2 (Filters) */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('sort', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #4B5563", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <ArrowUpDown size={16} color="#2563EB" /> {sortLabels[oppSortBy]} <ChevronDown size={16} color="#2563EB" />
                  </button>
                  <Dropdown isOpen={activeDropdown === 'sort'} onClose={() => setActiveDropdown(null)} style={{ width: '100%', minWidth: 220, padding: 0, overflow: 'hidden' }}>
                     {Object.entries(sortLabels).map(([val, label]) => (
                       <button key={val} onClick={() => { setOppSortBy(val); setActiveDropdown(null) }} style={{ width: '100%', padding: '10px 16px', background: oppSortBy === val ? '#1D4ED8' : '#fff', color: oppSortBy === val ? '#fff' : '#4B5563', border: 'none', textAlign: 'left', fontFamily: 'inherit', fontSize: '0.85rem', cursor: 'pointer' }}>{label}</button>
                     ))}
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('trips', e)} style={{ height: 42, padding: "0 14px", border: `1px solid ${selectedTripIds.length ? "#2563EB" : "#E5E7EB"}`, borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    {t("reports.trips", "Trips")} {selectedTripIds.length > 0 && `(${selectedTripIds.length})`} <ChevronDown size={16} color="#2563EB" />
                  </button>
                  <Dropdown isOpen={activeDropdown === 'trips'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.filter_by_trip", "Filter by Trip")}</h3>
                      {selectedTripIds.length > 0 && <button onClick={() => setSelectedTripIds([])} style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.8rem', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>}
                    </div>
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                      <div style={{ position: 'relative', borderBottom: '1px solid #E5E7EB' }}>
                         <span style={{ position: 'absolute', left: 14, top: 10, color: '#2563EB' }}><Search size={14} /></span>
                         <input value={tripSearchInput} onChange={e => setTripSearchInput(e.target.value)} placeholder={t("crm.search_trips", "Search trips")} style={{ width: '100%', height: 38, border: 'none', outline: 'none', paddingLeft: 38, fontSize: '0.85rem', fontFamily: 'inherit' }} />
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                         {visibleFilterTrips.length === 0 && <div style={{ padding: '12px', fontSize: '0.85rem', color: '#9CA3AF', textAlign: 'center' }}>{t("crm.no_trips_found", "No trips found")}</div>}
                         {visibleFilterTrips.map(trip => (
                           <label key={trip.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                              <input type="checkbox" checked={selectedTripIds.includes(trip.id)} onChange={e => setSelectedTripIds(prev => e.target.checked ? [...prev, trip.id] : prev.filter(id => id !== trip.id))} style={{ width: 16, height: 16, marginTop: 2, accentColor: '#2563EB' }} />
                              <span>{trip.title}</span>
                           </label>
                         ))}
                      </div>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('assignedTo', e)} style={{ height: 42, padding: "0 14px", border: `1px solid ${selectedAssignees.length ? "#2563EB" : "#E5E7EB"}`, borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    {t("crm.filter_by_assigned", "Filter by Assigned To")} {selectedAssignees.length > 0 && `(${selectedAssignees.length})`} <ChevronDown size={16} color="#2563EB" />
                  </button>
                  <Dropdown isOpen={activeDropdown === 'assignedTo'} onClose={() => setActiveDropdown(null)} style={{ width: 300, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.filter_by_assigned", "Filter by Assigned To")}</h3>
                      {selectedAssignees.length > 0 && <button onClick={() => setSelectedAssignees([])} style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.8rem', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>}
                    </div>
                    <div style={{ marginBottom: 16 }}>
                      <CheckList
                        options={[{ value: "unassigned", label: "Unassigned" }, ...staffUsers.map(u => ({ value: u.id, label: u.name }))]}
                        selected={selectedAssignees}
                        onChange={setSelectedAssignees}
                      />
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('moreFilters', e)} style={{ height: 42, padding: "0 14px", border: `1px solid ${moreFilterCount ? "#2563EB" : "#E5E7EB"}`, borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <SlidersHorizontal size={16} color="#2563EB" /> {t("crm.more_filters", "More Filters")}
                    {moreFilterCount > 0 && <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#2563EB", color: "#fff", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{moreFilterCount}</span>}
                  </button>
                  <Dropdown isOpen={activeDropdown === 'moreFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.more_filters", "More Filters")}</h3>
                      {moreFilterCount > 0 && <button onClick={() => setMoreFilters(EMPTY_MORE_FILTERS)} style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.8rem', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>{t("crm.stage", "Stage")}</div>
                        <CheckList options={pipelineStages.map(st => ({ value: st.id, label: st.name }))} selected={moreFilters.stages} onChange={v => setMoreFilters(f => ({ ...f, stages: v }))} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>{t("crm.sources", "Source")}</div>
                        <CheckList options={sourceOptions} selected={moreFilters.sources} onChange={v => setMoreFilters(f => ({ ...f, sources: v }))} empty="No sources recorded yet" />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>{t("reports.created_at", "Created between")}</div>
                        <DateRange label="Created" from={moreFilters.createdFrom} to={moreFilters.createdTo} onFrom={v => setMoreFilters(f => ({ ...f, createdFrom: v }))} onTo={v => setMoreFilters(f => ({ ...f, createdTo: v }))} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>{t("crm.last_activity", "Last activity between")}</div>
                        <DateRange label="Last activity" from={moreFilters.activityFrom} to={moreFilters.activityTo} onFrom={v => setMoreFilters(f => ({ ...f, activityFrom: v }))} onTo={v => setMoreFilters(f => ({ ...f, activityTo: v }))} />
                      </div>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                  </Dropdown>
                </div>

                <button onClick={clearFilters} style={{ background: "none", border: "none", color: "#2563EB", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>{t("crm.clear_filters", "Clear filters")}</button>
              </div>

              {/* Board / List toggle */}
              <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
                <button onClick={() => setView('board')} style={{ padding: "0 16px", height: 42, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", background: view === "board" ? "#2563EB" : "#fff", color: view === "board" ? "#fff" : "#9CA3AF" }}>
                  <LayoutGrid size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />{t("crm.board", "Board")}
                </button>
                <button onClick={() => setView('list')} style={{ padding: "0 16px", height: 42, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", borderLeft: "1px solid #E5E7EB", cursor: "pointer", background: view === "list" ? "#2563EB" : "#fff", color: view === "list" ? "#fff" : "#9CA3AF" }}>
                  <ListIcon size={14} style={{ verticalAlign: "-2px", marginRight: 4 }} />{t("crm.list", "List")}
                </button>
              </div>
            </div>

            {/* Kanban Board / List Area */}
            {view === 'board' ? (
              <OpportunityBoard
                stages={pipelineStages}
                opportunities={filteredOpportunities}
                onMove={handleMoveOpportunity}
                onOpen={(o) => { setOpportunityDetailsTab("activity"); setSelectedOpportunity(o) }}
                onOpenSettings={() => setOppPanel("settings")}
              />
            ) : (
              <div className="hide-scrollbar" style={{ flex: 1, overflowX: "auto", overflowY: "auto", borderTop: "1px solid #E5E7EB", margin: "0 -24px", padding: "0 24px" }}>
                 <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 900 }}>
                   <thead>
                     <tr>
                       {["Opportunity title", "Stage", "Contact", "Email", "Owner", "Source", "Value", "Last activity", "Created", ""].map(h => (
                         <th key={h} style={{ padding: '14px 12px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 600, borderBottom: '1px solid #E5E7EB', whiteSpace: "nowrap" }}>{h}</th>
                       ))}
                     </tr>
                   </thead>
                   <tbody>
                      {filteredOpportunities.map(row => (
                        <tr key={row.id}
                           style={{ borderBottom: "1px solid #E5E7EB", background: "#fff", cursor: "pointer" }}
                           onClick={() => { setOpportunityDetailsTab("activity"); setSelectedOpportunity(row) }}
                           onMouseEnter={e => { e.currentTarget.style.background = "#F9FAFB" }}
                           onMouseLeave={e => { e.currentTarget.style.background = "#fff" }}
                        >
                           <td style={{ padding: '14px 12px', color: '#4B5563', fontWeight: 500 }}>{row.title}</td>
                           <td style={{ padding: '14px 12px' }}><StagePill stage={row.stage} /></td>
                           <td style={{ padding: '14px 12px', color: '#6B7280' }}>{row.contact_name || contactName(row.contact) || "-"}</td>
                           <td style={{ padding: '14px 12px', color: '#6B7280' }}>{row.contact?.email || row.email || "-"}</td>
                           <td style={{ padding: '14px 12px', color: row.assigned_to_name ? '#4B5563' : '#9CA3AF' }}>{row.assigned_to_name || "Unassigned"}</td>
                           <td style={{ padding: '14px 12px', color: '#6B7280' }}>{row.source || "-"}</td>
                           <td style={{ padding: '14px 12px', color: '#166534', fontWeight: 600 }}>{row.value != null ? fmtMoney(row.value) : ""}</td>
                           <td style={{ padding: '14px 12px', color: '#9CA3AF', whiteSpace: "nowrap" }}>{formatDate(row.last_activity_at, "-")}</td>
                           <td style={{ padding: '14px 12px', color: '#9CA3AF', whiteSpace: "nowrap" }}>{formatDate(row.created_at)}</td>
                           <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                              <button onClick={(e) => { e.stopPropagation(); setOpportunityDetailsTab("activity"); setSelectedOpportunity(row) }} style={{ background: 'none', border: 'none', color: '#2563EB', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="View Details">
                                 <Eye size={18} />
                              </button>
                           </td>
                        </tr>
                      ))}
                      {filteredOpportunities.length === 0 && (
                        <tr><td colSpan={10} style={{ padding: '40px', textAlign: 'center', color: '#9CA3AF', fontSize: '0.9rem' }}>No opportunities found</td></tr>
                      )}
                   </tbody>
                 </table>
              </div>
            )}
          </div>
        ) : activeCategory === "contacts" ? (
          <div style={{ background: "#fff", padding: "24px 0 0 0", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, padding: "0 24px", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>{t("nav.contacts", "Contacts")}</h1>
              </div>
              <button onClick={() => setIsCreateContactModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                {t("actions.create", "Create")} {t("nav.contacts", "Contact")}
              </button>
            </div>

            {/* Action Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16, padding: "0 24px" }}>
              <div style={{ position: "relative", width: 320, minWidth: 220, marginRight: "auto" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB", display: "flex" }}><Search size={16} /></span>
                <input 
                  value={contactSearch} 
                  onChange={e => setContactSearch(e.target.value)} 
                  onFocus={e => { e.target.style.borderColor = '#2563EB' }}
                  onBlur={e => { e.target.style.borderColor = '#E5E7EB' }}
                  placeholder={t("crm.search_placeholder", "Search by name, email, or phone")} 
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} 
                />
              </div>
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsActions', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#2563EB", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                  {t("crm.more_actions", "More Actions")} <ChevronUp size={14} />
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsActions'} onClose={() => setActiveDropdown(null)} style={{ width: 240, right: 0, left: 'auto' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                    <button onClick={exportContacts} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}><Download size={14} /> {t("crm.export_contacts", "Export Contacts")} (CSV) · {filteredContacts.length}</button>
                  </div>
                </Dropdown>
              </div>
            </div>

            {/* Action Row 2 (Filters) */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "0 24px", marginBottom: 20 }}>
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsTrips', e)} style={{ height: 42, padding: "0 14px", border: `1px solid ${selectedContactTripIds.length ? "#2563EB" : "#E5E7EB"}`, borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  {t("reports.trips", "Trips")} {selectedContactTripIds.length > 0 && `(${selectedContactTripIds.length})`}
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsTrips'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.filter_by_trip", "Filter by Trip")}</h3>
                    {selectedContactTripIds.length > 0 && <button onClick={() => setSelectedContactTripIds([])} style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.8rem', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>}
                  </div>
                  <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                    <div style={{ position: 'relative', borderBottom: '1px solid #E5E7EB' }}>
                       <span style={{ position: 'absolute', left: 14, top: 10, color: '#2563EB', display: 'flex' }}><Search size={16} /></span>
                       <input value={contactTripSearch} onChange={e => setContactTripSearch(e.target.value)} placeholder={t("crm.search_trips", "Search trips")} style={{ width: '100%', height: 38, border: 'none', outline: 'none', paddingLeft: 38, fontSize: '0.85rem', fontFamily: 'inherit' }} />
                    </div>
                    <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                       {visibleContactFilterTrips.length === 0 && <div style={{ padding: '12px', fontSize: '0.85rem', color: '#9CA3AF', textAlign: 'center' }}>{t("crm.no_trips_found", "No trips found")}</div>}
                       {visibleContactFilterTrips.map(trip => (
                         <label key={trip.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                            <input type="checkbox" checked={selectedContactTripIds.includes(trip.id)} onChange={e => setSelectedContactTripIds(prev => e.target.checked ? [...prev, trip.id] : prev.filter(id => id !== trip.id))} style={{ width: 16, height: 16, marginTop: 2, accentColor: '#2563EB' }} />
                            <span>{trip.title}</span>
                         </label>
                       ))}
                    </div>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsAmount', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  {t("crm.amount_booked", "Amount Booked")}
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsAmount'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.filter_by_amount", "Filter by Amount Booked")}</h3>
                    <button onClick={() => { setContactAmountFilter(""); setActiveDropdown(null) }} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                       <option>{t("crm.is_greater_than", "Is Greater Than")}</option>
                    </select>
                    <input type="number" value={contactAmountFilter} onChange={e => setContactAmountFilter(e.target.value)} placeholder={t("crm.enter_value", "Enter Value")} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsStatus', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  {t("crm.status", "Status")}
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsStatus'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.filter_by_status", "Filter by Status")}</h3>
                    <button onClick={() => { setStatusFilter(""); setActiveDropdown(null) }} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                       <option value="">{t("crm.all_statuses", "All statuses")}</option>
                       <option value="Lead">{t("crm.status_lead", "Lead")}</option>
                       <option value="Customer">{t("crm.status_customer", "Customer")}</option>
                    </select>
                  </div>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsMore', e)} style={{ height: 42, padding: "0 14px", border: `1px solid ${contactMoreFilterCount ? "#2563EB" : "#E5E7EB"}`, borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  <SlidersHorizontal size={16} color="#2563EB" /> {t("crm.more_filters", "More Filters")}
                  {contactMoreFilterCount > 0 && <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#2563EB", color: "#fff", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{contactMoreFilterCount}</span>}
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsMore'} onClose={() => setActiveDropdown(null)} style={{ width: 320, padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>{t("crm.more_filters", "More Filters")}</h3>
                    {contactMoreFilterCount > 0 && <button onClick={() => setContactMoreFilters({ sources: [], createdFrom: "", createdTo: "" })} style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.8rem', cursor: 'pointer' }}>{t("actions.clear", "Clear")}</button>}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>{t("crm.source", "Source")}</div>
                      <CheckList options={contactSourceOptions} selected={contactMoreFilters.sources} onChange={v => setContactMoreFilters(f => ({ ...f, sources: v }))} empty="No sources recorded yet" />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', marginBottom: 6 }}>{t("reports.created_at", "Created between")}</div>
                      <DateRange label="Created" from={contactMoreFilters.createdFrom} to={contactMoreFilters.createdTo} onFrom={v => setContactMoreFilters(f => ({ ...f, createdFrom: v }))} onTo={v => setContactMoreFilters(f => ({ ...f, createdTo: v }))} />
                    </div>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.apply", "Apply")}</button>
                </Dropdown>
              </div>

              <button onClick={clearContactFilters} style={{ background: "none", border: "none", color: "#2563EB", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer" }}>{t("crm.clear_filters", "Clear filters")}</button>
            </div>

            {/* Table Area */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto", borderTop: "1px solid #E5E7EB", paddingBottom: 16, minHeight: 0 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["First Name", "Last Name", "Email", "Number of Trips", "Amount Booked", "Last Booked at", "Status", "Created at", "Source"].map((h, i) => {
                      const contactHeaderTranslations = {
                        "First Name": t("crm.first_name", "First Name"),
                        "Last Name": t("crm.last_name", "Last Name"),
                        "Email": t("crm.email", "Email"),
                        "Number of Trips": t("crm.num_trips", "Number of Trips"),
                        "Amount Booked": t("crm.amount_booked", "Amount Booked"),
                        "Last Booked at": t("crm.last_booked_at", "Last Booked at"),
                        "Status": t("crm.status", "Status"),
                        "Created at": t("reports.created_at", "Created At"),
                        "Source": t("crm.source", "Source")
                      }
                      return (
                        <th key={i} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>
                          {contactHeaderTranslations[h] || h}
                        </th>
                      )
                    })}
                    <th style={{ padding: "14px 16px", textAlign: "right" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContacts.length === 0 && (
                    <tr><td colSpan={10} style={{ padding: "40px", textAlign: "center", color: "#9CA3AF", fontSize: "0.9rem" }}>No contacts found</td></tr>
                  )}
                  {pagedContacts.map((row) => (
                    <motion.tr key={row.id}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
                      whileHover={{ backgroundColor: "#F9FAFB" }}
                      style={{ borderBottom: "1px solid #E5E7EB", position: "relative", cursor: "pointer", transition: "all 0.2s ease" }}
                      onClick={() => { setOpportunityDetailsTab("activity"); setSelectedContactId(row.id) }}
                    >
                      <td style={{ padding: "14px 16px", color: !row.first_name ? "#9CA3AF" : "#4B5563" }}>{row.first_name || "Not added"}</td>
                      <td style={{ padding: "14px 16px", color: !row.last_name ? "#9CA3AF" : "#4B5563" }}>{row.last_name || "Not added"}</td>
                      <td style={{ padding: "14px 16px", color: "#4B5563" }}>{row.email}</td>
                      <td style={{ padding: "14px 16px", color: row.trips_count ? "#4B5563" : "#9CA3AF" }}>{row.trips_count || "-"}</td>
                      <td style={{ padding: "14px 16px", color: row.total_booked ? "#166534" : "#9CA3AF", fontWeight: row.total_booked ? 600 : 400 }}>{row.total_booked ? fmtMoney(row.total_booked) : "-"}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{formatDate(row.last_booked_at, "-")}</td>
                      <td style={{ padding: "14px 16px" }}>
                        {row.status === "Customer" ? (
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 4, background: "#DCFCE7", color: "#16A34A", fontSize: "0.75rem", fontWeight: 600 }}>Customer</span>
                        ) : (
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 4, background: "#E0F2FE", color: "#0284C7", fontSize: "0.75rem", fontWeight: 600 }}>Lead</span>
                        )}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{formatDate(row.created_at)}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.source}</td>
                      <td style={{ padding: "14px 16px", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                         <button onClick={(e) => { e.stopPropagation(); setSelectedContactId(row.id); }} style={{ background: 'none', border: 'none', color: '#2563EB', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="View Details">
                            <Eye size={18} />
                         </button>
                         <button onClick={(e) => { e.stopPropagation(); openEditContactForRow(row); }} style={{ background: 'none', border: 'none', color: '#F59E0B', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="Edit Contact">
                            <Pencil size={16} />
                         </button>
                         <button onClick={(e) => { e.stopPropagation(); handleDeleteContactForRow(row); }} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '50%' }} title="Delete Contact">
                            <Trash2 size={16} />
                         </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Pagination */}
            <div style={{ borderTop: "1px solid #E5E7EB", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", gap: 12, flexWrap: "wrap" }}>
               <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>
                 {filteredContacts.length ? `${(Math.min(contactPage, contactPages) - 1) * contactPageSize + 1}–${Math.min(Math.min(contactPage, contactPages) * contactPageSize, filteredContacts.length)} of ${filteredContacts.length}` : "0"} contacts{filteredContacts.length !== contacts.length ? ` (filtered from ${contacts.length})` : ""}
               </div>
               <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                 <button disabled={contactPage <= 1} onClick={() => setContactPage(p => Math.max(1, p - 1))} style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: contactPage <= 1 ? "#D1D5DB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: contactPage <= 1 ? "default" : "pointer" }}>Prev</button>
                 <span style={{ fontSize: "0.85rem", color: "#4B5563" }}>Page {Math.min(contactPage, contactPages)} / {contactPages}</span>
                 <button disabled={contactPage >= contactPages} onClick={() => setContactPage(p => Math.min(contactPages, p + 1))} style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: contactPage >= contactPages ? "#D1D5DB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: contactPage >= contactPages ? "default" : "pointer" }}>Next</button>
               </div>
               <select value={contactPageSize} onChange={e => setContactPageSize(Number(e.target.value))} aria-label="Contacts per page" style={{ height: 32, padding: "0 10px", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit" }}>
                 {[25, 50, 100].map(n => <option key={n} value={n}>{n} per page</option>)}
               </select>
            </div>
          </div>
        ) : activeCategory === "fields" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Fields</h1>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>Create and manage the fields that appear in contacts and opportunities.</p>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", padding: "0 24px", borderBottom: "1px solid #E5E7EB", marginTop: 24, gap: 32 }}>
              <button onClick={() => setFieldsTab("contacts")} style={{ background: "none", border: "none", borderBottom: fieldsTab === "contacts" ? "2px solid #2563EB" : "2px solid transparent", color: fieldsTab === "contacts" ? "#2563EB" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>Contacts</button>
              <button onClick={() => setFieldsTab("opportunities")} style={{ background: "none", border: "none", borderBottom: fieldsTab === "opportunities" ? "2px solid #2563EB" : "2px solid transparent", color: fieldsTab === "opportunities" ? "#2563EB" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>Opportunities</button>
            </div>

            {/* Actions */}
            <div style={{ padding: "24px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB", display: "flex" }}><Search size={16} /></span>
                <input placeholder="Search fields" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} />
              </div>
              
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('fieldsFilters', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Filters <ChevronDown size={14} color="#2563EB" />
                </button>
                <Dropdown isOpen={activeDropdown === 'fieldsFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 260, padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                     <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filters</h3>
                     <button style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear All</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Type</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Created by</label>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ flex: 1 }} />
              <button onClick={() => setIsCreateFieldModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                + Add {fieldsTab === "contacts" ? "Contact" : "Opportunity"} Field
              </button>
            </div>

            {/* Table */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Internal Field Name</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Type</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Created by</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Updated at</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {(fieldsTab === "contacts"
                    ? [...CONTACT_SYSTEM_FIELDS, ...customContactFields]
                    : [...OPP_SYSTEM_FIELDS, ...customOppFields]
                  ).map((f, i) => (
                    <motion.tr key={i} 
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
                        whileHover={{ backgroundColor: "#F9FAFB", scale: 1.002, boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}
                        style={{ borderBottom: "1px solid #E5E7EB", transition: "all 0.2s ease" }}>
                      <td style={{ padding: "14px 24px", color: "#4B5563", display: "flex", alignItems: "center", gap: 8 }}>
                        {f.system && <Lock size={12} color="#9CA3AF" />}
                        {f.name}
                      </td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{f.type}</td>
                      <td style={{ padding: "14px 24px" }}>
                        <span style={{ fontSize: "0.75rem", color: f.system ? "#9CA3AF" : "#4B5563", background: f.system ? "#F3F4F6" : "#E0F2FE", padding: "2px 8px", borderRadius: 4 }}>{f.system ? "System" : "You"}</span>
                      </td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{f.updated || "—"}</td>
                      <td style={{ padding: "14px 24px", textAlign: "right" }}>
                        {!f.system && (
                          <button onClick={() => {
                            if (fieldsTab === "contacts") setCustomContactFields(prev => prev.filter((_, idx) => idx !== i - CONTACT_SYSTEM_FIELDS.length))
                            else setCustomOppFields(prev => prev.filter((_, idx) => idx !== i - OPP_SYSTEM_FIELDS.length))
                          }} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 0 }}><Trash2 size={14} /></button>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeCategory === "inquiries" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>{t("nav.inquiries", "Inquiries")}</h1>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>{t("crm.inquiries_subtitle", "Manage booking requests and contact inquiries submitted by customers from the web portal.")}</p>
            </div>

            {/* Actions */}
            <div style={{ padding: "24px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid #E5E7EB" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB", display: "flex" }}><Search size={16} /></span>
                <input
                  placeholder={t("crm.inquiries_search_placeholder", "Search inquiries (name, email, city, message...)")}
                  value={inquirySearch}
                  onChange={e => setInquirySearch(e.target.value)}
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>

              <div>
                <select
                  value={inquiryStatusFilter}
                  onChange={e => setInquiryStatusFilter(e.target.value)}
                  style={{ height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", outline: "none", cursor: "pointer" }}
                >
                  <option value="">{t("crm.all_statuses_upper", "ALL STATUSES")}</option>
                  <option value="received">{t("crm.status_received", "Received")}</option>
                  <option value="in_review">{t("crm.status_in_review", "In Review")}</option>
                  <option value="responded">{t("crm.status_responded", "Responded")}</option>
                  <option value="closed">{t("crm.status_closed", "Closed")}</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto", minHeight: 0 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("crm.inquiry_type", "Type")}</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("crm.customer", "Customer")}</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("form.message", "Message")}</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("crm.city", "City")}</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("crm.status", "Status")}</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("reports.created", "Created")}</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {inquiriesLoading ? (
                    <tr><td colSpan={7} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>{t("crm.loading_inquiries", "Loading inquiries...")}</td></tr>
                  ) : inquiries.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>{t("crm.no_inquiries", "No inquiries yet.")}</td></tr>
                  ) : inquiries
                      .filter(i => {
                        const s = inquirySearch.toLowerCase()
                        const matchSearch =
                          (i.name || "").toLowerCase().includes(s) ||
                          (i.email || "").toLowerCase().includes(s) ||
                          (i.city || "").toLowerCase().includes(s) ||
                          (i.message || "").toLowerCase().includes(s)
                        const matchStatus = !inquiryStatusFilter || i.status === inquiryStatusFilter
                        return matchSearch && matchStatus
                      })
                      .map((i) => {
                        let badgeColor = "gray"
                        if (i.formType === "workshops") badgeColor = "purple"
                        else if (i.formType === "talk") badgeColor = "blue"
                        else if (i.formType === "tour-package") badgeColor = "green"
                        else if (i.formType === "tailor-made") badgeColor = "orange"

                        return (
                          <motion.tr
                            key={i.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            whileHover={{ backgroundColor: "#F9FAFB" }}
                            style={{ borderBottom: "1px solid #E5E7EB", cursor: "pointer" }}
                            onClick={() => handleOpenInquiry(i)}
                          >
                            <td style={{ padding: "14px 24px" }}>
                              <Badge label={t(`crm.form_type_${i.formType}`, i.formType)} color={badgeColor} />
                            </td>
                            <td style={{ padding: "14px 24px", color: "#4B5563" }}>
                              <div style={{ fontWeight: 600 }}>{i.name}</div>
                              <div style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{i.email}</div>
                            </td>
                            <td style={{ padding: "14px 24px", color: "#6B7280", fontSize: "0.8rem" }} title={i.message || undefined}>
                              <div style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>
                                {inquiriesApi.messagePreview(i.message) || "—"}
                              </div>
                            </td>
                            <td style={{ padding: "14px 24px", color: "#4B5563" }}>{i.city || "—"}</td>
                            <td style={{ padding: "14px 24px" }} onClick={e => e.stopPropagation()}>
                              <select
                                value={i.status}
                                onChange={e => handleUpdateInquiryStatus(i.id, e.target.value)}
                                style={{ padding: "4px 8px", border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontSize: "0.85rem", color: "#4B5563", outline: "none", cursor: "pointer" }}
                              >
                                <option value="received">{t("crm.status_received", "Received")}</option>
                                <option value="in_review">{t("crm.status_in_review", "In Review")}</option>
                                <option value="responded">{t("crm.status_responded", "Responded")}</option>
                                <option value="closed">{t("crm.status_closed", "Closed")}</option>
                              </select>
                            </td>
                            <td style={{ padding: "14px 24px", color: "#6B7280" }}>{fmtDate(i.createdAt)}</td>
                            <td style={{ padding: "14px 24px", textAlign: "right" }} onClick={e => e.stopPropagation()}>
                              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                                <button onClick={() => handleOpenInquiry(i)} style={{ background: "none", border: "none", color: "#2563EB", cursor: "pointer", padding: 0 }}><Eye size={16} /></button>
                                <button onClick={() => handleDeleteInquiry(i.id, i.name)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </motion.tr>
                        )
                      })}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeCategory === "website-trips" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: "hidden" }}>
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Website Trips</h1>
              <p style={{ margin: "0 0 20px 0", fontSize: "0.85rem", color: "#6B7280" }}>Trips published on the public trips website (artchitectours-grid-journey), managed via the My Trips builder.</p>
            </div>

            <div style={{ padding: "24px", borderBottom: "1px solid #E5E7EB" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#2563EB", display: "flex" }}><Search size={16} /></span>
                <input
                  placeholder="Search trips (destination, status...)"
                  value={websiteTripSearch}
                  onChange={e => setWebsiteTripSearch(e.target.value)}
                  style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }}
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto", minHeight: 0 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #E5E7EB", position: "sticky", top: 0, background: "#fff" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Trip Title</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Dates</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Duration</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Price</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Status</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {websiteTripsLoading ? (
                    <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>Loading trips…</td></tr>
                  ) : filteredWebsiteTrips.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>No trips yet.</td></tr>
                  ) : paginatedWebsiteTrips
                      .map(t => (
                        <motion.tr
                          key={t.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          whileHover={{ backgroundColor: "#F9FAFB" }}
                          style={{ borderBottom: "1px solid #E5E7EB", cursor: "pointer" }}
                          onClick={() => openWebsiteTrip(t)}
                        >
                          <td style={{ padding: "14px 24px", color: "#4B5563", fontWeight: 600 }}>{t.title}</td>
                          <td style={{ padding: "14px 24px", color: "#4B5563" }}>{t.dates || "—"}</td>
                          <td style={{ padding: "14px 24px", color: "#4B5563" }}>{t.duration || "—"}</td>
                          <td style={{ padding: "14px 24px" }}>
                            {(() => {
                              const eff = getEffectiveTripStatus(t)
                              return (
                                <Badge
                                  label={eff === "archived" ? "deactivated" : eff === "upcoming" ? "catalogue" : eff}
                                  color={eff === "active" || eff === "upcoming" ? "green" : eff === "draft" ? "yellow" : (eff === "archived" || eff === "deactivated" || eff === "cancelled") ? "red" : eff === "past" ? "blue" : "gray"}
                                />
                              )
                            })()}
                          </td>
                          <td style={{ padding: "14px 24px", textAlign: "right" }} onClick={e => e.stopPropagation()}>
                            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                              <button onClick={() => openWebsiteTrip(t)} title="View" style={{ background: "none", border: "none", color: "#2563EB", cursor: "pointer", padding: 0 }}><Eye size={16} /></button>
                              <button
                                onClick={() => handleCompleteWebsiteTrip(t)}
                                title={t.status === "past" || t.status === "archived" ? "Already completed" : "Mark as completed"}
                                disabled={t.status === "past" || t.status === "archived"}
                                style={{ background: "none", border: "none", color: t.status === "past" || t.status === "archived" ? "#9CA3AF" : "#16A34A", cursor: t.status === "past" || t.status === "archived" ? "default" : "pointer", padding: 0 }}
                              ><CheckCircle size={16} /></button>
                              <button onClick={() => navigate(`/edit-trip/${t.id}`)} title="Edit" style={{ background: "none", border: "none", color: "#2563EB", cursor: "pointer", padding: 0 }}><Pencil size={16} /></button>
                              <button onClick={() => handleDeleteWebsiteTrip(t)} title="Delete" style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                </tbody>
              </table>
            </div>

            {filteredWebsiteTrips.length > 0 && (
              <div style={{ borderTop: "1px solid #E5E7EB", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff" }}>
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>
                  Showing {(websiteTripsPage - 1) * websiteTripsPageSize + 1}–{Math.min(websiteTripsPage * websiteTripsPageSize, filteredWebsiteTrips.length)} of {filteredWebsiteTrips.length} trips
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button
                    onClick={() => setWebsiteTripsPage(p => Math.max(1, p - 1))}
                    disabled={websiteTripsPage <= 1}
                    style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: websiteTripsPage <= 1 ? "#D1D5DB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: websiteTripsPage <= 1 ? "default" : "pointer" }}
                  >
                    Prev
                  </button>
                  {Array.from({ length: websiteTripsTotalPages }, (_, i) => i + 1).map(pageNum => (
                    <button
                      key={pageNum}
                      onClick={() => setWebsiteTripsPage(pageNum)}
                      style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: pageNum === websiteTripsPage ? "1px solid #2563EB" : "1px solid #E5E7EB", background: "#fff", color: pageNum === websiteTripsPage ? "#2563EB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer", fontWeight: pageNum === websiteTripsPage ? 600 : 400 }}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    onClick={() => setWebsiteTripsPage(p => Math.min(websiteTripsTotalPages, p + 1))}
                    disabled={websiteTripsPage >= websiteTripsTotalPages}
                    style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: websiteTripsPage >= websiteTripsTotalPages ? "#D1D5DB" : "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: websiteTripsPage >= websiteTripsTotalPages ? "default" : "pointer" }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

        ) : activeCategory === "itineraries" || activeCategory === "library" ? (
          <ItinerariesPage embed={true} embeddedTab={activeCategory} />
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {CATEGORIES.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>

      {/* Create Opportunity Modal — an explicit contact is required (existing or new) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsCreateModalOpen(false)}>
             <div role="dialog" aria-label="Create Opportunity" style={{ background: "#fff", borderRadius: 12, padding: 24, width: 520, maxWidth: "94vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>{t("crm.create_opportunity", "Create Opportunity")}</h2>
                   <button onClick={() => setIsCreateModalOpen(false)} aria-label="Close" style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}><X size={18} /></button>
                </div>

                <div style={{ marginBottom: 16 }}>
                   <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                     <label style={{ ...labelBase, marginBottom: 0, color: newOppErrors.contact ? '#F97316' : '#4B5563' }}>{t("crm.contact", "Contact")} <span style={{ color: '#F97316' }}>*</span></label>
                     <button type="button" onClick={() => { setNewOppContactMode(m => (m === "new" ? "existing" : "new")); setNewOppErrors({}) }} style={{ background: "none", border: "none", color: "#2563EB", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                       {newOppContactMode === "new" ? "Choose an existing contact" : <><UserPlus size={13} /> New contact</>}
                     </button>
                   </div>
                   {newOppContactMode === "existing" ? (
                     <>
                       <input value={newOppContactSearch} onChange={e => setNewOppContactSearch(e.target.value)} placeholder="Search contacts by name or email…" aria-label="Search contacts" style={{ ...inputBase, marginBottom: 6 }} />
                       <select value={newOppContactId} onChange={e => { setNewOppContactId(e.target.value); setNewOppErrors(er => ({ ...er, contact: undefined })) }} aria-label="Contact" size={Math.min(6, Math.max(3, contacts.length + 1))} style={{ ...inputBase, height: "auto", padding: 4, border: newOppErrors.contact ? '1.5px solid #F97316' : '1px solid #E5E7EB' }}>
                         <option value="" disabled>{t("crm.select_contact", "Select a contact")}</option>
                         {contacts
                           .filter(c => { const q = newOppContactSearch.trim().toLowerCase(); return !q || `${c.first_name || ""} ${c.last_name || ""} ${c.email || ""}`.toLowerCase().includes(q) })
                           .slice(0, 200)
                           .map(c => <option key={c.id} value={c.id}>{contactName(c)} ({c.email})</option>)}
                       </select>
                       {newOppErrors.contact && <div style={{ color: "#F97316", fontSize: "0.75rem", marginTop: 4 }}>{newOppErrors.contact}</div>}
                     </>
                   ) : (
                     <div style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                       <input value={newOppNewContact.first_name} onChange={e => setNewOppNewContact({ ...newOppNewContact, first_name: e.target.value })} placeholder="First name *" aria-label="New contact first name" style={{ ...inputBase, border: newOppErrors.first_name ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
                       <input value={newOppNewContact.last_name} onChange={e => setNewOppNewContact({ ...newOppNewContact, last_name: e.target.value })} placeholder="Last name *" aria-label="New contact last name" style={{ ...inputBase, border: newOppErrors.last_name ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
                       <input value={newOppNewContact.email} onChange={e => setNewOppNewContact({ ...newOppNewContact, email: e.target.value })} placeholder="Email *" aria-label="New contact email" style={{ ...inputBase, border: newOppErrors.email ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
                       <input value={newOppNewContact.phone} onChange={e => setNewOppNewContact({ ...newOppNewContact, phone: e.target.value })} placeholder="Phone" aria-label="New contact phone" style={inputBase} />
                       {newOppErrors.email && <div style={{ gridColumn: "1 / -1", color: "#F97316", fontSize: "0.75rem" }}>{newOppErrors.email}</div>}
                     </div>
                   )}
                </div>
                <div style={{ marginBottom: 16 }}>
                   <label style={{ ...labelBase, color: newOppErrors.title ? '#F97316' : '#4B5563' }}>{t("crm.opportunity_title", "Opportunity Title")} <span style={{ color: '#F97316' }}>*</span></label>
                   <input value={newOppTitle} onChange={(e) => setNewOppTitle(e.target.value)} placeholder={t("crm.enter_opportunity_title", "Enter opportunity title")} style={{ ...inputBase, border: newOppErrors.title ? '1.5px solid #F97316' : '1px solid #E5E7EB' }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={labelBase}>{t("crm.stage", "Stage")}</label>
                    {pipelineStages.length > 0 ? (
                      <select value={newOppStageId} onChange={e => setNewOppStageId(e.target.value)} style={inputBase}>
                        <option value="">{t("crm.first_stage", "First stage")} ({pipelineStages[0]?.name})</option>
                        {pipelineStages.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
                      </select>
                    ) : (
                      <div style={{ ...inputBase, display: 'flex', alignItems: 'center', color: '#9CA3AF', fontSize: "0.78rem" }}>Default stages are created automatically</div>
                    )}
                  </div>
                  <div>
                    <label style={labelBase}>Owner</label>
                    <StaffUserSelect value={newOppOwner} users={staffUsers} onChange={v => setNewOppOwner(v || "")} style={inputBase} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                  <div>
                    <label style={labelBase}>Source</label>
                    <input value={newOppSource} onChange={e => setNewOppSource(e.target.value)} placeholder="e.g. Referral, Phone call" list="crm-new-source-options" style={inputBase} />
                    <datalist id="crm-new-source-options">{sourceOptions.map(o => <option key={o.value} value={o.value} />)}</datalist>
                  </div>
                  <div>
                    <label style={labelBase}>Potential Value (€)</label>
                    <input type="number" min="0" value={newOppValue} onChange={e => setNewOppValue(e.target.value)} placeholder="0" style={inputBase} />
                  </div>
                </div>
                <div style={{ marginBottom: 24 }}>
                  <label style={labelBase}>Trip (optional)</label>
                  <select value={newOppTripId} onChange={e => setNewOppTripId(e.target.value)} aria-label="Trip" style={inputBase}>
                    <option value="">No trip yet</option>
                    {allTrips.map(tr => <option key={tr.id} value={tr.id}>{tr.title}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #2563EB', color: '#2563EB', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.cancel", "Cancel")}</button>
                   <button onClick={handleCreateOpportunity} disabled={creatingOpp} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit', opacity: creatingOpp ? 0.6 : 1 }}>{creatingOpp ? "Creating…" : t("crm.create_opportunity", "Create Opportunity")}</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Contact Modal */}
      <AnimatePresence>
        {isCreateContactModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setIsCreateContactModalOpen(false)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 480, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>{t("crm.create_contact", "Create Contact")}</h2>
                <button onClick={() => setIsCreateContactModalOpen(false)} style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}><X size={18} /></button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.first_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>{t("crm.first_name", "First Name")} <span style={{ color: '#F97316' }}>*</span></label>
                  <input autoFocus value={newContactData.first_name} onChange={e => setNewContactData({...newContactData, first_name: e.target.value})} placeholder={t("crm.first_name_placeholder", "First name")} style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.first_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.last_name ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>{t("crm.last_name", "Last Name")} <span style={{ color: '#F97316' }}>*</span></label>
                  <input value={newContactData.last_name} onChange={e => setNewContactData({...newContactData, last_name: e.target.value})} placeholder={t("crm.last_name_placeholder", "Last name")} style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.last_name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: contactErrors.email ? '#F97316' : '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>{t("crm.email", "Email")} <span style={{ color: '#F97316' }}>*</span></label>
                <input value={newContactData.email} onChange={e => setNewContactData({...newContactData, email: e.target.value})} placeholder={t("crm.email_placeholder", "email@example.com")} style={{ width: '100%', height: 40, padding: '0 12px', border: contactErrors.email ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>{t("crm.phone", "Phone")}</label>
                  <input value={newContactData.phone} onChange={e => setNewContactData({...newContactData, phone: e.target.value})} placeholder={t("crm.phone_placeholder", "+1 234 567 890")} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>{t("crm.status", "Status")}</label>
                  <select value={newContactData.status} onChange={e => setNewContactData({...newContactData, status: e.target.value})} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', background: '#fff' }}>
                    <option value="Lead">{t("crm.status_lead", "Lead")}</option>
                    <option value="Customer">{t("crm.status_customer", "Customer")}</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 6, fontFamily: 'inherit' }}>{t("crm.source", "Source")}</label>
                <input value={newContactData.source} onChange={e => setNewContactData({...newContactData, source: e.target.value})} placeholder={t("crm.source_placeholder", "e.g. Brochure Download, Referral")} style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button onClick={() => setIsCreateContactModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #2563EB', color: '#2563EB', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("actions.cancel", "Cancel")}</button>
                <button onClick={handleCreateContact} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>{t("crm.create_contact", "Create Contact")}</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {editContactModal()}

      {/* Dynamic Fields Creation Modal */}
      <AnimatePresence>
        {isCreateFieldModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
                     Create {fieldsTab === "contacts" ? "Contact" : "Opportunity"} Field
                   </h2>
                   <button onClick={closeFieldModal} style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', display: 'flex', padding: 0 }}><X size={18} /></button>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: fieldModalErrors.name ? '#F97316' : '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Internal field name <span style={{ color: '#F97316' }}>*</span></label>
                  <div style={{ position: "relative" }}>
                     <input 
                        value={newFieldData.name} 
                        onChange={e => { setNewFieldData({...newFieldData, name: e.target.value}); setFieldModalErrors({...fieldModalErrors, name: false}) }}
                        placeholder="Enter field name" 
                        style={{ width: '100%', height: 42, padding: '0 12px', border: fieldModalErrors.name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                     <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: fieldModalErrors.name ? '#F97316' : "#9CA3AF", fontSize: "0.8rem" }}>40</span>
                  </div>
                  {fieldModalErrors.name && (
                    <div style={{ marginTop: 8, background: "#F97316", color: "#fff", display: "inline-block", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, position: "relative" }}>
                      <div style={{ position: "absolute", top: -4, left: 16, width: 8, height: 8, background: "#F97316", transform: "rotate(45deg)" }} />
                      Please enter an internal field name
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: fieldModalErrors.type ? '#F97316' : '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Type <span style={{ color: '#F97316' }}>*</span></label>
                  <select 
                     value={newFieldData.type}
                     onChange={e => { setNewFieldData({...newFieldData, type: e.target.value}); setFieldModalErrors({...fieldModalErrors, type: false}) }}
                     style={{ width: '100%', height: 42, padding: '0 12px', border: fieldModalErrors.type ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', appearance: 'none' }}>
                     <option value="">Select type</option>
                     <option value="text">Text Answer</option>
                     <option value="paragraph">Paragraph Answer</option>
                     <option value="multiple">Multiple Choice</option>
                     <option value="dropdown">Dropdown</option>
                     <option value="checkboxes">Checkboxes</option>
                     <option value="date">Date</option>
                     <option value="phone">Phone Number</option>
                     <option value="country">Country</option>
                     <option value="file">File Upload</option>
                     <option value="number">Number</option>
                     <option value="email">Email</option>
                  </select>
                  {fieldModalErrors.type && (
                    <div style={{ marginTop: 8, background: "#F97316", color: "#fff", display: "inline-block", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, position: "relative" }}>
                      <div style={{ position: "absolute", top: -4, left: 16, width: 8, height: 8, background: "#F97316", transform: "rotate(45deg)" }} />
                      Please select a type
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                   <button onClick={closeFieldModal} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #2563EB', color: '#2563EB', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                   <button onClick={handleCreateField} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Create Field</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

      {/* Inquiry Detail Modal */}
      <AnimatePresence>
        {selectedInquiry && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setSelectedInquiry(null)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxWidth: "90vw", boxSizing: "border-box", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid #E5E7EB", paddingBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Inquiry Details</h2>
                  <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>Submitted on {fmtDate(selectedInquiry.createdAt)}</span>
                </div>
                <button onClick={() => setSelectedInquiry(null)} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={18} /></button>
              </div>

              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, fontSize: "0.88rem", color: "#4B5563" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Type</label>
                    <span style={{ textTransform: "capitalize" }}>{selectedInquiry.formType}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Status</label>
                    <select
                      value={selectedInquiry.status}
                      onChange={e => {
                        handleUpdateInquiryStatus(selectedInquiry.id, e.target.value)
                        setSelectedInquiry(prev => ({ ...prev, status: e.target.value }))
                      }}
                      style={{ padding: "4px 8px", border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontSize: "0.8rem", color: "#4B5563", outline: "none", cursor: "pointer", marginTop: 4 }}
                    >
                      <option value="received">Received</option>
                      <option value="in_review">In Review</option>
                      <option value="responded">Responded</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Name</label>
                    <span>{selectedInquiry.name}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Email</label>
                    <a href={`mailto:${selectedInquiry.email}`} style={{ color: "#2563EB", textDecoration: "underline" }}>{selectedInquiry.email}</a>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>City / Destination</label>
                    <span>{selectedInquiry.city || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Preferred Date</label>
                    <span>{selectedInquiry.date || "—"}</span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Package / Duration</label>
                    <span>{selectedInquiry.packageType || selectedInquiry.duration || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Group Size</label>
                    <span>{selectedInquiry.groupSize || "—"}</span>
                  </div>
                </div>

                {selectedInquiry.interests && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Interests</label>
                    <span>{selectedInquiry.interests}</span>
                  </div>
                )}

                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Message</label>
                  <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, padding: 12, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                    {selectedInquiry.message}
                  </div>
                </div>

                {/* Send Custom Reply Box */}
                <div style={{ marginTop: 12, borderTop: "1px solid #F3F4F6", paddingTop: 16 }}>
                  <label style={{ fontWeight: 700, display: "block", fontSize: "0.8rem", color: "#111827", textTransform: "uppercase", marginBottom: 10 }}>Send Email Reply</label>
                  
                  {replySuccess ? (
                    <div style={{ background: "#ECFDF5", border: "1px solid #10B981", borderRadius: 8, padding: 12, color: "#065F46", fontSize: "0.85rem", display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}><CheckCircle size={15} /> Reply sent successfully!</span>
                      <span>The inquiry status has been updated to "Responded".</span>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div>
                        <input
                          type="text"
                          placeholder="Subject"
                          value={replySubject}
                          onChange={e => setReplySubject(e.target.value)}
                          disabled={replySending}
                          style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", outline: "none", color: "#374151" }}
                        />
                      </div>
                      <div>
                        <textarea
                          placeholder="Compose your reply here..."
                          rows={4}
                          value={replyBody}
                          onChange={e => setReplyBody(e.target.value)}
                          disabled={replySending}
                          style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", resize: "vertical", minHeight: 80, outline: "none", color: "#374151", fontFamily: "inherit" }}
                        />
                      </div>
                      
                      {replyError && (
                        <div style={{ color: "#EF4444", fontSize: "0.78rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                          <TriangleAlert size={14} /> {replyError}
                        </div>
                      )}
                      
                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button
                          onClick={handleSendInquiryReply}
                          disabled={replySending}
                          style={{
                            height: 36,
                            padding: "0 16px",
                            background: replySending ? "#9CA3AF" : "#2563EB",
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            fontWeight: 600,
                            cursor: replySending ? "not-allowed" : "pointer",
                            fontSize: "0.82rem",
                            fontFamily: "inherit",
                            transition: "background 0.2s"
                          }}
                        >
                          {replySending ? "Sending Reply..." : "Send Reply Email"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 20, borderTop: "1px solid #E5E7EB", paddingTop: 16, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button onClick={() => handleInquiryToOpportunity(selectedInquiry)} disabled={inquiryOppBusy} title="Find or create the contact and add an opportunity in the first pipeline stage (the message is kept as a note)" style={{ height: 40, padding: "0 18px", background: "#fff", color: "#16A34A", border: "1.5px solid #22C55E", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", opacity: inquiryOppBusy ? 0.6 : 1, display: "flex", alignItems: "center", gap: 6 }}><Plus size={14} /> {inquiryOppBusy ? "Creating…" : "Create opportunity"}</button>
                <button onClick={() => setSelectedInquiry(null)} style={{ height: 40, padding: "0 24px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Website Trip Detail Modal */}
      <AnimatePresence>
        {selectedWebsiteTrip && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setSelectedWebsiteTrip(null)}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 640, maxWidth: "90vw", boxSizing: "border-box", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid #E5E7EB", paddingBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>{selectedWebsiteTrip.title}</h2>
                  {selectedWebsiteTrip.slug && <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{selectedWebsiteTrip.slug}</span>}
                </div>
                <button onClick={() => setSelectedWebsiteTrip(null)} style={{ background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }}><X size={18} /></button>
              </div>

              <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, fontSize: "0.88rem", color: "#4B5563" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Status</label>
                    <span>{selectedWebsiteTrip.status || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Dates</label>
                    <span>{selectedWebsiteTrip.dates || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Price</label>
                    <span>{selectedWebsiteTrip.price || "—"}</span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Duration</label>
                    <span>{selectedWebsiteTrip.duration || "—"}</span>
                  </div>
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Participants</label>
                    <span>{selectedWebsiteTrip.participants || "—"}</span>
                  </div>
                </div>

                {selectedWebsiteTrip.intro && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Intro</label>
                    <div style={{ background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, padding: 12, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {selectedWebsiteTrip.intro}
                    </div>
                  </div>
                )}

                {!!selectedWebsiteTrip.highlights?.length && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Highlights</label>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {selectedWebsiteTrip.highlights.map((h, idx) => <li key={idx}>{h}</li>)}
                    </ul>
                  </div>
                )}

                {!!selectedWebsiteTrip.hotels?.length && (
                  <div>
                    <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Hotels</label>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {selectedWebsiteTrip.hotels.map((h, idx) => <li key={idx}>{h}</li>)}
                    </ul>
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {!!selectedWebsiteTrip.included?.length && (
                    <div>
                      <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Included</label>
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {selectedWebsiteTrip.included.map((h, idx) => <li key={idx}>{h}</li>)}
                      </ul>
                    </div>
                  )}
                  {!!selectedWebsiteTrip.notIncluded?.length && (
                    <div>
                      <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Not Included</label>
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {selectedWebsiteTrip.notIncluded.map((h, idx) => <li key={idx}>{h}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 20, borderTop: "1px solid #E5E7EB", paddingTop: 16, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button onClick={() => setSelectedWebsiteTrip(null)} style={{ height: 40, padding: "0 24px", background: "#fff", color: "#4B5563", border: "1px solid #E5E7EB", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
                <button onClick={() => navigate(`/edit-trip/${selectedWebsiteTrip.id}`)} style={{ height: 40, padding: "0 24px", background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 }}><Pencil size={14} /> Edit Trip</button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )

  if (embed) return mainContent
  return <DashboardShell>{mainContent}</DashboardShell>
}
