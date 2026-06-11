import { useState } from "react"
import { DashboardShell } from "../components/DashboardShell"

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

const REQUESTED_SERVICES = [
  {
    title: "Costa Rica Tour Operator",
    description: "I am looking for an established tour operator in Costa Rica to arrange and handle the logistics for custom trips and tours of Costa Rica.",
    tags: ["Tour Operator", "Travel Agency", "🇨🇷 Costa Rica", "Any Travel Type"]
  },
  {
    title: "Seeking Massage Therapist/Bodyworker in Ojai, CA",
    description: "I am hosting a retreat in Ojai, CA, Nov 12 - 15 at Twin Creek Ranch. I would like to offer guests the opportunity to book a massage to be provided on site during the downtime. The services are not ...",
    tags: ["Other", "🇺🇸 United States", "Adult Travel", "Any Travel Type", "Leisure Travel", "Retreats", "+1"]
  },
  {
    title: "Peru Tour Operator",
    description: "Hello, I am looking for a reliable partner in Peru to support with our tours that connect with Bolivia.",
    tags: ["Tour Operator", "🇵🇪 Peru", "Any Travel Type"]
  },
  {
    title: "San Pedro de Atacama Operator",
    description: "Seeking a reliable partner in Chile to assist with our tours entering and exiting from Bolivia, typically in San Pedro de Atacama, but inclusive of other regions of the country.",
    tags: ["Tour Operator", "🇨🇱 Chile", "Any Travel Type"]
  }
]

const OFFERED_SERVICES = [
  {
    title: "RELIABLE AND AFFORDABLE DMC FOR KENYA AND EAST AFRICA",
    description: "Hello! Safari N Smiles is a U.S. and Kenya-based nonprofit organization that combines unforgettable African ...",
    tags: ["DMC", "Tour Operator", "🇰🇪 Kenya", "🇷🇼 Rwanda", "🇹🇿 Tanzania", "🇺🇬 Uganda", "+4"]
  },
  {
    title: "Utah Luxury Small-Group Tours | Expert-Guided National Park Experiences",
    description: "Utah Luxury Tours (ULT) is a Park City-based boutique tour operator specializing in small-group, expert-guided journeys through Utah's most iconic landscapes — including the Mighty 5 national parks, ...",
    tags: ["Tour Operator", "🇺🇸 United States", "Adult Travel", "Adventure Travel", "Cultural Travel", "Family Travel", "+1"]
  },
  {
    title: "Prague & Central Europe DMC | Private group journeys",
    description: "We are a Prague-based company operating private journeys across Central Europe, including Prague, Vienna, Bratislava, Budapest and beyond...",
    tags: ["DMC", "Tour Operator", "🇦🇹 Austria", "🇨🇿 Czechia", "🇭🇺 Hungary", "🇸🇮 Slovenia", "+2"]
  },
  {
    title: "Call for partnership - Ground handlers (Ghana)",
    description: "We're licensed tours and arts operating company based in Accra, Ghana with over 20 years experience in tourism and arts. We organize group, family, youth and solo travelers trip to Ghana and other parts of...",
    tags: ["Tour Operator", "Travel Agency", "🇦🇺 Australia", "🇨🇦 Canada", "🇩🇪 Germany", "🇬🇧 United Kingdom", "+5"]
  }
]

