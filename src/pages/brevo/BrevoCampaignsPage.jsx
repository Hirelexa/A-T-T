import { useEffect, useState, useCallback, useRef } from "react"
import {
  Plus,
  Send,
  Paperclip,
  X,
  Eye,
  Copy,
  Edit,
  Trash2,
  Search,
  Zap,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Inbox,
  CheckCircle,
  XCircle,
  Sparkles,
  Clock,
  Pause,
  Ban,
  RotateCcw,
  AlertTriangle,
  Bold,
  Italic,
  Heading2,
  Link2,
  ListIcon,
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoCampaignsApi, brevoContactsApi, brevoTemplatesApi, brevoSegmentsApi } from "../../lib/brevoApi"
import NewsletterBuilder from "./newsletter/NewsletterBuilder"
import { formatDateTime } from "../../utils/dates"

// Short, real reference for a campaign (its id), shown as "#1a2b3c4d".
const shortId = (id) => (id ? String(id).slice(0, 8) : "")

// The scheduler (celery beat) sweeps scheduled campaigns every minute.
const SCHEDULER_STALE_MS = 10 * 60 * 1000

const STATUS_STYLES = {
  sent:      { text: "text-green-700", dot: "bg-green-500" },
  partial:   { text: "text-orange-700", dot: "bg-orange-500" },
  failed:    { text: "text-red-700", dot: "bg-red-500" },
  stuck:     { text: "text-red-700", dot: "bg-red-500" },
  sending:   { text: "text-blue-700", dot: "bg-blue-500" },
  scheduled: { text: "text-amber-700", dot: "bg-amber-500" },
  paused:    { text: "text-gray-600", dot: "bg-gray-400" },
  cancelled: { text: "text-gray-500", dot: "bg-gray-300" },
  draft:     { text: "text-gray-600", dot: "bg-gray-400" },
}

const STATUS_LABELS = {
  sent: "Sent",
  partial: "Partially sent",
  failed: "Failed",
  stuck: "Stuck",
  sending: "Sending",
  scheduled: "Scheduled",
  paused: "Paused",
  cancelled: "Cancelled",
  draft: "Draft",
}

const displayStatus = (c) => (c.is_stuck ? "stuck" : (c.status || "draft").toLowerCase())

const needsRetry = (c) => c.is_stuck || c.status === "failed" || c.status === "partial"

