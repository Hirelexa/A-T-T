import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const B = ({ children }) => <strong>{children}</strong>

const sectionHead = {
  fontSize: "1.1rem",
  fontWeight: 700,
  color: "#111",
  letterSpacing: "0.02em",
  fontFamily: "inherit",
  marginBottom: "14px",
  borderBottom: "2px solid #E8554A",
  paddingBottom: "8px",
  marginTop: "36px",
  display: "block",
}

const bodyText = {
  fontSize: "0.95rem",
  color: "#333",
  lineHeight: 1.9,
  fontFamily: "inherit",
  marginBottom: "12px",
}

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

const CSR_SUB_NAV = [
  { label: "UNICEF – Pymes Amigas", path: "/csr/unicef-pymes-amigas" },
  { label: "CO2 Footprint",          path: "/csr/co2-footprint" },
]

export default function CO2FootprintPage() {
  const navigate = useNavigate()

  return (
    <PageLayout
      activeTab="CSR"
      onTabChange={(tab) => {
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "CONTACT") navigate("/contact")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ overflowY: "auto", background: "#fff" }}>

        {/* CSR sub-nav */}
        <div style={{ borderBottom: "1.5px solid #D0D0D0", display: "flex", overflowX: "auto", background: "#F8F8F8" }}>
          {CSR_SUB_NAV.map(item => {
            const active = item.path === "/csr/co2-footprint"
            return (
              <button key={item.label} onClick={() => navigate(item.path)} style={{
                background: active ? "#E8554A" : "none",
                border: "none", borderRight: "1.5px solid #D0D0D0",
                padding: "12px 24px", fontFamily: "inherit",
                fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em",
                textTransform: "uppercase", color: active ? "#fff" : "#333",
                cursor: "pointer", whiteSpace: "nowrap",
              }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.color = "#E8554A" }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.color = "#333" }}
              >{item.label}</button>
            )
          })}
        </div>

        <div style={{ padding: "40px 56px" }}>
          <button onClick={() => navigate(-1)} style={{
            background: "none", border: "none", cursor: "pointer", color: "#888",
            fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700,
            letterSpacing: "0.08em", padding: 0, marginBottom: "28px",
            display: "flex", alignItems: "center", gap: "6px",
          }}
            onMouseEnter={e => e.currentTarget.style.color = "#E8554A"}
            onMouseLeave={e => e.currentTarget.style.color = "#888"}
          >← BACK</button>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}>

            <h1 style={{ fontSize: "2rem", fontWeight: 700, letterSpacing: "0.04em", color: "#111", fontFamily: "inherit", marginTop: 0, marginBottom: "10px" }}>
              CO2 Footprint
            </h1>
            <div style={{ width: "48px", height: "3px", background: "#E8554A", marginBottom: "32px" }} />

            {/* Hero image + opening text side by side */}
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "36px", alignItems: "start", marginBottom: "36px" }}>
              <img
                src="/csr/co2-main.jpg"
                alt="CO2 commitment – Artchitectours"
                style={{ width: "280px", height: "280px", objectFit: "cover", border: "1.5px solid #E0E0E0", borderRadius: "2px", flexShrink: 0 }}
              />
              <div>
                <p style={bodyText}>
                  At Artchitectours, our <em><B>commitment to the environment</B></em> is a priority that guides all our actions. We believe architectural tourism must evolve toward more sustainable practices, which is why we've implemented a range of initiatives that reflect our dedication to protecting the planet.
                </p>
              </div>
            </div>

            {/* CO2 table */}
            <div style={{ overflowX: "auto", marginBottom: "36px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem", fontFamily: "inherit", minWidth: "640px" }}>
                <thead>
                  <tr style={{ background: "#F0F2FA" }}>
                    {["Nº", "Date", "Trip", "Nº days", "Destination", "Client", "Co2 offset", "1% of amount paid EU", "Sustainable Travel Certificate"].map(h => (
                      <th key={h} style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", textAlign: "left", fontWeight: 700, letterSpacing: "0.04em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CO2_TABLE.map((row, i) => (
                    <tr key={row.no} style={{ background: i % 2 === 0 ? "#fff" : "#FAFAFA" }}>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444" }}>{row.no}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444", whiteSpace: "nowrap" }}>{row.date}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444" }}>{row.trip}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444", textAlign: "center" }}>{row.days}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444" }}>{row.destination}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444" }}>{row.client}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444", whiteSpace: "nowrap" }}>{row.co2}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0", color: "#444" }}>{row.amount}</td>
                      <td style={{ padding: "8px 10px", border: "1.5px solid #D0D0D0" }}>
                        {row.certUrl
                          ? <a href={row.certUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8", fontWeight: 700, textDecoration: "none" }}>See</a>
                          : <B>See</B>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Collaboration section */}
            <span style={{ ...sectionHead, marginTop: 0 }}>Collaboration with Sustainable Travel International</span>
            <p style={bodyText}>
              Our{" "}
              <a href="https://www.artchitectours.com/corporate-social-responsability/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                partnership with Sustainable Travel International
              </a>{" "}
              allows us to take part in carbon offsetting projects that protect vulnerable ecosystems, promote renewable energy, and support local communities. Through this collaboration, <B>we offset 100% of the CO₂ emissions generated by our trips</B>. Each tonne of CO₂ is balanced through investment in verified, audited international projects.
            </p>
            <p style={bodyText}>
              <B>Sustainable Travel International (STI)</B> is an organization committed to using travel and tourism to create environmental and social impact in destinations around the world. Since 2002, STI has worked with communities, companies, governments and organizations to protect and conserve our planet's most vulnerable destinations by connecting individuals and businesses with carbon offset projects around the world.
            </p>
            <p style={bodyText}>
              Sustainable Travel collaborates and finances{" "}
              <a href="https://testsusttravel.wpengine.com/our-work/carbon-offsets/projects/explore/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                <B>multiple natural conservation projects</B>
              </a>{" "}
              around the world.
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

            <p style={bodyText}>
              With the model{" "}
              <a href="https://sustainabletravel.org/how-carbon-offsets-work/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                <B>Carbon offseting</B>
              </a>.
            </p>

            {/* STI diagram image + text */}
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "32px", alignItems: "start", margin: "20px 0 32px" }}>
              <img
                src="/csr/sustainable-travel-1.png"
                alt="Carbon offsetting model – Sustainable Travel International"
                style={{ width: "260px", objectFit: "contain" }}
              />
              <p style={bodyText}>
                Thanks to this offsetting model, all{" "}
                <a href="https://artchitectourstravel.com/architecture-travel-services/next-departures/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                  our trips
                </a>{" "}
                result in net-zero emissions. Travellers can rest assured that joining an Artchitectours tour does not harm the environment: every kilometre travelled is balanced with responsible investment in the planet's future. Participants also become part of a positive shift, knowing their trip has a tangible impact beyond the experience itself.
              </p>
            </div>

            {/* A commitment section */}
            <span style={sectionHead}>A commitment lived on every journey</span>
            <p style={bodyText}>
              Beyond offsetting 100% of CO₂ emissions, we also promote itineraries that respect both natural environments and local cultures. We work with hotels, restaurants and transport providers that apply responsible practices—resource efficiency, use of renewable energy, and community involvement. This way, every euro spent also supports fairer, more sustainable economies.
            </p>
            <p style={bodyText}>
              We also believe that every tour is an opportunity to learn. That's why we integrate educational content on sustainability and heritage. In cities like Copenhagen, Vienna or Medellín, we explore examples of green architecture and sustainable urbanism. We visit buildings with international certifications like{" "}
              <a href="https://www.usgbc.org/leed" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>LEED</a>{" "}
              or{" "}
              <a href="https://breeam.com/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>BREEAM</a>,
              {" "}analyse bioclimatic solutions, and showcase urban regeneration success stories. These visits are real-life lessons that raise awareness and deepen participants' understanding.
            </p>
            <p style={bodyText}>
              We also design routes that minimise unnecessary travel and prioritise walking or public transport whenever possible. This reduces our carbon footprint and enriches the travel experience. We encourage all participants to adopt conscious habits—avoiding single-use plastics, choosing responsible accommodation, and supporting local businesses. Sustainable travel is a collective choice where every gesture matters.
            </p>
            <p style={bodyText}>
              In line with this philosophy, we've also reduced our paper use. Travel documents and itineraries are now provided in digital formats accessible via mobile devices—an eco-friendly decision that also improves convenience for our travellers.
            </p>
            <p style={bodyText}>
              Our integrated approach has been recognised by organisations that reward best practices in sustainable tourism. But beyond awards, what matters most to us is continuing to improve every day in our <B>commitment to the environment</B>.
            </p>

            {/* How to contribute */}
            <span style={sectionHead}>How can you contribute to sustainable tourism?</span>
            <p style={bodyText}>
              At Artchitectours, we look to the future with optimism, confident that{" "}
              <a href="https://www.artchitectours.com/corporate-social-responsability/" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                our actions
              </a>{" "}
              will help build a more sustainable world. Our <B>commitment to the environment</B> is not just a priority—it's a guiding principle we're integrating across our entire company, and we hope to inspire others in the industry to do the same.
            </p>
            <p style={bodyText}>
              Looking ahead, we plan to expand our range of sustainability-focused destinations. We're developing new itineraries in cities like Freiburg, Portland and Curitiba—renowned for their leadership in sustainable urban planning. These trips will allow professionals to learn from global reference models and build international connections across architecture, planning and construction.
            </p>

          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
