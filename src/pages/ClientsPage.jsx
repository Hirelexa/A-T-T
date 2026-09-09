import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import ContactSidebarForm from "../components/ContactSidebarForm"

const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "14px" }

const CLIENTS = [
  "Ábacco International", "Absolute Constructions S.A.", "ACK arkitekter mnal npa",
  "Acting & Vita", "AEBI & Vincent Architecten sia AG",
  "American Institute of Architecture (AIA)", "American express", "Archmedium",
  "Arqs. Jason & Zeiguer", "ASBEA (Brazil)", "Aspan Viak", "BAC Barcelona",
  "Boscolo Travel Inside", "Brunamonti Construzioni",
  "Center for Technological Education of Luxemburg (CTEL)",
  "Col • legi d'Arquitectes de Catalunya (COAC)",
  "Col • legi d'arquitectes i aparelladors de Girona",
  "Official Associate of Architects of the Balearic Islands (COAIB)",
  "Territorial College of Architects of Valencia (CTAV)",
  "Official College of Architects of Zaragoza",
  "College of architects of Castilla la Mancha", "Colegio de Arquitectos de Jaén",
  "DHV Group", "DEDAB Delegació d.Students of the ETSAB", "DIBA – Turisme Industrial",
  "ELISAVA (Higher School of Disseny)", "Emotion Store",
  "Higher Technical School of Architecture of Barcelona (ETSAB)",
  "School of Architecture of the UCAM (Murcia)", "Mies Van Der Rohe Foundation",
  "Grimm Touristik Wetzlar GTW", "Håheim Prosjekt as, Finland", "Plato Hospital",
  "ICONO Serveis Culturals", "IED European Design Institute – Barcelona",
  "Intercruises", "Lastminute.com", "Metrovacesa",
  "Ministère de l'Éducation nationale et Formation professionnelle (MEF)",
  "Modern Art Museum & Institute of Chicago", "Mosche Tzur Architects Urbanists",
  "General Mutuality of Civil Civil Servants (MUFACE)", "OH-Barcelona", "Omnitel (HP)",
  "OKsions", "Original Destination Promotors & Consulting", "Habitat Futura Magazine",
  "Rock", "Rogers Harbor and Partners", "She – Spanish Heritage", "Team M architekten",
  "Technal", "Technische Universität Carolo-Wilhelmina", "Transeurope",
  "Triangulo Marketing Group", "European University of Madrid",
  "International University of Architecture of Mexico D.F.",
  "Universitat Internacional de Catalunya (UIC)",
  "Universitat Politècnica de Catalunya (UPC)",
  "Université de Technologie de Compiègne", "Makenzie University (Sao Paulo)",
  "Trips Olympia – Madrid", "......",
]

export default function ClientsPage() {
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
        <div style={{ position: "relative", height: "280px", overflow: "hidden", background: "#1a1a2e" }}>
          <img
            src="/heroes/hero-clients.jpg"
            alt="Clients"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.75 }}
          />
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 100%)",
          }} />
          <div style={{ position: "absolute", bottom: "36px", left: 0, right: 0, textAlign: "center" }}>
            <span style={{
              color: "#fff", fontSize: "2.2rem", fontWeight: 900,
              letterSpacing: "0.12em", fontFamily: "inherit", textTransform: "uppercase",
              textShadow: "0 2px 12px rgba(0,0,0,0.5)",
            }}>CLIENTS</span>
          </div>
          <button onClick={() => navigate(-1)} style={{
            position: "absolute", top: "20px", left: "24px",
            background: "rgba(0,0,0,0.45)", border: "1.5px solid rgba(255,255,255,0.6)",
            color: "#fff", cursor: "pointer", fontFamily: "inherit",
            fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.1em",
            padding: "7px 16px", borderRadius: "20px",
          }}
            onMouseEnter={e => e.currentTarget.style.background = "#2563EB"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(0,0,0,0.45)"}
          >← BACK</button>
        </div>

        {/* Two-column: content left, form right */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px" }}>

          {/* Left content */}
          <div style={{ padding: "48px 52px", borderRight: "1px solid #E0E0E0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.45 }}>

              <p style={bodyText}>
                Our main clients are architecture firms, architects' colleges and architecture universities, as well as tourism and event agencies, all of them looking for <strong>thematic architectural trips</strong> and not just a tourist trip.
              </p>
              <p style={bodyText}>
                Our specialized services in architecture, art and design programs are perfectly adapted to the specific needs of our target clients, providing a high added value to the activity organized.
              </p>
              <p style={{ ...bodyText, fontWeight: 700, fontSize: "1.05rem", marginBottom: "28px" }}>
                Let us work on your activity or incentive and we will exceed your expectations!
              </p>

              <div style={{ borderTop: "1px solid #E0E0E0", paddingTop: "24px" }}>
                <div style={{ columns: "2 280px", columnGap: "40px" }}>
                  {CLIENTS.map((client, i) => (
                    <p key={i} style={{ ...bodyText, marginBottom: "6px", fontSize: "0.9rem", breakInside: "avoid" }}>
                      – {client}
                    </p>
                  ))}
                </div>
              </div>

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
