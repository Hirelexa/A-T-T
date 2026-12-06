import { useState, useEffect, useCallback } from "react"
import { 
  Eye, 
  Trash2, 
  X, 
  Pencil, 
  Search, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  User, 
  MessageSquare,
  Send,
  CheckCircle,
  XCircle,
  Inbox,
  AlertCircle,
  Upload,
  Briefcase
} from "lucide-react"
import { Link } from "react-router-dom"
import { useLanguage } from "../../i18n"
import FormFieldDetails, { addressFrom, consentText, dobWithAge, formatAddress } from "../../components/FormFieldDetails"
import { crmApi, inquiriesApi } from "../../lib/api"
import { brevoContactsApi } from "../../lib/brevoApi"
import { subscribeRealtime } from "../../lib/realtime"
import PdfImportModal from "./PdfImportModal"
import { formatDate, formatDateTime } from "../../utils/dates"

function Badge({ label, color = "gray" }) {
  const colorClasses = {
    gray: "bg-gray-150 text-gray-800 border-gray-200",
    green: "bg-green-50 text-green-700 border-green-150",
    red: "bg-red-50 text-red-700 border-red-155",
    yellow: "bg-amber-50 text-amber-700 border-amber-150",
    blue: "bg-sky-50 text-sky-700 border-sky-150",
    purple: "bg-purple-50 text-purple-700 border-purple-150",
    orange: "bg-orange-50 text-orange-700 border-orange-150"
  }
  const cls = colorClasses[color] || colorClasses.gray
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize whitespace-nowrap ${cls}`}>
      {label}
    </span>
  )
}

const fmtDate = (dStr) => {
  if (!dStr) return "—"
  try {
    return formatDate(dStr, "—")
  } catch (e) {
    return String(dStr)
  }
}

export default function BrevoInquiriesPage() {
  const { t } = useLanguage()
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
  const [editingInquiry, setEditingInquiry] = useState(null)
  const [thread, setThread] = useState([])
  const [threadLoading, setThreadLoading] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)

  const fetchInquiries = useCallback(() => {
    setInquiriesLoading(true)
    inquiriesApi.list()
      .then(res => setInquiries(res?.data || []))
      .catch(() => setInquiries([]))
      .finally(() => setInquiriesLoading(false))
  }, [])

  useEffect(() => {
    fetchInquiries()
  }, [fetchInquiries])

  // Live updates: a new "Get in Touch" submission on the Trips/Tours site shows
  // up here instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "contact.created" || event_type === "contact.updated") {
        fetchInquiries()
      }
    })
    return unsubscribe
  }, [fetchInquiries])

  // Agathe feedback 05/12: follow an enquiry as a sale in Opportunities.
  // The contact (found by email, or created) gets an opportunity in the first
  // stage; clicking again for the same enquiry returns the same opportunity.
  const [oppState, setOppState] = useState({ status: "idle", opp: null, error: null })

  const handleCreateOpportunity = async () => {
    const inq = selectedInquiry
    if (!inq?.email || oppState.status === "saving") return
    setOppState({ status: "saving", opp: null, error: null })
    const name = (inq.name || `${inq.firstName || ""} ${inq.lastName || ""}`).trim()
    const pretty = (v) => (v ? String(v).charAt(0).toUpperCase() + String(v).slice(1).replace(/-/g, " ") : "")
    const topic = inq.destination || inq.city || (inq.formType && inq.formType !== "general" ? pretty(inq.formType) : "")
    try {
      const opp = await crmApi.createOpportunityFromInquiry({
        email: inq.email,
        first_name: inq.firstName || undefined,
        last_name: inq.lastName || undefined,
        name: name || undefined,
        phone: inq.phone || undefined,
        title: `${topic || "Enquiry"} – ${name || inq.email}`,
        source: inq.origin || "Website enquiry",
        message: inq.message || undefined,
        inquiry_id: inq.id != null ? String(inq.id) : undefined,
      })
      setOppState({ status: "done", opp, error: null })
    } catch (err) {
      setOppState({ status: "error", opp: null, error: err?.message || "Could not create the opportunity." })
    }
  }

  const handleOpenInquiry = (inquiry) => {
    setSelectedInquiry(inquiry)
    setOppState({ status: "idle", opp: null, error: null })
    const draft = inquiriesApi.replyDraft(inquiry)
    setReplySubject(draft.subject)
    setReplyBody(draft.body)
    setReplySending(false)
    setReplySuccess(false)
    setReplyError(null)
    setThread([])
    if (inquiry.brevoContactId) {
      setThreadLoading(true)
      brevoContactsApi.listMessages(inquiry.brevoContactId)
        .then(setThread)
        .catch(() => setThread([]))
        .finally(() => setThreadLoading(false))
    }
  }

  const handleSendInquiryReply = async () => {
    if (!replySubject.trim() || !replyBody.trim()) {
      setReplyError("Subject and Message body are required.")
      return
    }
    setReplySending(true)
    setReplyError(null)
    try {
      await crmApi.sendInquiryReply(selectedInquiry.email, replySubject, replyBody)
      setReplySuccess(true)
      await inquiriesApi.update(selectedInquiry.id, "responded")
      setSelectedInquiry(prev => prev ? { ...prev, status: "responded" } : null)
      // Record on the contact's conversation thread too, if this inquiry is linked to one.
      if (selectedInquiry.brevoContactId) {
        try {
          const msg = await brevoContactsApi.sendMessage(selectedInquiry.brevoContactId, {
            inquiry_ref: `${selectedInquiry.source === "trip" ? "trip" : "tours"}:${selectedInquiry.id}`,
            subject: replySubject,
            body: replyBody,
            already_sent: true,
          })
          setThread(prev => [...prev, msg])
        } catch (threadErr) {
          console.error("Failed to record reply on contact thread:", threadErr)
        }
      }
      fetchInquiries()
    } catch (err) {
      console.error(err)
      setReplyError(err instanceof Error ? err.message : "Failed to send email reply.")
    } finally {
      setReplySending(false)
    }
  }

  const handleUpdateInquiryStatus = (id, newStatus) => {
    // Optimistic status update in UI state
    setInquiries(prev => prev.map(i => i.id === id ? { ...i, status: newStatus } : i))
    if (selectedInquiry && selectedInquiry.id === id) {
      setSelectedInquiry(prev => prev ? { ...prev, status: newStatus } : null)
    }

    inquiriesApi.update(id, newStatus)
      .catch(err => {
        alert(err.message || "Failed to update status")
        fetchInquiries()
      })
  }

  const handleDeleteInquiry = (id, name) => {
    if (!window.confirm(`Delete inquiry from "${name}"? This cannot be undone.`)) return
    
    // Optimistic deletion in UI state
    setInquiries(prev => prev.filter(i => i.id !== id))
    if (selectedInquiry && selectedInquiry.id === id) {
      setSelectedInquiry(null)
    }

    inquiriesApi.delete(id)
      .catch(err => {
        alert(err.message || "Failed to delete inquiry")
        fetchInquiries()
      })
  }

  const handleSaveEditInquiry = () => {
    if (!editingInquiry) return
    const id = editingInquiry.id
    
    const payload = {
      firstName: editingInquiry.firstName,
      lastName: editingInquiry.lastName,
      email: editingInquiry.email,
      phone: editingInquiry.phone,
      // Form fields 01/12: city and destination are separate columns now.
      city: editingInquiry.city,
      groupSize: editingInquiry.groupSize,
      inquiryType: editingInquiry.formType,
      message: editingInquiry.message,
      language: editingInquiry.language,
      subscribeNewsletter: editingInquiry.subscribeNewsletter,
      status: editingInquiry.status,
    }

    inquiriesApi.update(id, payload)
      .then(() => {
        setEditingInquiry(null)
        fetchInquiries()
      })
      .catch(err => {
        alert(err.message || "Failed to save changes")
        fetchInquiries()
      })
  }

  const counts = inquiries.reduce((acc, curr) => {
    const s = curr.status || "received"
    acc[s] = (acc[s] || 0) + 1
    acc.all += 1
    return acc
  }, { received: 0, in_review: 0, responded: 0, closed: 0, all: 0 })

  const filteredInquiries = inquiries.filter(i => {
    const s = inquirySearch.toLowerCase()
    const matchSearch =
      (i.name || "").toLowerCase().includes(s) ||
      (i.email || "").toLowerCase().includes(s) ||
      (i.city || "").toLowerCase().includes(s) ||
      (i.phone || "").toLowerCase().includes(s) ||
      (i.language || "").toLowerCase().includes(s) ||
      (i.origin || "").toLowerCase().includes(s) ||
      (i.message || "").toLowerCase().includes(s)
    const matchStatus = !inquiryStatusFilter || i.status === inquiryStatusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm flex flex-col h-full overflow-hidden space-y-6 p-6">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("nav.inquiries", "Inquiries")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("inquiries.subtitle", "Manage booking requests and contact inquiries submitted by customers from the web portal.")}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        {[
          { label: t("status.all", "All"), value: counts.all, key: "", color: "gray", border: "border-gray-200" },
          { label: t("status.received", "Received"), value: counts.received, key: "received", color: "yellow", border: "border-amber-200" },
          { label: t("status.in_review", "In Review"), value: counts.in_review, key: "in_review", color: "purple", border: "border-purple-200" },
          { label: t("status.responded", "Responded"), value: counts.responded, key: "responded", color: "green", border: "border-green-200" },
          { label: t("status.closed", "Closed"), value: counts.closed, key: "closed", color: "red", border: "border-red-200" }
        ].map(tab => {
          const isActive = inquiryStatusFilter === tab.key
          return (
            <button
              key={tab.label}
              onClick={() => setInquiryStatusFilter(tab.key)}
              className={`p-4 rounded-xl text-left transition-all outline-none border cursor-pointer ${
                isActive 
                  ? "bg-gray-50 border-[#2563EB] ring-2 ring-[#2563EB]/10" 
                  : `bg-white hover:bg-gray-50/50 ${tab.border}`
              }`}
            >
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{tab.label}</div>
              <div className="text-xl sm:text-2xl font-bold text-gray-800 mt-1">{tab.value}</div>
            </button>
          )
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex items-center gap-3 bg-gray-50/50 border border-gray-200/80 rounded-xl p-3.5">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            placeholder={t("inquiries.search_placeholder", "Search inquiries (name, email, city, message...)")}
            value={inquirySearch}
            onChange={e => setInquirySearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-250 rounded-lg text-xs sm:text-sm bg-white outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-all text-gray-700"
          />
          {inquirySearch && (
            <button 
              type="button" 
              onClick={() => setInquirySearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 font-semibold"
            >
              {t("actions.clear", "Clear")}
            </button>
          )}
        </div>
      </div>

      {/* Inquiries Table list */}
      <div className="border border-gray-200/85 rounded-xl overflow-hidden shadow-sm flex-1 min-h-0 bg-white">
        <div className="h-full w-full overflow-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 bg-gray-50">
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                <th className="py-4 px-4">{t("table.type", "Type")}</th>
                <th className="py-4 px-4">{t("form.first_name", "First Name")}</th>
                <th className="py-4 px-4">{t("form.last_name", "Last Name")}</th>
                <th className="py-4 px-4">{t("form.message", "Message")}</th>
                <th className="py-4 px-4">{t("form.email", "Email")}</th>
                <th className="py-4 px-4">{t("form.phone", "Phone")}</th>
                <th className="py-4 px-4">{t("form.city", "City")}</th>
                <th className="py-4 px-4">{t("form.group_size", "Group Size")}</th>
                <th className="py-4 px-4">{t("form.language", "Language")}</th>
                <th className="py-4 px-4">{t("form.newsletter", "Newsletter")}</th>
                <th className="py-4 px-4">{t("form.status", "Status")}</th>
                <th className="py-4 px-4">{t("crm.col.date", "Created")}</th>
                <th className="py-4 px-4 text-right pr-6 w-24">{t("table.actions", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm whitespace-nowrap">
              {inquiriesLoading ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin"></div>
                      <span>{t("actions.loading", "Loading inquiries...")}</span>
                    </div>
                  </td>
                </tr>
              ) : filteredInquiries.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center">
                    <div className="max-w-md mx-auto flex flex-col items-center">
                      <Inbox size={28} className="text-gray-300 mb-2" />
                      <h4 className="font-semibold text-gray-900">{t("inquiries.no_found", "No inquiries found")}</h4>
                      <p className="text-xs text-gray-500 mt-1">
                        {t("inquiries.no_found_desc", "We couldn't find any inquiries matching those filters.")}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredInquiries.map((i) => {
                let badgeColor = "gray"
                if (i.formType === "workshops") badgeColor = "purple"
                else if (i.formType === "talk") badgeColor = "blue"
                else if (i.formType === "tour-package") badgeColor = "green"
                else if (i.formType === "tailor-made") badgeColor = "orange"

                const firstNameVal = i.firstName || (i.name || "").split(" ")[0] || "—";
                const lastNameVal = i.lastName || (i.name || "").split(" ").slice(1).join(" ") || "—";
                const messagePreview = inquiriesApi.messagePreview(i.message)

                return (
                  <tr key={i.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <Badge label={i.formType} color={badgeColor} />
                      {i.origin && (
                        <div className="text-[11px] text-gray-400 mt-1 max-w-[160px] truncate" title={`${t("inquiries.origin", "Website / form")}: ${i.origin}`}>
                          {i.origin}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gray-900">{firstNameVal}</td>
                    <td className="py-3.5 px-4 font-semibold text-gray-900">{lastNameVal}</td>
                    <td className="py-3.5 px-4 text-gray-600">
                      {messagePreview ? (
                        <button
                          type="button"
                          onClick={() => handleOpenInquiry(i)}
                          title={i.message}
                          className="block max-w-[280px] truncate text-left text-xs text-gray-600 hover:text-[#2563EB] cursor-pointer"
                        >
                          {messagePreview}
                        </button>
                      ) : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <a href={`mailto:${i.email}`} className="text-[#2563EB] hover:underline font-medium">{i.email}</a>
                    </td>
                    <td className="py-3.5 px-4 text-gray-600">{i.phone || "—"}</td>
                    <td className="py-3.5 px-4 text-gray-600">
                      {i.city ? (
                        <span className="inline-flex items-center gap-1 bg-gray-50 border border-gray-150 px-2 py-0.5 rounded text-xs text-gray-600">
                          <MapPin size={11} className="text-gray-400" />
                          <span>{i.city}</span>
                        </span>
                      ) : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-gray-600">{i.groupSize || "—"}</td>
                    <td className="py-3.5 px-4 text-gray-600">{i.language || "—"}</td>
                    <td className="py-3.5 px-4">
                      {i.subscribeNewsletter !== undefined ? (
                        <Badge 
                          label={i.subscribeNewsletter ? "Yes" : "No"} 
                          color={i.subscribeNewsletter ? "green" : "gray"} 
                        />
                      ) : "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={i.status}
                        onChange={e => handleUpdateInquiryStatus(i.id, e.target.value)}
                        className="py-1 px-2.5 border border-gray-200 rounded-lg text-xs bg-white outline-none cursor-pointer focus:border-[#2563EB] text-gray-700"
                      >
                        <option value="received">Received</option>
                        <option value="in_review">In Review</option>
                        <option value="responded">Responded</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-gray-500 text-xs">
                      <div className="flex items-center gap-1">
                        <Calendar size={12} className="text-gray-400" />
                        <span>{fmtDate(i.createdAt)}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right pr-6">
                      <div className="flex justify-end gap-1.5">
                        <button 
                          onClick={() => handleOpenInquiry(i)} 
                          className="p-1.5 rounded-lg text-gray-450 hover:text-[#2563EB] hover:bg-teal-50 transition-all cursor-pointer"
                          title="View & Reply"
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          onClick={() => setEditingInquiry({ ...i, firstName: firstNameVal, lastName: lastNameVal })} 
                          className="p-1.5 rounded-lg text-gray-450 hover:text-amber-600 hover:bg-amber-50 transition-all cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteInquiry(i.id, i.name)} 
                          className="p-1.5 rounded-lg text-gray-450 hover:text-red-650 hover:bg-red-50 transition-all cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inquiry Detail View Modal */}
      {selectedInquiry && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setSelectedInquiry(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-350 scale-100" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div>
                <h2 className="text-base font-bold text-gray-900">{t("inquiries.details_title", "Inquiry Details")}</h2>
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mt-0.5">{t("inquiries.submitted_on", "Submitted on")} {fmtDate(selectedInquiry.createdAt)}</span>
              </div>
              <button 
                onClick={() => setSelectedInquiry(null)} 
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content body */}
            <div className="p-6 overflow-y-auto flex-1 text-sm text-gray-600 space-y-5">
              {/* Properties Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("inquiries.type_label", "Inquiry Type")}</span>
                  <Badge label={selectedInquiry.formType} color={
                    selectedInquiry.formType === "workshops" ? "purple" : 
                    selectedInquiry.formType === "talk" ? "blue" : 
                    selectedInquiry.formType === "tour-package" ? "green" : 
                    selectedInquiry.formType === "tailor-made" ? "orange" : "gray"
                  } />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.status", "Status")}</span>
                  <select
                     value={selectedInquiry.status}
                     onChange={e => {
                       handleUpdateInquiryStatus(selectedInquiry.id, e.target.value)
                       setSelectedInquiry(prev => ({ ...prev, status: e.target.value }))
                     }}
                     className="py-1 px-2.5 border border-gray-200 rounded-lg text-xs bg-white outline-none cursor-pointer focus:border-[#2563EB] text-gray-700"
                  >
                    <option value="received">{t("status.received", "Received")}</option>
                    <option value="in_review">{t("status.in_review", "In Review")}</option>
                    <option value="responded">{t("status.responded", "Responded")}</option>
                    <option value="closed">{t("status.closed", "Closed")}</option>
                  </select>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.first_name", "First Name")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.firstName || selectedInquiry.name?.split(" ")[0] || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.last_name", "Last Name")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.lastName || selectedInquiry.name?.split(" ").slice(1).join(" ") || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.email_address", "Email address")}</span>
                  <a href={`mailto:${selectedInquiry.email}`} className="text-[#2563EB] hover:underline font-semibold block truncate">{selectedInquiry.email}</a>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.phone", "Phone")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.phone || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("inquiries.city", "City")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.city || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.country", "Country")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.country || "—"}</div>
                </div>
                {selectedInquiry.origin && (
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("inquiries.origin", "Website / form")}</span>
                    <div className="font-semibold text-gray-800">{selectedInquiry.origin}</div>
                  </div>
                )}
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("inquiries.preferred_date", "Preferred Date")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.date || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("inquiries.package_duration", "Package / Duration")}</span>
                  <div className="font-semibold text-gray-800">
                    {selectedInquiry.packageType && selectedInquiry.duration 
                      ? `${selectedInquiry.packageType} / ${selectedInquiry.duration}`
                      : (selectedInquiry.packageType || selectedInquiry.duration || "—")}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.group_size", "Group Size")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.groupSize || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.language", "Language")}</span>
                  <div className="font-semibold text-gray-800">{selectedInquiry.language || "—"}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("form.newsletter", "Newsletter")}</span>
                  <div className="font-semibold text-gray-800">
                    {selectedInquiry.subscribeNewsletter !== undefined
                      ? (selectedInquiry.subscribeNewsletter ? t("form.yes_subscribed", "Yes (Subscribed)") : t("form.no", "No"))
                      : "—"}
                  </div>
                </div>
              </div>

              {/* Form fields 01/12: the other form fields, each stored in its own column */}
              <FormFieldDetails
                title={t("inquiries.more_details", "More details from the form")}
                rows={[
                  [t("inquiries.destination", "Destination"), selectedInquiry.destination !== selectedInquiry.city ? selectedInquiry.destination : ""],
                  [t("form.address", "Address"), formatAddress({ ...addressFrom(selectedInquiry), city: selectedInquiry.addressStreet || selectedInquiry.postalCode ? selectedInquiry.city : "", country: "" })],
                  [t("form.date_of_birth", "Date of birth (age)"), dobWithAge(selectedInquiry.dateOfBirth)],
                  [t("form.nationality", "Nationality"), selectedInquiry.nationality],
                  [t("form.passport", "Passport / ID"), selectedInquiry.passportNumber],
                  [t("form.vat_number", "VAT / Tax ID"), selectedInquiry.vatNumber],
                  [t("form.company", "Company"), selectedInquiry.company],
                  [t("form.profession", "Profession"), selectedInquiry.profession],
                  [t("inquiries.favorite_destinations", "Favourite destinations"), selectedInquiry.favoriteDestinations],
                  [t("form.privacy_consent", "Privacy policy accepted"), consentText(selectedInquiry.privacyConsent, selectedInquiry.privacyConsentAt, t)],
                ]}
              />

              {selectedInquiry.interests && (
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1">{t("inquiries.interests", "Interests")}</span>
                  <div className="font-semibold text-gray-800 bg-gray-50 border border-gray-150 rounded px-2 py-1">{selectedInquiry.interests}</div>
                </div>
              )}

              {/* Answers to the fields an admin added to the web form */}
              {selectedInquiry.formFields && Object.keys(selectedInquiry.formFields).length > 0 && (
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1.5">{t("inquiries.form_answers", "Form answers")}</span>
                  <div className="bg-gray-50 border border-gray-150 rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {Object.entries(selectedInquiry.formFields).map(([key, value]) => (
                      <div key={key}>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-0.5">{key.replace(/_/g, " ")}</span>
                        <div className="font-semibold text-gray-800 break-words">
                          {Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? (value ? t("common.yes", "Yes") : t("common.no", "No")) : String(value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Message text block */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1.5">{t("inquiries.customer_message", "Customer Message")}</span>
                <div className="bg-gray-50 border border-gray-150 rounded-xl p-3.5 text-gray-700 leading-relaxed whitespace-pre-wrap select-text font-medium text-xs sm:text-sm">
                  {selectedInquiry.message}
                </div>
              </div>

              {/* Follow as a sale in Opportunities (Agathe feedback 05/12) */}
              {selectedInquiry.email && (
                <div data-testid="inquiry-opportunity" className="flex flex-wrap items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50/40 px-3.5 py-3">
                  <Briefcase size={15} className="text-[#2563EB] shrink-0" />
                  <span className="text-xs text-gray-600 flex-1 min-w-[180px]">
                    {oppState.status === "done" ? (
                      <>Opportunity <strong className="text-gray-800">{oppState.opp?.title}</strong> is in the pipeline{oppState.opp?.stage?.name ? ` (${oppState.opp.stage.name})` : ""}.</>
                    ) : (
                      t("inquiries.follow_as_opportunity", "Follow this enquiry as a sale: create an opportunity for this contact.")
                    )}
                  </span>
                  {oppState.status === "done" && oppState.opp?.id ? (
                    <Link
                      to={`/itineraries/opportunities?opp=${encodeURIComponent(oppState.opp.id)}`}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#2563EB] border border-[#BFDBFE] bg-white hover:bg-blue-50"
                    >
                      {t("inquiries.open_opportunity", "Open opportunity")} →
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCreateOpportunity}
                      disabled={oppState.status === "saving"}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60"
                    >
                      {oppState.status === "saving" ? t("inquiries.creating_opportunity", "Creating…") : t("inquiries.create_opportunity", "Create opportunity")}
                    </button>
                  )}
                  {oppState.status === "error" && <div className="w-full text-xs text-red-600">{oppState.error}</div>}
                </div>
              )}

              {/* Conversation thread — replies already sent to this contact */}
              {selectedInquiry.brevoContactId && (
                <div className="pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Inbox size={14} className="text-gray-400" />
                    <span>{t("inquiries.conversation", "Conversation")}</span>
                  </h4>
                  {threadLoading ? (
                    <div className="text-xs text-gray-400 italic">Loading…</div>
                  ) : thread.length === 0 ? (
                    <div className="text-xs text-gray-400 italic">No replies sent yet</div>
                  ) : (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {thread.map(m => (
                        <div key={m.id} className={`rounded-lg p-2.5 text-xs border ${m.direction === "outbound" ? "bg-teal-50/50 border-teal-100 ml-6" : "bg-gray-50 border-gray-150 mr-6"}`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-gray-700">{m.direction === "outbound" ? "You" : selectedInquiry.name}</span>
                            <span className="text-[10px] text-gray-400">{m.created_at ? formatDateTime(m.created_at) : ""}</span>
                          </div>
                          {m.subject && <div className="font-semibold text-gray-600 mb-0.5">{m.subject}</div>}
                          <div className="text-gray-700 whitespace-pre-wrap">{m.body}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Send email reply Section */}
              <div className="pt-4 border-t border-gray-100">
                <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <MessageSquare size={14} className="text-[#2563EB]" />
                  <span>{t("inquiries.send_email_reply", "Send Email Reply")}</span>
                </h4>

                {replySuccess ? (
                  <div className="bg-green-50 border border-green-150 rounded-xl p-4 text-green-800 text-xs sm:text-sm flex items-center gap-3">
                    <CheckCircle className="text-green-500 shrink-0" size={18} />
                    <div>
                      <span className="font-bold block">{t("inquiries.reply_success", "Reply sent successfully!")}</span>
                      <span className="text-green-600/90 mt-0.5 block">{t("inquiries.reply_success_desc", "The inquiry status has been changed to \"Responded\".")}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <input
                        type="text"
                        placeholder={t("inquiries.subject_placeholder", "Subject")}
                        value={replySubject}
                        onChange={e => setReplySubject(e.target.value)}
                        disabled={replySending}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs sm:text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors bg-white text-gray-800 font-semibold"
                      />
                    </div>
                    <div>
                      <textarea
                        placeholder={t("inquiries.compose_placeholder", "Compose your reply here...")}
                        rows={4}
                        value={replyBody}
                        onChange={e => setReplyBody(e.target.value)}
                        disabled={replySending}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs sm:text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors bg-white text-gray-800 min-h-[80px] resize-y font-medium"
                      />
                    </div>
                    
                    {replyError && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50/55 p-2 rounded-lg border border-red-100">
                        <AlertCircle size={14} />
                        <span>{replyError}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-end">
                      <button
                        onClick={handleSendInquiryReply}
                        disabled={replySending}
                        className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all disabled:opacity-60 cursor-pointer"
                      >
                        <Send size={12} />
                        <span>{replySending ? t("actions.sending", "Sending Reply...") : t("inquiries.send_reply_btn", "Send Reply Email")}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer close */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end">
              <button 
                onClick={() => setSelectedInquiry(null)} 
                className="px-5 py-2 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer"
              >
                {t("actions.close", "Close")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inquiry Edit Modal */}
      {editingInquiry && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setEditingInquiry(null)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col transform transition-all duration-350 scale-100" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-base font-bold text-gray-900">{t("actions.edit_inquiry", "Edit Inquiry")}</h2>
              <button 
                onClick={() => setEditingInquiry(null)} 
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Fields list */}
            <div className="p-6 overflow-y-auto flex-1 text-sm text-gray-600 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.first_name", "First Name")}</label>
                  <input
                    type="text"
                    value={editingInquiry.firstName || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, firstName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.last_name", "Last Name")}</label>
                  <input
                    type="text"
                    value={editingInquiry.lastName || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, lastName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.email", "Email")}</label>
                  <input
                    type="email"
                    value={editingInquiry.email || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.phone", "Phone")}</label>
                  <input
                    type="text"
                    value={editingInquiry.phone || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("inquiries.city_destination", "City / Destination")}</label>
                  <input
                    type="text"
                    value={editingInquiry.city || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.group_size", "Group Size")}</label>
                  <input
                    type="number"
                    value={editingInquiry.groupSize || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, groupSize: e.target.value ? Number(e.target.value) : "" })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.language", "Language")}</label>
                  <input
                    type="text"
                    value={editingInquiry.language || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, language: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.newsletter", "Newsletter")}</label>
                  <select
                    value={editingInquiry.subscribeNewsletter !== undefined ? String(editingInquiry.subscribeNewsletter) : "false"}
                    onChange={e => setEditingInquiry({ ...editingInquiry, subscribeNewsletter: e.target.value === "true" })}
                    className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm bg-white outline-none cursor-pointer focus:border-[#2563EB] text-gray-700"
                  >
                    <option value="true">{t("form.yes_subscribed", "Yes (Subscribed)")}</option>
                    <option value="false">{t("form.no", "No")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("form.message", "Message")}</label>
                <textarea
                  value={editingInquiry.message || ""}
                  onChange={e => setEditingInquiry({ ...editingInquiry, message: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-250 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors text-gray-700 resize-y font-medium"
                />
              </div>
            </div>

            {/* Actions footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
              <button 
                onClick={() => setEditingInquiry(null)} 
                className="px-4 py-2 border border-gray-205 text-gray-700 font-semibold hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              >
                {t("actions.cancel", "Cancel")}
              </button>
              <button 
                onClick={handleSaveEditInquiry} 
                className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {t("actions.save_changes", "Save Changes")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
