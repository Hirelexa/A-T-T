import { useNavigate, useParams } from "react-router-dom"
import { DashboardShell } from "../components/DashboardShell"
import BrevoDashboard from "./brevo/BrevoDashboard"
import BrevoContactsListsPage from "./brevo/BrevoContactsListsPage"
import BrevoSegmentsPage from "./brevo/BrevoSegmentsPage"
import BrevoCampaignsPage from "./brevo/BrevoCampaignsPage"
import BrevoTemplatesFormsPage from "./brevo/BrevoTemplatesFormsPage"
import BrevoWorkflowsPage from "./brevo/BrevoWorkflowsPage"
import BrevoMessagesPage from "./brevo/BrevoMessagesPage"
import BrevoAutomationLogsPage from "./brevo/BrevoAutomationLogsPage"
import BrevoTransactionalEmailPage from "./brevo/BrevoTransactionalEmailPage"
import BrevoTransactionalSmsPage from "./brevo/BrevoTransactionalSmsPage"
import BrevoInquiriesPage from "./brevo/BrevoInquiriesPage"

const SECTIONS = [
  { id: "dashboard", label: "Dashboard" },
  {
    id: "crm", label: "CRM",
    subTabs: [
      { id: "lists", label: "Contacts & Lists" },
      { id: "segments", label: "Segments" },
      { id: "inquiries", label: "Inquiries" },
    ],
  },
  {
    id: "marketing", label: "Marketing",
    subTabs: [
      { id: "campaigns", label: "Campaigns" },
      { id: "templates", label: "Forms & Templates" },
    ],
  },
  {
    id: "automations", label: "Automations",
    subTabs: [
      { id: "workflows", label: "Workflows" },
      { id: "messages", label: "Messages" },
      { id: "logs", label: "Logs" },
    ],
  },
  {
    id: "transactional", label: "Transactional",
    subTabs: [
      { id: "email", label: "Email" },
      { id: "sms", label: "SMS" },
    ],
  },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px",
    borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500,
    color: active ? "#0EA5B7" : "#4B5563", background: active ? "#F3F4F6" : "transparent",
    border: "none", cursor: "pointer", textAlign: "left",
  }),
  subTab: (active) => ({
    padding: "8px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500,
    color: active ? "#fff" : "#4B5563", background: active ? "#0EA5B7" : "#F3F4F6",
    border: "none", cursor: "pointer", whiteSpace: "nowrap",
  }),
}

export default function BrevoPage() {
  const navigate = useNavigate()
  const { section: sectionParam, tab: tabParam } = useParams()
  const activeSection = SECTIONS.find(sec => sec.id === sectionParam) || SECTIONS[0]
  const activeTab = tabParam || activeSection.subTabs?.[0]?.id

  const goToSection = (sec) => {
    if (sec.subTabs) navigate(`/brevo/${sec.id}/${sec.subTabs[0].id}`)
    else navigate(`/brevo/${sec.id}`)
  }

  const renderContent = () => {
    if (activeSection.id === "dashboard") return <BrevoDashboard />
    if (activeSection.id === "crm") {
      if (activeTab === "segments") return <BrevoSegmentsPage />
      if (activeTab === "inquiries") return <BrevoInquiriesPage />
      return <BrevoContactsListsPage />
    }
    if (activeSection.id === "marketing") {
      return activeTab === "templates" ? <BrevoTemplatesFormsPage /> : <BrevoCampaignsPage />
    }
    if (activeSection.id === "automations") {
      if (activeTab === "messages") return <BrevoMessagesPage />
      if (activeTab === "logs") return <BrevoAutomationLogsPage />
      return <BrevoWorkflowsPage />
    }
    if (activeSection.id === "transactional") {
      return activeTab === "sms" ? <BrevoTransactionalSmsPage /> : <BrevoTransactionalEmailPage />
    }
    return null
  }

  return (
    <DashboardShell>
      <aside style={{ width: 240, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 64px)", padding: 24 }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {SECTIONS.map(sec => {
            const active = sec.id === activeSection.id
            return (
              <li key={sec.id}>
                <button onClick={() => goToSection(sec)} style={s.sidebarBtn(active)}>
                  {sec.label}
                </button>
              </li>
            )
          })}
        </ul>
      </aside>

      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", overflow: "auto", background: "#F9FAFB" }}>
        {activeSection.subTabs && (
          <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
            {activeSection.subTabs.map(t => (
              <button
                key={t.id}
                onClick={() => navigate(`/brevo/${activeSection.id}/${t.id}`)}
                style={s.subTab(t.id === activeTab)}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
        {renderContent()}
      </main>
    </DashboardShell>
  )
}
