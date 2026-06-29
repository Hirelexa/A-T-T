import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import ContactSidebarForm from "../components/ContactSidebarForm"

const B = ({ children }) => <strong>{children}</strong>

const sectionHead = { fontSize: "1.4rem", fontWeight: 700, color: "#111", fontFamily: "inherit", marginBottom: "10px", marginTop: "32px", display: "block" }
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "14px" }

export default function CompanyPage() {
  const navigate = useNavigate()

  return (
    <PageLayout
      activeTab="CONTACT"
      showNavRail={false}
      onTabChange={(tab) => {
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        {/* Hero banner */}
        <div style={{
          position: "relative", height: "280px", overflow: "hidden",
          background: "#1a1a2e",
        }}>
          <img
            src="/heroes/hero-company.jpg"
            alt="Company"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.75 }}
          />
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 100%)",
          }} />
          <div style={{
            position: "absolute", bottom: "36px", left: 0, right: 0,
            textAlign: "center",
          }}>
            <span style={{
              color: "#fff", fontSize: "2.2rem", fontWeight: 900,
              letterSpacing: "0.12em", fontFamily: "inherit", textTransform: "uppercase",
              textShadow: "0 2px 12px rgba(0,0,0,0.5)",
            }}>COMPANY</span>
          </div>
          {/* Back button overlaid on hero */}
          <button onClick={() => navigate(-1)} style={{
            position: "absolute", top: "20px", left: "24px",
            background: "rgba(0,0,0,0.45)", border: "1.5px solid rgba(255,255,255,0.6)",
            color: "#fff", cursor: "pointer", fontFamily: "inherit",
            fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.1em",
            padding: "7px 16px", borderRadius: "20px",
          }}
            onMouseEnter={e => e.currentTarget.style.background = "#E8554A"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(0,0,0,0.45)"}
          >← BACK</button>
        </div>

        {/* Two-column: content left, form right */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px" }}>

          {/* Left content */}
          <div style={{ padding: "48px 52px", borderRight: "1px solid #E0E0E0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.45 }}>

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

              <p style={{ ...bodyText, fontWeight: 700, textAlign: "center", marginTop: "40px", fontSize: "1.1rem", borderTop: "1px solid #E0E0E0", paddingTop: "32px" }}>
                Make the first step,{" "}
                <span style={{ color: "#E8554A", cursor: "pointer", textDecoration: "underline" }} onClick={() => navigate("/contact")}>
                  contact us
                </span>{" "}
                and share your project with us!
              </p>

            </motion.div>
          </div>

          {/* Right: contact form */}
          <div style={{ background: "#F9F9F9", borderLeft: "1px solid #E0E0E0" }}>
            <ContactSidebarForm />
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
