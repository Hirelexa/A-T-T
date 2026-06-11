import { useState, useRef, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { AnimatePresence } from "framer-motion"

const CATEGORIES = [
  { id: "opportunities", label: "Opportunities" },
  { id: "contacts",      label: "Contacts" },
  { id: "fields",        label: "Fields" },
  { id: "email-settings",label: "Email Settings" },
]

const COLUMNS = [
  { id: "new",    label: "New",               count: 9, bg: "#E0F2FE", color: "#0EA5B7" },
  { id: "shared", label: "Itinerary Shared",  count: 0, bg: "#FFEDD5", color: "#F97316" },
  { id: "booked", label: "Booked",            count: 8, bg: "#DCFCE7", color: "#22C55E" },
  { id: "lost",   label: "Lost",              count: 0, bg: "#FEE2E2", color: "#EF4444" },
]

const BOARD_DATA = {
  new: [
    { email: "aartchitectours@gmail.com", title: "MARRUECOS : Earthen Architecture & Heritage", lastActivity: "Yesterday at 17:34", created: "2026/06/10", avatar: "a" },
    { email: "paul@cpna-uk.com", title: "South of France : Modern & Contemporary Architecture", lastActivity: "15 days ago", created: "2026/05/27", avatar: "p" },
    { email: "atto@apm-inc.com", title: "Architecture trip to China :", lastActivity: "22 days ago", created: "2026/05/20", avatar: "a" },
    { email: "ahugue@artchitectours.com", title: "Le Corbusier Route : France and Switzerland", lastActivity: "", created: "", avatar: "a" }
  ],
  shared: [],
  booked: [
    { email: "lauoncel948@gmail.com", title: "South of France : Major Figures of Modern & Contemporary Architecture", lastActivity: "2 months ago", created: "2026/04/09", avatar: "l" },
    { email: "crferrer@arquiqpro.com", title: "South of France : Modern & Contemporary Architecture", lastActivity: "22 days ago", created: "2026/04/08", avatar: "c" },
    { email: "Sophie Godin godin", title: "South of France : Major Figures of Modern & Contemporary Architecture", lastActivity: "2 months ago", created: "2026/04/02", avatar: "s" },
    { email: "Florian MASSOT", title: "Architectural trip to...", lastActivity: "", created: "", avatar: "f" }
  ],
  lost: []
}

const CONTACTS_DATA = [
  { id: 1, firstName: "LUIS", lastName: "SEGUNDO", email: "lsegund01@gmail.com", trips: 1, amount: "€4,825.00", lastBooked: "2026/06/10", status: "Customer", created: "2026/06/10", source: "Booking Confirmation" },
  { id: 2, firstName: "JOSE LUIS", lastName: "SANCHEZ", email: "arkisanchez1@gmail.com", trips: 1, amount: "€9,650.00", lastBooked: "2026/06/10", status: "Customer", created: "2026/06/12", source: "Booking Confirmation" },
  { id: 3, firstName: "Not added", lastName: "Not added", email: "aartchitectours@gmail.com", trips: "-", amount: "-", lastBooked: "-", status: "Lead", created: "2026/06/10", source: "Brochure Download (Trip Page)" },
  { id: 4, firstName: "Desamparados", lastName: "Perez Mestre", email: "963515582@telefonica.net", trips: 1, amount: "€2,860.00", lastBooked: "2026/06/05", status: "Customer", created: "2026/06/05", source: "Booking Confirmation" },
  { id: 5, firstName: "Rafael", lastName: "Muguruza Gambarona", email: "rafaelmuguruza@coav.es", trips: 1, amount: "€5,720.00", lastBooked: "2026/06/05", status: "Customer", created: "2026/06/05", source: "Booking Confirmation" },
  { id: 6, firstName: "Patricia", lastName: "AMELA WEBER", email: "pa1@coag.es", trips: 1, amount: "€2,572.00", lastBooked: "2026/05/29", status: "Customer", created: "2026/05/29", source: "Booking Confirmation" },
]

const CONTACT_FIELDS = [
  { name: "Preferred Activities", type: "Checkboxes", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Preferred Destinations", type: "Checkboxes", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Preferred Communication Method", type: "Checkboxes", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Address Line 2", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Address Line 1", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Address: Postal Code", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Address: State/Region", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Address: City", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Address: Country", type: "Country", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Company Name", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Phone Number", type: "Phone Number", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Email", type: "Email", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Last Name", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "First Name", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
]

const OPPORTUNITY_FIELDS = [
  { name: "Potential Value", type: "Number", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Interested in Having a Call", type: "Dropdown", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Additional Information", type: "Paragraph Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Preferred Trip Length", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Preferred Trip Dates", type: "Text Answer", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Number of Travellers", type: "Number", createdBy: "WT", updated: "2026/03/24, 00:21" },
  { name: "Budget", type: "Number", createdBy: "WT", updated: "2026/03/24, 00:21" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 700 : 500, color: active ? "#111827" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
}

function Dropdown({ isOpen, onClose, children, style }) {
  const ref = useRef()
  useEffect(() => {
    const handleClick = (e) => {
      if (isOpen && ref.current && !ref.current.contains(e.target)) {
        onClose()
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [isOpen, onClose])

  if (!isOpen) return null
  return (
    <div ref={ref} onClick={e => e.stopPropagation()} style={{ position: "absolute", top: "100%", left: 0, marginTop: 8, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 10px 25px rgba(0,0,0,0.1)", zIndex: 50, ...style }}>
      {children}
    </div>
  )
}

export default function CRMPage() {
  const navigate = useNavigate()
  const [activeCategory, setActiveCategory] = useState("fields")
  const [view, setView] = useState("board")
  
  // Opportunities / Contacts Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  
  // Contacts
  const [selectedContactId, setSelectedContactId] = useState(null)
  
  // Fields
  const [fieldsTab, setFieldsTab] = useState("contacts") // 'contacts' | 'opportunities'
  const [isCreateFieldModalOpen, setIsCreateFieldModalOpen] = useState(false)
  const [fieldModalErrors, setFieldModalErrors] = useState({ name: false, type: false })
  const [newFieldData, setNewFieldData] = useState({ name: "", type: "" })
  
  const [activeDropdown, setActiveDropdown] = useState(null)

  const selectedContact = CONTACTS_DATA.find(c => c.id === selectedContactId)

  const toggleDropdown = (id, e) => {
    e.stopPropagation()
    setActiveDropdown(activeDropdown === id ? null : id)
  }

  const handleCreateField = () => {
    const errors = { name: !newFieldData.name.trim(), type: !newFieldData.type }
    setFieldModalErrors(errors)
    if (!errors.name && !errors.type) {
      setIsCreateFieldModalOpen(false)
      setNewFieldData({ name: "", type: "" })
      setFieldModalErrors({ name: false, type: false })
    }
  }

  const closeFieldModal = () => {
    setIsCreateFieldModalOpen(false)
    setNewFieldData({ name: "", type: "" })
    setFieldModalErrors({ name: false, type: false })
  }

  // --- RENDERING DETAIL VIEW ---
  if (selectedContact) {
    return (
      <DashboardShell>
        {/* Contact Details Full Page View */}
        <main style={{ flex: 1, display: "flex", overflow: "hidden", background: "#fff", fontFamily: "inherit" }}>
          
          {/* Left Sidebar Profile */}
          <div style={{ width: 340, flexShrink: 0, borderRight: "1px solid #E5E7EB", background: "#F9FAFB", display: "flex", flexDirection: "column", overflowY: "auto" }}>
            
            {/* Header */}
            <div style={{ padding: 24, borderBottom: "1px solid #E5E7EB" }}>
              <button onClick={() => setSelectedContactId(null)} style={{ background: "none", border: "none", color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: 0, marginBottom: 24 }}>
                ← Contacts
              </button>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#fff", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem", fontWeight: 700, color: "#6B7280" }}>
                    {selectedContact.firstName !== "Not added" ? selectedContact.firstName[0] + selectedContact.lastName[0] : "NA"}
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, color: "#111827", textTransform: "uppercase" }}>
                      {selectedContact.firstName} {selectedContact.lastName}
                    </h2>
                    <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>{selectedContact.email}</p>
                  </div>
                </div>
                <button style={{ background: "none", border: "none", fontSize: "1.2rem", color: "#6B7280", cursor: "pointer", padding: 0 }}>⋮</button>
              </div>
            </div>

            {/* Accordions */}
            <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 24 }}>
              
              {/* Overview (Expanded) */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Overview
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "140px 1fr", gap: "12px 16px", fontSize: "0.85rem" }}>
                  <span style={{ color: "#6B7280" }}>Status</span>
                  <span style={{ color: "#111827" }}>{selectedContact.status}</span>
                  
                  <span style={{ color: "#6B7280" }}>Number of Trips</span>
                  <span style={{ color: "#111827" }}>{selectedContact.trips}</span>
                  
                  <span style={{ color: "#6B7280" }}>Type</span>
                  <span style={{ color: "#111827" }}>Participant</span>
                  
                  <span style={{ color: "#6B7280" }}>Amount Booked</span>
                  <span style={{ color: "#111827", fontWeight: 600 }}>{selectedContact.amount}</span>
                  
                  <span style={{ color: "#6B7280" }}>Last Booked at</span>
                  <span style={{ color: "#111827" }}>{selectedContact.lastBooked}</span>
                  
                  <span style={{ color: "#6B7280" }}>Created at</span>
                  <span style={{ color: "#111827" }}>{selectedContact.created}</span>
                  
                  <span style={{ color: "#6B7280" }}>Source</span>
                  <span style={{ color: "#111827" }}>{selectedContact.source}</span>
                  
                  <span style={{ color: "#6B7280" }}>Tags</span>
                  <span style={{ color: "#0EA5B7", cursor: "pointer" }}>+ Add tag</span>
                </div>
              </div>

              {/* Collapsed sections */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}><span style={{ fontSize: "0.7rem" }}>▶</span> Contact Details</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}><span style={{ fontSize: "0.7rem" }}>▶</span> Interested Trips</div>

              {/* Additional Information (Expanded) */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}>
                  <span style={{ fontSize: "0.7rem" }}>▼</span> Additional Information
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: "0.85rem" }}>
                  <div>
                    <div style={{ color: "#6B7280", marginBottom: 4 }}>Preferred Activities</div>
                    <div style={{ color: "#111827" }}>—</div>
                  </div>
                  <div>
                    <div style={{ color: "#6B7280", marginBottom: 4 }}>Preferred Communication Method</div>
                    <div style={{ color: "#111827" }}>—</div>
                  </div>
                  <div>
                    <div style={{ color: "#6B7280", marginBottom: 4 }}>Preferred Destinations</div>
                    <div style={{ color: "#111827" }}>—</div>
                  </div>
                </div>
              </div>
              
              <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 600, fontSize: "0.85rem", color: "#4B5563" }}><span style={{ fontSize: "0.7rem" }}>▶</span> Notes</div>

            </div>
          </div>

          {/* Right Main Content */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {/* Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #E5E7EB", padding: "0 24px" }}>
              <button style={{ padding: "20px 0", marginRight: 32, background: "none", border: "none", borderBottom: "2px solid #0EA5B7", color: "#0EA5B7", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer" }}>Activity</button>
              <button style={{ padding: "20px 0", marginRight: 32, background: "none", border: "none", color: "#6B7280", fontWeight: 500, fontSize: "0.9rem", cursor: "pointer" }}>Messages</button>
              <button style={{ padding: "20px 0", background: "none", border: "none", color: "#6B7280", fontWeight: 500, fontSize: "0.9rem", cursor: "pointer" }}>Trips</button>
            </div>

            {/* Content Body */}
            <div style={{ padding: 32, flex: 1, overflowY: "auto" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 600, color: "#4B5563" }}>Activity</h3>
                <button style={{ height: 36, padding: "0 16px", border: "1px solid #0EA5B7", borderRadius: 8, background: "#fff", color: "#0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Actions <span style={{ fontSize: "0.6rem" }}>▼</span>
                </button>
              </div>

              {/* Timeline Items */}
              <div style={{ position: "relative", paddingLeft: 32 }}>
                {/* Vertical line connecting items */}
                <div style={{ position: "absolute", left: 15, top: 20, bottom: 0, width: 2, background: "#E5E7EB" }} />

                {/* Item 1 */}
                <div style={{ position: "relative", marginBottom: 24 }}>
                  <div style={{ position: "absolute", left: -32, top: 0, width: 32, display: "flex", justifyContent: "center" }}>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#F3F4F6", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", color: "#6B7280", zIndex: 2 }}>👤</div>
                  </div>
                  <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
                    <div style={{ fontSize: "0.85rem", color: "#4B5563" }}>
                      <strong>Contact created</strong> by WeTravel from Booking Confirmation
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#9CA3AF", whiteSpace: "nowrap" }}>Today at 01:35</div>
                  </div>
                </div>

                {/* Item 2 */}
                <div style={{ position: "relative", marginBottom: 32 }}>
                  <div style={{ position: "absolute", left: -32, top: 0, width: 32, display: "flex", justifyContent: "center" }}>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#F3F4F6", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", color: "#6B7280", zIndex: 2 }}>📄</div>
                  </div>
                  <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: "16px 20px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 12 }}>
                      <div style={{ fontSize: "0.85rem", color: "#4B5563", lineHeight: 1.5 }}>
                        <strong>Booking confirmed</strong> by {selectedContact.firstName} {selectedContact.lastName} (Buyer) for <span style={{ color: "#0EA5B7", cursor: "pointer" }}>Architecture trip to China :</span>
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "#9CA3AF", whiteSpace: "nowrap" }}>Today at 01:35</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: "0.85rem", color: "#6B7280" }}>
                      <div>Paid <strong style={{ color: "#4B5563" }}>€1,250.00</strong></div>
                      <div>Total <strong style={{ color: "#4B5563" }}>€9,650.00</strong></div>
                      <div>Outstanding <strong style={{ color: "#4B5563" }}>€8,400.00</strong></div>
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: "0.85rem", color: "#D1D5DB", fontWeight: 500, paddingLeft: 4 }}>No more activities</div>
              </div>
            </div>
            
            {/* Help Chat floating button */}
            <div style={{ position: "absolute", bottom: 24, right: 24, width: 48, height: 48, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", boxShadow: "0 4px 12px rgba(14,165,183,0.3)", cursor: "pointer" }}>
               💬
               <div style={{ position: "absolute", top: -4, right: -4, background: "#EF4444", color: "#fff", fontSize: "0.65rem", fontWeight: 700, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
            </div>

          </div>

        </main>
      </DashboardShell>
    )
  }

  // --- RENDERING MAIN VIEWS ---
  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={s.sidebarBtn(active)}>
                  {cat.label}
                  {active && <span style={{ color: "#6B7280" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      {/* Main Container */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", display: "flex", flexDirection: "column", overflow: "hidden", background: "#F9FAFB" }}>
        
        {activeCategory === "opportunities" ? (
          <div style={{ background: "#fff", padding: 24, borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Opportunities</h1>
              </div>
              <button onClick={() => setIsCreateModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                Create Opportunity
              </button>
            </div>

            {/* Action Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
              <div style={{ position: "relative", flex: 1 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search by name, email, or phone" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} />
              </div>
              <button style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                More Actions <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
              </button>
              <button style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontWeight: 500 }}>
                Settings
              </button>
            </div>

            {/* Action Row 2 (Filters) */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                <button style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: "#0EA5B7" }}>↓↑</span> Date created: Latest <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                </button>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('trips', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    Trips <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                  </button>
                  <Dropdown isOpen={activeDropdown === 'trips'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 16 }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Trip</h3>
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                      <div style={{ padding: '12px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: '#9CA3AF' }}>
                        Please select trips <span style={{ color: '#0EA5B7', fontSize: '0.7rem' }}>▲</span>
                      </div>
                      <div style={{ position: 'relative', borderBottom: '1px solid #E5E7EB' }}>
                         <span style={{ position: 'absolute', left: 14, top: 10, color: '#0EA5B7' }}>🔍</span>
                         <input placeholder="Search" style={{ width: '100%', height: 38, border: 'none', outline: 'none', paddingLeft: 38, fontSize: '0.85rem', fontFamily: 'inherit' }} />
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                         {["Viaje a Barcelona - Congreso UIA - COACTFE", "Planète Architecture_Islande", "South of France : Modern & Contemporary Architecture", "Architecture trip to China :"].map((trip, idx) => (
                           <label key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                              <input type="checkbox" style={{ width: 16, height: 16, marginTop: 2 }} />
                              <span>{trip}</span>
                           </label>
                         ))}
                      </div>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('assignedTo', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    Assigned To <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                  </button>
                  <Dropdown isOpen={activeDropdown === 'assignedTo'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Assigned To</h3>
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                      <div style={{ padding: '12px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: '#9CA3AF' }}>
                        Please select assignees <span style={{ color: '#0EA5B7', fontSize: '0.7rem' }}>▲</span>
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                         {["Unassigned", "Artchitectours", "Only View", "Artchitectours Travel", "Mattia - WeTravel"].map((assignee, idx) => (
                           <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                              <input type="checkbox" style={{ width: 16, height: 16 }} />
                              <span>{assignee}</span>
                           </label>
                         ))}
                      </div>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                  </Dropdown>
                </div>

                <div style={{ position: 'relative' }}>
                  <button onClick={(e) => toggleDropdown('moreFilters', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ color: "#0EA5B7" }}>⧖</span> More Filters
                    <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#0EA5B7", color: "#fff", fontSize: "0.75rem", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>1</span>
                  </button>
                  <Dropdown isOpen={activeDropdown === 'moreFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 20 }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>More Filters</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                       <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}>
                          <input type="checkbox" checked readOnly style={{ width: 16, height: 16, accentColor: '#0EA5B7' }} /> Opportunity status <span style={{ color: '#9CA3AF' }}>ⓘ</span>
                       </label>
                       <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                          <option>Active only</option>
                       </select>
                       <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Created at</label>
                       <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Last activity</label>
                       <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Tags</label>
                       <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Sources</label>
                    </div>
                    <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                  </Dropdown>
                </div>

                <button style={{ background: "none", border: "none", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer" }}>Clear filters</button>
              </div>

              {/* Board / List toggle */}
              <div style={{ display: "inline-flex", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
                {[["board","⊞ Board"],["list","☷ List"]].map(([v, label]) => (
                  <button key={v} onClick={() => setView(v)} style={{ padding: "0 16px", height: 42, fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", borderLeft: v === "list" ? "1px solid #E5E7EB" : "none", cursor: "pointer", background: view === v ? "#0EA5B7" : "#fff", color: view === v ? "#fff" : "#9CA3AF" }}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Kanban Board Area */}
            <div style={{ flex: 1, overflowX: "auto" }}>
              <div style={{ display: "flex", gap: 16, height: "100%", minWidth: "max-content", alignItems: 'flex-start' }}>
                {COLUMNS.map(col => (
                  <div key={col.id} style={{ width: 340, display: "flex", flexDirection: "column" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                      <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 4, background: col.bg, color: col.color, fontSize: "0.75rem", fontWeight: 600, fontFamily: "inherit" }}>
                        {col.label}
                      </span>
                      {col.count !== null && <span style={{ fontSize: "0.85rem", color: "#6B7280", fontFamily: "inherit", fontWeight: 600 }}>{col.count}</span>}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                       {BOARD_DATA[col.id]?.map((card, i) => (
                         <div key={i} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, padding: 16, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                            <div style={{ fontSize: '0.85rem', color: '#4B5563', fontWeight: 600, marginBottom: 12, lineHeight: 1.4, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                               <span style={{ color: '#0EA5B7', fontSize: '0.5rem', marginTop: 4 }}>●</span>
                               <span>
                                 {card.email} - <br />{card.title}
                               </span>
                            </div>
                            {card.lastActivity && (
                              <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginBottom: 12 }}>
                                Last activity: {card.lastActivity}
                              </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                               <div style={{ fontSize: '0.75rem', color: '#E5E7EB' }}>
                                 {card.created && `Created: ${card.created}`}
                               </div>
                               <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#F3F4F6", color: "#9CA3AF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, fontFamily: "inherit", border: '1px solid #E5E7EB' }}>
                                 {card.avatar ? '👤' : ''}
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : activeCategory === "contacts" ? (
          <div style={{ background: "#fff", padding: "24px 0 0 0", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, padding: "0 24px", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: 0 }}>Contacts</h1>
              </div>
              <button style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                Create Contact
              </button>
            </div>

            {/* Action Row 1 */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16, padding: "0 24px" }}>
              <div style={{ position: "relative", flex: 1 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search by name, email, or phone" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} />
              </div>
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsActions', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#0EA5B7", cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                  More Actions <span style={{ fontSize: '0.7rem' }}>▲</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsActions'} onClose={() => setActiveDropdown(null)} style={{ width: 160, right: 0, left: 'auto' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', padding: '8px 0' }}>
                    <button style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Columns</button>
                    <button style={{ background: 'none', border: 'none', textAlign: 'left', padding: '10px 16px', fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer', fontFamily: 'inherit' }}>Export Contacts</button>
                  </div>
                </Dropdown>
              </div>
            </div>

            {/* Action Row 2 (Filters) */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "0 24px", marginBottom: 20 }}>
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsTrips', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Trips <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▲</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsTrips'} onClose={() => setActiveDropdown(null)} style={{ width: 340, padding: 16 }}>
                  <h3 style={{ margin: '0 0 16px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Trip</h3>
                  <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
                    <div style={{ padding: '12px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', color: '#9CA3AF' }}>
                      Please select trips <span style={{ color: '#0EA5B7', fontSize: '0.7rem' }}>▲</span>
                    </div>
                    <div style={{ position: 'relative', borderBottom: '1px solid #E5E7EB' }}>
                       <span style={{ position: 'absolute', left: 14, top: 10, color: '#0EA5B7' }}>🔍</span>
                       <input placeholder="Search" style={{ width: '100%', height: 38, border: 'none', outline: 'none', paddingLeft: 38, fontSize: '0.85rem', fontFamily: 'inherit' }} />
                    </div>
                    <div style={{ maxHeight: 200, overflowY: 'auto', padding: 8 }}>
                       {["Viaje a Barcelona - Congreso UIA - COACTFE", "Planète Architecture_Islande", "South of France : Modern & Contemporary Architecture", "Architecture trip to China :"].map((trip, idx) => (
                         <label key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '8px', cursor: 'pointer', fontSize: '0.85rem', color: '#4B5563' }}>
                            <input type="checkbox" style={{ width: 16, height: 16, marginTop: 2 }} />
                            <span>{trip}</span>
                         </label>
                       ))}
                    </div>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsAmount', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Amount Booked <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsAmount'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Amount Booked</h3>
                    <button onClick={() => setActiveDropdown(null)} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                       <option>Is Greater Than</option>
                    </select>
                    <input placeholder="Enter Value" style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsStatus', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Status <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsStatus'} onClose={() => setActiveDropdown(null)} style={{ width: 280, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filter by Status</h3>
                    <button onClick={() => setActiveDropdown(null)} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                    <select style={{ width: '100%', height: 40, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, background: '#fff', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }}>
                       <option>Please select status</option>
                       <option>Lead</option>
                       <option>Customer</option>
                    </select>
                  </div>
                </Dropdown>
              </div>

              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('contactsMore', e)} style={{ height: 42, padding: "0 14px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: "#0EA5B7" }}>⧖</span> More Filters <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'contactsMore'} onClose={() => setActiveDropdown(null)} style={{ width: 260, padding: 20 }}>
                  <h3 style={{ margin: '0 0 20px 0', fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>More Filters</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Created at</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Source</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Last Booked at</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Tags</label>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <button style={{ background: "none", border: "none", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer" }}>Clear filters</button>
            </div>

            {/* Table Area */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto", borderTop: "1px solid #E5E7EB", paddingBottom: 16 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    {["First Name ▼", "Last Name ▼", "Email ▼", "Number of Trips", "Amount Booked ▼", "Last Booked at ▼", "Status ▼", "Created at ▼", "Source"].map((h, i) => (
                      <th key={i} style={{ padding: "14px 16px", textAlign: "left", fontWeight: 600, color: "#6B7280", fontFamily: "inherit" }}>{h}</th>
                    ))}
                    <th style={{ padding: "14px 16px", textAlign: "right" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {CONTACTS_DATA.map((row, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #E5E7EB", position: "relative" }}
                      onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                      onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                    >
                      <td style={{ padding: "14px 16px", color: row.firstName === "Not added" ? "#9CA3AF" : "#4B5563" }}>{row.firstName}</td>
                      <td style={{ padding: "14px 16px", color: row.lastName === "Not added" ? "#9CA3AF" : "#4B5563" }}>{row.lastName}</td>
                      <td style={{ padding: "14px 16px", color: "#4B5563" }}>{row.email}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.trips}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.amount}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.lastBooked}</td>
                      <td style={{ padding: "14px 16px" }}>
                        {row.status === "Customer" ? (
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 4, background: "#DCFCE7", color: "#16A34A", fontSize: "0.75rem", fontWeight: 600 }}>Customer</span>
                        ) : (
                          <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 4, background: "#E0F2FE", color: "#0284C7", fontSize: "0.75rem", fontWeight: 600 }}>Lead</span>
                        )}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.created}</td>
                      <td style={{ padding: "14px 16px", color: "#9CA3AF" }}>{row.source}</td>
                      <td style={{ padding: "14px 16px", textAlign: "right" }}>
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <button onClick={(e) => toggleDropdown(`rowMenu-${row.id}`, e)} style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: "4px 8px", fontSize: "1.1rem" }}>⋮</button>
                          <Dropdown isOpen={activeDropdown === `rowMenu-${row.id}`} onClose={() => setActiveDropdown(null)} style={{ right: 0, left: 'auto', width: 140 }}>
                             <button onClick={() => { setSelectedContactId(row.id); setActiveDropdown(null) }} style={{ width: "100%", textDecoration: "none", background: "none", border: "none", padding: "12px 16px", textAlign: "left", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", fontFamily: "inherit" }}>
                               View Details
                             </button>
                          </Dropdown>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Pagination */}
            <div style={{ borderTop: "1px solid #E5E7EB", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff" }}>
               <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>1 - 25 of 206 contacts</div>
               <div style={{ display: "flex", gap: 8 }}>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #0EA5B7", background: "#fff", color: "#0EA5B7", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>1</button>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>2</button>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>3</button>
                 <span style={{ display: "flex", alignItems: "center", padding: "0 4px", color: "#9CA3AF" }}>...</span>
                 <button style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>11</button>
                 <button style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer" }}>Next</button>
               </div>
               <button style={{ height: 32, padding: "0 12px", border: "1px solid #E5E7EB", background: "#fff", color: "#4B5563", borderRadius: 6, fontSize: "0.85rem", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                 25 per page <span style={{ color: "#9CA3AF", fontSize: '0.7rem' }}>▼</span>
               </button>
            </div>
          </div>
        ) : activeCategory === "fields" ? (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", display: "flex", flexDirection: "column", height: "100%", overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ padding: "24px 24px 0" }}>
              <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#4B5563", margin: "0 0 8px 0" }}>Fields</h1>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>Create and manage the fields that appear in contacts and opportunities.</p>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", padding: "0 24px", borderBottom: "1px solid #E5E7EB", marginTop: 24, gap: 32 }}>
              <button onClick={() => setFieldsTab("contacts")} style={{ background: "none", border: "none", borderBottom: fieldsTab === "contacts" ? "2px solid #0EA5B7" : "2px solid transparent", color: fieldsTab === "contacts" ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>Contacts</button>
              <button onClick={() => setFieldsTab("opportunities")} style={{ background: "none", border: "none", borderBottom: fieldsTab === "opportunities" ? "2px solid #0EA5B7" : "2px solid transparent", color: fieldsTab === "opportunities" ? "#0EA5B7" : "#6B7280", fontWeight: 600, fontSize: "0.9rem", padding: "0 0 16px 0", cursor: "pointer", fontFamily: "inherit" }}>Opportunities</button>
            </div>

            {/* Actions */}
            <div style={{ padding: "24px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 240, maxWidth: 400 }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#0EA5B7" }}>🔍</span>
                <input placeholder="Search fields" style={{ width: "100%", height: 42, paddingLeft: 38, paddingRight: 14, border: "1px solid #E5E7EB", borderRadius: 8, fontFamily: "inherit", fontSize: "0.85rem", outline: "none", background: "#fff", boxSizing: "border-box", color: "#4B5563" }} />
              </div>
              
              <div style={{ position: 'relative' }}>
                <button onClick={(e) => toggleDropdown('fieldsFilters', e)} style={{ height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 8, background: "#fff", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  Filters <span style={{ color: "#0EA5B7", fontSize: '0.7rem' }}>▼</span>
                </button>
                <Dropdown isOpen={activeDropdown === 'fieldsFilters'} onClose={() => setActiveDropdown(null)} style={{ width: 260, padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                     <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>Filters</h3>
                     <button style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: '4px 10px', fontSize: '0.8rem', color: '#6B7280', cursor: 'pointer' }}>Clear All</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Type</label>
                     <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#4B5563', cursor: 'pointer' }}><input type="checkbox" style={{ width: 16, height: 16 }} /> Created by</label>
                  </div>
                  <button onClick={() => setActiveDropdown(null)} style={{ width: '100%', height: 40, background: '#22C55E', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Apply</button>
                </Dropdown>
              </div>

              <div style={{ flex: 1 }} />
              <button onClick={() => setIsCreateFieldModalOpen(true)} style={{ height: 40, padding: "0 20px", borderRadius: 8, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                + Add {fieldsTab === "contacts" ? "Contact" : "Opportunity"} Field
              </button>
            </div>

            {/* Table */}
            <div style={{ flex: 1, overflowX: "auto", overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Internal Field Name</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Type</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Created by ⓘ</th>
                    <th style={{ padding: "14px 24px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>Updated at</th>
                    <th style={{ padding: "14px 24px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {(fieldsTab === "contacts" ? CONTACT_FIELDS : OPPORTUNITY_FIELDS).map((f, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #E5E7EB" }}
                        onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                        onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                      <td style={{ padding: "14px 24px", color: "#4B5563" }}>{f.name}</td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{f.type}</td>
                      <td style={{ padding: "14px 24px" }}>
                         <div style={{ width: 28, height: 28, borderRadius: "50%", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", color: "#9CA3AF", background: "#fff", fontWeight: 600 }}>{f.createdBy}</div>
                      </td>
                      <td style={{ padding: "14px 24px", color: "#6B7280" }}>{f.updated}</td>
                      <td style={{ padding: "14px 24px", textAlign: "right" }}>
                        <button style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: 0 }}>⋮</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

      {/* Shared Create Opportunity Modal (Opportunities View) */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Create Opportunity</h2>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
                </div>
                <div style={{ marginBottom: 16 }}>
                   <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Contact <span style={{ color: '#F97316' }}>*</span></label>
                   <input placeholder="Search or create new contact" style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ marginBottom: 24 }}>
                   <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Opportunity Title <span style={{ color: '#F97316' }}>*</span></label>
                   <input placeholder="Enter opportunity title" style={{ width: '100%', height: 42, padding: '0 12px', border: '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                   <button onClick={() => setIsCreateModalOpen(false)} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                   <button style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Create Opportunity</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Fields Creation Modal */}
      <AnimatePresence>
        {isCreateFieldModalOpen && (
          <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999 }}>
             <div style={{ background: "#fff", borderRadius: 12, padding: 24, width: 440, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                   <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
                     Create {fieldsTab === "contacts" ? "Contact" : "Opportunity"} Field
                   </h2>
                   <button onClick={closeFieldModal} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#9CA3AF', cursor: 'pointer' }}>✕</button>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: fieldModalErrors.name ? '#F97316' : '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Internal field name <span style={{ color: '#F97316' }}>*</span></label>
                  <div style={{ position: "relative" }}>
                     <input 
                        value={newFieldData.name} 
                        onChange={e => { setNewFieldData({...newFieldData, name: e.target.value}); setFieldModalErrors({...fieldModalErrors, name: false}) }}
                        placeholder="Enter field name" 
                        style={{ width: '100%', height: 42, padding: '0 12px', border: fieldModalErrors.name ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563' }} />
                     <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: fieldModalErrors.name ? '#F97316' : "#9CA3AF", fontSize: "0.8rem" }}>40</span>
                  </div>
                  {fieldModalErrors.name && (
                    <div style={{ marginTop: 8, background: "#F97316", color: "#fff", display: "inline-block", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, position: "relative" }}>
                      <div style={{ position: "absolute", top: -4, left: 16, width: 8, height: 8, background: "#F97316", transform: "rotate(45deg)" }} />
                      Please enter an internal field name
                    </div>
                  )}
                </div>

                <div style={{ marginBottom: 24 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, color: fieldModalErrors.type ? '#F97316' : '#4B5563', marginBottom: 8, fontFamily: 'inherit' }}>Type <span style={{ color: '#F97316' }}>*</span></label>
                  <select 
                     value={newFieldData.type}
                     onChange={e => { setNewFieldData({...newFieldData, type: e.target.value}); setFieldModalErrors({...fieldModalErrors, type: false}) }}
                     style={{ width: '100%', height: 42, padding: '0 12px', border: fieldModalErrors.type ? '1.5px solid #F97316' : '1px solid #E5E7EB', borderRadius: 6, boxSizing: 'border-box', fontFamily: 'inherit', fontSize: '0.85rem', outline: 'none', color: '#4B5563', appearance: 'none' }}>
                     <option value="">Select type</option>
                     <option value="text">Text Answer</option>
                     <option value="paragraph">Paragraph Answer</option>
                     <option value="multiple">Multiple Choice</option>
                     <option value="dropdown">Dropdown</option>
                     <option value="checkboxes">Checkboxes</option>
                     <option value="date">Date</option>
                     <option value="phone">Phone Number</option>
                     <option value="country">Country</option>
                     <option value="file">File Upload</option>
                     <option value="number">Number</option>
                     <option value="email">Email</option>
                  </select>
                  {fieldModalErrors.type && (
                    <div style={{ marginTop: 8, background: "#F97316", color: "#fff", display: "inline-block", padding: "4px 8px", borderRadius: 4, fontSize: "0.75rem", fontWeight: 600, position: "relative" }}>
                      <div style={{ position: "absolute", top: -4, left: 16, width: 8, height: 8, background: "#F97316", transform: "rotate(45deg)" }} />
                      Please select a type
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                   <button onClick={closeFieldModal} style={{ height: 40, padding: '0 20px', background: '#fff', border: '1.5px solid #0EA5B7', color: '#0EA5B7', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                   <button onClick={handleCreateField} style={{ height: 40, padding: '0 20px', background: '#22C55E', border: 'none', color: '#fff', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Create Field</button>
                </div>
             </div>
          </div>
        )}
      </AnimatePresence>

    </DashboardShell>
  )
}
