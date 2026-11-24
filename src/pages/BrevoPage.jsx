import { useNavigate, useParams } from "react-router-dom"
import BrevoSidebarLayout, { BREVO_SECTIONS } from "../components/BrevoSidebarLayout"
import { useLanguage } from "../i18n"
import BrevoDashboard from "./brevo/BrevoDashboard"
import BrevoContactsListsPage from "./brevo/BrevoContactsListsPage"
import BrevoSegmentsPage from "./brevo/BrevoSegmentsPage"
import BrevoCampaignsPage from "./brevo/BrevoCampaignsPage"
import BrevoTemplatesFormsPage from "./brevo/BrevoTemplatesFormsPage"
import BrevoWorkflowsPage from "./brevo/BrevoWorkflowsPage"
import BrevoMessagesPage from "./brevo/BrevoMessagesPage"
import BrevoAutomationLogsPage from "./brevo/BrevoAutomationLogsPage"
import BrevoInquiriesPage from "./brevo/BrevoInquiriesPage"
import BrevoContactsPage from "./brevo/BrevoContactsPage"
import { useEffect } from "react"

// Sections that live inside /brevo (the ones with their own route, like
// /leads and /email-templates, are rendered by their page components).
const SECTIONS = BREVO_SECTIONS.filter(sec => !sec.path)

const s = {
  subTab: (active) => ({
    padding: "8px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500,
    color: active ? "#fff" : "#4B5563", background: active ? "#2563EB" : "#F3F4F6",
    border: "none", cursor: "pointer", whiteSpace: "nowrap",
  }),
}

export default function BrevoPage() {
  const navigate = useNavigate()
  const { section: sectionParam, tab: tabParam } = useParams()
  const { t } = useLanguage()

  useEffect(() => {
    if (sectionParam === "itineraries") {
      navigate(`/itineraries${tabParam ? `/${tabParam}` : ""}`, { replace: true })
      return
    }
    // /brevo/leads, /brevo/email-templates → their standalone routes
    const routed = BREVO_SECTIONS.find(sec => sec.path && sec.id === sectionParam)
    if (routed) navigate(routed.path, { replace: true })
  }, [sectionParam, tabParam, navigate])

  const activeSection = SECTIONS.find(sec => sec.id === sectionParam) || SECTIONS[0]
  const activeTab = tabParam || activeSection.subTabs?.[0]?.id

  const renderContent = () => {
    if (activeSection.id === "dashboard") return <BrevoDashboard />
    if (activeSection.id === "inquiries") return <BrevoInquiriesPage />
    if (activeSection.id === "contacts") return <BrevoContactsPage contactId={tabParam} />
    if (activeSection.id === "crm") {
      if (activeTab === "segments") return <BrevoSegmentsPage />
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

    return null
  }

  return (
    <BrevoSidebarLayout activeId={activeSection.id}>
      {activeSection.subTabs && (
        <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
          {activeSection.subTabs.map(tOption => (
            <button
              key={tOption.id}
              onClick={() => navigate(`/brevo/${activeSection.id}/${tOption.id}`)}
              style={s.subTab(tOption.id === activeTab)}
            >
              {t("nav." + tOption.id.replace(/-/g, "_"), tOption.label)}
            </button>
          ))}
        </div>
      )}
      {renderContent()}
    </BrevoSidebarLayout>
  )
}
