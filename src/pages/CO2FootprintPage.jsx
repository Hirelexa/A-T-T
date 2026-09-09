import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const B = ({ children }) => <strong>{children}</strong>

const sectionHead = {
  fontSize: "1.1rem", fontWeight: 700, color: "#111", letterSpacing: "0.02em",
  fontFamily: "inherit", marginBottom: "14px", borderBottom: "2px solid #2563EB",
  paddingBottom: "8px", marginTop: "36px", display: "block",
}
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "12px" }

const CO2_TABLE = [
  { no: 1, date: "13/09/2025", trip: "Programmed trip to Finland", days: 8,  destination: "Finland",   client: "Artchitectours", co2: "15.625 MT", amount: "212,74", certUrl: "https://artchitectourstravel.com/wp-content/uploads/2025/10/CERTIFICATE-Artchitectours-0210251048526030-Finland-25.pdf" },
  { no: 2, date: "7/09/2025",  trip: "Legacy Architecture",        days: 7,  destination: "Barcelona", client: "Artchitectours", co2: "26.25 MT",  amount: "360",    certUrl: "https://artchitectourstravel.com/wp-content/uploads/2025/10/Certificate-Artchitectours-0210250149296688-Legacy-BCN-25.pdf" },
  { no: 3, date: "15/04/2025", trip: "Programmed trip to Japan",   days: 15, destination: "Japan",     client: "Artchitectours", co2: "580 MTns", amount: "300",    certUrl: null },
]

const GALLERY = [
  "/csr/sustainable-travel-2.jpg",
  "/csr/sustainable-travel-3.jpg",
  "/csr/sustainable-travel-4.jpg",
  "/csr/sustainable-travel-5.jpg",
  "/csr/sustainable-travel-6.jpg",
  "/csr/sustainable-travel-7.jpg",
]

