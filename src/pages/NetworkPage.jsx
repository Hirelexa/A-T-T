import { useState, useEffect, useCallback } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useLanguage } from "../i18n"
import { DashboardShell } from "../components/DashboardShell"
import { networkApi } from "../lib/api"
import { formatDate } from "../utils/dates"
import { Search, ChevronDown, ChevronUp, Columns3, ExternalLink, Star, X } from "lucide-react"

const PAGE_SIZE = 10

const NETWORK_CATEGORIES = [
  { id: "partner-hub",         label: "WeTravel Partner Hub" },
  { id: "partner-marketplace", label: "Partner Marketplace" },
  { id: "connection-requests", label: "Connection Requests" },
]

const MARKETPLACE_TABS = [
  { id: "all", label: "All" },
  { id: "requested", label: "Requested Services" },
  { id: "offered", label: "Offered Services" },
  { id: "networking", label: "Networking Opportunities" },
]


function PostCard({ post, onConnect, connecting, connectionStatus }) {
  const tags = Array.isArray(post.tags)
    ? post.tags
    : (post.tags ? post.tags.split(",").map(t => t.trim()).filter(Boolean) : [])

  const isAccepted = connectionStatus === "accepted"
  const isPending  = connectionStatus === "pending"
  const isDisabled = isAccepted || isPending || connecting

  const btnStyle = isAccepted
    ? { background: "#22C55E", color: "#fff", cursor: "default" }
    : isPending
    ? { background: "#E5E7EB", color: "#9CA3AF", cursor: "default" }
    : connecting
    ? { background: "#9CA3AF", color: "#fff", cursor: "default" }
    : { background: "#22C55E", color: "#fff", cursor: "pointer" }

  const btnLabel = isAccepted ? "Connected" : isPending ? "Pending" : connecting ? "Sending…" : "Connect"

  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "flex-start", transition: "border-color 0.2s" }}
         onMouseEnter={(e) => e.currentTarget.style.borderColor = "#2563EB"}
         onMouseLeave={(e) => e.currentTarget.style.borderColor = "#E5E7EB"}
    >
      <div style={{ flex: 1, paddingRight: 40 }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 500, color: "#4B5563", marginBottom: 12 }}>{post.title}</h3>
        <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20, lineHeight: 1.6 }}>{post.description}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
           {tags.map((tag, i) => (
             <span key={i} style={{ display: "flex", alignItems: "center", gap: 6, background: "#F9FAFB", padding: "4px 10px", borderRadius: 16, fontSize: "0.75rem", color: "#6B7280", fontWeight: 500 }}>
               {tag}
             </span>
           ))}
        </div>
      </div>
      <button
        onClick={() => !isDisabled && onConnect && onConnect(post.id)}
        disabled={isDisabled}
        style={{ height: 36, padding: "0 24px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", flexShrink: 0, ...btnStyle }}
      >
        {btnLabel}
      </button>
    </div>
  )
}