// Local "YYYY-MM-DDTHH:mm" for <input type="datetime-local">
const toLocalInput = (value) => {
  const d = value ? new Date(value) : new Date(Date.now() + 60 * 60 * 1000)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const schedulerLooksStopped = (settings) => {
  if (!settings) return false
  if (!settings.scheduler_last_seen) return true
  const seen = new Date(settings.scheduler_last_seen).getTime()
  return Number.isNaN(seen) || Date.now() - seen > SCHEDULER_STALE_MS
}

export default function BrevoCampaignsPage() {
  const { t } = useLanguage()
  const [campaigns, setCampaigns] = useState([])
  const [lists, setLists] = useState([])
  const [templates, setTemplates] = useState([])
  const [segments, setSegments] = useState([])
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)

  // Filters & Pagination state
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  // Modals & Menu states
  const [showModal, setShowModal] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState(null)
  const [viewingCampaign, setViewingCampaign] = useState(null)
  const [schedulingCampaign, setSchedulingCampaign] = useState(null)
  const [activeMenuId, setActiveMenuId] = useState(null)
  const [sendingId, setSendingId] = useState(null)

  const fileInputRefs = useRef({})

  const showToast = (message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), type === "error" ? 6000 : 3000)
  }

  // allSettled: one failing request (e.g. segments) must not empty the page.
  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    const [c, l, tData, segs, preSegs, cfg] = await Promise.allSettled([
      brevoCampaignsApi.list(),
      brevoContactsApi.listLists(),
      brevoTemplatesApi.list(),
      brevoSegmentsApi.list(),
      brevoSegmentsApi.predefined(),
      brevoCampaignsApi.settings(),
    ])
    const value = (r, fallback) => (r.status === "fulfilled" && r.value ? r.value : fallback)
    if (c.status === "fulfilled") setCampaigns(c.value || [])
    if (l.status === "fulfilled") setLists(l.value || [])
    if (tData.status === "fulfilled") setTemplates(tData.value || [])
    if (segs.status === "fulfilled" || preSegs.status === "fulfilled") {
      setSegments([
        ...value(preSegs, []).map(ps => ({ id: ps.key, name: ps.name, is_predefined: true })),
        ...value(segs, []),
      ])
    }
    if (cfg.status === "fulfilled") setSettings(cfg.value)
    const failed = [c, l, tData, segs, preSegs].find(r => r.status === "rejected")
    if (failed && !silent) {
      showToast(failed.reason?.message || "Some campaign data could not be loaded", "error")
    }
    if (!silent) setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Live progress while something is being sent.
  const anySending = campaigns.some(c => c.status === "sending" && !c.is_stuck)
  useEffect(() => {
    if (!anySending) return
    const id = setInterval(() => load({ silent: true }), 5000)
    return () => clearInterval(id)
  }, [anySending, load])

  const runAction = async (fn, successMessage, campaignId) => {
    if (campaignId) setSendingId(campaignId)
    try {
      await fn()
      if (successMessage) showToast(successMessage)
      load({ silent: true })
      return true
    } catch (e) {
      showToast(e.message || "Action failed", "error")
      return false
    } finally {
      if (campaignId) setSendingId(null)
    }
  }

  const sendNow = (c) => {
    if (!window.confirm(t("campaigns.confirm_send_now", "Send \"{name}\" now? It cannot be stopped once it starts.").replace("{name}", c.name))) return
    return runAction(() => brevoCampaignsApi.send(c.id), t("campaigns.sending_started", "Campaign is sending…"), c.id)
  }

  const retry = (c) => {
    if (!window.confirm(t("campaigns.confirm_retry", "Retry \"{name}\"? Contacts who already received it are skipped.").replace("{name}", c.name))) return
    return runAction(() => brevoCampaignsApi.retry(c.id), t("campaigns.retry_started", "Retrying the campaign…"), c.id)
  }

  const attachFiles = async (campaignId, fileList) => {
    if (!fileList || fileList.length === 0) return
    try {
      await brevoCampaignsApi.uploadAttachments(campaignId, Array.from(fileList))
      showToast("Attachments uploaded")
      load({ silent: true })
    } catch (e) {
      showToast(e.message || "Failed to upload attachments", "error")
    }
  }

  // Filtered campaigns calculation
  const filteredCampaigns = campaigns.filter(c => {
    const matchesSearch = searchTerm.trim() === "" ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id.toString().includes(searchTerm)

    const status = (c.status || "").toLowerCase()
    const matchesStatus = statusFilter === "all"
      || (statusFilter === "failed" ? needsRetry(c) : status === statusFilter.toLowerCase())

    return matchesSearch && matchesStatus
  })

  // Pagination calculation
  const totalItems = filteredCampaigns.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const startIndex = (currentPage - 1) * pageSize
  const paginatedCampaigns = filteredCampaigns.slice(startIndex, startIndex + pageSize)

  const dateLabel = (c) => {
    const status = displayStatus(c)
    if (status === "scheduled" || status === "paused") {
      return c.scheduled_at
        ? `${t("campaigns.scheduled_for", "Scheduled for")} ${formatDateTime(c.scheduled_at)}`
        : `${t("campaigns.created_on", "Created")} ${formatDateTime(c.created_at)}`
    }
    if (status === "sending" || status === "stuck") {
      return `${t("campaigns.sending_since", "Sending since")} ${formatDateTime(c.send_started_at || c.created_at)}`
    }
    if (status === "sent" || status === "partial") {
      return `${t("campaigns.sent_on", "Sent on")} ${formatDateTime(c.sent_at || c.last_progress_at || c.created_at)}`
    }
    if (status === "failed") {
      return `${t("campaigns.last_attempt", "Last attempt")} ${formatDateTime(c.last_progress_at || c.created_at)}`
    }
    return `${t("campaigns.created_on", "Created")} ${formatDateTime(c.created_at)}`
  }

  const menuItem = "flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full text-left cursor-pointer"

  return (
    <div className="space-y-5 font-sans text-gray-900 pb-12">
      {/* Top Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{t("nav.campaigns", "Campaigns")}</h1>
          <p className="text-xs text-gray-500 mt-1">
            {t("campaigns.subtitle", "Create and send email campaigns to your lists and segments, and follow their delivery, opens and clicks.")}
          </p>
        </div>
        <button
          onClick={() => { setEditingCampaign(null); setShowModal(true); }}
          className="inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4.5 py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all hover:shadow-md cursor-pointer self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>{t("actions.new_campaign", "New Campaign")}</span>
        </button>
      </div>

      {/* Configuration warnings (server-side facts, never guessed) */}
      {settings && !settings.smtp_configured && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-100 text-red-800 rounded-xl px-4 py-3 text-xs font-medium">
          <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
          <span>{t("campaigns.smtp_missing", "Email sending is not configured on the server (SMTP settings are missing). Campaigns cannot be sent until it is set up.")}</span>
        </div>
      )}
      {settings?.app_url_warning && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-100 text-amber-900 rounded-xl px-4 py-3 text-xs font-medium">
          <AlertTriangle size={16} className="text-amber-500 shrink-0 mt-0.5" />
          <span>{t("campaigns.app_url_warning", "The server's public address (APP_URL) is not set. Images, link tracking and unsubscribe links in emails will not work for recipients.")}</span>
        </div>
      )}

      {/* TOP CONTROL BAR: Search, Filter Status, and Pagination */}
      <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left Side: Search, Status Filter */}
        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          {/* Search Box */}
          <div className="relative flex-1 md:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder={t("campaigns.search_placeholder", "Search for a campaign")}
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors bg-white font-medium"
            />
          </div>

          {/* Status Filter Dropdown */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="px-3.5 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 outline-none focus:border-[#2563EB] bg-white appearance-none cursor-pointer pr-8"
            >
              <option value="all">{t("campaigns.all_statuses", "All statuses")}</option>
              <option value="sent">{t("campaigns.status_sent", "Sent")}</option>
              <option value="failed">{t("campaigns.filter_failed", "Failed / needs retry")}</option>
              <option value="partial">{t("campaigns.status_partial", "Partially sent")}</option>
              <option value="scheduled">{t("campaigns.status_scheduled", "Scheduled")}</option>
              <option value="paused">{t("campaigns.status_paused", "Paused")}</option>
              <option value="draft">{t("campaigns.status_draft", "Draft")}</option>
              <option value="sending">{t("campaigns.status_sending", "Sending")}</option>
              <option value="cancelled">{t("campaigns.status_cancelled", "Cancelled")}</option>
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Right Side: Pagination Controls */}
        <div className="flex items-center gap-3 text-xs font-medium text-gray-500 self-end md:self-auto">
          <span>
            {totalItems === 0 ? "0-0 of 0" : `${startIndex + 1}-${Math.min(startIndex + pageSize, totalItems)} of ${totalItems}`}
          </span>

          <div className="relative">
            <select
              value={currentPage}
              onChange={e => setCurrentPage(Number(e.target.value))}
              className="px-2.5 py-1 border border-gray-200 rounded-lg text-xs font-bold text-gray-800 outline-none bg-white appearance-none cursor-pointer pr-6"
            >
              {Array.from({ length: totalPages }, (_, i) => (
                <option key={i + 1} value={i + 1}>{i + 1}</option>
              ))}
            </select>
            <ChevronDown size={12} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>

          <span>{t("common.of", "of")} {totalPages} {t("common.pages", "pages")}</span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage >= totalPages}
              className="p-1 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* CAMPAIGN CARDS LIST */}
      {loading ? (
        <div className="py-16 text-center text-xs font-semibold text-gray-400 bg-white border border-gray-200/80 rounded-2xl">
          <div className="w-5 h-5 rounded-full border-2 border-[#2563EB] border-t-transparent animate-spin mx-auto mb-2"></div>
          <span>{t("campaigns.loading", "Loading campaigns database...")}</span>
        </div>
      ) : paginatedCampaigns.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200/80 p-12 text-center text-gray-400 shadow-sm max-w-xl mx-auto">
          <Inbox size={36} className="mx-auto text-gray-300 mb-3" />
          <h3 className="font-bold text-gray-900 text-base">{t("campaigns.no_campaigns", "No campaigns found")}</h3>
          <p className="text-xs text-gray-500 mt-1">{t("campaigns.no_campaigns_desc", "Try clearing search filters or click \"New Campaign\" to create one.")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedCampaigns.map(c => {
            const status = displayStatus(c)
            const style = STATUS_STYLES[status] || STATUS_STYLES.draft

            // Real numbers only: "recipients" are the people the email was
            // actually sent to; failures are counted separately.
            const sentCount = c.recipient_count || 0
            const failedCount = c.failed_count || 0
            const total = c.total_recipients
            const openCount = c.open_count || 0
            const clickCount = c.click_count || 0

            const openRate = sentCount > 0 ? ((openCount / sentCount) * 100).toFixed(1) : "0.0"
            const clickRate = sentCount > 0 ? ((clickCount / sentCount) * 100).toFixed(2) : "0.00"

            const isEditable = c.status === "draft" || c.status === "scheduled"
            const canAttach = isEditable || c.status === "paused"
            const canSendNow = ["draft", "scheduled", "paused"].includes(c.status)
            const canSchedule = ["draft", "scheduled", "paused"].includes(c.status)
            const canDelete = !(c.status === "sending" && !c.is_stuck)

            return (
              <div
                key={c.id}
                className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Left Section: Campaign Name, Status Pill, Date, ID */}
                  <div className="flex items-start gap-3 min-w-[280px]">
                    <div className="flex flex-col">
                      <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">{c.name}</h3>

                      <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs text-gray-500">
                        <span className={`inline-flex items-center gap-1 font-bold ${style.text}`}>
                          <span className={`w-2 h-2 rounded-full ${style.dot} ${status === "sending" ? "animate-pulse" : ""}`} />
                          <span>{t("campaigns.status_" + status, STATUS_LABELS[status] || status)}</span>
                        </span>

                        <span>•</span>
                        <span>{dateLabel(c)}</span>
                      </div>

                      <span className="text-[11px] font-semibold text-gray-400 mt-1" title={c.id}>#{shortId(c.id)}</span>
                    </div>
                  </div>

                  {/* Right Section: Metrics Summary Strip */}
                  <div className="flex items-center gap-6 md:gap-8 flex-wrap justify-start md:justify-end text-left border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">

                    {/* Recipients (sent) */}
                    <div className="flex flex-col min-w-[70px]">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.recipients", "Recipients")}</span>
                      <span className="text-sm font-extrabold text-gray-900 mt-0.5">{sentCount.toLocaleString()}</span>
                      <span className="text-[10px] font-bold text-gray-400 mt-0.5">
                        {total != null ? `${t("common.of", "of")} ${total.toLocaleString()}` : "—"}
                      </span>
                    </div>

                    {/* Failed */}
                    <div className="flex flex-col min-w-[60px]">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.failed", "Failed")}</span>
                      <span className={`text-sm font-extrabold mt-0.5 ${failedCount > 0 ? "text-red-600" : "text-gray-900"}`}>{failedCount.toLocaleString()}</span>
                      <span className="text-[10px] font-bold text-gray-400 mt-0.5">&nbsp;</span>
                    </div>

                    {/* Opens */}
                    <div className="flex flex-col min-w-[70px]">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.opens", "Opens")}</span>
                      <span className="text-sm font-extrabold text-gray-900 mt-0.5">{openCount.toLocaleString()}</span>
                      <span className="text-[10px] font-bold text-gray-400 mt-0.5">{openRate}%</span>
                    </div>

                    {/* Clicks */}
                    <div className="flex flex-col min-w-[70px]">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.clicks", "Clicks")}</span>
                      <span className="text-sm font-extrabold text-gray-900 mt-0.5">{clickCount.toLocaleString()}</span>
                      <span className="text-[10px] font-bold text-gray-400 mt-0.5">{clickRate}%</span>
                    </div>

                    {/* Action Icons */}
                    <div className="flex items-center gap-3 ml-2 border-l border-gray-150 pl-4 relative">
                      <input
                        type="file" multiple hidden
                        ref={el => { fileInputRefs.current[c.id] = el }}
                        onChange={e => { attachFiles(c.id, e.target.files); e.target.value = "" }}
                      />

                      {needsRetry(c) && (
                        <button
                          disabled={sendingId === c.id}
                          onClick={() => retry(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer disabled:opacity-50"
                          title={t("campaigns.retry_help", "Re-send to everyone who has not received it yet")}
                        >
                          <RotateCcw size={13} />
                          <span>{t("campaigns.retry", "Retry")}</span>
                        </button>
                      )}

                      {/* Analytics Lightning Button */}
                      <button
                        onClick={() => setViewingCampaign(c)}
                        className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                        title={t("campaigns.view_analytics", "View Campaign Analytics")}
                      >
                        <Zap size={16} />
                      </button>

                      {/* More Options Dropdown */}
                      <div className="relative">
                        <button
                          onClick={() => setActiveMenuId(activeMenuId === c.id ? null : c.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                          title={t("campaigns.more_options", "More Options")}
                        >
                          <MoreVertical size={16} />
                        </button>

                        {activeMenuId === c.id && (
                          <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-xl shadow-xl py-1.5 w-48 z-30 divide-y divide-gray-100 animate-fade-in">
                            <button onClick={() => { setViewingCampaign(c); setActiveMenuId(null); }} className={menuItem}>
                              <Eye size={13} className="text-gray-400" />
                              <span>{t("campaigns.view_details", "View Details")}</span>
                            </button>

                            {isEditable && (
                              <button onClick={() => { setEditingCampaign(c); setShowModal(true); setActiveMenuId(null); }} className={menuItem}>
                                <Edit size={13} className="text-amber-600" />
                                <span>{t("campaigns.edit_settings", "Edit Settings")}</span>
                              </button>
                            )}

                            {canAttach && (
                              <button onClick={() => { fileInputRefs.current[c.id]?.click(); setActiveMenuId(null); }} className={menuItem}>
                                <Paperclip size={13} className="text-blue-600" />
                                <span>{t("campaigns.attach_files", "Attach Files")}</span>
                              </button>
                            )}

                            {canSendNow && (
                              <button
                                disabled={sendingId === c.id}
                                onClick={() => { setActiveMenuId(null); sendNow(c); }}
                                className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-green-700 hover:bg-green-50 w-full text-left cursor-pointer"
                              >
                                <Send size={13} className="text-green-600" />
                                <span>{sendingId === c.id ? t("campaigns.starting", "Starting...") : t("campaigns.send_now", "Send now")}</span>
                              </button>
                            )}

                            {canSchedule && (
                              <button onClick={() => { setSchedulingCampaign(c); setActiveMenuId(null); }} className={menuItem}>
                                <Clock size={13} className="text-amber-600" />
                                <span>{c.status === "scheduled" ? t("campaigns.reschedule", "Change schedule") : t("campaigns.schedule", "Schedule…")}</span>
                              </button>
                            )}

                            {c.status === "scheduled" && (
                              <button
                                onClick={() => { setActiveMenuId(null); runAction(() => brevoCampaignsApi.pause(c.id), t("campaigns.paused_success", "Campaign paused")) }}
                                className={menuItem}
                              >
                                <Pause size={13} className="text-gray-500" />
                                <span>{t("campaigns.pause", "Pause")}</span>
                              </button>
                            )}

                            {(c.status === "scheduled" || c.status === "paused") && (
                              <button
                                onClick={() => {
                                  setActiveMenuId(null)
                                  if (!window.confirm(t("campaigns.confirm_cancel", "Cancel this scheduled campaign? It will not be sent."))) return
                                  runAction(() => brevoCampaignsApi.cancel(c.id), t("campaigns.cancelled_success", "Campaign cancelled"))
                                }}
                                className={menuItem}
                              >
                                <Ban size={13} className="text-gray-500" />
                                <span>{t("campaigns.cancel_schedule", "Cancel sending")}</span>
                              </button>
                            )}

                            {needsRetry(c) && (
                              <button onClick={() => { setActiveMenuId(null); retry(c); }} className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 w-full text-left cursor-pointer">
                                <RotateCcw size={13} />
                                <span>{t("campaigns.retry", "Retry")}</span>
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setActiveMenuId(null)
                                runAction(() => brevoCampaignsApi.duplicate(c.id), t("campaigns.duplicated_success", "Campaign duplicated"))
                              }}
                              className={menuItem}
                            >
                              <Copy size={13} className="text-gray-400" />
                              <span>{t("campaigns.duplicate", "Duplicate")}</span>
                            </button>

                            {canDelete && (
                              <button
                                onClick={async () => {
                                  setActiveMenuId(null)
                                  if (!window.confirm(`Delete campaign "${c.name}"?`)) return
                                  runAction(() => brevoCampaignsApi.remove(c.id), t("campaigns.deleted_success", "Campaign deleted"))
                                }}
                                className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 w-full text-left cursor-pointer"
                              >
                                <Trash2 size={13} />
                                <span>{t("campaigns.delete", "Delete")}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Honest status details */}
                {(c.last_error || c.is_stuck) && (
                  <div className="mt-3 flex items-start gap-2 text-xs bg-red-50 border border-red-100 text-red-800 rounded-xl px-3 py-2">
                    <AlertTriangle size={14} className="text-red-500 shrink-0 mt-0.5" />
                    <span>
                      {c.is_stuck
                        ? t("campaigns.stuck_help", "No progress for more than 15 minutes: the sending process probably stopped. Use Retry; contacts who already received it are skipped.")
                        : c.last_error}
                    </span>
                  </div>
                )}
                {c.status === "sending" && !c.is_stuck && total != null && (
                  <div className="mt-3">
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 transition-all" style={{ width: `${total > 0 ? Math.min(100, Math.round(((sentCount + failedCount) / total) * 100)) : 0}%` }} />
                    </div>
                    <span className="text-[11px] text-gray-500 mt-1 block">
                      {(sentCount + failedCount).toLocaleString()} / {total.toLocaleString()} {t("campaigns.processed", "processed")}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Creation / Edition Modal */}
      {showModal && (
        <CampaignModal
          lists={lists}
          templates={templates}
          segments={segments}
          settings={settings}
          editingCampaign={editingCampaign}
          onClose={() => { setShowModal(false); setEditingCampaign(null); }}
          onCreated={(message) => {
            setShowModal(false);
            setEditingCampaign(null);
            showToast(message || (editingCampaign ? "Campaign updated" : "Campaign created"));
            load({ silent: true });
          }}
          onError={m => { showToast(m, "error"); load({ silent: true }) }}
        />
      )}

      {/* Schedule Modal */}
      {schedulingCampaign && (
        <ScheduleModal
          campaign={schedulingCampaign}
          settings={settings}
          onClose={() => setSchedulingCampaign(null)}
          onConfirm={async (iso) => {
            const ok = await runAction(
              () => brevoCampaignsApi.schedule(schedulingCampaign.id, iso),
              t("campaigns.scheduled_success", "Campaign scheduled"),
            )
            if (ok) setSchedulingCampaign(null)
          }}
        />
      )}

      {/* Campaign Details View Modal */}
      {viewingCampaign && (
        <CampaignViewModal
          campaign={campaigns.find(c => c.id === viewingCampaign.id) || viewingCampaign}
          lists={lists}
          segments={segments}
          settings={settings}
          onChanged={() => load({ silent: true })}
          onError={m => showToast(m, "error")}
          onClose={() => setViewingCampaign(null)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 max-w-md flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold z-50 animate-slide-up ${
          toast.type === "error" ? "bg-red-50 text-red-800 border-red-100" : "bg-green-50 text-green-800 border-green-100"
        }`}>
          {toast.type === "error" ? <XCircle size={18} className="text-red-500 shrink-0" /> : <CheckCircle size={18} className="text-green-500 shrink-0" />}
          {toast.message}
        </div>
      )}

    </div>
  )
}

function ScheduleWarning({ settings }) {
  const { t } = useLanguage()
  if (!schedulerLooksStopped(settings)) return null
  return (
    <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 text-amber-900 rounded-xl px-3 py-2 text-xs">
      <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
      <span>{t("campaigns.scheduler_warning", "Scheduled campaigns are sent by the background scheduler (celery beat), which has not been seen running recently. Scheduled campaigns will not go out until it runs.")}</span>
    </div>
  )
}

function ScheduleModal({ campaign, settings, onClose, onConfirm }) {
  const { t } = useLanguage()
  const [when, setWhen] = useState(toLocalInput(campaign.scheduled_at))
  const [error, setError] = useState("")

  const submit = (e) => {
    e.preventDefault()
    const date = new Date(when)
    if (!when || Number.isNaN(date.getTime())) {
      setError(t("campaigns.schedule_invalid", "Choose a date and time."))
      return
    }
    if (date.getTime() <= Date.now()) {
      setError(t("campaigns.schedule_past", "Choose a time in the future, or use \"Send now\"."))
      return
    }
    onConfirm(date.toISOString())
  }

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">{t("campaigns.schedule_title", "Schedule campaign")}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <p className="text-xs text-gray-500">{campaign.name}</p>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">{t("campaigns.send_at", "Send at (your local time)")}</label>
          <input
            type="datetime-local"
            value={when}
            min={toLocalInput(new Date().toISOString())}
            onChange={e => { setWhen(e.target.value); setError("") }}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#2563EB]"
            required
          />
          {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
        </div>
        <ScheduleWarning settings={settings} />
        <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 text-xs">
            {t("actions.cancel", "Cancel")}
          </button>
          <button type="submit" className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-xl text-xs shadow-md">
            {t("campaigns.schedule_confirm", "Schedule")}
          </button>
        </div>
      </form>
    </div>
  )
}

const BODY_TAGS = [
  { tag: "first_name", label: "First name" },
  { tag: "last_name", label: "Last name" },
  { tag: "email", label: "Email" },
  { tag: "country", label: "Country" },
  { tag: "city", label: "City" },
]

// Plain text typed into the body (no HTML tags) becomes simple paragraphs.
const bodyToHtml = (text) => {
  const value = (text || "").trim()
  if (!value) return ""
  if (/<[a-z][\s\S]*>/i.test(value)) return value
  const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  return value
    .split(/\n{2,}/)
    .map(p => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`)
    .join("\n")
}

function BodyEditor({ value, onChange }) {
  const { t } = useLanguage()
  const ref = useRef(null)
  const [preview, setPreview] = useState(false)

  const wrap = (before, after = "", placeholder = "") => {
    const el = ref.current
    const start = el ? el.selectionStart : value.length
    const end = el ? el.selectionEnd : value.length
    const selected = value.slice(start, end) || placeholder
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      const cursor = start + before.length + selected.length + after.length
      el.setSelectionRange(cursor, cursor)
    })
  }

  const addLink = () => {
    const url = window.prompt(t("campaigns.link_prompt", "Link address (https://…)"), "https://")
    if (!url || url === "https://") return
    wrap(`<a href="${url.replace(/"/g, "&quot;")}">`, "</a>", t("campaigns.link_text", "link text"))
  }

  const toolBtn = "p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 cursor-pointer"

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-[#2563EB]">
      <div className="flex items-center gap-1 flex-wrap px-2 py-1.5 border-b border-gray-100 bg-gray-50/70">
        <button type="button" className={toolBtn} title={t("campaigns.fmt_bold", "Bold")} onClick={() => wrap("<strong>", "</strong>", "text")}><Bold size={14} /></button>
        <button type="button" className={toolBtn} title={t("campaigns.fmt_italic", "Italic")} onClick={() => wrap("<em>", "</em>", "text")}><Italic size={14} /></button>
        <button type="button" className={toolBtn} title={t("campaigns.fmt_heading", "Heading")} onClick={() => wrap("<h2>", "</h2>", "Heading")}><Heading2 size={14} /></button>
        <button type="button" className={toolBtn} title={t("campaigns.fmt_list", "Bulleted list")} onClick={() => wrap("<ul>\n  <li>", "</li>\n</ul>", "item")}><ListIcon size={14} /></button>
        <button type="button" className={toolBtn} title={t("campaigns.fmt_link", "Link")} onClick={addLink}><Link2 size={14} /></button>
        <span className="w-px h-4 bg-gray-200 mx-1" />
        {BODY_TAGS.map(tag => (
          <button
            key={tag.tag}
            type="button"
            onClick={() => wrap(`{{ ${tag.tag} }}`)}
            className="text-[10px] font-semibold bg-white border border-gray-200 hover:bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 cursor-pointer"
            title={`{{ ${tag.tag} }}`}
          >
            +{t(`contactFields.${tag.tag}`, tag.label)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPreview(p => !p)}
          className="ml-auto text-[11px] font-bold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
        >
          {preview ? t("campaigns.edit_body", "Edit") : t("campaigns.preview_body", "Preview")}
        </button>
      </div>
      {preview ? (
        <iframe title="Email body preview" srcDoc={bodyToHtml(value)} className="w-full h-56 border-0 bg-white" />
      ) : (
        <textarea
          ref={ref}
          rows={9}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={t("campaigns.body_placeholder", "Write your email here. Plain text works; use the buttons for bold, links, lists and personal fields like {{ first_name }}.")}
          className="w-full px-3.5 py-2.5 text-xs sm:text-sm outline-none resize-y font-mono text-gray-800"
        />
      )}
    </div>
  )
}

function CampaignModal({ editingCampaign, lists, segments, templates, settings, onClose, onCreated, onError }) {
  const { t } = useLanguage()
  const [name, setName] = useState(editingCampaign?.name || "")
  const [senderName, setSenderName] = useState(editingCampaign?.sender_name || "")
  const [senderEmail, setSenderEmail] = useState(editingCampaign?.sender_email || "")
  const [replyTo, setReplyTo] = useState(editingCampaign?.reply_to_email || "")
  const [subject, setSubject] = useState(editingCampaign?.subject || "")
  const [previewText, setPreviewText] = useState(editingCampaign?.preview_text || "")
  const [targetKey, setTargetKey] = useState(
    editingCampaign?.segment_id
      ? `segment:${editingCampaign.segment_id}`
      : editingCampaign?.list_id
        ? `list:${editingCampaign.list_id}`
        : ""
  )
  const [tplList, setTplList] = useState(templates)
  const [templateId, setTemplateId] = useState(editingCampaign?.template_id || "")
  const [body, setBody] = useState(editingCampaign && !editingCampaign.template_id ? (editingCampaign.content || "") : "")
  const [delivery, setDelivery] = useState(editingCampaign?.status === "scheduled" ? "schedule" : "draft")
  const [scheduleAt, setScheduleAt] = useState(toLocalInput(editingCampaign?.scheduled_at))
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState("")
  const [showBuilder, setShowBuilder] = useState(false)

  // Auto-fill subject if a template is selected
  useEffect(() => {
    if (templateId && !subject) {
      const template = tplList.find(tItem => tItem.id === templateId)
      if (template) {
        setSubject(template.subject || "")
      }
    }
  }, [templateId, tplList, subject])

  const submit = async (e) => {
    e.preventDefault()
    setFormError("")
    if (!name.trim() || !targetKey) return
    if (!templateId && !body.trim()) {
      setFormError(t("campaigns.body_required", "Choose a template or write the email body."))
      return
    }
    let scheduleIso = null
    if (delivery === "schedule") {
      const date = new Date(scheduleAt)
      if (!scheduleAt || Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
        setFormError(t("campaigns.schedule_past", "Choose a time in the future, or use \"Send now\"."))
        return
      }
      scheduleIso = date.toISOString()
    }
    if (delivery === "now" && !window.confirm(t("campaigns.confirm_send_now", "Send \"{name}\" now? It cannot be stopped once it starts.").replace("{name}", name))) {
      return
    }
    setSaving(true)

    let list_id = null
    let segment_id = null

    if (targetKey.startsWith("list:")) {
      list_id = targetKey.split(":", 2)[1]
    } else if (targetKey.startsWith("segment:")) {
      segment_id = targetKey.split(":", 2)[1]
    }

    let saved = null
    try {
      const payload = {
        name: name.trim(),
        list_id: list_id || null,
        segment_id: segment_id || null,
        template_id: templateId || null,
        sender_name: senderName.trim() || null,
        sender_email: senderEmail.trim() || null,
        reply_to_email: replyTo.trim() || null,
        subject: subject.trim() || name.trim(),
        preview_text: previewText.trim() || null,
      }
      // With a template, the server always uses the template's current html.
      if (!templateId) payload.content = bodyToHtml(body)
      saved = editingCampaign
        ? await brevoCampaignsApi.update(editingCampaign.id, payload)
        : await brevoCampaignsApi.create(payload)
    } catch (err) {
      setSaving(false)
      setFormError(err.message)
      return
    }

    try {
      if (delivery === "now") {
        await brevoCampaignsApi.send(saved.id)
        onCreated(t("campaigns.sending_started", "Campaign is sending…"))
      } else if (delivery === "schedule") {
        await brevoCampaignsApi.schedule(saved.id, scheduleIso)
        onCreated(t("campaigns.scheduled_success", "Campaign scheduled"))
      } else {
        onCreated()
      }
    } catch (err) {
      // The campaign itself was saved; only sending/scheduling was refused.
      onError(`${t("campaigns.saved_not_sent", "Campaign saved, but not sent:")} ${err.message}`)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  if (showBuilder) {
    const activeTemplate = tplList.find(tItem => tItem.id === templateId)
    return (
      <div className="fixed inset-0 z-50 bg-white">
        <NewsletterBuilder
          initialHtml={activeTemplate?.content || ""}
          title={`Newsletter Design: ${name || "Campaign"}`}
          subtitle="Design the visual email template for this campaign"
          onBack={() => setShowBuilder(false)}
          onSave={async (compiledHtml) => {
            try {
              let savedTpl
              if (templateId && activeTemplate && !activeTemplate.is_predefined) {
                // The campaign always sends the template's current html, so
                // this edit reaches the campaign without re-saving it.
                savedTpl = await brevoTemplatesApi.update(templateId, {
                  name: activeTemplate.name,
                  description: activeTemplate.description,
                  subject: activeTemplate.subject || subject || name,
                  content: compiledHtml
                })
                setTplList(prev => prev.map(tpl => (tpl.id === savedTpl.id ? savedTpl : tpl)))
              } else {
                savedTpl = await brevoTemplatesApi.create({
                  name: `${name || "Campaign"} Newsletter`,
                  subject: subject || name || "Artchitectours Newsletter",
                  sender_name: senderName.trim() || null,
                  sender_email: senderEmail.trim() || null,
                  reply_to_email: replyTo.trim() || null,
                  preview_text: previewText.trim() || null,
                  content: compiledHtml
                })
                setTplList(prev => [savedTpl, ...prev])
                setTemplateId(savedTpl.id)
              }
              if (!subject && savedTpl?.subject) {
                setSubject(savedTpl.subject)
              }
              setShowBuilder(false)
            } catch (err) {
              onError(err.message || "Failed to save campaign template")
              setShowBuilder(false)
            }
          }}
        />
      </div>
    )
  }

  const inputCls = "w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-[#2563EB] transition-colors"
  const labelCls = "block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5"

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">
            {editingCampaign ? t("actions.edit_campaign", "Edit Campaign") : t("actions.create_campaign", "Create Campaign")}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4 overflow-y-auto flex-1 text-sm">
          <div>
            <label className={labelCls}>Campaign Name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Autumn Tour Newsletter"
              className={`${inputCls} font-semibold text-gray-800`}
              required
            />
          </div>

          <div>
            <label className={labelCls}>Target List or Segment *</label>
            <select
              value={targetKey}
              onChange={e => setTargetKey(e.target.value)}
              className={`${inputCls} bg-white font-medium cursor-pointer`}
              required
            >
              <option value="">Select Target Audience...</option>
              <optgroup label="Audience Lists">
                {lists.map(l => (
                  <option key={`list:${l.id}`} value={`list:${l.id}`}>{l.name}</option>
                ))}
              </optgroup>
              <optgroup label="Predefined & Custom Segments">
                {segments.map(sItem => (
                  <option key={`segment:${sItem.id}`} value={`segment:${sItem.id}`}>⚡ {sItem.name}</option>
                ))}
              </optgroup>
            </select>
            <p className="text-[11px] text-gray-400 mt-1">
              {t("campaigns.consent_note", "Only contacts who are subscribed and agreed to receive marketing emails will receive it.")}
            </p>
          </div>

          <div>
            <label className={labelCls}>Subject Line *</label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="e.g. Discover Japan through its architecture!"
              className={`${inputCls} font-semibold text-gray-800`}
              required
            />
            <p className="text-[11px] text-gray-400 mt-1">{t("campaigns.subject_tags_hint", "You can personalise it, e.g. \"{{ first_name }}, your next trip\".")}</p>
          </div>

          <div>
            <label className={labelCls}>{t("campaigns.preview_text", "Preview Text (Snippet) (optional)")}</label>
            <input
              type="text"
              value={previewText}
              onChange={e => setPreviewText(e.target.value)}
              placeholder={t("campaigns.preview_text_placeholder", "Short summary shown in the inbox next to the subject")}
              className={inputCls}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">{t("campaigns.content_label", "Email content *")}</label>
              <button
                type="button"
                onClick={() => setShowBuilder(true)}
                className="text-xs font-bold text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles size={12} />
                <span>{templateId ? "Customize in Builder" : "Design Newsletter"}</span>
              </button>
            </div>
            <select
              value={templateId}
              onChange={e => { setTemplateId(e.target.value); setFormError("") }}
              className={`${inputCls} bg-white font-medium cursor-pointer`}
            >
              <option value="">{t("campaigns.no_template_option", "No template — write the email below")}</option>
              {tplList.map(tItem => (
                <option key={tItem.id} value={tItem.id}>{tItem.name}</option>
              ))}
            </select>
            {templateId ? (
              <p className="text-[11px] text-gray-400 mt-1">
                {t("campaigns.template_live_note", "The template's latest version is used when the campaign is sent, including later edits.")}
              </p>
            ) : (
              <div className="mt-2">
                <BodyEditor value={body} onChange={v => { setBody(v); setFormError("") }} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{t("campaigns.sender_name", "Sender name")}</label>
              <input
                type="text"
                value={senderName}
                onChange={e => setSenderName(e.target.value)}
                placeholder={settings?.default_sender_name ? `${t("templates.default_prefix", "Default:")} ${settings.default_sender_name}` : "Artchitectours"}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{t("campaigns.sender_email_label", "Sender email")}</label>
              <input
                type="email"
                value={senderEmail}
                onChange={e => setSenderEmail(e.target.value)}
                placeholder={settings?.default_sender_email ? `${t("templates.default_prefix", "Default:")} ${settings.default_sender_email}` : "info@example.com"}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>{t("campaigns.reply_to", "Reply-to email (optional)")}</label>
              <input
                type="email"
                value={replyTo}
                onChange={e => setReplyTo(e.target.value)}
                placeholder={t("templates.reply_to_placeholder", "Replies go to the sender email if empty")}
                className={inputCls}
              />
              <p className="text-[11px] text-gray-400 mt-1">
                {t("campaigns.sender_note", "Empty fields use the template's sender, then the default sender. The sender email must be an address your email account is allowed to send from.")}
              </p>
            </div>
          </div>

          <div>
            <label className={labelCls}>{t("campaigns.delivery", "When to send")}</label>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "draft", label: editingCampaign?.status === "scheduled" ? t("campaigns.keep_schedule_option", "Save (keep current schedule)") : t("campaigns.draft_option", "Save as draft") },
                { key: "now", label: t("campaigns.send_now", "Send now") },
                { key: "schedule", label: t("campaigns.schedule_option", "Schedule") },
              ].map(opt => (
                <label key={opt.key} className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${delivery === opt.key ? "border-[#2563EB] bg-blue-50 text-[#1D4ED8]" : "border-gray-200 text-gray-600"}`}>
                  <input type="radio" name="delivery" value={opt.key} checked={delivery === opt.key} onChange={() => setDelivery(opt.key)} className="cursor-pointer" />
                  {opt.label}
                </label>
              ))}
            </div>
            {delivery === "schedule" && (
              <div className="mt-2 space-y-2">
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  min={toLocalInput(new Date().toISOString())}
                  onChange={e => setScheduleAt(e.target.value)}
                  className={inputCls}
                  required
                />
                <ScheduleWarning settings={settings} />
              </div>
            )}
            {delivery === "now" && settings && !settings.smtp_configured && (
              <p className="text-xs text-red-600 mt-2">{t("campaigns.smtp_missing", "Email sending is not configured on the server (SMTP settings are missing). Campaigns cannot be sent until it is set up.")}</p>
            )}
          </div>

          {formError && (
            <div className="flex items-start gap-2 text-xs bg-red-50 border border-red-100 text-red-800 rounded-xl px-3 py-2">
              <AlertTriangle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-xl text-xs shadow-md disabled:opacity-60">
              {saving
                ? "Saving..."
                : delivery === "now"
                  ? t("campaigns.save_and_send", "Save & send now")
                  : delivery === "schedule"
                    ? t("campaigns.save_and_schedule", "Save & schedule")
                    : "Save Campaign"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CampaignViewModal({ campaign, lists, segments, settings, onChanged, onError, onClose }) {
  const { t } = useLanguage()
  const targetName = campaign.list_id
    ? (lists.find(l => l.id === campaign.list_id)?.name || "Target List")
    : (segments.find(sItem => sItem.id === campaign.segment_id)?.name || "Target Segment")

  // Real numbers only — a campaign with no recipients yet shows 0%, not a
  // fabricated plausible-looking rate.
  const totalSent = campaign.recipient_count || 0
  const failedCount = campaign.failed_count || 0
  const openRate = totalSent > 0 ? (((campaign.open_count || 0) / totalSent) * 100).toFixed(1) : "0.0"
  const clickRate = totalSent > 0 ? (((campaign.click_count || 0) / totalSent) * 100).toFixed(2) : "0.00"
  const status = displayStatus(campaign)
  const style = STATUS_STYLES[status] || STATUS_STYLES.draft
  const canEditAttachments = ["draft", "scheduled", "paused"].includes(campaign.status)

  // Recipient queue/progress (plan Step 16) — real per-recipient send state,
  // not just the campaign-level rollup counts above.
  const [recipients, setRecipients] = useState(null)
  useEffect(() => {
    let cancelled = false
    brevoCampaignsApi.recipients(campaign.id, { limit: 500 })
      .then(rows => { if (!cancelled) setRecipients(rows) })
      .catch(() => { if (!cancelled) setRecipients([]) })
    return () => { cancelled = true }
  }, [campaign.id, campaign.recipient_count, campaign.failed_count])

  const stateCounts = (recipients || []).reduce((acc, r) => {
    acc[r.state] = (acc[r.state] || 0) + 1
    return acc
  }, {})
  const errorCounts = (recipients || []).reduce((acc, r) => {
    if (r.state === "failed" && r.error_message) acc[r.error_message] = (acc[r.error_message] || 0) + 1
    return acc
  }, {})

  const senderText = campaign.sender_email || campaign.sender_name
    ? `${campaign.sender_name || ""} ${campaign.sender_email ? `<${campaign.sender_email}>` : ""}`.trim()
    : `${t("campaigns.default_sender", "Default sender")}${settings?.default_sender_email ? ` (${settings.default_sender_email})` : ""}`

  const removeAttachment = async (att) => {
    if (!window.confirm(`Remove "${att.filename}"?`)) return
    try {
      await brevoCampaignsApi.removeAttachment(campaign.id, att.id)
      onChanged()
    } catch (e) {
      onError(e.message)
    }
  }

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <h3 className="text-base font-bold text-gray-900">Campaign Analytics & Details</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs sm:text-sm text-gray-800 overflow-y-auto flex-1">
          <div>
            <h4 className="font-extrabold text-base text-gray-900">{campaign.name}</h4>
            <p className="text-xs text-gray-500 mt-0.5">Target: <strong className="text-purple-700">{targetName}</strong></p>
            <p className={`text-xs font-bold mt-1 inline-flex items-center gap-1 ${style.text}`}>
              <span className={`w-2 h-2 rounded-full ${style.dot}`} />
              {t("campaigns.status_" + status, STATUS_LABELS[status] || status)}
              {campaign.scheduled_at && (campaign.status === "scheduled" || campaign.status === "paused") && (
                <span className="font-medium text-gray-500">· {t("campaigns.scheduled_for", "Scheduled for")} {formatDateTime(campaign.scheduled_at)}</span>
              )}
            </p>
          </div>

          {(campaign.last_error || campaign.is_stuck) && (
            <div className="flex items-start gap-2 text-xs bg-red-50 border border-red-100 text-red-800 rounded-xl px-3 py-2">
              <AlertTriangle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <span>{campaign.is_stuck ? t("campaigns.stuck_help", "No progress for more than 15 minutes: the sending process probably stopped. Use Retry; contacts who already received it are skipped.") : campaign.last_error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-purple-700">Total Sent</span>
              <div className="text-lg font-extrabold text-purple-950 mt-0.5">{totalSent.toLocaleString()}</div>
              {campaign.total_recipients != null && (
                <div className="text-[10px] text-purple-700/80">{t("common.of", "of")} {campaign.total_recipients.toLocaleString()}</div>
              )}
            </div>
            <div className="p-3 bg-red-50/60 border border-red-100 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-red-700">{t("campaigns.failed", "Failed")}</span>
              <div className="text-lg font-extrabold text-red-950 mt-0.5">{failedCount.toLocaleString()}</div>
            </div>
            <div className="p-3 bg-green-50/60 border border-green-100 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-green-700">Open Rate</span>
              <div className="text-lg font-extrabold text-green-950 mt-0.5">{openRate}%</div>
            </div>
            <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-blue-700">Click Rate</span>
              <div className="text-lg font-extrabold text-blue-950 mt-0.5">{clickRate}%</div>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100">
            <span className="text-[10px] font-bold uppercase text-gray-400 block mb-2">Recipient Queue</span>
            {recipients === null ? (
              <p className="text-xs text-gray-400">Loading…</p>
            ) : recipients.length === 0 ? (
              <p className="text-xs text-gray-400">No recipients yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {["queued", "sending", "sent", "opened", "clicked", "bounced", "unsubscribed", "failed"].map(state => (
                  stateCounts[state] ? (
                    <span
                      key={state}
                      className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${
                        state === "failed" || state === "bounced" ? "bg-red-50 border-red-100 text-red-700"
                        : state === "clicked" || state === "opened" ? "bg-green-50 border-green-100 text-green-700"
                        : state === "unsubscribed" ? "bg-gray-100 border-gray-200 text-gray-600"
                        : "bg-purple-50 border-purple-100 text-purple-700"
                      }`}
                    >
                      {state}: {stateCounts[state]}
                    </span>
                  ) : null
                ))}
              </div>
            )}
            {Object.keys(errorCounts).length > 0 && (
              <div className="mt-3 space-y-1">
                <span className="text-[10px] font-bold uppercase text-gray-400 block">{t("campaigns.failure_reasons", "Why emails failed")}</span>
                {Object.entries(errorCounts).map(([msg, n]) => (
                  <p key={msg} className="text-xs text-red-700">{n} × {msg}</p>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block">Subject Line</span>
              <div className="p-2.5 bg-gray-50 border border-gray-150 rounded-xl font-semibold text-xs mt-1">
                {campaign.subject || "No subject specified"}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block">{t("campaigns.sender", "Sender")}</span>
              <div className="text-xs mt-1">{senderText}</div>
              {campaign.reply_to_email && (
                <div className="text-xs text-gray-500 mt-0.5">{t("campaigns.reply_to_short", "Reply-to")}: {campaign.reply_to_email}</div>
              )}
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block">{t("campaigns.attachments", "Attachments")}</span>
              {(campaign.attachments || []).length === 0 ? (
                <div className="text-xs text-gray-400 mt-1">—</div>
              ) : (
                <ul className="mt-1 space-y-1">
                  {campaign.attachments.map(att => (
                    <li key={att.id} className="flex items-center justify-between gap-2 text-xs">
                      <a href={att.url} target="_blank" rel="noreferrer" className="text-[#2563EB] hover:underline truncate inline-flex items-center gap-1">
                        <Paperclip size={12} /> {att.filename}
                      </a>
                      {canEditAttachments && (
                        <button onClick={() => removeAttachment(att)} className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer" title="Remove">
                          <Trash2 size={12} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {settings?.attachments_max_mb && (
                <p className="text-[11px] text-gray-400 mt-1">
                  {t("campaigns.attachments_limit", "Attachments are sent to every recipient; {mb} MB maximum in total.").replace("{mb}", settings.attachments_max_mb)}
                </p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 flex justify-end">
            <button onClick={onClose} className="px-5 py-2 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl text-xs">
              Close Report
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
