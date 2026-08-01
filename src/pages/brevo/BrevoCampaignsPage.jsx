import { useEffect, useState, useCallback, useRef } from "react"
import { Plus, Send, Paperclip, X, Eye, Copy, Edit, Trash2 } from "lucide-react"
import { useLanguage } from "../../i18n"
import { brevoCampaignsApi, brevoContactsApi, brevoTemplatesApi, brevoSegmentsApi } from "../../lib/brevoApi"

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  btnSend: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#DCFCE7", color: "#166534", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 460, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

const STATUS_COLORS = {
  draft: ["#F3F4F6", "#4B5563"],
  sending: ["#FEF9C3", "#78350F"],
  sent: ["#DCFCE7", "#166534"],
  failed: ["#FEE2E2", "#991B1B"],
}

function Badge({ status }) {
  const [bg, col] = STATUS_COLORS[status] || STATUS_COLORS.draft
  return <span style={{ background: bg, color: col, padding: "2px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize" }}>{status}</span>
}

function Modal({ title, onClose, children }) {
  return (
    <div style={s.modalOverlay} onClick={onClose}>
      <div style={s.modalCard} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? "#FEE2E2" : "#DCFCE7", color: toast.type === "error" ? "#991B1B" : "#166534", padding: "10px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, zIndex: 200 }}>
      {toast.message}
    </div>
  )
}

