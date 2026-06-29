import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const B = ({ children }) => <strong>{children}</strong>

const h1Style = { fontSize: "2rem", fontWeight: 700, letterSpacing: "0.04em", color: "#111", fontFamily: "inherit", marginTop: 0, marginBottom: "10px" }
const sectionHead = { fontSize: "1.1rem", fontWeight: 700, color: "#111", letterSpacing: "0.02em", fontFamily: "inherit", marginBottom: "10px", marginTop: "32px", display: "block" }
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "14px" }

const SUB_NAV = [
  { label: "Contact us",                    path: "/contact" },
  { label: "Company",                       path: "/contact/company" },
  { label: "Clients",                       path: "/contact/clients" },
  { label: "Booking conditions",            path: "/contact/booking-conditions" },
  { label: "Subscribe to our Newsletter",   path: "/contact/newsletter" },
]

export default function CompanyPage() {
  const navigate = useNavigate()

  return (
    <PageLayout
      activeTab="CONTACT"
      onTabChange={(tab) => {
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        {/* Sub-nav */}
        <div style={{ borderBottom: "1.5px solid #D0D0D0", display: "flex", overflowX: "auto", background: "#F8F8F8" }}>
          {SUB_NAV.map(item => {
            const active = item.path === "/contact/company"
            return (
              <button key={item.label} onClick={() => navigate(item.path)} style={{
                background: active ? "#E8554A" : "none", border: "none",
                borderRight: "1.5px solid #D0D0D0", padding: "13px 22px",
                fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700,
                letterSpacing: "0.08em", textTransform: "uppercase",
                color: active ? "#fff" : "#444", cursor: "pointer", whiteSpace: "nowrap",
              }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.color = "#E8554A" }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.color = "#444" }}
              >{item.label}</button>
            )
          })}
        </div>

        <div style={{ padding: "40px 56px", maxWidth: "900px" }}>
          {/* Back button */}
          <button onClick={() => navigate(-1)} style={{
            background: "none", border: "none", cursor: "pointer", color: "#888",
            fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700,
            letterSpacing: "0.08em", padding: 0, marginBottom: "28px",
            display: "flex", alignItems: "center", gap: "6px",
          }}
            onMouseEnter={e => e.currentTarget.style.color = "#E8554A"}
            onMouseLeave={e => e.currentTarget.style.color = "#888"}
          >
            ← BACK
          </button>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.45 }}>

            <h1 style={h1Style}>Company</h1>
            <div style={{ width: "48px", height: "3px", background: "#E8554A", marginBottom: "32px" }} />

            <p style={bodyText}>
              <B>Artchitectours</B> operates based on the unique contents of the programs it offers. Being able to book the entire tour is a significant benefit for our customers, since Artchitectours acts as the only coordinated entity. We provide the <B>complete architectural tour package</B> at very competitive prices.
            </p>

            <span style={sectionHead}>Guided tour company</span>
            <p style={bodyText}>
              We provide <B>guided design and architecture tours</B> for construction industry professionals and groups interested in culture and architecture in general. Our guides are <B>architects or art historians</B>, used speaking in public. All our guides have an excellent knowledge of local culture and history, and can provide services in several languages.
            </p>

            <span style={sectionHead}>Travel agency</span>
            <p style={bodyText}>We take care of the <B>integral management of the trip or event.</B></p>
            <p style={bodyText}>
              Concentrating on Artchitectours all the services of the pack, it ensures a <B>professional travel service</B>. We have extensive experience in cooperation with <B>restaurants, airlines, coach companies and hotels</B>. Whenever is possible we use restaurants and hotels of <B>architectural interest</B> that can complement the theme of your tour. We can take responsibility for the quality of service of our subcontractors.
            </p>

            <span style={sectionHead}>Events Agency</span>
            <p style={bodyText}>
              At Artchitectours we organize <B>presentations and seminars</B> on architectural subjects on demand. Whatever your interest, we contact renowned architects and designers to discuss specific themes related to architecture, art and design in each of our destinations.
            </p>
            <p style={bodyText}>
              We take care of <B>contact with the most appropriate professional</B>, and comment and prepare the agenda, even the <B>reservation of the room and management of the event</B>.
            </p>

            <span style={sectionHead}>Support for architectural contests</span>
            <p style={bodyText}>
              If you are planning to host an <B>architectural contest</B>, a good idea is to explore and study the field and the relevant issues involved during the preparatory work.
            </p>
            <p style={bodyText}>
              Artchitectours organizes <B>tailor-made exploration tours and educational events</B> to support the preparation of the contest. The events can be complemented with presentations, masterclasses by experts and other activities that can promote the successful execution of the project.
            </p>

            <p style={{ ...bodyText, fontWeight: 700, textAlign: "center", marginTop: "40px", fontSize: "1rem", borderTop: "1.5px solid #E0E0E0", paddingTop: "32px" }}>
              Make the first step,{" "}
              <span style={{ color: "#E8554A", cursor: "pointer", textDecoration: "underline" }} onClick={() => navigate("/contact")}>
                contact us
              </span>{" "}
              and share your project with us!
            </p>

          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
