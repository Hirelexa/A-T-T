import { useState, useEffect, useCallback } from "react"
import { Eye, Trash2, X, Pencil } from "lucide-react"
import { crmApi, inquiriesApi } from "../../lib/api"
import { subscribeRealtime } from "../../lib/realtime"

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
  const [editingInquiry, setEditingInquiry] = useState(null)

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
    // Optimistic status update in UI state
    setInquiries(prev => prev.map(i => i.id === id ? { ...i, status: newStatus } : i))
    if (selectedInquiry && selectedInquiry.id === id) {
      setSelectedInquiry(prev => prev ? { ...prev, status: newStatus } : null)
    }

    inquiriesApi.update(id, newStatus)
      .catch(err => {
        alert(err.message || "Failed to update status")
        // Rollback state by fetching again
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
        // Rollback state by fetching again
        fetchInquiries()
      })
  }
  const handleSaveEditInquiry = () => {
    if (!editingInquiry) return
    const id = editingInquiry.id
    
    // Prepare API payload matching InquiryUpdateSchema
    const payload = {
      firstName: editingInquiry.firstName,
      lastName: editingInquiry.lastName,
      email: editingInquiry.email,
      phone: editingInquiry.phone,
      destination: editingInquiry.city,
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

  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
      <div style={{ padding: "24px 24px 0" }}>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Inquiries</h1>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>Manage booking requests and contact inquiries submitted by customers from the web portal.</p>
      </div>

      {/* Stats Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12, padding: "24px 24px 12px 24px", borderBottom: "1px solid #E5E7EB" }}>
        {[
          { label: "All", value: counts.all, key: "", color: "gray" },
          { label: "Received", value: counts.received, key: "received", color: "yellow" },
          { label: "In Review", value: counts.in_review, key: "in_review", color: "purple" },
          { label: "Responded", value: counts.responded, key: "responded", color: "green" },
          { label: "Closed", value: counts.closed, key: "closed", color: "red" }
        ].map(tab => {
          const isActive = inquiryStatusFilter === tab.key
          return (
            <button
              key={tab.label}
              onClick={() => setInquiryStatusFilter(tab.key)}
              style={{
                background: isActive ? "#F9FAFB" : "#fff",
                border: isActive ? "2px solid #0EA5B7" : "1px solid #E5E7EB",
                borderRadius: 8,
                padding: "12px",
                textAlign: "left",
                cursor: "pointer",
                transition: "all 0.2s",
                outline: "none"
              }}
            >
              <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#9CA3AF", textTransform: "uppercase" }}>{tab.label}</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "#374151", marginTop: 4 }}>{tab.value}</div>
            </button>
          )
        })}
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
      </div>

      <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
          <thead>
            <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Type</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>First Name</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Last Name</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Email</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Phone</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>City</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Group Size</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Language</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Newsletter</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Status</th>
              <th style={{ padding: "12px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Created</th>
              <th style={{ padding: "12px 16px" }}></th>
            </tr>
          </thead>
          <tbody>
            {inquiriesLoading ? (
              <tr><td colSpan={12} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>Loading inquiries…</td></tr>
            ) : inquiries.length === 0 ? (
              <tr><td colSpan={12} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>No inquiries yet.</td></tr>
            ) : inquiries
                .filter(i => {
                  const s = inquirySearch.toLowerCase()
                  const matchSearch =
                    i.name.toLowerCase().includes(s) ||
                    i.email.toLowerCase().includes(s) ||
                    (i.city || "").toLowerCase().includes(s) ||
                    (i.phone || "").toLowerCase().includes(s) ||
                    (i.language || "").toLowerCase().includes(s) ||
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
 
                  const firstNameVal = i.firstName || i.name.split(" ")[0] || "—";
                  const lastNameVal = i.lastName || i.name.split(" ").slice(1).join(" ") || "—";
 
                  return (
                    <tr
                      key={i.id}
                      style={{ borderBottom: "1px solid #E5E7EB" }}
                    >
                      <td style={{ padding: "12px 16px" }}>
                        <Badge label={i.formType} color={badgeColor} />
                      </td>
                      <td style={{ padding: "12px 16px", color: "#4B5563", fontWeight: 600 }}>{firstNameVal}</td>
                      <td style={{ padding: "12px 16px", color: "#4B5563", fontWeight: 600 }}>{lastNameVal}</td>
                      <td style={{ padding: "12px 16px", color: "#4B5563" }}>
                        <a href={`mailto:${i.email}`} style={{ color: "#0EA5B7", textDecoration: "underline" }}>{i.email}</a>
                      </td>
                      <td style={{ padding: "12px 16px", color: "#4B5563" }}>{i.phone || "—"}</td>
                      <td style={{ padding: "12px 16px", color: "#4B5563" }}>{i.city || "—"}</td>
                      <td style={{ padding: "12px 16px", color: "#4B5563" }}>{i.groupSize || "—"}</td>
                      <td style={{ padding: "12px 16px", color: "#4B5563" }}>{i.language || "—"}</td>
                      <td style={{ padding: "12px 16px" }}>
                        {i.subscribeNewsletter !== undefined ? (
                          <Badge label={i.subscribeNewsletter ? "Yes" : "No"} color={i.subscribeNewsletter ? "green" : "gray"} />
                        ) : "—"}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <select
                          value={i.status}
                          onChange={e => handleUpdateInquiryStatus(i.id, e.target.value)}
                          style={{ padding: "4px 8px", border: "1px solid #E5E7EB", borderRadius: 4, background: "#fff", fontSize: "0.8rem", color: "#4B5563", outline: "none", cursor: "pointer" }}
                        >
                          <option value="received">Received</option>
                          <option value="in_review">In Review</option>
                          <option value="responded">Responded</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                      <td style={{ padding: "12px 16px", color: "#6B7280" }}>{fmtDate(i.createdAt)}</td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                          <button onClick={() => handleOpenInquiry(i)} title="View" style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", padding: 0 }}><Eye size={16} /></button>
                          <button onClick={() => setEditingInquiry({ ...i, firstName: firstNameVal, lastName: lastNameVal })} title="Edit" style={{ background: "none", border: "none", color: "#F59E0B", cursor: "pointer", padding: 0 }}><Pencil size={16} /></button>
                          <button onClick={() => handleDeleteInquiry(i.id, i.name)} title="Delete" style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 0 }}><Trash2 size={16} /></button>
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
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>First Name</label>
                  <span>{selectedInquiry.firstName || selectedInquiry.name?.split(" ")[0] || "—"}</span>
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Last Name</label>
                  <span>{selectedInquiry.lastName || selectedInquiry.name?.split(" ").slice(1).join(" ") || "—"}</span>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Email</label>
                  <a href={`mailto:${selectedInquiry.email}`} style={{ color: "#0EA5B7", textDecoration: "underline" }}>{selectedInquiry.email}</a>
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Phone</label>
                  <span>{selectedInquiry.phone || "—"}</span>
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
                  <span>
                    {selectedInquiry.packageType && selectedInquiry.duration 
                      ? `${selectedInquiry.packageType} / ${selectedInquiry.duration}`
                      : (selectedInquiry.packageType || selectedInquiry.duration || "—")}
                  </span>
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Group Size</label>
                  <span>{selectedInquiry.groupSize || "—"}</span>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Newsletter</label>
                  <span>
                    {selectedInquiry.subscribeNewsletter !== undefined
                      ? (selectedInquiry.subscribeNewsletter ? "Yes (Subscribed)" : "No")
                      : "—"}
                  </span>
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase" }}>Language</label>
                  <span>{selectedInquiry.language || "—"}</span>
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

      {editingInquiry && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }} onClick={() => setEditingInquiry(null)}>
          <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 560, maxWidth: "90vw", boxSizing: "border-box", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", display: "flex", flexDirection: "column", maxHeight: "85vh" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, borderBottom: "1px solid #E5E7EB", paddingBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, color: "#374151", fontFamily: "inherit" }}>Edit Inquiry</h2>
              </div>
              <button onClick={() => setEditingInquiry(null)} style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, fontSize: "0.88rem", color: "#4B5563" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>First Name</label>
                  <input
                    type="text"
                    value={editingInquiry.firstName || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, firstName: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Last Name</label>
                  <input
                    type="text"
                    value={editingInquiry.lastName || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, lastName: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Email</label>
                  <input
                    type="email"
                    value={editingInquiry.email || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, email: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Phone</label>
                  <input
                    type="text"
                    value={editingInquiry.phone || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, phone: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>City / Destination</label>
                  <input
                    type="text"
                    value={editingInquiry.city || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, city: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Group Size</label>
                  <input
                    type="number"
                    value={editingInquiry.groupSize || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, groupSize: e.target.value ? Number(e.target.value) : "" })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Language</label>
                  <input
                    type="text"
                    value={editingInquiry.language || ""}
                    onChange={e => setEditingInquiry({ ...editingInquiry, language: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Newsletter</label>
                  <select
                    value={editingInquiry.subscribeNewsletter !== undefined ? String(editingInquiry.subscribeNewsletter) : "false"}
                    onChange={e => setEditingInquiry({ ...editingInquiry, subscribeNewsletter: e.target.value === "true" })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", background: "#fff", color: "#4B5563" }}
                  >
                    <option value="true">Yes (Subscribed)</option>
                    <option value="false">No</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 600, display: "block", fontSize: "0.76rem", color: "#9CA3AF", textTransform: "uppercase", marginBottom: 4 }}>Message</label>
                <textarea
                  value={editingInquiry.message || ""}
                  onChange={e => setEditingInquiry({ ...editingInquiry, message: e.target.value })}
                  rows={4}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", boxSizing: "border-box", resize: "vertical", fontFamily: "inherit", background: "#fff", color: "#4B5563" }}
                />
              </div>
            </div>

            <div style={{ marginTop: 20, borderTop: "1px solid #E5E7EB", paddingTop: 16, display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button onClick={() => setEditingInquiry(null)} style={{ height: 40, padding: "0 20px", background: "#F3F4F6", border: "none", borderRadius: 8, fontWeight: 600, color: "#4B5563", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button onClick={handleSaveEditInquiry} style={{ height: 40, padding: "0 24px", background: "#0EA5B7", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