const NETWORKING_OPPORTUNITIES = [
  {
    title: "Concierge Services and private experiences in Costa Rica",
    description: "Boutique DMC and tour operator in Costa Rica, serving travel organizers, retreat hosts, and advisors seeking luxury-focused local support...",
    tags: ["Hotel", "Travel Agency", "🇨🇷 Costa Rica", "Any Travel Type"]
  },
  {
    title: "BtoB business travel partnership",
    description: "Greetings from Nomadik Morocco and AFC Morocco Travel!",
    tags: ["DMC", "Travel Agency", "🇨🇦 Canada", "🇲🇦 Morocco", "Any Travel Type"]
  },
  {
    title: "Visado estudios España",
    description: "Somos una agencia especializada en tramitar seguros para estudiantes internacionales, y colaboramos con diferentes universidades en españa. Queremos ofrecer nuestro servicio a toda ...",
    tags: ["School", "Travel Agency", "🇨🇴 Colombia", "🇲🇦 Morocco", "🇲🇽 Mexico", "🇵🇪 Peru", "+2"]
  },
  {
    title: "Trusted Local Partner for Nepal, Tibet, Kailash & Bhutan",
    description: "Namaste from Nepal!\nAre you looking for a trusted, reliable, and experienced local operator for your clients in Nepal, Tibet, ...",
    tags: ["DMC", "Travel Agency", "🇧🇹 Bhutan", "🇨🇳 China", "🇳🇵 Nepal", "Adventure Travel", "+4"]
  }
]

function PostCard({ post }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "flex-start", cursor: "pointer", transition: "border-color 0.2s" }}
         onMouseEnter={(e) => e.currentTarget.style.borderColor = "#0EA5B7"}
         onMouseLeave={(e) => e.currentTarget.style.borderColor = "#E5E7EB"}
    >
      <div style={{ flex: 1, paddingRight: 40 }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 500, color: "#4B5563", marginBottom: 12 }}>{post.title}</h3>
        <p style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 20, lineHeight: 1.6 }}>{post.description}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
           {post.tags.map((tag, i) => (
             <span key={i} style={{ display: "flex", alignItems: "center", gap: 6, background: "#F9FAFB", padding: "4px 10px", borderRadius: 16, fontSize: "0.75rem", color: "#6B7280", fontWeight: 500 }}>
               {tag}
             </span>
           ))}
        </div>
      </div>
      <button style={{ height: 36, padding: "0 24px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", flexShrink: 0 }}>
        Connect
      </button>
    </div>
  )
}

