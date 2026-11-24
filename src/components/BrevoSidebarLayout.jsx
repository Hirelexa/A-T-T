import { useNavigate } from "react-router-dom"
import { DashboardShell } from "./DashboardShell"
import { useLanguage } from "../i18n"
import { isAdmin } from "../lib/api"

// Left sidebar of "Database (Brevo)". Sections with `path` are standalone
// routes (e.g. /leads, /email-templates) that render inside the same layout,
// so the admin keeps the same navigation around them.
export const BREVO_SECTIONS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "inquiries", label: "Inquiries" },
  { id: "leads", label: "Leads (PDF downloads)", path: "/leads" },
  { id: "contacts", label: "Contacts" },
  {
    id: "crm", label: "CRM",
    subTabs: [
      { id: "lists", label: "Lists" },
      { id: "segments", label: "Segments" },
    ],
  },
  {
    id: "marketing", label: "Marketing",
    subTabs: [
      { id: "templates", label: "Newsletters & Templates" },
      { id: "campaigns", label: "Campaigns" },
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
  { id: "email-templates", label: "Email templates", path: "/email-templates", adminOnly: true },
  { id: "site-settings", label: "Company & email settings", path: "/site-settings", adminOnly: true },
]

const sidebarBtn = (active) => ({
  width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px",
  borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: active ? 600 : 500,
  color: active ? "#2563EB" : "#4B5563", background: active ? "#F3F4F6" : "transparent",
  border: "none", cursor: "pointer", textAlign: "left",
})

export function sectionHref(sec) {
  if (sec.path) return sec.path
  if (sec.subTabs) return `/brevo/${sec.id}/${sec.subTabs[0].id}`
  return `/brevo/${sec.id}`
}

export default function BrevoSidebarLayout({ activeId, children, mainStyle }) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const admin = isAdmin()

  return (
    <DashboardShell>
      <aside style={{ width: 240, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", height: "calc(100vh - 64px)", overflowY: "auto", padding: 24, boxSizing: "border-box" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          {BREVO_SECTIONS.filter(sec => !sec.adminOnly || admin).map(sec => (
            <li key={sec.id}>
              <button onClick={() => navigate(sectionHref(sec))} style={sidebarBtn(sec.id === activeId)}>
                {t("nav." + sec.id.replace(/-/g, "_"), sec.label)}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", overflow: "auto", background: "#F9FAFB", ...mainStyle }}>
        {children}
      </main>
    </DashboardShell>
  )
}