export default function CO2FootprintPage() {
  const navigate = useNavigate()

  return (
    <PageLayout
      activeTab="CSR"
      showNavRail={false}
      onTabChange={(tab) => {
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CONTACT") navigate("/contact")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        {/* Hero banner */}
        <div style={{ position: "relative", height: "280px", overflow: "hidden", background: "#0d1f0d" }}>
          <img
            src="/heroes/hero-co2.jpg"
            alt="CO2 Footprint"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.82 }}
          />
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.1) 100%)",
          }} />
          <div style={{ position: "absolute", bottom: "36px", left: 0, right: 0, textAlign: "center" }}>
            <span style={{
              color: "#fff", fontSize: "2.2rem", fontWeight: 900,
              letterSpacing: "0.12em", fontFamily: "inherit", textTransform: "uppercase",
              textShadow: "0 2px 12px rgba(0,0,0,0.5)",
            }}>CO2 FOOTPRINT</span>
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

        {/* Content */}
        <div style={{ padding: "48px 52px", maxWidth: "1100px" }}>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}>

            {/* Hero image + opening text */}
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "36px", alignItems: "start", marginBottom: "36px" }}>
              <img
                src="/csr/co2-main.jpg"
                alt="CO2 commitment – Artchitectours"
                style={{ width: "280px", height: "280px", objectFit: "cover", border: "1.5px solid #E0E0E0", borderRadius: "2px", flexShrink: 0 }}
              />
              <p style={bodyText}>
                At Artchitectours, our <em><B>commitment to the environment</B></em> is a priority that guides all our actions. We believe architectural tourism must evolve toward more sustainable practices, which is why we've implemented a range of initiatives that reflect our dedication to protecting the planet.
              </p>
            </div>

            {/* CO2 table */}
            <div style={{ overflowX: "auto", marginBottom: "36px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", fontFamily: "inherit", minWidth: "640px" }}>
                <thead>
                  <tr style={{ background: "#F0F2FA" }}>
                    {["Nº", "Date", "Trip", "Nº days", "Destination", "Client", "Co2 offset", "1% of amount paid EU", "Sustainable Travel Certificate"].map(h => (
                      <th key={h} style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", textAlign: "left", fontWeight: 700, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CO2_TABLE.map((row, i) => (
                    <tr key={row.no} style={{ background: i % 2 === 0 ? "#fff" : "#FAFAFA" }}>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444" }}>{row.no}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444", whiteSpace: "nowrap" }}>{row.date}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444" }}>{row.trip}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444", textAlign: "center" }}>{row.days}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444" }}>{row.destination}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444" }}>{row.client}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444", whiteSpace: "nowrap" }}>{row.co2}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0", color: "#444" }}>{row.amount}</td>
                      <td style={{ padding: "10px 12px", border: "1.5px solid #E2E5F0" }}>
                        {row.certUrl
                          ? <a href={row.certUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A", fontWeight: 700, textDecoration: "none" }}>See</a>
                          : <B>See</B>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <span style={{ ...sectionHead, marginTop: 0 }}>Collaboration with Sustainable Travel International</span>
            <p style={bodyText}>
              Our{" "}
              <a href="https://www.artchitectours.com/corporate-social-responsability/" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>
                partnership with Sustainable Travel International
              </a>{" "}
              allows us to take part in carbon offsetting projects that protect vulnerable ecosystems, promote renewable energy, and support local communities. Through this collaboration, <B>we offset 100% of the CO₂ emissions generated by our trips</B>.
            </p>
            <p style={bodyText}>
              <B>Sustainable Travel International (STI)</B> is an organization committed to using travel and tourism to create environmental and social impact in destinations around the world. Since 2002, STI has worked with communities, companies, governments and organizations to protect and conserve our planet's most vulnerable destinations.
            </p>

            {/* Gallery 1 */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px", maxWidth: "480px", margin: "20px 0" }}>
              {GALLERY.slice(0, 3).map((src, i) => (
                <div key={i} style={{ aspectRatio: "1", overflow: "hidden", border: "2px solid #cfcfcf" }}>
                  <img src={src} alt="Sustainable travel" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                </div>
              ))}
            </div>

            {/* Gallery 2 */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4px", maxWidth: "480px", margin: "0 0 20px" }}>
              {GALLERY.slice(3).map((src, i) => (
                <div key={i} style={{ aspectRatio: "1", overflow: "hidden", border: "2px solid #cfcfcf" }}>
                  <img src={src} alt="Sustainable travel" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                </div>
              ))}
            </div>

            {/* STI diagram + text */}
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "32px", alignItems: "start", margin: "20px 0 32px" }}>
              <img
                src="/csr/sustainable-travel-1.png"
                alt="Carbon offsetting model"
                style={{ width: "260px", objectFit: "contain" }}
              />
              <p style={bodyText}>
                Thanks to this offsetting model, all our trips result in net-zero emissions. Travellers can rest assured that joining an Artchitectours tour does not harm the environment: every kilometre travelled is balanced with responsible investment in the planet's future.
              </p>
            </div>

            <span style={sectionHead}>A commitment lived on every journey</span>
            <p style={bodyText}>
              Beyond offsetting 100% of CO₂ emissions, we also promote itineraries that respect both natural environments and local cultures. We work with hotels, restaurants and transport providers that apply responsible practices—resource efficiency, use of renewable energy, and community involvement.
            </p>
            <p style={bodyText}>
              We visit buildings with international certifications like <a href="https://www.usgbc.org/leed" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>LEED</a> or <a href="https://breeam.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>BREEAM</a>, analyse bioclimatic solutions, and showcase urban regeneration success stories.
            </p>

            <span style={sectionHead}>How can you contribute to sustainable tourism?</span>
            <p style={bodyText}>
              At Artchitectours, we look to the future with optimism, confident that our actions will help build a more sustainable world. Our <B>commitment to the environment</B> is not just a priority—it's a guiding principle we're integrating across our entire company.
            </p>
            <p style={bodyText}>
              Looking ahead, we plan to expand our range of sustainability-focused destinations, developing new itineraries in cities like Freiburg, Portland and Curitiba—renowned for their leadership in sustainable urban planning.
            </p>

          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