export default function BrevoCampaignsPage() {
  const { t } = useLanguage()
  const [campaigns, setCampaigns] = useState([])
  const [lists, setLists] = useState([])
  const [templates, setTemplates] = useState([])
  const [segments, setSegments] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState(null)
  const [viewingCampaign, setViewingCampaign] = useState(null)
  const [sendingId, setSendingId] = useState(null)
  const fileInputRefs = useRef({})

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, l, t, segs, preSegs] = await Promise.all([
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
      setCampaigns(c); setLists(l); setTemplates(t); setSegments(allSegments)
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

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>{t("nav.campaigns", "Campaigns")}</h1>
        <button style={s.btn} onClick={() => setShowModal(true)}><Plus size={14} /> {t("actions.new_campaign", "New Campaign")}</button>
      </div>

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={s.th}>{t("form.name", "Name")}</th>
              <th style={s.th}>{t("nav.lists", "List")}</th>
              <th style={s.th}>{t("form.status", "Status")}</th>
              <th style={s.th}>{t("campaigns.sent", "Sent")}</th>
              <th style={s.th}>{t("campaigns.attachments", "Attachments")}</th>
              <th style={s.th}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={6}>{t("actions.loading", "Loading…")}</td></tr>
            ) : campaigns.length === 0 ? (
              <tr><td style={s.td} colSpan={6}>{t("campaigns.no_campaigns", "No campaigns yet.")}</td></tr>
            ) : campaigns.map(c => (
              <tr key={c.id}>
                <td style={s.td}>{c.name}</td>
                <td style={s.td}>
                  {c.list_id ? (
                    lists.find(l => l.id === c.list_id)?.name || "—"
                  ) : (
                    <span style={{ color: "#0EA5B7", fontWeight: 500 }}>
                      ⚡ {t("nav.segments", "Segment")}: {segments.find(sOption => sOption.id === c.segment_id)?.name || "—"}
                    </span>
                  )}
                </td>
                <td style={s.td}><Badge status={c.status} /></td>
                <td style={s.td}>{c.sent_count}</td>
                <td style={s.td}>{c.attachments?.length || 0}</td>
                <td style={s.td}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <input
                      type="file" multiple hidden
                      ref={el => { fileInputRefs.current[c.id] = el }}
                      onChange={e => attachFiles(c.id, e.target.files)}
                    />
                    
                    <button title="View Details" onClick={() => setViewingCampaign(c)} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Eye size={14} /></button>
                    <button title="Duplicate Campaign" onClick={async () => { try { await brevoCampaignsApi.duplicate(c.id); showToast("Campaign duplicated"); load() } catch(e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Copy size={14} /></button>
                    
                    {c.status === "draft" && (
                      <>
                        <button title="Edit Settings" onClick={() => { setEditingCampaign(c); setShowModal(true) }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Edit size={14} /></button>
                        <button title="Attach files" style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }} onClick={() => fileInputRefs.current[c.id]?.click()}><Paperclip size={14} /></button>
                        <button style={s.btnSend} disabled={sendingId === c.id} onClick={() => startCampaign(c.id)}>
                          <Send size={13} /> {sendingId === c.id ? t("actions.starting", "Starting…") : t("actions.start", "Start")}
                        </button>
                      </>
                    )}
                    
                    <button title="Delete Campaign" onClick={async () => { try { await brevoCampaignsApi.remove(c.id); showToast("Campaign deleted"); load() } catch (e) { showToast(e.message, "error") } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <CampaignModal
          lists={lists} templates={templates} segments={segments}
          editingCampaign={editingCampaign}
          onClose={() => { setShowModal(false); setEditingCampaign(null) }}
          onCreated={() => { setShowModal(false); setEditingCampaign(null); showToast(editingCampaign ? "Campaign updated" : "Campaign created"); load() }}
          onError={m => showToast(m, "error")}
        />
      )}
      {viewingCampaign && (
        <CampaignViewModal
          campaign={viewingCampaign} lists={lists} segments={segments}
          onClose={() => setViewingCampaign(null)}
        />
      )}
      <Toast toast={toast} />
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

  // Auto-fill subject if a template is selected and subject is empty
  useEffect(() => {
    if (templateId && !subject) {
      const template = templates.find(t => t.id === templateId)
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
        template_id: templateId || undefined,
        subject: subject.trim() || name,
        content: editingCampaign?.content || "<p></p>",
        sender: sender.trim() || undefined,
        preview_text: previewText.trim() || undefined
      }
      if (editingCampaign) {
        await brevoCampaignsApi.update(editingCampaign.id, payload)
      } else {
        await brevoCampaignsApi.create(payload)
      }
      onCreated()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title={editingCampaign ? t("campaigns.edit_settings", "Edit Campaign Settings") : t("actions.new_campaign", "New Campaign")} onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>{t("campaigns.name_label", "Campaign name *")}</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. October Travel Announcement" autoFocus required />

        <label style={{ ...s.label, marginTop: 12 }}>{t("campaigns.sender_email", "Sender Email *")}</label>
        <input style={s.input} type="email" value={sender} onChange={e => setSender(e.target.value)} placeholder="e.g. info@artchitectours.com" required />

        <label style={{ ...s.label, marginTop: 12 }}>{t("campaigns.email_subject", "Email Subject *")}</label>
        <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject line visible in client's inbox" required />

        <label style={{ ...s.label, marginTop: 12 }}>{t("campaigns.preview_text", "Preview Text (Snippet) (optional)")}</label>
        <input style={s.input} value={previewText} onChange={e => setPreviewText(e.target.value)} placeholder="Short email content snippet visible in inbox preview" />

        <label style={{ ...s.label, marginTop: 12 }}>{t("campaigns.target_audience", "Target Audience * (List or Segment)")}</label>
        <select style={s.input} value={targetKey} onChange={e => setTargetKey(e.target.value)} required>
          <option value="">{t("campaigns.select_audience", "Select a list or segment…")}</option>
          <optgroup label={t("campaigns.mailing_lists", "Mailing Lists")}>
            {lists.map(l => (
              <option key={`list:${l.id}`} value={`list:${l.id}`}>
                {l.name} ({l.contact_count} contacts)
              </option>
            ))}
          </optgroup>
          <optgroup label={t("nav.segments", "Segments")}>
            {segments.map(seg => (
              <option key={`segment:${seg.id}`} value={`segment:${seg.id}`}>
                ⚡ {seg.name}
              </option>
            ))}
          </optgroup>
        </select>

        <label style={{ ...s.label, marginTop: 12 }}>{t("campaigns.template_optional", "Template (optional)")}</label>
        <select style={s.input} value={templateId} onChange={e => setTemplateId(e.target.value)} disabled={!!editingCampaign}>
          <option value="">{t("campaigns.blank_campaign", "Blank campaign")}</option>
          {templates.map(tOption => <option key={tOption.id} value={tOption.id}>{tOption.name}</option>)}
        </select>

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>
          {saving ? t("actions.saving", "Saving…") : (editingCampaign ? t("actions.save_changes", "Save Changes") : t("actions.create_campaign", "Create Campaign"))}
        </button>
      </form>
    </Modal>
  )
}

function CampaignViewModal({ campaign, lists, segments, onClose }) {
  const { t } = useLanguage()
  const targetLabel = campaign.list_id 
    ? (lists.find(l => l.id === campaign.list_id)?.name || "—")
    : `⚡ ${t("nav.segments", "Segment")}: ${segments.find(sOption => sOption.id === campaign.segment_id)?.name || "—"}`

  return (
    <div style={{ ...s.modalOverlay, zIndex: 110 }} onClick={onClose}>
      <div style={{ ...s.modalCard, width: 750, maxWidth: "95vw" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <h3 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 600, margin: 0 }}>{campaign.name}</h3>
            <span style={{ fontSize: "0.78rem", color: "#6B7280" }}>{t("campaigns.target_audience", "Target Audience:")} <strong>{targetLabel}</strong></span>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("form.status", "Status")}:</span>
              <div style={{ marginTop: 4 }}><Badge status={campaign.status} /></div>
            </div>
            <div>
              <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("campaigns.emails_sent", "Emails Sent:")}</span>
              <div style={{ fontSize: "0.88rem", fontWeight: 600, marginTop: 4 }}>{campaign.sent_count} {t("campaigns.recipient_count", "recipient(s)")}</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("campaigns.sender_email", "Sender Email:")}</span>
              <div style={{ fontSize: "0.88rem", padding: "6px 10px", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, marginTop: 4 }}>
                {campaign.sender || "—"}
              </div>
            </div>
            <div>
              <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("campaigns.subject_line", "Subject Line:")}</span>
              <div style={{ fontSize: "0.88rem", padding: "6px 10px", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, marginTop: 4 }}>
                {campaign.subject || "—"}
              </div>
            </div>
          </div>

          <div>
            <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("campaigns.preview_text", "Preview Text:")}</span>
            <div style={{ fontSize: "0.88rem", padding: "6px 10px", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 6, marginTop: 4 }}>
              {campaign.preview_text || "—"}
            </div>
          </div>

          <div>
            <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("campaigns.body_preview", "Campaign Body Preview:")}</span>
            <div 
              style={{ 
                minHeight: 200, 
                maxHeight: 350,
                overflowY: "auto",
                background: "#fff", 
                border: "1px solid #D1D5DB", 
                borderRadius: 8,
                padding: "16px 20px",
                fontFamily: "Georgia, serif",
                fontSize: "0.92rem",
                lineHeight: "1.6",
                boxShadow: "inset 0 1px 3px rgba(0,0,0,0.05)",
                marginTop: 4
              }}
              dangerouslySetInnerHTML={{ __html: campaign.content || "<p>No content</p>" }}
            />
          </div>

          {campaign.attachments?.length > 0 && (
            <div>
              <span style={{ fontSize: "0.76rem", fontWeight: 600, color: "#4B5563" }}>{t("campaigns.attachments_count", "Campaign Attachments:")} ({campaign.attachments.length}):</span>
              <ul style={{ paddingLeft: 20, margin: "4px 0 0 0", fontSize: "0.82rem", color: "#0EA5B7" }}>
                {campaign.attachments.map(att => (
                  <li key={att.id}>
                    <a href={att.url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline", color: "inherit" }}>
                      {att.filename}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button onClick={onClose} style={{ ...s.btn, width: "100%", justifyContent: "center", padding: "10px", background: "#6B7280" }}>{t("actions.close_details", "Close Campaign Details")}</button>
        </div>
      </div>
    </div>
  )
}