export default function NetworkPage() {
  const [activeCategory, setActiveCategory] = useState("partner-marketplace")
  const [marketplaceTab, setMarketplaceTab] = useState("all")
  const [connectionTab, setConnectionTab] = useState("received")
  const [searchQuery, setSearchQuery] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [postType, setPostType] = useState("")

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
                      borderLeft: isActive ? "4px solid #0EA5B7" : "4px solid transparent",
                      fontSize: "0.85rem", fontFamily: "inherit"
                    }}
                  >
                    <span>{cat.label}</span>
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
                         WeTravel Partner Hub
                       </h1>
                       <p style={{ color: "#6B7280", fontSize: "0.85rem", margin: 0 }}>
                          Access 5,000+ verified partners trusted by other partners and travelers. <span style={{ color: "#0EA5B7", cursor: "pointer" }}>Learn more</span> on how we verify them.
                       </p>
                    </div>
                    <button 
                       onClick={() => setIsModalOpen(true)}
                       style={{ height: 42, padding: "0 20px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                    >
                       Request and Offer Services
                    </button>
                 </div>

                 {/* Table Container */}
                 <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                    
                    {/* Toolbar */}
                    <div style={{ padding: "16px 24px", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                       <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                          <button style={{ height: 38, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 32, cursor: "pointer" }}>
                             Filters <span style={{ color: "#0EA5B7" }}>▾</span>
                          </button>
                          <div style={{ position: "relative", width: 300 }}>
                             <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7", fontSize: "0.9rem" }}>🔍</span>
                             <input
                               type="text"
                               placeholder="Search"
                               value={searchQuery}
                               onChange={(e) => setSearchQuery(e.target.value)}
                               style={{ width: "100%", height: 38, padding: "0 16px 0 36px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", fontFamily: "inherit", color: "#4B5563", outline: "none" }}
                             />
                          </div>
                       </div>
                       <button style={{ height: 38, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                          Edit Columns <span style={{ fontSize: "1.1rem" }}>◫</span>
                       </button>
                    </div>

                    {/* Table */}
                    <div style={{ overflowX: "auto" }}>
                       <table style={{ width: "100%", minWidth: 1000, borderCollapse: "collapse", fontSize: "0.85rem", color: "#4B5563" }}>
                         <thead>
                           <tr style={{ borderBottom: "1px solid #E5E7EB" }}>
                             <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Name <span style={{ color: "#0EA5B7" }}>▲</span></th>
                             <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Operating Countries</th>
                             <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Business Type <span style={{ fontSize: "0.7rem" }}>▾</span></th>
                             <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Travel Types</th>
                             <th style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Ratings <span style={{ fontSize: "0.8rem", color: "#D1D5DB" }}>⍰</span> <span style={{ fontSize: "0.7rem" }}>▾</span></th>
                             <th style={{ padding: "16px 24px" }}></th>
                           </tr>
                         </thead>
                         <tbody>
                            {[
                               {
                                  name: "Cheyl ↗", countries: [{ flag: "🇧🇦", name: "Bosnia and He..." }, { flag: "🇭🇷", name: "Croatia", plus: "+2" }],
                                  businessType: "Tour Operator", travelTypes: ["Any"],
                                  rating: { stars: 5, count: 1 }
                               },
                               {
                                  name: "1000 Treks ↗", countries: [{ flag: "🇦🇸", name: "American Sa..." }, { flag: "🇦🇩", name: "Andorra", plus: "+117" }],
                                  businessType: "Travel Agency", travelTypes: ["Adventure Travel", "Extreme Sports", "+2"],
                                  rating: { stars: 5, count: 10 }
                               },
                               {
                                  name: "1heart ↗", countries: [{ flag: "🇺🇸", name: "United States" }],
                                  businessType: "Retreat Leader", travelTypes: ["Wellness"],
                                  rating: { stars: 5, count: 227 }
                               },
                               {
                                  name: "2 Degrees Expeditions ↗", countries: [{ flag: "🇪🇨", name: "Ecuador" }],
                                  businessType: "DMC", travelTypes: ["Birding", "Climbing", "+3"],
                                  rating: { stars: 5, count: 10 }
                               },
                               {
                                  name: "2KeysTravel LLC", countries: [{ flag: "🇺🇸", name: "United States" }],
                                  businessType: "Tour Operator", travelTypes: ["Other"],
                                  rating: { stars: 5, count: 11 }
                               },
                               {
                                  name: "2Patagonia Travel ↗", countries: [{ flag: "🇨🇱", name: "Chile" }],
                                  businessType: "Other", travelTypes: ["Other"],
                                  rating: { stars: 0, count: 0 }
                               },
                               {
                                  name: "360 TOUR OPERADOR ↗", countries: [{ flag: "🇧🇴", name: "Bolivia" }],
                                  businessType: "Travel Agency", travelTypes: ["Other"],
                                  rating: { stars: 5, count: 1 }
                               },
                            ].map((row, i) => (
                              <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}>
                                 <td style={{ padding: "20px 24px" }}>
                                    <span style={{ color: "#0EA5B7", cursor: "pointer", fontWeight: 500 }}>{row.name}</span>
                                 </td>
                                 <td style={{ padding: "20px 24px" }}>
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                       {row.countries.map((c, j) => (
                                          <div key={j} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                             <span style={{ fontSize: "1rem" }}>{c.flag}</span>
                                             <span>{c.name}</span>
                                             {c.plus && <span style={{ background: "#F3F4F6", color: "#6B7280", padding: "2px 6px", borderRadius: 12, fontSize: "0.7rem", fontWeight: 600 }}>{c.plus}</span>}
                                          </div>
                                       ))}
                                    </div>
                                 </td>
                                 <td style={{ padding: "20px 24px", color: "#6B7280" }}>{row.businessType}</td>
                                 <td style={{ padding: "20px 24px" }}>
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxWidth: 200 }}>
                                       {row.travelTypes.map((t, j) => (
                                          <span key={j} style={{ background: t.startsWith("+") ? "#F3F4F6" : "#fff", color: "#6B7280", padding: t.startsWith("+") ? "2px 6px" : "0", borderRadius: 12, fontSize: t.startsWith("+") ? "0.7rem" : "0.85rem", fontWeight: t.startsWith("+") ? 600 : 400 }}>{t}</span>
                                       ))}
                                    </div>
                                 </td>
                                 <td style={{ padding: "20px 24px" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                       <div style={{ color: row.rating.stars > 0 ? "#0EA5B7" : "#E5E7EB", letterSpacing: 2, fontSize: "1rem" }}>
                                          {row.rating.stars > 0 ? "★★★★★" : "☆☆☆☆☆"}
                                       </div>
                                       <span style={{ color: "#9CA3AF" }}>({row.rating.count})</span>
                                    </div>
                                 </td>
                                 <td style={{ padding: "20px 24px", textAlign: "right" }}>
                                    <span style={{ color: "#9CA3AF", cursor: "pointer", fontSize: "1.2rem" }}>⋮</span>
                                 </td>
                              </tr>
                            ))}
                         </tbody>
                       </table>
                    </div>

                    {/* Pagination Placeholder */}
                    <div style={{ padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                       <span style={{ color: "#9CA3AF", cursor: "pointer", fontSize: "1.5rem" }}>⟨</span>
                       <span style={{ color: "#9CA3AF", cursor: "pointer", fontSize: "1.5rem" }}>⟩</span>
                    </div>

                 </div>
              </div>
           ) : activeCategory === "partner-marketplace" ? (
              <div style={{ maxWidth: 1200, margin: "0 auto" }}>
                 <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32 }}>
                    <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>
                      Partner Marketplace
                    </h1>
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                       <button style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 32, cursor: "pointer" }}>
                          Filters <span style={{ color: "#0EA5B7" }}>▾</span>
                       </button>
                       <button 
                          onClick={() => setIsModalOpen(true)}
                          style={{ height: 42, padding: "0 20px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                       >
                          Create New Post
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
                                color: isActive ? "#0EA5B7" : "#6B7280",
                                borderBottom: isActive ? "2px solid #0EA5B7" : "2px solid transparent",
                                transition: "all 0.2s"
                             }}
                          >
                             {tab.label}
                          </button>
                       )
                    })}
                 </div>

                 {/* Tab Content */}
                 {marketplaceTab === "all" && (
                    <div>
                       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                          <h2 style={{ fontSize: "1rem", fontWeight: 500, color: "#6B7280" }}>Requested Services</h2>
                          <span style={{ color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }} onClick={() => setMarketplaceTab("requested")}>See all</span>
                       </div>
                       <div style={{ marginBottom: 40 }}>
                          {REQUESTED_SERVICES.slice(0, 3).map((post, i) => <PostCard key={i} post={post} />)}
                       </div>

                       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                          <h2 style={{ fontSize: "1rem", fontWeight: 500, color: "#6B7280" }}>Offered Services</h2>
                          <span style={{ color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }} onClick={() => setMarketplaceTab("offered")}>See all</span>
                       </div>
                       <div>
                          {OFFERED_SERVICES.slice(0, 1).map((post, i) => <PostCard key={i} post={post} />)}
                       </div>
                    </div>
                 )}

                 {marketplaceTab === "requested" && (
                    <div>
                       {REQUESTED_SERVICES.map((post, i) => <PostCard key={i} post={post} />)}
                    </div>
                 )}

                 {marketplaceTab === "offered" && (
                    <div>
                       {OFFERED_SERVICES.map((post, i) => <PostCard key={i} post={post} />)}
                    </div>
                 )}

                 {marketplaceTab === "networking" && (
                    <div>
                       {NETWORKING_OPPORTUNITIES.map((post, i) => <PostCard key={i} post={post} />)}
                    </div>
                 )}
              </div>
           ) : activeCategory === "connection-requests" ? (
              <div style={{ maxWidth: 1200, margin: "0 auto" }}>
                 <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#4B5563", marginBottom: 32 }}>
                    Connection Requests
                 </h1>

                 {/* Connection Tabs */}
                 <div style={{ borderBottom: "1px solid #E5E7EB", display: "flex", gap: 32, marginBottom: 32 }}>
                    <button
                       onClick={() => setConnectionTab("received")}
                       style={{
                          background: "transparent", border: "none", cursor: "pointer",
                          padding: "0 0 12px 0", fontSize: "0.9rem", fontWeight: connectionTab === "received" ? 600 : 500,
                          color: connectionTab === "received" ? "#0EA5B7" : "#6B7280",
                          borderBottom: connectionTab === "received" ? "2px solid #0EA5B7" : "2px solid transparent",
                          transition: "all 0.2s"
                       }}
                    >
                       Received
                    </button>
                    <button
                       onClick={() => setConnectionTab("sent")}
                       style={{
                          background: "transparent", border: "none", cursor: "pointer",
                          padding: "0 0 12px 0", fontSize: "0.9rem", fontWeight: connectionTab === "sent" ? 600 : 500,
                          color: connectionTab === "sent" ? "#0EA5B7" : "#6B7280",
                          borderBottom: connectionTab === "sent" ? "2px solid #0EA5B7" : "2px solid transparent",
                          transition: "all 0.2s"
                       }}
                    >
                       Sent
                    </button>
                 </div>

                 {/* Tab Content */}
                 {connectionTab === "received" && (
                    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 32, display: "flex", justifyContent: "space-between", alignItems: "flex-start", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                       <div style={{ display: "flex", gap: 24, flex: 1, paddingRight: 40 }}>
                          <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#000", display: "flex", alignItems: "center", justifyContent: "center", color: "#D1A34C", fontWeight: "bold", fontSize: "1.2rem", flexShrink: 0 }}>
                             T
                          </div>
                          <div>
                             <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                                <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>TRAVEL SOLUTIONS COLOMBIA DMC</h3>
                                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                   <span style={{ color: "#0EA5B7", fontSize: "1.1rem", letterSpacing: 2 }}>★★★★★</span>
                                   <span style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>(3 reviews)</span>
                                </div>
                             </div>
                             
                             <div style={{ background: "#F3F4F6", padding: "6px 16px", borderRadius: 20, display: "inline-block", fontSize: "0.8rem", color: "#4B5563", marginBottom: 24 }}>
                                Partnership opportunity from TRAVEL SOLUTIONS COLOMBIA DMC via WeTravel.
                             </div>

                             <p style={{ fontSize: "0.9rem", color: "#6B7280", marginBottom: 8 }}>Hey Artchitectours,</p>
                             <p style={{ fontSize: "0.9rem", color: "#6B7280", marginBottom: 32 }}>...</p>

                             <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                                <span style={{ background: "#DCFCE7", color: "#16A34A", padding: "6px 16px", borderRadius: 6, fontSize: "0.85rem", fontWeight: 600 }}>
                                   Accepted
                                </span>
                                <span style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>
                                   Submitted on 2026/03/25
                                </span>
                             </div>
                          </div>
                       </div>
                       <div style={{ display: "flex", flexDirection: "column", gap: 12, flexShrink: 0 }}>
                          <button style={{ height: 40, padding: "0 24px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                             Send Message
                          </button>
                          <button style={{ height: 40, padding: "0 24px", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "1px solid #0EA5B7", cursor: "pointer" }}>
                             Add to Supplier list
                          </button>
                       </div>
                    </div>
                 )}

                 {connectionTab === "sent" && (
                    <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "80px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                       <div style={{ marginBottom: 24, position: "relative" }}>
                          <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
                            <path d="m3.3 7 8.7 5 8.7-5"/>
                            <path d="M12 22V12"/>
                          </svg>
                          <div style={{ position: "absolute", top: -10, left: -20, color: "#A5D8E0", fontSize: "2rem" }}>〰</div>
                          <div style={{ position: "absolute", top: -10, right: -20, color: "#A5D8E0", fontSize: "2rem" }}>〰</div>
                       </div>
                       <h3 style={{ fontSize: "1.1rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>Nothing here</h3>
                       <p style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>You haven't sent any partner responses yet.</p>
                    </div>
                 )}
              </div>
           ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh", color: "#9CA3AF" }}>
                 Content for {NETWORK_CATEGORIES.find(c => c.id === activeCategory)?.label}
              </div>
           )}

           {/* Create New Post Modal */}
           {isModalOpen && (
             <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ background: "#fff", width: 640, borderRadius: 12, padding: 32, position: "relative", boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
                   <button 
                     onClick={() => setIsModalOpen(false)}
                     style={{ position: "absolute", top: 24, right: 24, background: "transparent", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer", lineHeight: 1 }}
                   >
                     ✕
                   </button>

                   <h2 style={{ fontSize: "1.25rem", fontWeight: 600, color: "#4B5563", marginBottom: 24, fontFamily: "inherit" }}>Create new post</h2>
                   
                   <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: "0.9rem", marginBottom: 32, fontFamily: "inherit" }}>
                      <span style={{ fontWeight: 600, color: "#4B5563" }}>Post type</span>
                      <span style={{ color: "#0EA5B7" }}>❯</span>
                      <span style={{ color: "#9CA3AF" }}>Post details</span>
                      <span style={{ color: "#0EA5B7" }}>❯</span>
                      <span style={{ color: "#9CA3AF" }}>Target audience</span>
                   </div>

                   <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 20, fontFamily: "inherit" }}>What would you like to do?</h3>

                   <div style={{ display: "flex", flexDirection: "column", gap: 24, marginBottom: 40 }}>
                      <label style={{ display: "flex", alignItems: "flex-start", gap: 16, cursor: "pointer" }}>
                         <div style={{ marginTop: 2 }}>
                            <div style={{ width: 18, height: 18, borderRadius: "50%", border: postType === "request" ? "5px solid #0EA5B7" : "1px solid #9CA3AF", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setPostType("request")}>
                            </div>
                         </div>
                         <div>
                            <div style={{ fontSize: "0.95rem", fontWeight: 500, color: "#4B5563", marginBottom: 6 }}>Request a service</div>
                            <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>I am looking for a supplier or someone to operate a trip for me.</div>
                         </div>
                      </label>

                      <label style={{ display: "flex", alignItems: "flex-start", gap: 16, cursor: "pointer" }}>
                         <div style={{ marginTop: 2 }}>
                            <div style={{ width: 18, height: 18, borderRadius: "50%", border: postType === "offer" ? "5px solid #0EA5B7" : "1px solid #9CA3AF", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setPostType("offer")}>
                            </div>
                         </div>
                         <div>
                            <div style={{ fontSize: "0.95rem", fontWeight: 500, color: "#4B5563", marginBottom: 6 }}>Offer my services as a supplier</div>
                            <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>I am sharing the services I can offer to those who need them.</div>
                         </div>
                      </label>

                      <label style={{ display: "flex", alignItems: "flex-start", gap: 16, cursor: "pointer" }}>
                         <div style={{ marginTop: 2 }}>
                            <div style={{ width: 18, height: 18, borderRadius: "50%", border: postType === "share" ? "5px solid #0EA5B7" : "1px solid #9CA3AF", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => setPostType("share")}>
                            </div>
                         </div>
                         <div>
                            <div style={{ fontSize: "0.95rem", fontWeight: 500, color: "#4B5563", marginBottom: 6 }}>Share networking opportunities</div>
                            <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>I am looking to network with industry partners or connect at a conference.</div>
                         </div>
                      </label>
                   </div>

                   <div style={{ display: "flex", justifyContent: "flex-end", gap: 16 }}>
                      <button 
                         onClick={() => setIsModalOpen(false)}
                         style={{ height: 42, padding: "0 24px", borderRadius: 6, background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "1px solid #0EA5B7", cursor: "pointer" }}
                      >
                         Cancel
                      </button>
                      <button 
                         style={{ height: 42, padding: "0 24px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: "pointer" }}
                      >
                         Continue
                      </button>
                   </div>
                </div>
             </div>
           )}

        </main>
      </div>
    </DashboardShell>
  )
}
