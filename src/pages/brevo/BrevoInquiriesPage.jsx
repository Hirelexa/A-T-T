import { useState, useEffect, useCallback } from "react"
import { Eye, Trash2, X } from "lucide-react"
import { crmApi, inquiriesApi } from "../../lib/api"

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

const fmtDate = (dStr) => {
  if (!dStr) return "—"
  try {
    return new Date(dStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  } catch (e) {
    return String(dStr)
  }
}

export default function BrevoInquiriesPage() {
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

  const handleOpenInquiry = (inquiry) => {
    setSelectedInquiry(inquiry)
    setReplySubject(`Re: [We Travel] Inquiry Confirmation regarding ${inquiry.formType || "your request"}`)
    setReplyBody(`Dear ${inquiry.name},\n\nThank you for reaching out to We Travel regarding your request. \n\n`)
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
      await crmApi.sendInquiryReply(selectedInquiry.email, replySubject, replyBody)
      setReplySuccess(true)
      await inquiriesApi.update(selectedInquiry.id, "responded")
      setSelectedInquiry(prev => prev ? { ...prev, status: "responded" } : null)
      fetchInquiries()
    } catch (err) {
      console.error(err)
      setReplyError(err instanceof Error ? err.message : "Failed to send email reply.")
    } finally {
      setReplySending(false)
    }
  }

  const handleUpdateInquiryStatus = (id, newStatus) => {
    inquiriesApi.update(id, newStatus)
      .then(() => fetchInquiries())
      .catch(err => alert(err.message || "Failed to update status"))
  }

  const handleDeleteInquiry = (id, name) => {
    if (!window.confirm(`Delete inquiry from "${name}"? This cannot be undone.`)) return
    inquiriesApi.delete(id)
      .then(() => fetchInquiries())
      .catch(err => alert(err.message || "Failed to delete inquiry"))
  }

  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
      <div style={{ padding: "24px 24px 0" }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Inquiries</h1>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>Manage booking requests and contact inquiries submitted by customers from the web portal.</p>
      </div>

      <div style={{ padding: "24px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", borderBottom: "1px solid #E5E7EB" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
          <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
          <input
            placeholder="Search inquiries (name, email, city, message...)"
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
            <option value="">ALL STATUSES</option>
            <option value="received">Received</option>
            <option value="in_review">In Review</option>
            <option value="responded">Responded</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
          <thead>
            <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Type</th>
              <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Customer</th>
              <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>City</th>
              <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Status</th>
              <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Created</th>
              <th style={{ padding: "14px 24px" }}></th>
            </tr>
          </thead>
          <tbody>
            {inquiriesLoading ? (
              <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>Loading inquiries…</td></tr>
            ) : inquiries.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>No inquiries yet.</td></tr>
            ) : inquiries
                .filter(i => {
                  const s = inquirySearch.toLowerCase()
                  const matchSearch =
                    i.name.toLowerCase().includes(s) ||
                    i.email.toLowerCase().includes(s) ||
                    (i.city || "").toLowerCase().includes(s) ||
                    i.message.toLowerCase().includes(s)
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
                    <tr
                      key={i.id}
                      style={{ borderBottom: "1px solid #E5E7EB" }}
                    >
                      <td style={{ padding: "14px 24px" }}>
                        <Badge label={i.formType} color={badgeColor} />
                      </td>
                      <td style={{ padding: "14px 24px", color: "#4B5563" }}>
                        <div style={{ fontWeight: 600 }}>{i.name}</div>
                        <div style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>{i.email}</div>
                      </td>
                      <td style={{ padding: "14px 24px", color: "#4B5563" }}>{i.city || "—"}</td>
                      <td style={{ padding: "14px 24px" }}>
                        <select
                          value={i.status}
                          onChange={e => handleUpdateInquiryStatus(i.id, e.target.value)}
                          style={{ padding: "4px 8px", border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontSize: "0.85rem", color: "#4B5563", outline: "none", cursor: "pointer" }}
                        >
                          <option value="received">Received</option>
                          <option value="in_review">In Review</option>
                          <option value="responded">Responded</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{fmtDate(i.createdAt)}</td>
                      <td style={{ padding: "14px 24px", textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                          <button onClick={() => handleOpenInquiry(i)} style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", padding: 0 }}><Eye size={16} /></button>
                          <button onClick={() => handleDeleteInquiry(i.id, i.name)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>

      {selectedInquiry && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setSelectedInquiry(null)}>
          <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxWidth: "90vw", boxSizing: "border-box", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid #E5E7EB", paddingBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Inquiry Details</h2>
                <span style={{ fontSize: "0.78rem", color: "#9CA3AF" }}>Submitted on {fmtDate(selectedInquiry.createdAt)}</span>
              </div>
              <button onClick={() => setSelectedInquiry(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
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
                  <a href={`mailto:${selectedInquiry.email}`} style={{ color: "#0EA5B7", textDecoration: "underline" }}>{selectedInquiry.email}</a>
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

              <div style={{ marginTop: 12, borderTop: "1px solid #F3F4F6", paddingTop: 16 }}>
                <label style={{ fontWeight: 700, display: "block", fontSize: "0.8rem", color: "#111827", textTransform: "uppercase", marginBottom: 10 }}>Send Email Reply</label>
                
                {replySuccess ? (
                  <div style={{ background: "#ECFDF5", border: "1px solid #10B981", borderRadius: 8, padding: 12, color: "#065F46", fontSize: "0.85rem", display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontWeight: 600 }}>✓ Reply sent successfully!</span>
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
                      <div style={{ color: "#EF4444", fontSize: "0.78rem", fontWeight: 600 }}>
                        ⚠ {replyError}
                      </div>
                    )}
                    
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <button
                        onClick={handleSendInquiryReply}
                        disabled={replySending}
                        style={{
                          height: 36,
                          padding: "0 16px",
                          background: replySending ? "#9CA3AF" : "#0EA5B7",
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

            <div style={{ marginTop: 20, borderTop: "1px solid #E5E7EB", paddingTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <button onClick={() => setSelectedInquiry(null)} style={{ height: 40, padding: "0 24px", background: "#0EA5B7", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
