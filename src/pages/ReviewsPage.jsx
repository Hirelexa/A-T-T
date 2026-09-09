import { useState, useEffect } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { reviewsApi } from "../lib/api"
import { subscribeRealtime } from "../lib/realtime"
import { 
  MessageSquareQuote, 
  Plus, 
  Trash2, 
  Edit3, 
  Search, 
  RefreshCw,
  X,
  AlertCircle,
  User,
  Tag
} from "lucide-react"

export default function ReviewsPage({ embed = false }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingReview, setEditingReview] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Form state
  const [formData, setFormData] = useState({
    authorName: "",
    context: "",
    body: ""
  })

  const loadReviews = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await reviewsApi.list()
      setReviews(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      console.error("Failed to load reviews:", err)
      setError("Failed to load customer reviews from server.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReviews()
  }, [])

  // Live updates: a review created/edited/deleted by another admin refreshes
  // this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "review.created" || event_type === "review.updated" || event_type === "review.deleted") {
        loadReviews()
      }
    })
    return unsubscribe
  }, [])

  const handleOpenAdd = () => {
    setEditingReview(null)
    setFormData({
      authorName: "",
      context: "Architectural Tour Barcelona",
      body: ""
    })
    setShowModal(true)
  }

  const handleOpenEdit = (rev) => {
    setEditingReview(rev)
    setFormData({
      authorName: rev.authorName || "",
      context: rev.context || "",
      body: rev.body || ""
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer review?")) return
    try {
      await reviewsApi.delete(id)
      setReviews(reviews.filter(r => r.id !== id))
    } catch (err) {
      console.error("Failed to delete review:", err)
      alert("Failed to delete review.")
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.authorName.trim() || !formData.body.trim()) {
      alert("Author Name and Review Content are required.")
      return
    }

    setSubmitting(true)
    try {
      if (editingReview) {
        await reviewsApi.update(editingReview.id, {
          authorName: formData.authorName,
          context: formData.context,
          body: formData.body
        })
      } else {
        await reviewsApi.create({
          authorName: formData.authorName,
          context: formData.context,
          body: formData.body
        })
      }
      setShowModal(false)
      loadReviews()
    } catch (err) {
      console.error("Failed to save review:", err)
      alert("Failed to save review.")
    } finally {
      setSubmitting(false)
    }
  }

  const filteredReviews = reviews.filter(r => 
    r.authorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.context?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.body?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const content = (
      <div style={{ flex: 1, overflowY: "auto", padding: embed ? "20px 24px" : "24px 32px", background: embed ? "#ffffff" : "#F9FAFB" }}>
        
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <MessageSquareQuote size={24} color="#2563EB" />
              <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700, color: "#111827" }}>
                Customer Reviews
              </h1>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#6B7280" }}>
              Manage traveler reviews and testimonials displayed on the public tours portal.
            </p>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={loadReviews}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 16px",
                borderRadius: 8,
                border: "1px solid #E5E7EB",
                background: "#ffffff",
                color: "#374151",
                fontSize: "0.85rem",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>

            <button
              onClick={handleOpenAdd}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 16px",
                borderRadius: 8,
                background: "#2563EB",
                color: "#ffffff",
                fontSize: "0.85rem",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(14, 165, 183, 0.2)"
              }}
            >
              <Plus size={16} /> Add Customer Review
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: 24, display: "flex", gap: 12 }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 400 }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
            <input
              type="text"
              placeholder="Search reviews by author, context, or content..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px 9px 38px",
                borderRadius: 8,
                border: "1px solid #E5E7EB",
                fontSize: "0.85rem",
                outline: "none"
              }}
            />
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div style={{ padding: 16, background: "#FEF2F2", border: "1px solid #FCA5A5", borderRadius: 8, color: "#991B1B", marginBottom: 24, display: "flex", alignItems: "center", gap: 10 }}>
            <AlertCircle size={18} />
            <span style={{ fontSize: "0.85rem" }}>{error}</span>
          </div>
        )}

        {/* Reviews Grid */}
        {loading ? (
          <div style={{ textAlign: "center", padding: 60, color: "#6B7280" }}>
            Loading customer reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, background: "#ffffff", borderRadius: 12, border: "1px solid #E5E7EB", color: "#9CA3AF" }}>
            <MessageSquareQuote size={40} strokeWidth={1.2} style={{ marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>No reviews found</p>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.8rem" }}>Click "Add Customer Review" to publish a review.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
            {filteredReviews.map((rev) => (
              <div 
                key={rev.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #E5E7EB",
                  padding: 24,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
                }}
              >
                <div>
                  {/* Context Badge */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#FFF7ED", color: "#D97706", padding: "4px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase" }}>
                      <Tag size={12} /> {rev.context || "General"}
                    </span>
                    <span style={{ fontSize: "0.68rem", color: "#9CA3AF" }}>ID: {rev.id}</span>
                  </div>

                  {/* Review Quote */}
                  <p style={{ margin: "0 0 16px 0", fontSize: "0.88rem", color: "#374151", lineHeight: 1.6, fontStyle: "italic" }}>
                    "{rev.body}"
                  </p>
                </div>

                {/* Author Info & Actions */}
                <div style={{ borderTop: "1px solid #F3F4F6", paddingTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", color: "#4B5563" }}>
                      <User size={14} />
                    </div>
                    <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#111827", textTransform: "uppercase" }}>
                      {rev.authorName}
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => handleOpenEdit(rev)}
                      style={{ border: "none", background: "none", color: "#4B5563", cursor: "pointer", padding: 4 }}
                      title="Edit Review"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(rev.id)}
                      style={{ border: "none", background: "none", color: "#EF4444", cursor: "pointer", padding: 4 }}
                      title="Delete Review"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, width: "100%", maxWidth: 500, padding: 28, position: "relative", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
              <button
                onClick={() => setShowModal(false)}
                style={{ position: "absolute", top: 20, right: 20, border: "none", background: "none", cursor: "pointer", color: "#9CA3AF" }}
              >
                <X size={20} />
              </button>

              <h2 style={{ margin: "0 0 4px 0", fontSize: "1.2rem", fontWeight: 700, color: "#111827" }}>
                {editingReview ? "Edit Customer Review" : "Add Customer Review"}
              </h2>
              <p style={{ margin: "0 0 20px 0", fontSize: "0.8rem", color: "#6B7280" }}>
                This review will be displayed under "What our travellers say" on the public website.
              </p>

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    Author Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.authorName}
                    onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                    placeholder="e.g. Maria Gonzalez"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    Context / Tour Badge
                  </label>
                  <input
                    type="text"
                    value={formData.context}
                    onChange={(e) => setFormData({ ...formData, context: e.target.value })}
                    placeholder="e.g. Architectural Tour Barcelona"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    Review Content *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={formData.body}
                    onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                    placeholder="e.g. An exceptional guided tour led by local practicing architects..."
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none", resize: "vertical" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #D1D5DB", background: "#ffffff", color: "#374151", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ padding: "8px 20px", borderRadius: 6, border: "none", background: "#2563EB", color: "#ffffff", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    {submitting ? "Saving..." : editingReview ? "Update Review" : "Add Review"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
  )

  if (embed) return content
  return <DashboardShell>{content}</DashboardShell>
}
