import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const h1Style = { fontSize: "2rem", fontWeight: 700, letterSpacing: "0.04em", color: "#111", fontFamily: "inherit", marginTop: 0, marginBottom: "10px" }
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "14px" }

const CLIENT_IMAGES = [
  { src: "/contact/client-1.jpg" },  { src: "/contact/client-2.jpg" },
  { src: "/contact/client-5.jpg" },  { src: "/contact/client-6.jpg" },
  { src: "/contact/client-7.jpg" },  { src: "/contact/client-8.jpg" },
  { src: "/contact/client-9.jpg" },  { src: "/contact/client-11.jpg" },
  { src: "/contact/client-12.jpg" }, { src: "/contact/client-13.jpg" },
  { src: "/contact/client-16.jpg" }, { src: "/contact/client-18.jpg" },
  { src: "/contact/client-49.jpg" }, { src: "/contact/client-47.jpg" },
  { src: "/contact/client-46.jpg" },
]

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
  "Trips Olympia – Madrid",
]

const SUB_NAV = [
  { label: "Contact us",                  path: "/contact" },
  { label: "Company",                     path: "/contact/company" },
  { label: "Clients",                     path: "/contact/clients" },
  { label: "Booking conditions",          path: "/contact/booking-conditions" },
  { label: "Subscribe to our Newsletter", path: "/contact/newsletter" },
]

export default function ClientsPage() {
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
            const active = item.path === "/contact/clients"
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

        <div style={{ padding: "40px 56px" }}>
          {/* Back button */}
          <button onClick={() => navigate(-1)} style={{
            background: "none", border: "none", cursor: "pointer", color: "#888",
            fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700,
            letterSpacing: "0.08em", padding: 0, marginBottom: "28px",
            display: "flex", alignItems: "center", gap: "6px",
          }}
            onMouseEnter={e => e.currentTarget.style.color = "#E8554A"}
            onMouseLeave={e => e.currentTarget.style.color = "#888"}
          >← BACK</button>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.45 }}>

            <h1 style={h1Style}>Clients</h1>
            <div style={{ width: "48px", height: "3px", background: "#E8554A", marginBottom: "32px" }} />

            <p style={bodyText}>
              Our main clients are architecture firms, architects' colleges and architecture universities, as well as tourism and event agencies, all of them looking for <strong>thematic architectural trips</strong> and not just a tourist trip.
            </p>
            <p style={bodyText}>
              Our specialized services in architecture, art and design programs are perfectly adapted to the specific needs of our target clients, providing a high added value to the activity organized.
            </p>
            <p style={{ ...bodyText, fontWeight: 700, marginBottom: "40px" }}>
              Let us work on your activity or incentive and we will exceed your expectations!
            </p>

            {/* Image gallery – 3 per row, contain mode so logos stay intact */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "12px",
              marginBottom: "52px",
            }}>
              {CLIENT_IMAGES.map((img, i) => (
                <div key={i} style={{
                  border: "1.5px solid #E0E0E0",
                  background: "#FAFAFA",
                  height: "160px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  borderRadius: "2px",
                }}>
                  <img
                    src={img.src}
                    alt={`Client ${i + 1}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    onError={e => { e.currentTarget.parentElement.style.display = "none" }}
                  />
                </div>
              ))}
            </div>

            {/* Client list */}
            <div style={{
              fontSize: "0.75rem", fontWeight: 700, color: "#111", letterSpacing: "0.1em",
              fontFamily: "inherit", textTransform: "uppercase", marginBottom: "20px",
              borderBottom: "2px solid #E8554A", paddingBottom: "8px",
            }}>
              Our clients
            </div>
            <div style={{ columns: "2 320px", columnGap: "48px" }}>
              {CLIENTS.map((client, i) => (
                <p key={i} style={{ ...bodyText, marginBottom: "6px", fontSize: "0.88rem", breakInside: "avoid" }}>
                  – {client}
                </p>
              ))}
            </div>

          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
