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

export default function UnicefPymasAmigasPage() {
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
        <div style={{ position: "relative", height: "280px", overflow: "hidden", background: "#1a2a1a" }}>
          <img
            src="/heroes/hero-unicef.png"
            alt="UNICEF – Pymes Amigas"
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
            }}>UNICEF – PYMES AMIGAS</span>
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

        {/* Two-column layout */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1px solid #E0E0E0" }}>

          {/* LEFT — text */}
          <div style={{ padding: "48px 52px", borderRight: "1px solid #E0E0E0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}>

              <p style={bodyText}>
                The constant social awareness and sensitivity of public opinion have contributed to the integration and protection of the most disadvantaged is one of the main objectives of today's society, along with other causes such as environmental impact.
              </p>
              <p style={bodyText}>
                From <B>Artchitectours</B> we are commited since our beginnings to offer a service of environmental quality and social responsibility.
              </p>
              <p style={bodyText}>
                We work from the commitment to share throughout the entity and the commitment to sustainable development of the company create added value to respond to the needs and economic, social and environmental efforts of our stakeholders.
              </p>
              <p style={bodyText}>
                Our purpose is to offer <B>quality services</B>, through a comprehensive sustainable alliance, with our customers, our communities, our collaborators, our environment and our partners.
              </p>
              <p style={bodyText}>
                As a travel agency, we work to ensure that tourism has a minimal impact on the environment and that culture is actively and sustainably fostered.
              </p>
              <p style={bodyText}>
                <B>Artchitectours contributes an annual donation to UNICEF with its initiative Pymes Amigas for the program Multiplica por la Infancia.</B>
              </p>

            </motion.div>
          </div>

          {/* RIGHT — UNICEF photos */}
          <div style={{ padding: "48px 52px", display: "flex", flexDirection: "column", gap: "16px", alignItems: "center", justifyContent: "center" }}>
            <img
              src="/csr/unicef-photo-1.jpg"
              alt="The CEO of Artchitectours, Mr. Jordi Puig with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch."
              style={{ width: "100%", maxWidth: "320px", height: "240px", objectFit: "cover", border: "1.5px solid #E0E0E0", borderRadius: "2px" }}
            />
            <img
              src="/csr/unicef-photo-2.jpg"
              alt="Artchitectours UNICEF partnership"
              style={{ width: "100%", maxWidth: "320px", height: "240px", objectFit: "cover", border: "1.5px solid #E0E0E0", borderRadius: "2px" }}
            />
            <p style={{ fontSize: "0.75rem", color: "#888", fontFamily: "inherit", textAlign: "center", fontStyle: "italic", maxWidth: "320px" }}>
              The CEO of Artchitectours, Mr. Jordi Puig with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch.
            </p>
          </div>
        </div>

        {/* Second two-column section */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>

          {/* LEFT — Pymes Amigas details */}
          <div style={{ padding: "48px 52px", borderRight: "1px solid #E0E0E0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>

              <span style={{ ...sectionHead, marginTop: 0 }}>PYMES AMIGAS</span>

              <p style={bodyText}>
                Since 2021, Artchitectours has been part of the <B>UNICEF's PYMES Amigas Program</B>, an initiative that brings together businesses committed to childhood and sustainable development.
              </p>
              <p style={{ ...bodyText, fontWeight: 700 }}>By adding small collaborations, we multiply the results.</p>
              <p style={bodyText}>
                The programme Pymes Amigas is an initiative specially designed for small and medium-sized enterprises, professional associations and other groups in the private sector. It aims to mobilize resources for children's education in Africa.
              </p>
              <p style={bodyText}>
                Artchitectours collaborates with <B>UNICEF</B>, which means assuming as its own all the ethical and respect principles to promote the protection of the rights of the child.
              </p>
              <p style={bodyText}>
                We contribute to the <B>Multiplica por la Infancia</B> program, an initiative of UNICEF Spain that facilitates the collaboration of small and medium enterprises in the defense of the rights of the most vulnerable children.
              </p>

              <div style={{ display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap", margin: "24px 0" }}>
                <img src="/csr/pymes-sello.jpg" alt="Pymes Amigas UNICEF sello 2025" style={{ height: "90px", objectFit: "contain" }} />
                <img src="/csr/pymes-amigas-logo.png" alt="Pymes Amigas UNICEF logo" style={{ height: "90px", objectFit: "contain" }} />
              </div>

              <p style={{ ...bodyText, fontWeight: 700 }}>What is the destination of the funds?</p>
              <p style={bodyText}>
                Education represents the hopes, dreams and aspirations of children, families, communities and nations around the world. Multiplica entities donate to the{" "}
                <a href="https://www.unicef.es/colabora/empresas/multiplica/escuelas-para-africa" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>Escuelas para África</a>{" "}initiative.
              </p>

              <img
                src="/csr/pymes-banner.gif"
                alt="Pymes Amigas UNICEF Multiplica"
                style={{ width: "100%", maxWidth: "300px", marginTop: "12px", border: "1.5px solid #E0E0E0", borderRadius: "2px" }}
              />

            </motion.div>
          </div>

          {/* RIGHT — Escuelas para África */}
          <div style={{ padding: "48px 52px" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }}>

              <img
                src="/csr/escuelas-africa.jpg"
                alt="Escuelas para África"
                style={{ width: "100%", maxWidth: "400px", border: "1.5px solid #E0E0E0", borderRadius: "2px", marginBottom: "24px" }}
              />

              <span style={{ ...sectionHead, marginTop: 0 }}>Escuelas para África (Schools for Africa)</span>

              <p style={bodyText}>
                Escuelas para África is an initiative founded in 2004 together with the <B>Nelson Mandela Foundation</B> and the <B>Peter Krämer Foundation</B> to create <B>Child Friendly Schools</B>. They provide a safe and protective environment in which children can learn and play.
              </p>
              <p style={bodyText}>
                Since the programme's inception, more than 30 million children have been able to study in child-friendly schools with adequate facilities and materials, well-trained teachers and programmes tailored to all their needs.
              </p>

              <div style={{ background: "#F0F2FA", border: "1.5px solid #C0CAEE", borderRadius: "4px", padding: "20px 24px", margin: "20px 0" }}>
                <p style={{ ...bodyText, fontWeight: 700, fontSize: "1rem", color: "#0F172A", marginBottom: "4px" }}>
                  28.5 million children in 13 countries since 2005
                </p>
                <p style={{ ...bodyText, marginBottom: 0 }}>have benefited from Escuelas para África.</p>
              </div>

              <p style={bodyText}>
                For more information click{" "}
                <a href="https://www.unicef.es/colabora/empresas/pymes-amigas" target="_blank" rel="noopener noreferrer" style={{ color: "#0F172A" }}>here</a>.
              </p>

            </motion.div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
