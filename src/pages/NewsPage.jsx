import { useState, useEffect } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { newsApi } from "../lib/api"
import { useLanguage } from "../i18n"
import { subscribeRealtime } from "../lib/realtime"
import { 
  Newspaper, 
  Plus, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Search, 
  RefreshCw,
  X,
  AlertCircle
} from "lucide-react"
import { formatDate } from "../utils/dates"

export default function NewsPage({ embed = false }) {
  const { t } = useLanguage()
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingArticle, setEditingArticle] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    body: "",
    image_url: "",
    url: "#"
  })

  const loadNews = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await newsApi.list()
      setArticles(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      console.error("Failed to load news articles:", err)
      setError("Failed to load news articles from server.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNews()
  }, [])

  // Live updates: a news article created/edited/deleted by another admin
  // refreshes this list instantly, without a manual refresh.
  useEffect(() => {
    const unsubscribe = subscribeRealtime(({ event_type }) => {
      if (event_type === "news.created" || event_type === "news.updated" || event_type === "news.deleted") {
        loadNews()
      }
    })
    return unsubscribe
  }, [])

  const handleOpenAdd = () => {
    setEditingArticle(null)
    setFormData({
      title: "",
      body: "",
      image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop",
      url: "#"
    })
    setShowModal(true)
  }

  const handleOpenEdit = (art) => {
    setEditingArticle(art)
    setFormData({
      title: art.title || "",
      body: art.body || "",
      image_url: art.image || "",
      url: art.url || "#"
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm(t("news.confirm_delete", "Are you sure you want to delete this news article?"))) return
    try {
      await newsApi.delete(id)
      setArticles(articles.filter(a => a.id !== id))
    } catch (err) {
      console.error("Failed to delete article:", err)
      alert(t("news.failed_delete_alert", "Failed to delete news article."))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.body.trim()) {
      alert(t("news.title_body_required", "Title and Body are required."))
      return
    }

    setSubmitting(true)
    try {
      if (editingArticle) {
        await newsApi.update(editingArticle.id, {
          title: formData.title,
          body: formData.body,
          image_url: formData.image_url,
          url: formData.url
        })
      } else {
        await newsApi.create({
          title: formData.title,
          body: formData.body,
          image_url: formData.image_url,
          url: formData.url
        })
      }
      setShowModal(false)
      loadNews()
    } catch (err) {
      console.error("Failed to save news article:", err)
      alert(t("news.failed_save", "Failed to save article."))
    } finally {
      setSubmitting(false)
    }
  }

  const getImageUrl = (img) => {
    if (!img) return "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop"
    if (img.startsWith("/src/assets/")) {
      return `http://localhost:5174${img}`
    }
    return img
  }

  const filteredArticles = articles.filter(a => 
    a.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.body?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const content = (
      <div style={{ flex: 1, overflowY: "auto", padding: embed ? "20px 24px" : "24px 32px", background: embed ? "#ffffff" : "#F9FAFB" }}>
        
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Newspaper size={24} color="#2563EB" />
              <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700, color: "#111827" }}>
                {t("nav.news", "Latest Tour News")}
              </h1>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#6B7280" }}>
              {t("news.subtitle", "Publish and manage news articles displayed under \"Latest Tour News\" on the public portal.")}
            </p>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={loadNews}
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
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> {t("news.refresh", "Refresh")}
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
              <Plus size={16} /> {t("news.publish_article_btn", "Publish News Article")}
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: 24, display: "flex", gap: 12 }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 400 }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
            <input
              type="text"
              placeholder={t("news.search_placeholder", "Search news articles by title or content...")}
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

        {/* News Grid */}
        {loading ? (
          <div style={{ textAlign: "center", padding: 60, color: "#6B7280" }}>
            {t("news.loading_articles", "Loading tour news articles...")}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, background: "#ffffff", borderRadius: 12, border: "1px solid #E5E7EB", color: "#9CA3AF" }}>
            <Newspaper size={40} strokeWidth={1.2} style={{ marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>{t("news.no_articles_found", "No news articles found")}</p>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.8rem" }}>{t("news.click_publish_to_add", "Click \"Publish News Article\" to add an article to the public portal.")}</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
            {filteredArticles.map((art) => (
              <div 
                key={art.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #E5E7EB",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
                }}
              >
                <div>
                  {/* Article Thumbnail */}
                  <div style={{ height: 180, position: "relative", overflow: "hidden", background: "#F3F4F6" }}>
                    {art.image ? (
                      <img 
                        src={getImageUrl(art.image)} 
                        alt={art.title} 
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop";
                        }}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#9CA3AF" }}>
                        <Newspaper size={32} />
                      </div>
                    )}
                    <span style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,0.6)", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: "0.68rem", fontWeight: 600 }}>
                      ID: {art.id}
                    </span>
                  </div>

                  {/* Article Content */}
                  <div style={{ padding: 20 }}>
                    <h3 style={{ margin: "0 0 8px 0", fontSize: "0.95rem", fontWeight: 700, color: "#111827", lineHeight: 1.4, textTransform: "uppercase" }}>
                      {art.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: "0.82rem", color: "#4B5563", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {art.body}
                    </p>
                    {art.publishedAt && (
                      <span style={{ display: "block", marginTop: 12, fontSize: "0.72rem", color: "#9CA3AF" }}>
                        {t("news.published", "Published")} {formatDate(art.publishedAt)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions Footer */}
                <div style={{ padding: "12px 20px", borderTop: "1px solid #F3F4F6", background: "#FAFAFA", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  {art.url && art.url !== "#" ? (
                    <a href={art.url} target="_blank" rel="noreferrer" style={{ fontSize: "0.78rem", fontWeight: 600, color: "#2563EB", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                      {t("news.target_link", "Target Link")} <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>{t("news.internal_article", "Internal article")}</span>
                  )}

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => handleOpenEdit(art)}
                      style={{ border: "none", background: "none", color: "#4B5563", cursor: "pointer", padding: 4 }}
                      title={t("news.edit_article_tooltip", "Edit Article")}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(art.id)}
                      style={{ border: "none", background: "none", color: "#EF4444", cursor: "pointer", padding: 4 }}
                      title={t("news.delete_article_tooltip", "Delete Article")}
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
            <div style={{ background: "#ffffff", borderRadius: 12, width: "100%", maxWidth: 520, padding: 28, position: "relative", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
              <button
                onClick={() => setShowModal(false)}
                style={{ position: "absolute", top: 20, right: 20, border: "none", background: "none", cursor: "pointer", color: "#9CA3AF" }}
              >
                <X size={20} />
              </button>

              <h2 style={{ margin: "0 0 4px 0", fontSize: "1.2rem", fontWeight: 700, color: "#111827" }}>
                {editingArticle ? t("news.edit_article_modal_title", "Edit News Article") : t("news.publish_article_modal_title", "Publish New News Article")}
              </h2>
              <p style={{ margin: "0 0 20px 0", fontSize: "0.8rem", color: "#6B7280" }}>
                {t("news.modal_desc", "This article will be displayed instantly under \"Latest Tour News\" on the public website.")}
              </p>

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    {t("news.article_title_label", "Article Title *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder={t("news.title_placeholder", "e.g. NEW BOOKING TOOL FOR TOURS IN BARCELONA")}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    {t("news.article_body_label", "Article Body / Summary *")}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={formData.body}
                    onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                    placeholder={t("news.body_placeholder", "e.g. Try it and explore Barcelona's architecture with our architect guide.")}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none", resize: "vertical" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    {t("news.image_url_label", "Image URL")}
                  </label>
                  <input
                    type="text"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    {t("news.target_link_url_label", "Target Link URL")}
                  </label>
                  <input
                    type="text"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="#"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #D1D5DB", background: "#ffffff", color: "#374151", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    {t("actions.cancel", "Cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ padding: "8px 20px", borderRadius: 6, border: "none", background: "#2563EB", color: "#ffffff", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    {submitting ? t("actions.saving", "Saving...") : editingArticle ? t("news.update_article_btn", "Update Article") : t("news.publish_article_modal_btn", "Publish Article")}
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
