import { useState } from "react"
import { DashboardShell } from "../components/DashboardShell"

const CATEGORIES = [
  { id: "resource-list",     label: "Resource List" },
  { id: "resource-calendar", label: "Resource Calendar" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 700 : 500, color: active ? "#111827" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

function StepIcon({ children, bg, border }) {
  return (
    <div style={{ width: 96, height: 96, borderRadius: "50%", background: bg, border: `1px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, fontSize: "2.5rem" }}>
      {children}
    </div>
  )
}

import { AnimatePresence } from "framer-motion"

export default function InventoryPage() {
  const [activeCategory, setActiveCategory] = useState("resource-list")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "48px 24px 24px" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                  {cat.label}
                  {active && <span style={{ color: "#9CA3AF", fontSize: "0.72rem" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px" }}>
        {activeCategory === "resource-list" ? (
          <div style={{ maxWidth: 960, margin: "0 auto" }}>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", marginBottom: 24 }}>Resource list</h1>

            {/* Search */}
            <div style={{ position: "relative", marginBottom: 24 }}>
              <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
              <input placeholder="Search" style={{ width: "100%", height: 44, paddingLeft: 38, paddingRight: 14, border: "1.5px solid #E5E7EB", borderRadius: 4, background: "#fff", fontFamily: "inherit", fontSize: "0.82rem", outline: "none", boxSizing: "border-box" }} />
            </div>

            <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              {/* Toolbar */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 24, borderBottom: "1px solid #E5E7EB" }}>
                <h2 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 400, color: "#1F2937", margin: 0 }}>Resources</h2>
                <button onClick={() => setIsCreateModalOpen(true)} style={{ height: 36, padding: "0 16px", borderRadius: 4, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                  + Create New resource
                </button>
              </div>

              {/* Table headers */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "12px 16px", borderBottom: "1px solid #E5E7EB", background: "#F9FAFB" }}>
                {["Resource name","Quantity","Capacity"].map((h, i) => (
                  <div key={h} style={{ fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, color: "#6B7280", textAlign: i === 0 ? "left" : "center" }}>{h}</div>
                ))}
              </div>

              {/* Empty state */}
              <div style={{ padding: 48, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                <h3 style={{ fontFamily: "inherit", fontSize: "1.25rem", fontWeight: 700, color: "#1F2937", marginBottom: 8 }}>Welcome to Inventory!</h3>
                <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#6B7280", marginBottom: 48, maxWidth: 420 }}>
                  Using resources helps you to manage room inventory across trips and packages.
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 32, marginBottom: 48, width: "100%", maxWidth: 700 }}>
                  {[
                    { icon: "🏠", bg: "#F0FDFA", border: "#CCFBF1", title: "Create a resource", desc: "Describe your resource and define if it can be shared among bookings." },
                    { icon: "→", arrow: true },
                    { icon: "🗺", bg: "#E0F2FE", border: "#BAE6FD", title: "Connect resources to a trip", desc: "Attach your resource to any packages created within your trips." },
                    { icon: "→", arrow: true },
                    { icon: "📅", bg: "#F3F4F6", border: "#E5E7EB", title: "Manage resource availability", desc: "View resources by type, including quantity and capacity." },
                  ].map((step, i) => (
                    step.arrow ? (
                      <span key={i} style={{ fontSize: "1.25rem", color: "#9CA3AF" }}>→</span>
                    ) : (
                      <div key={i} style={{ flex: 1, maxWidth: 200, display: "flex", flexDirection: "column", alignItems: "center" }}>
                        <StepIcon bg={step.bg} border={step.border}>{step.icon}</StepIcon>
                        <h4 style={{ fontFamily: "inherit", fontWeight: 700, fontSize: "0.82rem", color: "#1F2937", marginBottom: 8, textAlign: "center" }}>{step.title}</h4>
                        <p style={{ fontFamily: "inherit", fontSize: "0.72rem", color: "#6B7280", textAlign: "center", lineHeight: 1.5 }}>{step.desc}</p>
                      </div>
                    )
                  ))}
                </div>

                <button style={{ height: 40, padding: "0 24px", border: "1.5px solid #0EA5B7", borderRadius: 4, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                  ▶ Watch It Work
                </button>
              </div>
            </div>
          </div>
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

      {/* Modals */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
             <div style={{ width: 600, background: "#fff", borderRadius: 12, display: "flex", flexDirection: "column", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 32px", borderBottom: "1px solid #E5E7EB" }}>
                   <h2 style={{ fontSize: "1.25rem", fontWeight: 600, color: "#4B5563", margin: 0, fontFamily: "inherit" }}>Create a new resource</h2>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ background: "none", border: "none", fontSize: "1.5rem", color: "#9CA3AF", cursor: "pointer" }}>✕</button>
                </div>
                
                <div style={{ padding: "32px", overflowY: "auto", maxHeight: "70vh" }}>
                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Resource type</label>
                      <div style={{ fontSize: "0.95rem", color: "#4B5563", fontWeight: 600 }}>Accommodation</div>
                   </div>

                   <div style={{ background: "#F0FDFA", border: "1.5px solid #0EA5B7", borderRadius: 6, padding: 16, display: "flex", gap: 12, marginBottom: 24 }}>
                      <div style={{ color: "#0EA5B7", fontSize: "1.1rem" }}>ⓘ</div>
                      <div style={{ fontSize: "0.85rem", color: "#4B5563", lineHeight: 1.5 }}>
                         Rooms are booked for the full trip duration. E.g. a trip from Aug 1-4 blocks a room Aug 1 with a checkout on Aug 4. It's available for new bookings on Aug 4. <a href="#" style={{ color: "#0EA5B7", textDecoration: "underline" }}>Learn more</a>
                      </div>
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Resource name</label>
                      <input placeholder="e.g. Nuqui lodge - Double rooms" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }} />
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Quantity</label>
                      <input placeholder="Number of rooms" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }} />
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#6B7280", fontWeight: 600, marginBottom: 8 }}>Capacity</label>
                      <input placeholder="Max. number of participants per room" style={{ width: "100%", height: 42, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, outline: "none", fontSize: "0.85rem", color: "#4B5563", boxSizing: "border-box", fontFamily: "inherit" }} />
                   </div>

                   <div style={{ marginBottom: 8 }}>
                      <label style={{ display: "block", fontSize: "0.85rem", color: "#4B5563", marginBottom: 12 }}>Can this room be shared between participants from different bookings (dorm style)?</label>
                      <div style={{ display: "flex", border: "1px solid #E5E7EB", borderRadius: 6, width: "fit-content", overflow: "hidden" }}>
                         <button style={{ padding: "8px 20px", background: "#fff", color: "#4B5563", border: "none", fontSize: "0.85rem", cursor: "pointer" }}>Yes</button>
                         <button style={{ padding: "8px 20px", background: "#E5E7EB", color: "#4B5563", border: "none", borderLeft: "1px solid #E5E7EB", fontSize: "0.85rem", cursor: "pointer" }}>No</button>
                      </div>
                   </div>
                </div>

                <div style={{ padding: "20px 32px", borderTop: "1px solid #E5E7EB", display: "flex", justifyContent: "space-between", background: "#F9FAFB" }}>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ height: 40, padding: "0 24px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Cancel</button>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ height: 40, padding: "0 32px", background: "#22C55E", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Create</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

    </DashboardShell>
  )
}
