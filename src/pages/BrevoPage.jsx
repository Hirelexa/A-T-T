import { useState, useEffect, useCallback } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import { brevoApi } from "../lib/api"
import ContactsTab from "./brevo/ContactsTab"
import ListsTab from "./brevo/ListsTab"
import SegmentsTab from "./brevo/SegmentsTab"
import CampaignsTab from "./brevo/CampaignsTab"
import FormsTemplatesTab from "./brevo/FormsTemplatesTab"
import AutomationsTab from "./brevo/AutomationsTab"
import TransactionalTab from "./brevo/TransactionalTab"
import { s as sharedStyles } from "./brevo/shared"

const SECTIONS = [
  { id: "home",           label: "Home" },
  { id: "crm",            label: "CRM" },
  { id: "marketing",      label: "Marketing" },
  { id: "automations",    label: "Automations" },
  { id: "transactional",  label: "Transactional" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500,
    color: active ? "#0EA5B7" : "#4B5563", background: active ? "#F3F4F6" : "transparent", border: "none",
    cursor: "pointer", textAlign: "left",
  }),
  card: {
    background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: "18px 20px", flex: "1 1 200px",
  },
  cardLabel: { fontSize: "0.78rem", color: "#6B7280", fontWeight: 600, marginBottom: 6 },
  cardValue: { fontSize: "1.7rem", fontWeight: 700, color: "#111" },
  sectionTitle: { fontSize: "1.15rem", fontWeight: 700, color: "#111", margin: "0 0 16px" },
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: 20 },
}

function StatCard({ label, value }) {
  return (
    <div style={s.card}>
      <div style={s.cardLabel}>{label}</div>
      <div style={s.cardValue}>{value}</div>
    </div>
  )
}

function HomeSection() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [totalContacts, setTotalContacts] = useState(0)
  const [newContacts, setNewContacts] = useState(0)
  const [recentCampaigns, setRecentCampaigns] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [contactsPage, newContactsSegments, campaigns] = await Promise.all([
        brevoApi.contacts.list({ page: 1, page_size: 1 }),
        brevoApi.segments.list(),
        brevoApi.campaigns.list(),
      ])
      setTotalContacts(contactsPage.total || 0)
      const newSeg = newContactsSegments.find(s => s.predefined_key === "new_email_contacts")
      setNewContacts(newSeg?.contacts_count || 0)
      setRecentCampaigns((campaigns || []).slice(0, 3))
    } catch (e) {
      setError(e.message || "Failed to load Brevo dashboard")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return <div style={{ padding: 24, color: "#6B7280" }}>Loading…</div>
  if (error) return <div style={{ padding: 24, color: "#B91C1C" }}>{error}</div>

  return (
    <div>
      <h2 style={s.sectionTitle}>Home</h2>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
        <StatCard label="Total contacts" value={totalContacts} />
        <StatCard label="New contacts (30d)" value={newContacts} />
        <StatCard label="Campaigns sent" value={recentCampaigns.length} />
      </div>

      <div style={s.panel}>
        <h3 style={{ fontSize: "0.95rem", fontWeight: 700, margin: "0 0 14px" }}>Your last campaigns</h3>
        {recentCampaigns.length === 0 ? (
          <div style={{ color: "#6B7280", fontSize: "0.85rem" }}>No campaigns yet.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ textAlign: "left", color: "#6B7280", borderBottom: "1px solid #E5E7EB" }}>
                <th style={{ padding: "8px 0" }}>Name</th>
                <th>Channel</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentCampaigns.map(c => (
                <tr key={c.id} style={{ borderBottom: "1px solid #F3F4F6" }}>
                  <td style={{ padding: "8px 0" }}>{c.name}</td>
                  <td style={{ textTransform: "capitalize" }}>{c.channel}</td>
                  <td style={{ textTransform: "capitalize" }}>{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

const CRM_SUBTABS = [
  { id: "contacts", label: "Contacts" },
  { id: "lists", label: "Lists" },
  { id: "segments", label: "Segments" },
]

function CrmSection({ subsection, navigate }) {
  const active = subsection || "contacts"
  return (
    <div>
      <div style={sharedStyles.subTabs}>
        {CRM_SUBTABS.map(t => (
          <button key={t.id} style={sharedStyles.subTabBtn(active === t.id)} onClick={() => navigate(`/brevo/crm/${t.id}`)}>
            {t.label}
          </button>
        ))}
      </div>
      {active === "contacts" && <ContactsTab />}
      {active === "lists" && <ListsTab />}
      {active === "segments" && <SegmentsTab />}
    </div>
  )
}

const MARKETING_SUBTABS = [
  { id: "campaigns", label: "Campaigns" },
  { id: "forms-templates", label: "Forms & Templates" },
]

function MarketingSection({ subsection, navigate }) {
  const active = subsection || "campaigns"
  return (
    <div>
      <div style={sharedStyles.subTabs}>
        {MARKETING_SUBTABS.map(t => (
          <button key={t.id} style={sharedStyles.subTabBtn(active === t.id)} onClick={() => navigate(`/brevo/marketing/${t.id}`)}>
            {t.label}
          </button>
        ))}
      </div>
      {active === "campaigns" && <CampaignsTab />}
      {active === "forms-templates" && <FormsTemplatesTab />}
    </div>
  )
}

export default function BrevoPage() {
  const navigate = useNavigate()
  const { section = "home", subsection } = useParams()

  const renderSection = () => {
    switch (section) {
      case "home": return <HomeSection />
      case "crm": return <CrmSection subsection={subsection} navigate={navigate} />
      case "marketing": return <MarketingSection subsection={subsection} navigate={navigate} />
      case "automations": return <AutomationsTab subsection={subsection} navigate={navigate} />
      case "transactional": return <TransactionalTab />
      default: return <HomeSection />
    }
  }

  return (
    <DashboardShell>
      <aside style={{ width: 220, flexShrink: 0, padding: "20px 12px", borderRight: "1px solid #E5E7EB", background: "#fff" }}>
        <div style={{ padding: "0 12px 14px", fontSize: "1rem", fontWeight: 700, color: "#111" }}>Brevo</div>
        {SECTIONS.map(item => (
          <button
            key={item.id}
            onClick={() => navigate(`/brevo/${item.id}`)}
            style={s.sidebarBtn(section === item.id)}
          >
            {item.label}
          </button>
        ))}
      </aside>
      <main style={{ flex: 1, overflowY: "auto", padding: 24 }}>
        {renderSection()}
      </main>
    </DashboardShell>
  )
}
