// Contact / opportunity "Messages" tab (platform tests 25/11 §3.3): the emails
// exchanged with the contact through the team's connected Gmail / Outlook
// mailboxes, synced when the tab opens, and a composer that sends from the
// current user's mailbox.
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Mail, RefreshCw, Send, CornerUpLeft, ChevronDown, ChevronRight } from "lucide-react"
import { crmApi } from "../../lib/api"
import { formatDateTime } from "../../utils/dates"
import { Notice, s as ui, C } from "../adminUi"

const PROVIDER = { gmail: "Gmail", outlook: "Outlook" }
const field = { width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box", color: "#374151" }

function MessageRow({ msg, open, onToggle, onReply, canReply }) {
  const out = msg.direction === "out"
  return (
    <div data-testid="crm-email" style={{ border: "1px solid #E5E7EB", borderRadius: 8, background: out ? "#F8FAFF" : "#fff" }}>
      <button type="button" onClick={onToggle} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "none", border: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
        <span style={{ color: C.subtle, display: "flex" }}>{open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</span>
        <span style={{ fontSize: "0.68rem", fontWeight: 700, padding: "2px 6px", borderRadius: 4, background: out ? "#DBEAFE" : "#DCFCE7", color: out ? "#1D4ED8" : "#166534", textTransform: "uppercase", flexShrink: 0 }}>{out ? "Sent" : "Received"}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: "0.85rem", fontWeight: msg.is_read === false ? 700 : 600, color: "#111827", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{msg.subject || "(no subject)"}</span>
          <span style={{ display: "block", fontSize: "0.75rem", color: C.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {out ? `To ${msg.to_addresses || ""}` : `From ${msg.from_address || ""}`} · {msg.snippet || ""}
          </span>
        </span>
        <span style={{ fontSize: "0.72rem", color: C.subtle, whiteSpace: "nowrap" }}>{formatDateTime(msg.sent_at)}</span>
      </button>
      {open && (
        <div style={{ padding: "0 12px 12px 37px" }}>
          <div style={{ fontSize: "0.72rem", color: C.muted, marginBottom: 8 }}>
            From {msg.from_address} · To {msg.to_addresses}{msg.cc_addresses ? ` · Cc ${msg.cc_addresses}` : ""}
            {msg.owner_name ? ` · ${PROVIDER[msg.provider] || msg.provider} mailbox of ${msg.owner_name}` : ""}
          </div>
          <div style={{ whiteSpace: "pre-wrap", fontSize: "0.85rem", color: "#374151", lineHeight: 1.5, background: "#fff", border: "1px solid #F3F4F6", borderRadius: 6, padding: 12, maxHeight: 360, overflowY: "auto" }}>
            {msg.body_text || msg.snippet || ""}
          </div>
          {canReply && (
            <button type="button" onClick={() => onReply(msg)} style={{ ...ui.btnGhost, marginTop: 8 }}><CornerUpLeft size={13} /> Reply</button>
          )}
        </div>
      )}
    </div>
  )
}

export default function CrmMessagesPanel({ contact, opportunity, notify, onSent }) {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [openId, setOpenId] = useState(null)
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [replyTo, setReplyTo] = useState(null)
  const [sending, setSending] = useState(false)
  const say = (m, ok = true) => notify && notify(m, ok)

  const load = useCallback((sync = true) => {
    setLoading(true)
    const req = opportunity ? crmApi.listOpportunityEmails(opportunity.id, sync) : crmApi.listContactEmails(contact.id, sync)
    return req
      .then(res => { setData(res); setError("") })
      .catch(e => setError(e.message || "Could not load the messages"))
      .finally(() => setLoading(false))
  }, [contact?.id, opportunity?.id])

  useEffect(() => { if (contact?.id || opportunity?.id) load(true) }, [load])

  const mailbox = data?.mailbox || {}
  const messages = useMemo(() => data?.messages || [], [data])
  const toEmail = data?.contact_email || contact?.email || opportunity?.email

  const send = async () => {
    if (!body.trim()) { say("Write a message first", false); return }
    setSending(true)
    try {
      const payload = { subject: subject.trim() || "(no subject)", body, reply_to_id: replyTo?.id || undefined, opportunity_id: opportunity?.id || undefined }
      const msg = opportunity ? await crmApi.sendOpportunityEmail(opportunity.id, payload) : await crmApi.sendContactEmail(contact.id, payload)
      setData(prev => ({ ...(prev || {}), messages: [msg, ...((prev && prev.messages) || []).filter(m => m.id !== msg.id)] }))
      setSubject("")
      setBody("")
      setReplyTo(null)
      say(`Email sent to ${toEmail}`)
      onSent && onSent()
    } catch (e) {
      say(e.message || "The email could not be sent", false)
    } finally {
      setSending(false)
    }
  }

  const startReply = (msg) => {
    setReplyTo(msg)
    setSubject(/^re:/i.test(msg.subject || "") ? msg.subject : `Re: ${msg.subject || ""}`)
    setTimeout(() => document.getElementById("crm-mail-body")?.focus(), 50)
  }

  const configured = mailbox.gmail_configured || mailbox.outlook_configured

  return (
    <div style={{ maxWidth: 1000 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, fontSize: "0.9rem", color: "#4B5563" }}>Messages {messages.length ? `(${messages.length})` : ""}</h3>
        {mailbox.connected && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.78rem", color: C.muted }}>
            <span>Connected as <b style={{ color: C.mid }}>{mailbox.email_address}</b> ({PROVIDER[mailbox.provider] || mailbox.provider})</span>
            {mailbox.last_synced_at && <span>· Last sync {formatDateTime(mailbox.last_synced_at)}</span>}
            <button type="button" onClick={() => load(true)} disabled={loading} style={ui.btnGhost}><RefreshCw size={13} /> {loading ? "Syncing…" : "Sync now"}</button>
          </div>
        )}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {data?.sync_error && <Notice tone="warn">Sync: {data.sync_error}</Notice>}

      {!loading && !mailbox.connected && (
        <div style={{ textAlign: "center", padding: "28px 16px", border: "1px dashed #E5E7EB", borderRadius: 10, marginBottom: 20 }}>
          <div style={{ width: 64, height: 64, margin: "0 auto 16px", background: "#F3F4F6", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}>
            <Mail size={26} />
          </div>
          <div style={{ fontSize: "0.9rem", color: "#6B7280", marginBottom: 6 }}>Connect your Gmail or Outlook mailbox to send and track emails with {toEmail || "this contact"} from the CRM.</div>
          {mailbox.last_error && <div style={{ fontSize: "0.8rem", color: "#B91C1C", marginBottom: 6 }}>{mailbox.last_error}</div>}
          {!configured && (
            <div style={{ fontSize: "0.78rem", color: C.subtle, marginBottom: 12 }}>
              Email connection is not configured on the server yet (Google / Microsoft OAuth keys) — Account → CRM Email Settings explains what is needed.
            </div>
          )}
          <button type="button" onClick={() => navigate("/account?crm=1")} style={{ height: 40, padding: "0 24px", background: "#22C55E", border: "none", color: "#fff", borderRadius: 8, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", marginTop: 6 }}>Connect Email</button>
        </div>
      )}

      {mailbox.connected && (
        <div style={{ border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginBottom: 20, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: "0.78rem", color: C.muted }}>
            From <b>{mailbox.email_address}</b> to <b>{toEmail || "—"}</b>
            {replyTo && <> · replying to “{replyTo.subject}” <button type="button" onClick={() => { setReplyTo(null); setSubject("") }} style={{ background: "none", border: "none", color: C.primary, cursor: "pointer", fontSize: "0.75rem" }}>cancel reply</button></>}
          </div>
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" aria-label="Email subject" style={field} />
          <textarea id="crm-mail-body" value={body} onChange={e => setBody(e.target.value)} placeholder="Write your message…" aria-label="Email body" rows={6} style={{ ...field, resize: "vertical", minHeight: 120 }} />
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="button" onClick={send} disabled={sending || !toEmail} style={{ ...ui.btnPrimary, opacity: sending ? 0.6 : 1 }}><Send size={14} /> {sending ? "Sending…" : "Send"}</button>
          </div>
        </div>
      )}

      {loading && !messages.length && <div style={{ color: C.subtle, fontSize: "0.85rem" }}>Loading messages…</div>}
      {!loading && !messages.length && mailbox.connected && <div style={{ color: C.subtle, fontSize: "0.85rem" }}>No emails with {toEmail} yet.</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {messages.map(m => (
          <MessageRow key={m.id} msg={m} open={openId === m.id} onToggle={() => setOpenId(openId === m.id ? null : m.id)} onReply={startReply} canReply={!!mailbox.connected} />
        ))}
      </div>
    </div>
  )
}
