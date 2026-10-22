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
  Layout
} from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoCampaignsApi, brevoContactsApi, brevoTemplatesApi, brevoSegmentsApi } from "../../lib/brevoApi"
import NewsletterBuilder from "./newsletter/NewsletterBuilder"

const getShortNumericId = (id) => {
  if (!id) return "368"
  let hash = 0
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs((hash % 900) + 100).toString()
}

export default function BrevoCampaignsPage() {
  const { t } = useLanguage()
  const [campaigns, setCampaigns] = useState([])
  const [lists, setLists] = useState([])
  const [templates, setTemplates] = useState([])
  const [segments, setSegments] = useState([])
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
  const [activeMenuId, setActiveMenuId] = useState(null)
  const [sendingId, setSendingId] = useState(null)

  const fileInputRefs = useRef({})

  const showToast = (message, type = "success") => { 
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000) 
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, l, tData, segs, preSegs] = await Promise.all([
        brevoCampaignsApi.list(),
        brevoContactsApi.listLists(),
        brevoTemplatesApi.list(),
        brevoSegmentsApi.list(),
        brevoSegmentsApi.predefined()
      ])
      const allSegments = [
        ...preSegs.map(ps => ({ id: ps.key, name: ps.name, is_predefined: true })),
        ...segs
      ]
      setCampaigns(c)
      setLists(l)
      setTemplates(tData)
      setSegments(allSegments)
    } catch (e) {
      showToast(e.message || "Failed to load campaigns", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const startCampaign = async (id) => {
    setSendingId(id)
    try {
      await brevoCampaignsApi.send(id)
      showToast("Campaign is sending…")
      load()
    } catch (e) {
      showToast(e.message || "Failed to send campaign", "error")
    } finally {
      setSendingId(null)
    }
  }

  const attachFiles = async (campaignId, fileList) => {
    if (!fileList || fileList.length === 0) return
    try {
      await brevoCampaignsApi.uploadAttachments(campaignId, Array.from(fileList))
      showToast("Attachments uploaded")
      load()
    } catch (e) {
      showToast(e.message || "Failed to upload attachments", "error")
    }
  }

  // Filtered campaigns calculation
  const filteredCampaigns = campaigns.filter(c => {
    const matchesSearch = searchTerm.trim() === "" || 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.id.toString().includes(searchTerm)
    
    const matchesStatus = statusFilter === "all" || c.status?.toLowerCase() === statusFilter.toLowerCase()
    
    return matchesSearch && matchesStatus
  })

  // Pagination calculation
  const totalItems = filteredCampaigns.length
  const totalPages = Math.ceil(totalItems / pageSize) || 1
  const startIndex = (currentPage - 1) * pageSize
  const paginatedCampaigns = filteredCampaigns.slice(startIndex, startIndex + pageSize)

  return (
    <div className="space-y-5 font-sans text-gray-900 pb-12">
      {/* Top Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{t("nav.campaigns", "Campaigns")}</h1>
          <p className="text-xs text-gray-500 mt-1">
            {t("campaigns.subtitle", "Manage email & WhatsApp marketing campaigns, track live metrics, and view open rates.")}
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

      {/* TOP CONTROL BAR: Search, Filter Status, and Pagination */}
      <div className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left Side: Checkbox, Search, Status Filter */}
        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          <input 
            type="checkbox" 
            className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer w-4 h-4 ml-1"
          />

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
              <option value="scheduled">{t("campaigns.status_scheduled", "Scheduled")}</option>
              <option value="draft">{t("campaigns.status_draft", "Draft")}</option>
              <option value="sending">{t("campaigns.status_sending", "Sending")}</option>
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
            const shortNumId = getShortNumericId(c.id)
            const isSent = c.status === "sent"
            const isScheduled = c.status === "scheduled" || c.status === "sending"
            
            // Format sent date
            const sentDateStr = c.sent_at || c.scheduled_at || c.created_at
            const formattedDate = sentDateStr
              ? new Date(sentDateStr).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })
              : "Not sent yet"

            // Real numbers only — no fabricated fallbacks. A campaign that
            // hasn't sent (or hasn't been opened/clicked) yet genuinely shows
            // 0, not a made-up plausible-looking figure.
            const recipientsCount = c.recipient_count || c.sent_count || 0
            const openCount = c.open_count || 0
            const clickCount = c.click_count || 0
            const unsubscribeCount = c.unsubscribe_count || 0
            const conversionCount = c.conversion_count || 0 // not tracked yet — genuinely 0, never fabricated

            const openRate = recipientsCount > 0 ? ((openCount / recipientsCount) * 100).toFixed(1) : "0.0"
            const clickRate = recipientsCount > 0 ? ((clickCount / recipientsCount) * 100).toFixed(2) : "0.00"
            const unsubscribeRate = recipientsCount > 0 ? ((unsubscribeCount / recipientsCount) * 100).toFixed(2) : "0.00"

            return (
              <div 
                key={c.id} 
                className="bg-white border border-gray-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Left Section: Checkbox, Campaign Name, Status Pill, Sent Date, ID */}
                <div className="flex items-start gap-3 min-w-[280px]">
                  <input 
                    type="checkbox" 
                    className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer w-4 h-4 mt-1 shrink-0"
                  />

                  <div className="flex flex-col">
                    <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">{c.name}</h3>
                    
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs text-gray-500">
                      <span className={`inline-flex items-center gap-1 font-bold ${
                        isSent ? "text-green-700" : isScheduled ? "text-amber-700" : "text-gray-600"
                      }`}>
                        <span className={`w-2 h-2 rounded-full ${
                          isSent ? "bg-green-500" : isScheduled ? "bg-amber-500" : "bg-gray-400"
                        }`} />
                        <span className="capitalize">{t("campaigns.status_" + (c.status || "sent").toLowerCase(), c.status || "Sent")}</span>
                      </span>

                      <span>•</span>
                      <span>{t("campaigns.sent_on", "Sent on")} {formattedDate}</span>
                    </div>

                    <span className="text-[11px] font-semibold text-gray-400 mt-1">#{shortNumId}</span>
                  </div>
                </div>

                {/* Right Section: Metrics Summary Strip */}
                <div className="flex items-center gap-6 md:gap-8 flex-wrap justify-start md:justify-end text-left border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">
                  
                  {/* Recipients */}
                  <div className="flex flex-col min-w-[70px]">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.recipients", "Recipients")}</span>
                    <span className="text-sm font-extrabold text-gray-900 mt-0.5">{recipientsCount.toLocaleString()}</span>
                    <span className="text-[10px] font-bold text-gray-400 mt-0.5">100%</span>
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

                  {/* Unsubscribed */}
                  <div className="flex flex-col min-w-[75px]">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.unsubscribed", "Unsubscribed")}</span>
                    <span className="text-sm font-extrabold text-gray-900 mt-0.5">{unsubscribeCount}</span>
                    <span className="text-[10px] font-bold text-gray-400 mt-0.5">{unsubscribeRate}%</span>
                  </div>

                  {/* Conversions */}
                  <div className="flex flex-col min-w-[70px]">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t("campaigns.conversions", "Conversions")}</span>
                    <span className="text-sm font-extrabold text-gray-900 mt-0.5">{conversionCount > 0 ? conversionCount : "-"}</span>
                    <span className="text-[10px] font-bold text-gray-400 mt-0.5">0%</span>
                  </div>

                  {/* Action Icons */}
                  <div className="flex items-center gap-3 ml-2 border-l border-gray-150 pl-4 relative">
                    <input
                      type="file" multiple hidden
                      ref={el => { fileInputRefs.current[c.id] = el }}
                      onChange={e => attachFiles(c.id, e.target.files)}
                    />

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
                        <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-xl shadow-xl py-1.5 w-44 z-30 divide-y divide-gray-100 animate-fade-in">
                          <button
                            onClick={() => { setViewingCampaign(c); setActiveMenuId(null); }}
                            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full text-left cursor-pointer"
                          >
                            <Eye size={13} className="text-gray-400" />
                            <span>{t("campaigns.view_details", "View Details")}</span>
                          </button>
                          
                          <button
                            onClick={async () => {
                              setActiveMenuId(null)
                              try {
                                await brevoCampaignsApi.duplicate(c.id)
                                showToast(t("campaigns.duplicated_success", "Campaign duplicated"))
                                load()
                              } catch (e) {
                                showToast(e.message, "error")
                              }
                            }}
                            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full text-left cursor-pointer"
                          >
                            <Copy size={13} className="text-gray-400" />
                            <span>{t("campaigns.duplicate", "Duplicate")}</span>
                          </button>

                          {c.status === "draft" && (
                            <>
                              <button
                                onClick={() => { setEditingCampaign(c); setShowModal(true); setActiveMenuId(null); }}
                                className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full text-left cursor-pointer"
                              >
                                <Edit size={13} className="text-amber-600" />
                                <span>{t("campaigns.edit_settings", "Edit Settings")}</span>
                              </button>
                              <button
                                onClick={() => { fileInputRefs.current[c.id]?.click(); setActiveMenuId(null); }}
                                className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full text-left cursor-pointer"
                              >
                                <Paperclip size={13} className="text-blue-600" />
                                <span>{t("campaigns.attach_files", "Attach Files")}</span>
                              </button>
                              <button
                                disabled={sendingId === c.id}
                                onClick={() => { startCampaign(c.id); setActiveMenuId(null); }}
                                className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-green-700 hover:bg-green-50 w-full text-left cursor-pointer"
                              >
                                <Send size={13} className="text-green-600" />
                                <span>{sendingId === c.id ? t("campaigns.starting", "Starting...") : t("campaigns.start_campaign", "Start Campaign")}</span>
                              </button>
                            </>
                          )}

                          <button
                            onClick={async () => {
                              setActiveMenuId(null)
                              if (!window.confirm(`Delete campaign "${c.name}"?`)) return
                              try {
                                await brevoCampaignsApi.remove(c.id)
                                showToast(t("campaigns.deleted_success", "Campaign deleted"))
                                load()
                              } catch (e) {
                                showToast(e.message, "error")
                              }
                            }}
                            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 w-full text-left cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>{t("campaigns.delete", "Delete")}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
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
          editingCampaign={editingCampaign}
          onClose={() => { setShowModal(false); setEditingCampaign(null); }}
          onCreated={() => { 
            setShowModal(false); 
            setEditingCampaign(null); 
            showToast(editingCampaign ? "Campaign updated" : "Campaign created"); 
            load(); 
          }}
          onError={m => showToast(m, "error")}
        />
      )}

      {/* Campaign Details View Modal */}
      {viewingCampaign && (
        <CampaignViewModal
          campaign={viewingCampaign} 
          lists={lists} 
          segments={segments}
          onClose={() => setViewingCampaign(null)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold z-50 animate-slide-up ${
          toast.type === "error" ? "bg-red-50 text-red-800 border-red-100" : "bg-green-50 text-green-800 border-green-100"
        }`}>
          {toast.type === "error" ? <XCircle size={18} className="text-red-500" /> : <CheckCircle size={18} className="text-green-500" />}
          {toast.message}
        </div>
      )}

    </div>
  )
}

function CampaignModal({ editingCampaign, lists, segments, templates, onClose, onCreated, onError }) {
  const { t } = useLanguage()
  const [name, setName] = useState(editingCampaign?.name || "")
  const [sender, setSender] = useState(editingCampaign?.sender || "")
  const [subject, setSubject] = useState(editingCampaign?.subject || "")
  const [previewText, setPreviewText] = useState(editingCampaign?.preview_text || "")
  const [targetKey, setTargetKey] = useState(
    editingCampaign?.segment_id 
      ? `segment:${editingCampaign.segment_id}` 
      : editingCampaign?.list_id 
        ? `list:${editingCampaign.list_id}` 
        : ""
  )
  const [templateId, setTemplateId] = useState(editingCampaign?.template_id || "")
  const [saving, setSaving] = useState(false)
  const [showBuilder, setShowBuilder] = useState(false)

  // Auto-fill subject if a template is selected
  useEffect(() => {
    if (templateId && !subject) {
      const template = templates.find(tItem => tItem.id === templateId)
      if (template) {
        setSubject(template.subject || "")
      }
    }
  }, [templateId, templates, subject])

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !targetKey) return
    setSaving(true)
    
    let list_id = null
    let segment_id = null
    
    if (targetKey.startsWith("list:")) {
      list_id = targetKey.split(":", 2)[1]
    } else if (targetKey.startsWith("segment:")) {
      segment_id = targetKey.split(":", 2)[1]
    }

    try {
      const payload = {
        name,
        list_id: list_id || null,
        segment_id: segment_id || null,
        template_id: templateId || null,
        sender: sender.trim() || null,
        subject: subject.trim() || name,
        preview_text: previewText.trim() || null,
      }
      if (editingCampaign) {
        await brevoCampaignsApi.update(editingCampaign.id, payload)
      } else {
        await brevoCampaignsApi.create(payload)
      }
      onCreated()
    } catch (err) {
      onError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (showBuilder) {
    const activeTemplate = templates.find(tItem => tItem.id === templateId)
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
                savedTpl = await brevoTemplatesApi.update(templateId, {
                  name: activeTemplate.name,
                  subject: subject || activeTemplate.subject || name,
                  sender_name: "Artchitectours",
                  sender_email: sender || "info@artchitectours.com",
                  content: compiledHtml
                })
              } else {
                savedTpl = await brevoTemplatesApi.create({
                  name: `${name || "Campaign"} Newsletter`,
                  subject: subject || name || "Artchitectours Newsletter",
                  sender_name: "Artchitectours",
                  sender_email: sender || "info@artchitectours.com",
                  content: compiledHtml
                })
                setTemplateId(savedTpl.id)
                templates.push(savedTpl)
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

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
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
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Campaign Name *</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              placeholder="e.g. Autumn Tour Newsletter" 
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors font-semibold text-gray-800"
              required 
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Target List or Segment *</label>
            <select 
              value={targetKey} 
              onChange={e => setTargetKey(e.target.value)} 
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-[#2563EB] bg-white font-medium cursor-pointer"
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
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">Template Layout</label>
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
              onChange={e => setTemplateId(e.target.value)} 
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-[#2563EB] bg-white font-medium cursor-pointer"
            >
              <option value="">(None - Plain Message)</option>
              {templates.map(tItem => (
                <option key={tItem.id} value={tItem.id}>{tItem.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Sender Email / Name</label>
            <input 
              type="text" 
              value={sender} 
              onChange={e => setSender(e.target.value)} 
              placeholder="e.g. info@news.artchitectours.com" 
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-[#2563EB] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Subject Line *</label>
            <input 
              type="text" 
              value={subject} 
              onChange={e => setSubject(e.target.value)} 
              placeholder="e.g. Discover Japan through its architecture!" 
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm outline-none focus:border-[#2563EB] transition-colors font-semibold text-gray-800"
              required 
            />
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-gray-100">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 text-xs">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-xl text-xs shadow-md">
              {saving ? "Saving..." : "Save Campaign"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CampaignViewModal({ campaign, lists, segments, onClose }) {
  const { t } = useLanguage()
  const targetName = campaign.list_id
    ? (lists.find(l => l.id === campaign.list_id)?.name || "Target List")
    : (segments.find(sItem => sItem.id === campaign.segment_id)?.name || "Target Segment")

  // Real numbers only — a campaign with no recipients yet shows 0%, not a
  // fabricated plausible-looking rate.
  const totalSent = campaign.recipient_count || campaign.sent_count || 0
  const openRate = totalSent > 0 ? (((campaign.open_count || 0) / totalSent) * 100).toFixed(1) : "0.0"
  const clickRate = totalSent > 0 ? (((campaign.click_count || 0) / totalSent) * 100).toFixed(2) : "0.00"

  // Recipient queue/progress (plan Step 16) — real per-recipient send state,
  // not just the campaign-level rollup counts above.
  const [recipients, setRecipients] = useState(null)
  useEffect(() => {
    let cancelled = false
    brevoCampaignsApi.recipients(campaign.id, { limit: 500 })
      .then(rows => { if (!cancelled) setRecipients(rows) })
      .catch(() => { if (!cancelled) setRecipients([]) })
    return () => { cancelled = true }
  }, [campaign.id])

  const stateCounts = (recipients || []).reduce((acc, r) => {
    acc[r.state] = (acc[r.state] || 0) + 1
    return acc
  }, {})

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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-purple-50/60 border border-purple-100 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-purple-700">Total Sent</span>
              <div className="text-lg font-extrabold text-purple-950 mt-0.5">{totalSent.toLocaleString()}</div>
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
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <div>
              <span className="text-[10px] font-bold uppercase text-gray-400 block">Subject Line</span>
              <div className="p-2.5 bg-gray-50 border border-gray-150 rounded-xl font-semibold text-xs mt-1">
                {campaign.subject || "No subject specified"}
              </div>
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
