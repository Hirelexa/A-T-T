import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence } from "framer-motion"
import SmartImportModal from "../features/itineraries/components/SmartImportModal"

const CATEGORIES = [
  { id: "itineraries", label: "Itineraries", count: 25 },
  { id: "library",     label: "Library" },
  { id: "archived",    label: "Archived Itineraries" },
]

const MOCK_DATA = [
  { name: "MILAN - CAMPARI - JUIN 2026", date: "Jun 22 - 23, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "Today, 13:41" },
  { name: "fnauiof", date: "2026/06/04, 19:56", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/06/04, 19:56" },
  { name: "Untitled Itinerary", date: "2026/06/04, 19:38", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/06/04, 19:38" },
  { name: "Finlandia Agosto 2026", date: "Aug 23 - 27, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/06/02, 20:51" },
  { name: "Copenhague Now Boarding", date: "2026/05/28, 20:57", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/28, 20:57" },
  { name: "ISLANDE - Planète Architecture - MAI..", date: "May 20 - 22, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/23, 09:25" },
  { name: "SUIZA - Descubrir las obras de Peter..", date: "2026/05/14, 14:47", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/14, 14:47" },
  { name: "Copenhague 2027", date: "2026/05/06, 16:20", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/05/06, 16:20" },
  { name: "El Corte Inglés UY", date: "Sep 16 - 24, 2026", customer: "", status: "Draft", owner: "A", lastUpdated: "2026/04/29, 20:42" },
]

const LIBRARY_DATA = [
  { name: "Sample - Pricing & Inclusions", date: "2025/06/30, 16:29" },
  { name: "Sample - Location Overview", date: "2025/06/30, 16:29" },
  { name: "Sample - Contact us", date: "2025/06/30, 16:29" },
  { name: "Sample - Activity", date: "2025/06/30, 16:29" },
  { name: "Sample - Accommodation", date: "2025/06/30, 16:29" },
]

const ARCHIVED_DATA = [
  { name: "Untitled Itinerary", date: "2026/06/08, 13:04" },
  { name: "Untitled Itinerary", date: "2026/06/08, 13:04" },
  { name: "VIAJE A FINLANDIA - COAG (copy)", date: "2026/06/05, 12:51" },
  { name: "Untitled Itinerary", date: "2026/05/19, 12:57" },
  { name: "Copenhague 2027", date: "2026/04/30, 19:42" },
  { name: "Ilsande - Reperage", date: "2026/04/14, 15:07" },
  { name: "Rotterdam : ville à l'architecture circulaire", date: "2025/12/15, 18:26" },
  { name: "Untitled Itinerary", date: "2025/12/15, 18:17" },
  { name: "AUTRICHE + SUISSE - 4 Jours de voyage entre le Vorarlberg et les Grisons (co..", date: "2025/07/15, 14:45" },
]

const s = { /* shared inline style helpers */
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: active ? 600 : 500, color: active ? "#374151" : "#4B5563", background: "transparent", border: "none", cursor: "pointer", textAlign: "left", transition: "all 0.15s"
  }),
}

export default function ItinerariesPage() {
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState("archived")
  const [view, setView] = useState("list")
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 0" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button 
                  onClick={() => setActiveCategory(cat.id)} 
                  style={s.sidebarBtn(active)}
                  onMouseEnter={e => { if(!active) e.currentTarget.style.color = '#111827' }}
                  onMouseLeave={e => { if(!active) e.currentTarget.style.color = '#4B5563' }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {cat.label} {cat.count !== undefined && `(${cat.count})`}
                  </span>
                  {active && <span style={{ color: "#9CA3AF" }}>&gt;</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", overflowY: 'auto' }}>
        {/* Dynamic View based on Category */}
        {activeCategory === "library" ? (
          <>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0, letterSpacing: '-0.01em' }}>Library</h1>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, minHeight: '60vh' }}>
              <div style={{ position: "relative", width: "100%", marginBottom: 24 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search for library contents" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: '#4B5563' }} />
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem', width: '70%' }}>Internal name</th>
                    <th style={{ padding: "16px", textAlign: "right", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem', paddingRight: 60 }}>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {LIBRARY_DATA.map((row, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}
                      onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                      onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                    >
                      <td style={{ padding: "16px", color: "#4B5563", fontFamily: "inherit", display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ width: 48, height: 32, background: '#EEF1FA', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                          <span style={{ fontSize: '1.2rem', opacity: 0.5 }}>📷</span>
                        </div>
                        {row.name}
                      </td>
                      <td style={{ padding: "16px", color: "#6B7280", fontFamily: "inherit", textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 32 }}>
                          <span>{row.date}</span>
                          <button style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', fontSize: '1.1rem', padding: 0 }}>⋮</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : activeCategory === "itineraries" ? (
          <>
            {/* Header row */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0, letterSpacing: '-0.01em' }}>Itineraries</h1>
              
              <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden", background: '#fff' }}>
                <button 
                  onClick={() => setView("list")} 
                  style={{ padding: "0 16px", height: 38, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer", background: view === "list" ? "#0EA5B7" : "#fff", color: view === "list" ? "#fff" : "#9CA3AF", display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span style={{ fontSize: '0.9rem' }}>☷</span> List view
                </button>
                <button 
                  onClick={() => setView("card")} 
                  style={{ padding: "0 16px", height: 38, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", borderLeft: "1px solid #E5E7EB", cursor: "pointer", background: view === "card" ? "#0EA5B7" : "#fff", color: view === "card" ? "#fff" : "#9CA3AF", display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span style={{ fontSize: '0.9rem' }}>◫</span> Card view
                </button>
              </div>
            </div>

            {/* Action row */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
              <div style={{ position: "relative", flex: 1, maxWidth: 360 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search for itineraries and customers" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: '#4B5563' }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", flex: 1, justifyContent: 'flex-start' }}>
                <button style={{ height: 42, padding: "0 16px", minWidth: 140, border: "1.5px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500, color: "#6B7280", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: 'space-between' }}>
                  Filters <span style={{ color: "#0EA5B7", fontSize: '0.9rem' }}>▼</span>
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button 
                  onClick={() => setIsImportModalOpen(true)}
                  style={{ height: 42, padding: "0 20px", border: "1.5px solid #D946EF", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, color: "#D946EF", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  <span style={{ fontSize: '1.1rem' }}>✨</span> Smart Import
                </button>
                <button 
                  onClick={() => {}} 
                  style={{ height: 42, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
                >
                  + Create New Itinerary
                </button>
              </div>
            </div>

            {view === "list" ? (
              <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #E5E7EB" }}>
                      {["Name","Customer","Status","Owner","Last Updated"].map(h => (
                        <th key={h} style={{ padding: "16px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MOCK_DATA.map((row, i) => (
                      <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}
                        onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                        onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                      >
                        <td style={{ padding: "16px 24px", color: "#4B5563", fontFamily: "inherit" }}>
                          <div style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: 4, letterSpacing: '0.01em' }}>{row.name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: '0.8rem' }}>{row.date.includes('2026/06') ? '🗨' : '📅'}</span> {row.date}
                          </div>
                        </td>
                        <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit" }}>{row.customer}</td>
                        <td style={{ padding: "16px 24px" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 6, background: "#E0F2FE", color: "#0EA5B7", fontSize: "0.8rem", fontWeight: 500, fontFamily: "inherit" }}>
                            {row.status} <span style={{ fontSize: '0.6rem' }}>▼</span>
                          </span>
                        </td>
                        <td style={{ padding: "16px 24px" }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: 700, fontFamily: "inherit" }}>{row.owner}</div>
                        </td>
                        <td style={{ padding: "16px 24px", color: "#6B7280", fontFamily: "inherit" }}>{row.lastUpdated}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                {[
                  { title: 'Draft', count: 23, color: '#0EA5B7', bg: '#E0F2FE' },
                  { title: 'Shared', count: 0, color: '#F97316', bg: '#FFF7ED' },
                  { title: 'Confirmed', count: 2, color: '#22C55E', bg: '#DCFCE7' }
                ].map(col => (
                  <div key={col.title} style={{ background: '#F9FAFB', borderRadius: 8, padding: '16px', border: '1px solid #E5E7EB', minHeight: '60vh' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                      <span style={{ padding: '4px 12px', background: col.bg, color: col.color, borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, fontFamily: 'inherit' }}>{col.title}</span>
                      <span style={{ fontSize: '0.8rem', color: '#9CA3AF', fontWeight: 600 }}>{col.count}</span>
                    </div>
                    
                    {col.title === 'Draft' && MOCK_DATA.slice(0, 4).map((row, idx) => (
                      <div key={idx} style={{ background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB', padding: 16, marginBottom: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit', letterSpacing: '0.01em' }}>{row.name}</div>
                          <button style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: 0, fontSize: '1rem', lineHeight: 1 }}>⋮</button>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                          <span>{row.date.includes('2026/06') ? '🗨' : '📅'}</span> {row.date}
                        </div>
                        {(idx === 0 || idx === 3) && (
                          <div style={{ width: '100%', height: 100, borderRadius: 6, background: '#EEF1FA', marginBottom: 12, overflow: 'hidden' }}>
                             <div style={{ width: '100%', height: '100%', background: '#D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                               <span style={{ fontSize: '1.5rem' }}>📷</span>
                             </div>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6 }}>
                             <span>🗨</span> {row.lastUpdated}
                          </span>
                          <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, fontFamily: "inherit" }}>{row.owner}</div>
                        </div>
                      </div>
                    ))}
                    
                    {col.title === 'Confirmed' && [
                      { name: 'VIAJE A FINLANDIA - COAG', date: 'May 23 - 31, 2026', updated: '2026/02/26, 16:16' },
                      { name: 'VIAJE A FINLANDIA JAVIER Y SUS..', date: 'Aug 22 - 31, 2025', updated: '2025/08/22, 15:39' },
                    ].map((row, idx) => (
                      <div key={idx} style={{ background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB', padding: 16, marginBottom: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit', letterSpacing: '0.01em' }}>{row.name}</div>
                          <button style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: 0, fontSize: '1rem', lineHeight: 1 }}>⋮</button>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                          <span>📅</span> {row.date}
                        </div>
                        <div style={{ width: '100%', height: 100, borderRadius: 6, background: '#EEF1FA', marginBottom: 12, overflow: 'hidden' }}>
                           <div style={{ width: '100%', height: '100%', background: '#D1D5DB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                             <span style={{ fontSize: '1.5rem' }}>📷</span>
                           </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', color: '#9CA3AF', display: 'flex', alignItems: 'center', gap: 6 }}>
                             <span>🗨</span> {row.updated}
                          </span>
                          <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, fontFamily: "inherit" }}>A</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : activeCategory === "archived" ? (
          <>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0, letterSpacing: '-0.01em' }}>Archived Itineraries</h1>
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24, minHeight: '60vh' }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem', width: '70%' }}>Name</th>
                    <th style={{ padding: "16px", textAlign: "right", fontWeight: 600, color: "#6B7280", fontFamily: "inherit", fontSize: '0.8rem', paddingRight: 60 }}>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {ARCHIVED_DATA.map((row, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}
                      onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                      onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                    >
                      <td style={{ padding: "16px", color: "#4B5563", fontFamily: "inherit" }}>
                        {row.name}
                      </td>
                      <td style={{ padding: "16px", color: "#6B7280", fontFamily: "inherit", textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 32 }}>
                          <span>{row.date}</span>
                          <button style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', fontSize: '1.1rem', padding: 0 }}>⋮</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {CATEGORIES.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>

      <AnimatePresence>
        {isImportModalOpen && <SmartImportModal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} />}
      </AnimatePresence>
    </DashboardShell>
  )
}