export default function NetworkPage() {
  const { t } = useLanguage()
  const { tab } = useParams()
  const navigate = useNavigate()

  const tabToCategory = (tabParam) => {
    if (!tabParam) return "partner-marketplace"
    const dec = decodeURIComponent(tabParam).toLowerCase()
    if (dec === "partner hub" || dec === "partner-hub") return "partner-hub"
    if (dec === "marketplace" || dec === "partner-marketplace") return "partner-marketplace"
    if (dec === "connectionrequests" || dec === "connection-requests") return "connection-requests"
    return "partner-marketplace"
  }

  const categoryToTab = (category) => {
    if (category === "partner-hub") return "Partner Hub"
    if (category === "partner-marketplace") return "marketplace"
    if (category === "connection-requests") return "connectionrequests"
    return "marketplace"
  }

  const activeCategory = tabToCategory(tab)
  const setActiveCategory = (category) => {
    navigate(`/network/${categoryToTab(category)}`)
  }
  const [marketplaceTab, setMarketplaceTab] = useState("all")
  const [connectionTab, setConnectionTab] = useState("received")
  const [searchQuery, setSearchQuery] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [postType, setPostType] = useState("")

  // Partner Hub — live data + pagination
  const [partners, setPartners] = useState([])
  const [partnersLoading, setPartnersLoading] = useState(false)
  const [partnersPage, setPartnersPage] = useState(1)
  const [partnersHasMore, setPartnersHasMore] = useState(false)

  // Filters
  const [showFilters, setShowFilters] = useState(false)
  const [filterCountry, setFilterCountry] = useState("")
  const [filterTravelType, setFilterTravelType] = useState("")

  // Edit Columns
  const [showEditColumns, setShowEditColumns] = useState(false)
  const [visibleColumns, setVisibleColumns] = useState({ countries: true, travelTypes: true, trustLevel: true, ratings: true })

  // Modal wizard
  const [modalStep, setModalStep] = useState(1)
  const [postForm, setPostForm] = useState({ title: "", description: "", tags: "" })
  const [postAudience, setPostAudience] = useState("")
  const [postSubmitting, setPostSubmitting] = useState(false)
  const [postError, setPostError] = useState("")

  // Partner Marketplace
  const [marketplacePosts, setMarketplacePosts] = useState([])
  const [marketplaceLoading, setMarketplaceLoading] = useState(false)
  const [connectingPostId, setConnectingPostId] = useState(null)
  const [postConnectionStatus, setPostConnectionStatus] = useState({})
  const [showMarketplaceFilters, setShowMarketplaceFilters] = useState(false)
  const [marketplaceSearch, setMarketplaceSearch] = useState("")

  // Connection Requests
  const [receivedConnections, setReceivedConnections] = useState([])
  const [sentConnections, setSentConnections] = useState([])
  const [connectionsLoading, setConnectionsLoading] = useState(false)
  const [connectionActionId, setConnectionActionId] = useState(null)

  // Send Message modal
  const [msgModal, setMsgModal] = useState(null) // { name, connId }
  const [msgText, setMsgText] = useState("")

  // Toast
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const fetchPartners = useCallback(() => {
    setPartnersLoading(true)
    networkApi.listPartners({
      search: searchQuery || undefined,
      country: filterCountry || undefined,
      travel_type: filterTravelType || undefined,
      skip: (partnersPage - 1) * PAGE_SIZE,
      limit: PAGE_SIZE + 1,
    })
      .then(data => {
        setPartnersHasMore(data.length > PAGE_SIZE)
        setPartners(data.slice(0, PAGE_SIZE))
      })
      .catch(() => setPartners([]))
      .finally(() => setPartnersLoading(false))
  }, [searchQuery, filterCountry, filterTravelType, partnersPage])

  useEffect(() => {
    if (activeCategory === "partner-hub") fetchPartners()
  }, [activeCategory, fetchPartners])

  useEffect(() => { setPartnersPage(1) }, [searchQuery, filterCountry, filterTravelType])

  const fetchMarketplacePosts = useCallback(() => {
    setMarketplaceLoading(true)
    Promise.all([networkApi.listPosts(), networkApi.getSent()])
      .then(([data, sent]) => {
        setMarketplacePosts(data || [])
        const statusMap = {}
        for (const conn of (sent || [])) {
          if (conn.post_id) statusMap[conn.post_id] = conn.status
        }
        setPostConnectionStatus(statusMap)
      })
      .catch(() => setMarketplacePosts([]))
      .finally(() => setMarketplaceLoading(false))
  }, [])

  const fetchConnections = useCallback(() => {
    setConnectionsLoading(true)
    Promise.all([networkApi.getReceived(), networkApi.getSent()])
      .then(([recv, sent]) => {
        setReceivedConnections(recv || [])
        setSentConnections(sent || [])
      })
      .catch(() => {})
      .finally(() => setConnectionsLoading(false))
  }, [])

  useEffect(() => {
    if (activeCategory === "partner-marketplace") fetchMarketplacePosts()
  }, [activeCategory, fetchMarketplacePosts])

  useEffect(() => {
    if (activeCategory === "connection-requests") fetchConnections()
  }, [activeCategory, fetchConnections])

  const handleConnect = (postId) => {
    setConnectingPostId(postId)
    networkApi.connectViaPost(postId)
      .then(() => {
        showToast("Connection request sent!")
        setPostConnectionStatus(prev => ({ ...prev, [postId]: "pending" }))
      })
      .catch(err => showToast(err.message || "Failed to send request", "error"))
      .finally(() => setConnectingPostId(null))
  }

  const handleAcceptConnection = (connId) => {
    setConnectionActionId(connId)
    networkApi.acceptConnection(connId)
      .then(() => { showToast("Connection accepted!"); fetchConnections() })
      .catch(err => showToast(err.message || "Failed to accept", "error"))
      .finally(() => setConnectionActionId(null))
  }

  const handleRejectConnection = (connId) => {
    setConnectionActionId(connId)
    networkApi.rejectConnection(connId)
      .then(() => { showToast("Connection rejected"); fetchConnections() })
      .catch(err => showToast(err.message || "Failed to reject", "error"))
      .finally(() => setConnectionActionId(null))
  }

  const handleAddToSupplierList = (conn) => {
    showToast(`${conn.from_partner_name || "Partner"} added to your Supplier list`)
  }

  const handleModalContinue = () => {
    setPostError("")
    if (modalStep === 1) {
      if (!postType) { setPostError("Please select a post type."); return }
      setModalStep(2)
    } else if (modalStep === 2) {
      if (!postForm.title.trim()) { setPostError("Please enter a title."); return }
      if (!postForm.description.trim()) { setPostError("Please enter a description."); return }
      setModalStep(3)
    } else {
      const typeMap = { request: "request", offer: "offer", share: "networking" }
      setPostSubmitting(true)
      networkApi.createPost({
        type: typeMap[postType] || postType,
        title: postForm.title.trim(),
        description: postForm.description.trim(),
        tags: [postForm.tags.trim(), postAudience.trim()].filter(Boolean).join(", ") || undefined,
      })
        .then(() => {
          setIsModalOpen(false)
          showToast("Post created successfully!")
          if (activeCategory === "partner-marketplace") fetchMarketplacePosts()
        })
        .catch(err => setPostError(err.message || "Failed to create post."))
        .finally(() => setPostSubmitting(false))
    }
  }

  return (
    <DashboardShell>
      <div style={{ display: "flex", flex: 1, minHeight: 0, minWidth: 0 }}>
        
        {/* Sidebar */}
        <aside style={{ width: 260, borderRight: "1px solid #E5E7EB", background: "#fff", display: "flex", flexDirection: "column" }}>
           <div style={{ flex: 1, overflowY: "auto", padding: "32px 0" }}>
             {NETWORK_CATEGORIES.map(cat => {
                const isActive = activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    style={{
                      width: "100%", textAlign: "left", padding: "12px 24px",
                      background: "transparent", border: "none", cursor: "pointer",
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      color: isActive ? "#4B5563" : "#6B7280",
                      fontWeight: isActive ? 600 : 500,
                      borderLeft: isActive ? "4px solid #2563EB" : "4px solid transparent",
                      fontSize: "0.85rem", fontFamily: "inherit"
                    }}
                  >
                    <span>{t("network.cat_" + cat.id.replace("-", "_"), cat.label)}</span>
                    {isActive && cat.id !== "connection-requests" && <span style={{ color: "#9CA3AF" }}>❯</span>}
                  </button>
                )
             })}
           </div>
        </aside>

        {/* Main Content */}
        <main style={{ flex: 1, overflowY: "auto", background: "#F7F8FA", padding: "40px", position: "relative" }}>
           {activeCategory === "partner-hub" ? (
              <div style={{ maxWidth: 1200, margin: "0 auto" }}>
                 
                 {/* Header Section */}
                 <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
                    <div>
                       <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>
                         {t("network.cat_partner_hub", "WeTravel Partner Hub")}
                       </h1>
                       <p style={{ color: "#6B7280", fontSize: "0.85rem", margin: 0 }}>
                          {t("network.partner_hub_desc", "Access 5,000+ verified partners trusted by other partners and travelers.")} <span style={{ color: "#2563EB", cursor: "pointer" }}>{t("common.learn_more", "Learn more")}</span> {t("network.verify_info", "on how we verify them.")}
                       </p>
                    </div>
                    <button
                       onClick={() => {
                         setModalStep(1); setPostType(""); setPostForm({ title: "", description: "", tags: "" })
                         setPostAudience(""); setPostError(""); setIsModalOpen(true)
                       }}
                       style={{ height: 42, padding: "0 20px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                    >
                       {t("network.request_offer_services", "Request and Offer Services")}
                    </button>
                 </div>

                 {/* Table Container */}
                 <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                    
                    {/* Toolbar */}
                    <div style={{ padding: "16px 24px", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                       <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                          {/* Filters button + dropdown */}
                          <div style={{ position: "relative" }}>
                             <button
                               onClick={() => { setShowFilters(f => !f); setShowEditColumns(false) }}
                               style={{ height: 38, padding: "0 16px", border: showFilters ? "1px solid #2563EB" : "1px solid #E5E7EB", borderRadius: 6, background: showFilters ? "#F0FAFB" : "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
                             >
                               {t("actions.filter", "Filters")} {(filterCountry || filterTravelType) && <span style={{ background: "#2563EB", color: "#fff", borderRadius: "50%", width: 16, height: 16, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700 }}>!</span>} <ChevronDown size={14} color="#2563EB" style={{ verticalAlign: "-2px" }} />
                             </button>
                             {showFilters && (
                               <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, boxShadow: "0 4px 16px rgba(0,0,0,0.1)", zIndex: 30, minWidth: 260 }}>
                                 <div style={{ marginBottom: 14 }}>
                                   <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#6B7280", marginBottom: 6 }}>{t("common.country", "Country")}</label>
                                   <input value={filterCountry} onChange={e => setFilterCountry(e.target.value)} placeholder={t("common.country_placeholder", "e.g. France, Japan")} style={{ width: "100%", height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.83rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} />
                                 </div>
                                 <div style={{ marginBottom: 16 }}>
                                   <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#6B7280", marginBottom: 6 }}>{t("network.travel_type", "Travel Type")}</label>
                                   <input value={filterTravelType} onChange={e => setFilterTravelType(e.target.value)} placeholder={t("network.travel_type_placeholder", "e.g. Adventure, Wellness")} style={{ width: "100%", height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.83rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} />
                                 </div>
                                 <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                                   <button onClick={() => { setFilterCountry(""); setFilterTravelType("") }} style={{ height: 32, padding: "0 14px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", color: "#6B7280", fontSize: "0.82rem", fontFamily: "inherit", cursor: "pointer" }}>{t("actions.clear", "Clear")}</button>
                                   <button onClick={() => setShowFilters(false)} style={{ height: 32, padding: "0 14px", borderRadius: 6, border: "none", background: "#2563EB", color: "#fff", fontSize: "0.82rem", fontFamily: "inherit", cursor: "pointer", fontWeight: 600 }}>{t("actions.apply", "Apply")}</button>
                                 </div>
                               </div>
                             )}
                          </div>

                          <div style={{ position: "relative", width: 300 }}>
                             <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#2563EB", display: "flex" }}><Search size={15} /></span>
                             <input
                               type="text"
                               placeholder={t("actions.search", "Search")}
                               value={searchQuery}
                               onChange={(e) => setSearchQuery(e.target.value)}
                               style={{ width: "100%", height: 38, padding: "0 16px 0 36px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#4B5563", outline: "none" }}
                             />
                          </div>
                       </div>

                       {/* Edit Columns button + dropdown */}
                       <div style={{ position: "relative" }}>
                          <button
                            onClick={() => { setShowEditColumns(f => !f); setShowFilters(false) }}
                            style={{ height: 38, padding: "0 16px", border: "1px solid #2563EB", borderRadius: 6, background: showEditColumns ? "#F0FAFB" : "#fff", color: "#2563EB", fontFamily: "inherit", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
                          >
                            {t("network.edit_columns", "Edit Columns")} <Columns3 size={15} style={{ verticalAlign: "-3px" }} />
                          </button>
                          {showEditColumns && (
                            <div style={{ position: "absolute", top: "calc(100% + 6px)", right: 0, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "8px 0", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", zIndex: 30, minWidth: 200 }}>
                              {[
                                { key: "countries",   label: t("network.operating_countries", "Operating Countries") },
                                { key: "travelTypes", label: t("network.travel_types", "Travel Types") },
                                { key: "trustLevel",  label: t("network.trust_level", "Trust Level") },
                                { key: "ratings",     label: t("network.ratings", "Ratings") },
                              ].map(col => (
                                <label key={col.key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 16px", cursor: "pointer", fontSize: "0.85rem", color: "#4B5563" }}>
                                  <input
                                    type="checkbox"
                                    checked={visibleColumns[col.key]}
                                    onChange={e => setVisibleColumns(v => ({ ...v, [col.key]: e.target.checked }))}
                                    style={{ accentColor: "#2563EB", width: 14, height: 14 }}
                                  />
                                  {col.label}
                                </label>
                              ))}
                            </div>
                          )}
                       </div>
                    </div>

                    {/* Table */}
                    <div style={{ overflowX: "auto" }}>
                       <table style={{ width: "100%", minWidth: 900, borderCollapse: "collapse", fontSize: "0.85rem", color: "#4B5563" }}>
                         <thead>
                           <tr style={{ borderBottom: "1px solid #E5E7EB" }}>
                             <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("form.name", "Name")} <ChevronUp size={13} color="#2563EB" style={{ verticalAlign: "-2px" }} /></th>
                             {visibleColumns.countries   && <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("network.operating_countries", "Operating Countries")}</th>}
                             {visibleColumns.travelTypes && <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("network.travel_types", "Travel Types")}</th>}
                             {visibleColumns.trustLevel  && <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("network.trust_level", "Trust Level")}</th>}
                             {visibleColumns.ratings     && <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{t("network.ratings", "Ratings")} <ChevronDown size={13} style={{ verticalAlign: "-2px" }} /></th>}
                             <th style={{ padding: "16px 24px" }}></th>
                           </tr>
                         </thead>
                         <tbody>
                           {(() => {
                             const colCount = 2 + Object.values(visibleColumns).filter(Boolean).length
                             if (partnersLoading) return (
                               <tr><td colSpan={colCount} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>{t("network.loading_partners", "Loading partners…")}</td></tr>
                             )
                             if (partners.length === 0) return (
                               <tr><td colSpan={colCount} style={{ padding: "48px 24px", textAlign: "center", color: "#9CA3AF" }}>{t("network.no_partners_found", "No partners found.")}</td></tr>
                             )
                             return partners.map(partner => {
                               const countries   = partner.countries    ? partner.countries.split(",").map(s => s.trim()).filter(Boolean)    : []
                               const travelTypes = partner.travel_types ? partner.travel_types.split(",").map(s => s.trim()).filter(Boolean) : []
                               const stars       = Math.round(partner.avg_rating || 0)
                               return (
                                 <tr key={partner.id} style={{ borderBottom: "1px solid #E5E7EB" }}>
                                   <td style={{ padding: "20px 24px" }}>
                                     <span style={{ color: "#2563EB", cursor: "pointer", fontWeight: 500 }}>
                                       {partner.business_name || "—"}
                                       {partner.website_url && <ExternalLink size={12} style={{ marginLeft: 4, verticalAlign: "-1px" }} />}
                                     </span>
                                   </td>
                                   {visibleColumns.countries && (
                                     <td style={{ padding: "20px 24px" }}>
                                       {countries.length === 0 ? <span style={{ color: "#9CA3AF" }}>—</span> : (
                                         <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                           {countries.slice(0, 2).map((c, j) => <span key={j} style={{ color: "#6B7280" }}>{c}</span>)}
                                           {countries.length > 2 && <span style={{ background: "#F3F4F6", color: "#6B7280", padding: "2px 6px", borderRadius: 12, fontSize: "0.7rem", fontWeight: 600, display: "inline-block" }}>+{countries.length - 2}</span>}
                                         </div>
                                       )}
                                     </td>
                                   )}
                                   {visibleColumns.travelTypes && (
                                     <td style={{ padding: "20px 24px" }}>
                                       {travelTypes.length === 0 ? <span style={{ color: "#9CA3AF" }}>—</span> : (
                                         <div style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: 200 }}>
                                           {travelTypes.slice(0, 2).map((t, j) => <span key={j} style={{ fontSize: "0.82rem", color: "#6B7280" }}>{t}{j < Math.min(travelTypes.length, 2) - 1 ? "," : ""}</span>)}
                                           {travelTypes.length > 2 && <span style={{ background: "#F3F4F6", color: "#6B7280", padding: "2px 6px", borderRadius: 12, fontSize: "0.7rem", fontWeight: 600 }}>+{travelTypes.length - 2}</span>}
                                         </div>
                                       )}
                                     </td>
                                   )}
                                   {visibleColumns.trustLevel && (
                                     <td style={{ padding: "20px 24px" }}>
                                       <div style={{ display: "flex", gap: 3 }}>
                                         {[1,2,3,4].map(i => <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: i <= partner.trust_level ? "#2563EB" : "#E5E7EB" }} />)}
                                       </div>
                                     </td>
                                   )}
                                   {visibleColumns.ratings && (
                                     <td style={{ padding: "20px 24px" }}>
                                       <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                         <span style={{ display: "inline-flex", gap: 2 }}>{Array.from({ length: 5 }, (_, k) => <Star key={k} size={15} fill={k < stars ? "#2563EB" : "none"} color={k < stars ? "#2563EB" : "#E5E7EB"} />)}</span>
                                         <span style={{ color: "#9CA3AF", fontSize: "0.82rem" }}>({partner.review_count})</span>
                                       </div>
                                     </td>
                                   )}
                                   <td style={{ padding: "20px 24px", textAlign: "right" }}>
                                     <span style={{ color: "#9CA3AF", cursor: "pointer", fontSize: "1.2rem" }}>⋮</span>
                                   </td>
                                 </tr>
                               )
                             })
                           })()}
                         </tbody>
                       </table>
                    </div>

                    {/* Pagination */}
                    <div style={{ padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #E5E7EB" }}>
                       <span style={{ fontSize: "0.83rem", color: "#6B7280" }}>
                         {t("common.page", "Page")} {partnersPage} · {partners.length} {partners.length === 1 ? t("common.result", "result") : t("common.results", "results")}
                       </span>
                       <div style={{ display: "flex", gap: 8 }}>
                         <button
                           onClick={() => setPartnersPage(p => Math.max(1, p - 1))}
                           disabled={partnersPage === 1}
                           style={{ height: 34, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 6, background: partnersPage === 1 ? "#F9FAFB" : "#fff", color: partnersPage === 1 ? "#D1D5DB" : "#4B5563", cursor: partnersPage === 1 ? "default" : "pointer", fontFamily: "inherit", fontSize: "0.85rem" }}
                         >
                           ← {t("common.prev", "Prev")}
                         </button>
                         <span style={{ height: 34, padding: "0 14px", display: "flex", alignItems: "center", background: "#2563EB", color: "#fff", borderRadius: 6, fontSize: "0.85rem", fontWeight: 600 }}>
                           {partnersPage}
                         </span>
                         <button
                           onClick={() => setPartnersPage(p => p + 1)}
                           disabled={!partnersHasMore}
                           style={{ height: 34, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 6, background: !partnersHasMore ? "#F9FAFB" : "#fff", color: !partnersHasMore ? "#D1D5DB" : "#4B5563", cursor: !partnersHasMore ? "default" : "pointer", fontFamily: "inherit", fontSize: "0.85rem" }}
                         >
                           {t("common.next", "Next")} →
                         </button>
                       </div>
                    </div>

                 </div>
              </div>
           ) : activeCategory === "partner-marketplace" ? (
              <div style={{ maxWidth: 1200, margin: "0 auto" }}>
                 <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
                    <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>
                      {t("network.partner_marketplace", "Partner Marketplace")}
                    </h1>
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                       {/* Marketplace Filters */}
                       <div style={{ position: "relative" }}>
                         <button
                           onClick={() => setShowMarketplaceFilters(f => !f)}
                           style={{ height: 42, padding: "0 16px", border: showMarketplaceFilters ? "1px solid #2563EB" : "1px solid #E5E7EB", borderRadius: 6, background: showMarketplaceFilters ? "#F0FAFB" : "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
                         >
                           {t("actions.filter", "Filters")} {marketplaceSearch && <span style={{ background: "#2563EB", color: "#fff", borderRadius: "50%", width: 16, height: 16, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700 }}>!</span>} <ChevronDown size={14} color="#2563EB" style={{ verticalAlign: "-2px" }} />
                         </button>
                         {showMarketplaceFilters && (
                           <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 16, boxShadow: "0 4px 16px rgba(0,0,0,0.1)", zIndex: 30, minWidth: 280 }}>
                             <div style={{ marginBottom: 14 }}>
                               <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "#6B7280", marginBottom: 6 }}>{t("network.search_posts", "Search posts")}</label>
                               <input value={marketplaceSearch} onChange={e => setMarketplaceSearch(e.target.value)} placeholder={t("network.search_posts_placeholder", "Title, description, tags…")} style={{ width: "100%", height: 36, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.83rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }} />
                             </div>
                             <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                               <button onClick={() => setMarketplaceSearch("")} style={{ height: 32, padding: "0 14px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", color: "#6B7280", fontSize: "0.82rem", fontFamily: "inherit", cursor: "pointer" }}>{t("actions.clear", "Clear")}</button>
                               <button onClick={() => setShowMarketplaceFilters(false)} style={{ height: 32, padding: "0 14px", borderRadius: 6, border: "none", background: "#2563EB", color: "#fff", fontSize: "0.82rem", fontFamily: "inherit", cursor: "pointer", fontWeight: 600 }}>{t("actions.apply", "Apply")}</button>
                             </div>
                           </div>
                         )}
                       </div>
                       <button
                          onClick={() => {
                            setModalStep(1); setPostType(""); setPostForm({ title: "", description: "", tags: "" })
                            setPostAudience(""); setPostError(""); setIsModalOpen(true)
                          }}
                          style={{ height: 42, padding: "0 20px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                       >
                          {t("network.create_new_post", "Create New Post")}
                       </button>
                    </div>
                 </div>

                 {/* Marketplace Tabs */}
                 <div style={{ borderBottom: "1px solid #E5E7EB", display: "flex", gap: 32, marginBottom: 32 }}>
                    {MARKETPLACE_TABS.map(tab => {
                       const isActive = marketplaceTab === tab.id
                       return (
                          <button
                             key={tab.id}
                             onClick={() => setMarketplaceTab(tab.id)}
                             style={{
                                background: "transparent", border: "none", cursor: "pointer",
                                padding: "0 0 12px 0", fontSize: "0.9rem", fontWeight: isActive ? 600 : 500,
                                color: isActive ? "#2563EB" : "#6B7280",
                                borderBottom: isActive ? "2px solid #2563EB" : "2px solid transparent",
                                transition: "all 0.2s"
                             }}
                          >
                             {t("network.tab_" + tab.id, tab.label)}
                          </button>
                       )
                    })}
                 </div>

                 {/* Tab Content */}
                 {marketplaceLoading ? (
                    <div style={{ textAlign: "center", padding: "60px 0", color: "#9CA3AF" }}>Loading posts…</div>
                 ) : (() => {
                    const search = marketplaceSearch.toLowerCase()
                    const filtered = marketplacePosts.filter(p => {
                      if (!search) return true
                      return (p.title || "").toLowerCase().includes(search)
                        || (p.description || "").toLowerCase().includes(search)
                        || (p.tags || "").toLowerCase().includes(search)
                    })
                    const requested   = filtered.filter(p => p.type === "request")
                    const offered     = filtered.filter(p => p.type === "offer")
                    const networking  = filtered.filter(p => p.type === "networking")

                    const emptyState = (label) => {
                       const clean = label.replace(" services", "").replace(" opportunities", "")
                       return (
                         <div style={{ textAlign: "center", padding: "40px 0", color: "#9CA3AF", fontSize: "0.88rem" }}>
                           {t("network.no_posts_" + clean, `No ${label} posts yet. Be the first to create one!`)}
                         </div>
                       )
                     }

                     if (marketplaceTab === "all") return (
                       <div>
                         <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                           <h2 style={{ fontSize: "1rem", fontWeight: 500, color: "#6B7280" }}>{t("network.tab_requested", "Requested Services")}</h2>
                           <span style={{ color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }} onClick={() => setMarketplaceTab("requested")}>{t("common.see_all", "See all")}</span>
                         </div>
                         <div style={{ marginBottom: 40 }}>
                           {requested.length === 0 ? emptyState("requested") : requested.slice(0, 3).map(p => <PostCard key={p.id} post={p} onConnect={handleConnect} connecting={connectingPostId === p.id} connectionStatus={postConnectionStatus[p.id]} />)}
                         </div>
                         <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                           <h2 style={{ fontSize: "1rem", fontWeight: 500, color: "#6B7280" }}>{t("network.tab_offered", "Offered Services")}</h2>
                           <span style={{ color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }} onClick={() => setMarketplaceTab("offered")}>{t("common.see_all", "See all")}</span>
                         </div>
                         <div style={{ marginBottom: 40 }}>
                           {offered.length === 0 ? emptyState("offered") : offered.slice(0, 3).map(p => <PostCard key={p.id} post={p} onConnect={handleConnect} connecting={connectingPostId === p.id} connectionStatus={postConnectionStatus[p.id]} />)}
                         </div>
                         <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                           <h2 style={{ fontSize: "1rem", fontWeight: 500, color: "#6B7280" }}>{t("network.tab_networking", "Networking Opportunities")}</h2>
                           <span style={{ color: "#2563EB", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }} onClick={() => setMarketplaceTab("networking")}>{t("common.see_all", "See all")}</span>
                         </div>
                         <div>
                           {networking.length === 0 ? emptyState("networking") : networking.slice(0, 3).map(p => <PostCard key={p.id} post={p} onConnect={handleConnect} connecting={connectingPostId === p.id} connectionStatus={postConnectionStatus[p.id]} />)}
                         </div>
                       </div>
                     )
                     const tabPosts = { requested, offered, networking }[marketplaceTab] || filtered
                     return (
                       <div>
                         {tabPosts.length === 0
                           ? emptyState(marketplaceTab)
                           : tabPosts.map(p => <PostCard key={p.id} post={p} onConnect={handleConnect} connecting={connectingPostId === p.id} connectionStatus={postConnectionStatus[p.id]} />)
                         }
                       </div>
                     )
                 })()}
              </div>
           ) : activeCategory === "connection-requests" ? (
              <div style={{ maxWidth: 1200, margin: "0 auto" }}>
                 <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 32 }}>
                    {t("network.connection_requests", "Connection Requests")}
                 </h1>

                 {/* Connection Tabs */}
                 <div style={{ borderBottom: "1px solid #E5E7EB", display: "flex", gap: 32, marginBottom: 32 }}>
                    <button
                       onClick={() => setConnectionTab("received")}
                       style={{
                          background: "transparent", border: "none", cursor: "pointer",
                          padding: "0 0 12px 0", fontSize: "0.9rem", fontWeight: connectionTab === "received" ? 600 : 500,
                          color: connectionTab === "received" ? "#2563EB" : "#6B7280",
                          borderBottom: connectionTab === "received" ? "2px solid #2563EB" : "2px solid transparent",
                          transition: "all 0.2s"
                       }}
                    >
                       {t("network.received", "Received")}
                    </button>
                    <button
                       onClick={() => setConnectionTab("sent")}
                       style={{
                          background: "transparent", border: "none", cursor: "pointer",
                          padding: "0 0 12px 0", fontSize: "0.9rem", fontWeight: connectionTab === "sent" ? 600 : 500,
                          color: connectionTab === "sent" ? "#2563EB" : "#6B7280",
                          borderBottom: connectionTab === "sent" ? "2px solid #2563EB" : "2px solid transparent",
                          transition: "all 0.2s"
                       }}
                    >
                       {t("network.sent", "Sent")}
                    </button>
                 </div>

                 {/* Tab Content */}
                 {connectionsLoading ? (
                    <div style={{ textAlign: "center", padding: "60px 0", color: "#9CA3AF" }}>{t("network.loading_connections", "Loading connections…")}</div>
                 ) : connectionTab === "received" ? (
                    receivedConnections.length === 0 ? (
                      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "60px 24px", textAlign: "center", color: "#9CA3AF", fontSize: "0.88rem" }}>
                        {t("network.no_received_requests", "No received connection requests yet.")}
                      </div>
                    ) : receivedConnections.map(conn => (
                      <div key={conn.id} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 32, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "flex-start", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                        <div style={{ display: "flex", gap: 24, flex: 1, paddingRight: 40 }}>
                          <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#000", display: "flex", alignItems: "center", justifyContent: "center", color: "#D1A34C", fontWeight: "bold", fontSize: "1.2rem", flexShrink: 0 }}>
                            {(conn.from_partner_name || "?")[0].toUpperCase()}
                          </div>
                          <div style={{ flex: 1 }}>
                            <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>{conn.from_partner_name || "Unknown Partner"}</h3>
                            {conn.message && (
                              <p style={{ fontSize: "0.88rem", color: "#6B7280", marginBottom: 16, lineHeight: 1.6 }}>{conn.message}</p>
                            )}
                            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                              {conn.status === "pending" && (
                                <>
                                  <button
                                    onClick={() => handleAcceptConnection(conn.id)}
                                    disabled={connectionActionId === conn.id}
                                    style={{ height: 36, padding: "0 20px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: connectionActionId === conn.id ? "default" : "pointer" }}
                                  >
                                    {connectionActionId === conn.id ? "…" : t("network.accept", "Accept")}
                                  </button>
                                  <button
                                    onClick={() => handleRejectConnection(conn.id)}
                                    disabled={connectionActionId === conn.id}
                                    style={{ height: 36, padding: "0 20px", borderRadius: 6, background: "#fff", color: "#EF4444", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "1px solid #EF4444", cursor: connectionActionId === conn.id ? "default" : "pointer" }}
                                  >
                                    {t("network.reject", "Reject")}
                                  </button>
                                </>
                              )}
                              {conn.status === "accepted" && (
                                <span style={{ background: "#DCFCE7", color: "#16A34A", padding: "4px 14px", borderRadius: 6, fontSize: "0.83rem", fontWeight: 600 }}>{t("network.accepted", "Accepted")}</span>
                              )}
                              {conn.status === "rejected" && (
                                <span style={{ background: "#FEE2E2", color: "#DC2626", padding: "4px 14px", borderRadius: 6, fontSize: "0.83rem", fontWeight: 600 }}>{t("network.rejected", "Rejected")}</span>
                              )}
                              <span style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>
                                {formatDate(conn.created_at)}
                              </span>
                            </div>
                          </div>
                        </div>
                        {conn.status === "accepted" && (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10, flexShrink: 0 }}>
                            <button
                              onClick={() => { setMsgModal({ name: conn.from_partner_name || "Partner", connId: conn.id }); setMsgText("") }}
                              style={{ height: 40, padding: "0 20px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                            >
                              {t("network.send_message", "Send Message")}
                            </button>
                            <button
                              onClick={() => handleAddToSupplierList(conn)}
                              style={{ height: 40, padding: "0 20px", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "1px solid #2563EB", cursor: "pointer" }}
                            >
                              {t("network.add_to_suppliers", "Add to Supplier list")}
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                 ) : (
                    sentConnections.length === 0 ? (
                      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "80px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                        <div style={{ marginBottom: 24, position: "relative" }}>
                          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
                            <path d="m3.3 7 8.7 5 8.7-5"/>
                            <path d="M12 22V12"/>
                          </svg>
                        </div>
                        <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>{t("network.nothing_here", "Nothing here")}</h3>
                        <p style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>{t("network.no_sent_requests", "You haven't sent any connection requests yet.")}</p>
                      </div>
                    ) : sentConnections.map(conn => (
                      <div key={conn.id} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", color: "#6B7280", fontWeight: "bold", fontSize: "1rem" }}>
                            {(conn.to_partner_name || "?")[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: "#4B5563", fontSize: "0.9rem", marginBottom: 4 }}>{conn.to_partner_name || "Unknown Partner"}</div>
                            {conn.message && <div style={{ fontSize: "0.82rem", color: "#6B7280" }}>{conn.message}</div>}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          {conn.status === "pending"  && <span style={{ background: "#FEF3C7", color: "#D97706", padding: "4px 14px", borderRadius: 6, fontSize: "0.82rem", fontWeight: 600 }}>{t("network.pending", "Pending")}</span>}
                          {conn.status === "accepted" && <span style={{ background: "#DCFCE7", color: "#16A34A", padding: "4px 14px", borderRadius: 6, fontSize: "0.82rem", fontWeight: 600 }}>{t("network.accepted", "Accepted")}</span>}
                          {conn.status === "rejected" && <span style={{ background: "#FEE2E2", color: "#DC2626", padding: "4px 14px", borderRadius: 6, fontSize: "0.82rem", fontWeight: 600 }}>{t("network.rejected", "Rejected")}</span>}
                          <span style={{ fontSize: "0.8rem", color: "#9CA3AF" }}>{formatDate(conn.created_at)}</span>
                        </div>
                      </div>
                    ))
                 )}
              </div>
           ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh", color: "#9CA3AF" }}>
                 Content for {t("network.cat_" + activeCategory.replace("-", "_"), activeCategory)}
              </div>
           )}

           {/* Create New Post Modal — 3-step wizard */}
           {isModalOpen && (
             <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ background: "#fff", width: 640, borderRadius: 12, padding: 32, position: "relative", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", maxHeight: "90vh", overflowY: "auto" }}>
                   <button
                     onClick={() => setIsModalOpen(false)}
                     style={{ position: "absolute", top: 24, right: 24, background: "transparent", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer", lineHeight: 1, display: "flex", padding: 0 }}
                     aria-label="Close"
                   >
                     <X size={22} />
                   </button>

                   <h2 style={{ fontSize: "1.25rem", fontWeight: 600, color: "#4B5563", marginBottom: 24, fontFamily: "inherit" }}>Create new post</h2>

                   {/* Step breadcrumb */}
                   <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.88rem", marginBottom: 28, fontFamily: "inherit" }}>
                      {[{ label: "Post type", step: 1 }, { label: "Post details", step: 2 }, { label: "Target audience", step: 3 }].map((s, i) => (
                        <span key={s.step} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {i > 0 && <span style={{ color: "#D1D5DB" }}>❯</span>}
                          <span style={{ fontWeight: modalStep === s.step ? 700 : 400, color: modalStep >= s.step ? "#2563EB" : "#9CA3AF" }}>{s.label}</span>
                        </span>
                      ))}
                   </div>

                   {/* Step 1 — Post type */}
                   {modalStep === 1 && (
                     <>
                       <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 20, fontFamily: "inherit" }}>What would you like to do?</h3>
                       <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 8 }}>
                         {[
                           { value: "request", label: "Request a service", desc: "I am looking for a supplier or someone to operate a trip for me." },
                           { value: "offer",   label: "Offer my services as a supplier", desc: "I am sharing the services I can offer to those who need them." },
                           { value: "share",   label: "Share networking opportunities", desc: "I am looking to network with industry partners or connect at a conference." },
                         ].map(opt => (
                           <label key={opt.value} style={{ display: "flex", alignItems: "flex-start", gap: 16, cursor: "pointer" }} onClick={() => setPostType(opt.value)}>
                             <div style={{ marginTop: 3, flexShrink: 0, width: 18, height: 18, borderRadius: "50%", border: postType === opt.value ? "5px solid #2563EB" : "1.5px solid #9CA3AF", boxSizing: "border-box" }} />
                             <div>
                               <div style={{ fontSize: "0.95rem", fontWeight: 500, color: "#4B5563", marginBottom: 4 }}>{opt.label}</div>
                               <div style={{ fontSize: "0.83rem", color: "#6B7280" }}>{opt.desc}</div>
                             </div>
                           </label>
                         ))}
                       </div>
                     </>
                   )}

                   {/* Step 2 — Post details */}
                   {modalStep === 2 && (
                     <>
                       <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 20, fontFamily: "inherit" }}>
                         {postType === "request" ? "Request a service" : postType === "offer" ? "Offer my services" : "Share networking opportunity"}
                       </h3>
                       <div style={{ marginBottom: 16 }}>
                         <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 600, color: "#4B5563", marginBottom: 6 }}>Title <span style={{ color: "#EF4444" }}>*</span></label>
                         <input
                           value={postForm.title}
                           onChange={e => setPostForm(f => ({ ...f, title: e.target.value }))}
                           placeholder="e.g. Looking for a DMC in Japan"
                           style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
                         />
                       </div>
                       <div style={{ marginBottom: 16 }}>
                         <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 600, color: "#4B5563", marginBottom: 6 }}>Description <span style={{ color: "#EF4444" }}>*</span></label>
                         <textarea
                           value={postForm.description}
                           onChange={e => setPostForm(f => ({ ...f, description: e.target.value }))}
                           placeholder="Describe what you're looking for or offering…"
                           rows={5}
                           style={{ width: "100%", padding: "10px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box" }}
                         />
                       </div>
                       <div style={{ marginBottom: 8 }}>
                         <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 600, color: "#4B5563", marginBottom: 6 }}>Tags <span style={{ color: "#9CA3AF", fontWeight: 400 }}>(comma-separated)</span></label>
                         <input
                           value={postForm.tags}
                           onChange={e => setPostForm(f => ({ ...f, tags: e.target.value }))}
                           placeholder="e.g. Tour Operator, Japan, Adventure"
                           style={{ width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" }}
                         />
                       </div>
                     </>
                   )}

                   {/* Step 3 — Target audience */}
                   {modalStep === 3 && (
                     <>
                       <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 8, fontFamily: "inherit" }}>Target audience</h3>
                       <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20 }}>Specify who you want to reach. This helps surface your post to the right partners.</p>
                       <div style={{ marginBottom: 8 }}>
                         <label style={{ display: "block", fontSize: "0.83rem", fontWeight: 600, color: "#4B5563", marginBottom: 6 }}>Target regions / countries <span style={{ color: "#9CA3AF", fontWeight: 400 }}>(optional)</span></label>
                         <textarea
                           value={postAudience}
                           onChange={e => setPostAudience(e.target.value)}
                           placeholder="e.g. Looking for partners in Southeast Asia, specifically Thailand and Vietnam"
                           rows={4}
                           style={{ width: "100%", padding: "10px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box" }}
                         />
                       </div>
                     </>
                   )}

                   {postError && <p style={{ color: "#EF4444", fontSize: "0.83rem", marginTop: 12, marginBottom: 0 }}>{postError}</p>}

                   {/* Footer buttons */}
                   <div style={{ display: "flex", justifyContent: "flex-end", gap: 16, marginTop: 28 }}>
                      {modalStep === 1 ? (
                        <button onClick={() => setIsModalOpen(false)} style={{ height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "1px solid #2563EB", cursor: "pointer" }}>
                          Cancel
                        </button>
                      ) : (
                        <button onClick={() => { setPostError(""); setModalStep(s => s - 1) }} style={{ height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "1px solid #2563EB", cursor: "pointer" }}>
                          Back
                        </button>
                      )}
                      <button
                        onClick={handleModalContinue}
                        disabled={postSubmitting}
                        style={{ height: 42, padding: "0 24px", borderRadius: 6, background: postSubmitting ? "#9CA3AF" : "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: postSubmitting ? "default" : "pointer" }}
                      >
                        {postSubmitting ? "Submitting…" : modalStep === 3 ? "Submit" : "Continue"}
                      </button>
                   </div>
                </div>
             </div>
           )}

           {/* Send Message Modal */}
           {msgModal && (
             <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
               <div style={{ background: "#fff", width: 520, borderRadius: 12, padding: 32, boxShadow: "0 10px 25px rgba(0,0,0,0.12)", position: "relative" }}>
                 <button onClick={() => setMsgModal(null)} style={{ position: "absolute", top: 20, right: 20, background: "transparent", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: 0 }} aria-label="Close"><X size={22} /></button>
                 <h2 style={{ fontSize: "1.15rem", fontWeight: 600, color: "#4B5563", marginBottom: 6, fontFamily: "inherit" }}>Send Message</h2>
                 <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20 }}>To: <strong>{msgModal.name}</strong></p>
                 <textarea
                   value={msgText}
                   onChange={e => setMsgText(e.target.value)}
                   placeholder="Type your message…"
                   rows={5}
                   style={{ width: "100%", padding: "10px 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box", marginBottom: 20 }}
                 />
                 <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                   <button onClick={() => setMsgModal(null)} style={{ height: 40, padding: "0 20px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.88rem", cursor: "pointer" }}>Cancel</button>
                   <button
                     onClick={() => {
                       if (!msgText.trim()) return
                       showToast("Message sent successfully!")
                       setMsgModal(null)
                     }}
                     style={{ height: 40, padding: "0 20px", borderRadius: 6, border: "none", background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer" }}
                   >
                     Send
                   </button>
                 </div>
               </div>
             </div>
           )}

           {/* Toast notification */}
           {toast && (
             <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: toast.type === "error" ? "#EF4444" : "#22C55E", color: "#fff", padding: "12px 24px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.15)", fontSize: "0.88rem", fontWeight: 500, fontFamily: "inherit", maxWidth: 360 }}>
               {toast.message}
             </div>
           )}

        </main>
      </div>
    </DashboardShell>
  )
}
