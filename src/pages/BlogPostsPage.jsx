import { useState, useEffect } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { blogPostsApi } from "../lib/api"
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit3, 
  ExternalLink, 
  Search, 
  RefreshCw,
  X,
  AlertCircle,
  Tag
} from "lucide-react"
import { formatDate } from "../utils/dates"

export default function BlogPostsPage({ embed = false }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    image_url: "",
    tag: "Guide",
    url: "#"
  })

  const loadBlogPosts = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await blogPostsApi.list()
      setPosts(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      console.error("Failed to load blog posts:", err)
      setError("Failed to load blog posts from server.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBlogPosts()
  }, [])

  const handleOpenAdd = () => {
    setEditingPost(null)
    setFormData({
      title: "",
      image_url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop",
      tag: "Guide",
      url: "#"
    })
    setShowModal(true)
  }

  const handleOpenEdit = (post) => {
    setEditingPost(post)
    setFormData({
      title: post.title || "",
      image_url: post.image || "",
      tag: post.tag || "Guide",
      url: post.url || "#"
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this blog post?")) return
    try {
      await blogPostsApi.delete(id)
      setPosts(posts.filter(p => p.id !== id))
    } catch (err) {
      console.error("Failed to delete blog post:", err)
      alert("Failed to delete blog post.")
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      alert("Title is required.")
      return
    }

    setSubmitting(true)
    try {
      if (editingPost) {
        await blogPostsApi.update(editingPost.id, {
          title: formData.title,
          image_url: formData.image_url,
          tag: formData.tag,
          url: formData.url
        })
      } else {
        await blogPostsApi.create({
          title: formData.title,
          image_url: formData.image_url,
          tag: formData.tag,
          url: formData.url
        })
      }
      setShowModal(false)
      loadBlogPosts()
    } catch (err) {
      console.error("Failed to save blog post:", err)
      alert("Failed to save blog post.")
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

  const filteredPosts = posts.filter(p => 
    p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.tag?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const content = (
      <div style={{ flex: 1, overflowY: "auto", padding: embed ? "20px 24px" : "24px 32px", background: embed ? "#ffffff" : "#F9FAFB" }}>
        
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <BookOpen size={24} color="#2563EB" />
              <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700, color: "#111827" }}>
                Blog Posts & Journal
              </h1>
            </div>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.85rem", color: "#6B7280" }}>
              Publish and manage travel journal articles displayed under "Notes from architecture travel" on the public portal.
            </p>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={loadBlogPosts}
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
                boxShadow: "0 2px 4px rgba(37, 99, 235, 0.2)"
              }}
            >
              <Plus size={16} /> Publish Blog Post
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: 24, display: "flex", gap: 12 }}>
          <div style={{ position: "relative", flex: 1, maxWidth: 400 }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF" }} />
            <input
              type="text"
              placeholder="Search blog posts by title or category..."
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

        {/* Blog Posts Grid */}
        {loading ? (
          <div style={{ textAlign: "center", padding: 60, color: "#6B7280" }}>
            Loading blog posts...
          </div>
        ) : filteredPosts.length === 0 ? (
          <div style={{ textAlign: "center", padding: 60, background: "#ffffff", borderRadius: 12, border: "1px solid #E5E7EB", color: "#9CA3AF" }}>
            <BookOpen size={40} strokeWidth={1.2} style={{ marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600, color: "#374151" }}>No blog posts found</p>
            <p style={{ margin: "4px 0 0 0", fontSize: "0.8rem" }}>Click "Publish Blog Post" to add an article to the public journal.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 24 }}>
            {filteredPosts.map((post) => (
              <div 
                key={post.id}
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
                  {/* Thumbnail */}
                  <div style={{ height: 180, position: "relative", overflow: "hidden", background: "#F3F4F6" }}>
                    {post.image ? (
                      <img 
                        src={getImageUrl(post.image)} 
                        alt={post.title} 
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop";
                        }}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#9CA3AF" }}>
                        <BookOpen size={32} />
                      </div>
                    )}
                    <span style={{ position: "absolute", top: 12, left: 12, background: "#2563EB", color: "#fff", padding: "3px 10px", borderRadius: 20, fontSize: "0.68rem", fontWeight: 700, textTransform: "uppercase" }}>
                      {post.tag || "Guide"}
                    </span>
                    <span style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,0.6)", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: "0.68rem", fontWeight: 600 }}>
                      ID: {post.id}
                    </span>
                  </div>

                  {/* Content */}
                  <div style={{ padding: 20 }}>
                    <h3 style={{ margin: "0 0 8px 0", fontSize: "0.95rem", fontWeight: 700, color: "#111827", lineHeight: 1.4, textTransform: "uppercase" }}>
                      {post.title}
                    </h3>
                    {post.publishedAt && (
                      <span style={{ display: "block", marginTop: 8, fontSize: "0.72rem", color: "#9CA3AF" }}>
                        Published {formatDate(post.publishedAt)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div style={{ padding: "12px 20px", borderTop: "1px solid #F3F4F6", background: "#FAFAFA", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  {post.url && post.url !== "#" ? (
                    <a href={post.url} target="_blank" rel="noreferrer" style={{ fontSize: "0.78rem", fontWeight: 600, color: "#2563EB", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                      Read Article <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>Internal article</span>
                  )}

                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={() => handleOpenEdit(post)}
                      style={{ border: "none", background: "none", color: "#4B5563", cursor: "pointer", padding: 4 }}
                      title="Edit Post"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(post.id)}
                      style={{ border: "none", background: "none", color: "#EF4444", cursor: "pointer", padding: 4 }}
                      title="Delete Post"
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
                {editingPost ? "Edit Blog Post" : "Publish New Blog Post"}
              </h2>
              <p style={{ margin: "0 0 20px 0", fontSize: "0.8rem", color: "#6B7280" }}>
                This article will be displayed under "Notes from architecture travel" on the public website.
              </p>

              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    Article Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Modernist Architecture in Brasilia"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    Category Tag
                  </label>
                  <select
                    value={formData.tag}
                    onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none", background: "#fff" }}
                  >
                    <option value="Guide">Guide</option>
                    <option value="History">History</option>
                    <option value="Photo Journal">Photo Journal</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 6, textTransform: "uppercase" }}>
                    Image URL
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
                    Article URL / Link
                  </label>
                  <input
                    type="text"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://www.artchitectours.com/..."
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 6, border: "1px solid #D1D5DB", fontSize: "0.85rem", outline: "none" }}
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
                    {submitting ? "Saving..." : editingPost ? "Update Post" : "Publish Post"}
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
