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

const CSR_SUB_NAV = [
  { label: "UNICEF – Pymes Amigas", path: "/csr/unicef-pymes-amigas" },
  { label: "CO2 Footprint",          path: "/csr/co2-footprint" },
]

export default function UnicefPymasAmigasPage() {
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
            const active = item.path === "/csr/unicef-pymes-amigas"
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

        {/* Two-column layout */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", borderBottom: "1.5px solid #D0D0D0" }}>

          {/* LEFT column — text */}
          <div style={{ padding: "40px 56px", borderRight: "1.5px solid #D0D0D0" }}>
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
                UNICEF – Pymes Amigas
              </h1>
              <div style={{ width: "40px", height: "3px", background: "#E8554A", marginBottom: "28px" }} />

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

          {/* RIGHT column — UNICEF photos */}
          <div style={{ padding: "40px 56px", display: "flex", flexDirection: "column", gap: "16px", alignItems: "center", justifyContent: "center" }}>
            <img
              src="/csr/unicef-photo-1.jpg"
              alt="The CEO of Artchitectours, Mr. Jordi Puig with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch."
              style={{ width: "100%", maxWidth: "300px", height: "225px", objectFit: "cover", border: "1.5px solid #E0E0E0", borderRadius: "2px" }}
            />
            <img
              src="/csr/unicef-photo-2.jpg"
              alt="Artchitectours UNICEF partnership"
              style={{ width: "100%", maxWidth: "300px", height: "225px", objectFit: "cover", border: "1.5px solid #E0E0E0", borderRadius: "2px" }}
            />
            <p style={{ fontSize: "0.75rem", color: "#888", fontFamily: "inherit", textAlign: "center", fontStyle: "italic", maxWidth: "300px" }}>
              The CEO of Artchitectours, Mr. Jordi Puig with the Member of the Board of Trustees of UNICEF Spanish Committee, Mrs. Anna Folch.
            </p>
          </div>
        </div>

        {/* Second two-column section */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>

          {/* LEFT — Pymes Amigas details */}
          <div style={{ padding: "40px 56px", borderRight: "1.5px solid #D0D0D0" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}>

              <h2 style={{ ...sectionHead, marginTop: 0 }}>PYMES AMIGAS</h2>

              <p style={bodyText}>
                Since 2021, Artchitectours has been part of the <B>UNICEF's PYMES Amigas Program</B>, an initiative that brings together businesses committed to childhood and sustainable development. Through this collaboration, we support projects that ensure access to education, healthcare, and child protection in emergency contexts.
              </p>
              <p style={{ ...bodyText, fontWeight: 700 }}>
                By adding small collaborations, we multiply the results.
              </p>
              <p style={bodyText}>
                The programme Pymes Amigas is an initiative specially designed for small and medium-sized enterprises, professional associations and other groups in the private sector. It aims to mobilize resources for children's education in Africa.
              </p>
              <p style={bodyText}>
                The entities that participate in this initiative join their efforts to multiply the impact of their action.
              </p>
              <p style={bodyText}>
                Artchitectours collaborates with <B>UNICEF</B>, which means assuming as its own all the ethical and respect principles to promote the protection of the rights of the child, to help meet their basic needs and to increase the opportunities offered to them to fully reach their potential. It helps mainly in areas of extreme poverty, in Africa and other parts of the world. Humanitarian rights are areas of action of UNICEF and include the development of children, adolescents, and participation in the patterns of life, based on education.
              </p>
              <p style={bodyText}>
                We contribute to the <B>Multiplica por la Infancia</B> program, an initiative of UNICEF Spain that facilitates the collaboration of small and medium enterprises, professional associations and other groups of the private sector in the defense of the rights of the most vulnerable children and with the objective to mobilize resources in favor of the education of children in Africa.
              </p>

              {/* Badges */}
              <div style={{ display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap", margin: "24px 0" }}>
                <img src="/csr/pymes-sello.jpg"       alt="Pymes Amigas UNICEF sello 2025"   style={{ height: "90px", objectFit: "contain" }} />
                <img src="/csr/pymes-amigas-logo.png" alt="Pymes Amigas UNICEF logo"          style={{ height: "90px", objectFit: "contain" }} />
              </div>

              <p style={{ ...bodyText, fontWeight: 700 }}>What is the destination of the funds?</p>
              <p style={bodyText}>
                Education represents the hopes, dreams and aspirations of children, families, communities and nations around the world. It is the surest way out of poverty and a fundamental path to healthier, more productive citizens and stronger societies.
              </p>
              <p style={bodyText}>
                Multiplica entities donate to the{" "}
                <a href="https://www.unicef.es/colabora/empresas/multiplica/escuelas-para-africa" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                  Escuelas para África
                </a>{" "}
                (Schools for Africa) initiative.
              </p>

              {/* Pymes banner gif */}
              <img
                src="/csr/pymes-banner.gif"
                alt="Pymes Amigas UNICEF Multiplica"
                style={{ width: "100%", maxWidth: "300px", marginTop: "12px", border: "1.5px solid #E0E0E0", borderRadius: "2px" }}
              />

            </motion.div>
          </div>

          {/* RIGHT — Escuelas para África */}
          <div style={{ padding: "40px 56px" }}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }}>

              <img
                src="/csr/escuelas-africa.jpg"
                alt="Escuelas para África – Schools for Africa programme"
                style={{ width: "100%", maxWidth: "400px", border: "1.5px solid #E0E0E0", borderRadius: "2px", marginBottom: "24px" }}
              />

              <h2 style={{ ...sectionHead, marginTop: 0 }}>Escuelas para África (Schools for Africa)</h2>

              <p style={bodyText}>
                Escuelas para África is an initiative founded in 2004 together with the <B>Nelson Mandela Foundation</B> and the <B>Peter Krämer Foundation</B> to create <B>Child Friendly Schools</B>. They are child-friendly schools that provide a safe and protective environment in which children can learn and play. In addition to providing quality education, the schools provide water, health, food and sanitation facilities, among others.
              </p>
              <p style={bodyText}>
                Since the programme's inception, more than 30 million children have been able to study in child-friendly schools with adequate facilities and materials, well-trained teachers and programmes tailored to all their needs. Access to quality education has also been a key for many children with disabilities, shaping a future they would otherwise never have achieved.
              </p>

              <div style={{
                background: "#F0F2FA",
                border: "1.5px solid #C0CAEE",
                borderRadius: "4px",
                padding: "20px 24px",
                margin: "20px 0",
              }}>
                <p style={{ ...bodyText, fontWeight: 700, fontSize: "1rem", color: "#2346C8", marginBottom: "4px" }}>
                  28.5 million children in 13 countries since 2005
                </p>
                <p style={{ ...bodyText, marginBottom: 0 }}>
                  have benefited from Escuelas para África.
                </p>
              </div>

              <p style={bodyText}>
                Information from the multiplica por la infancia website. For more information click{" "}
                <a href="https://www.unicef.es/colabora/empresas/pymes-amigas" target="_blank" rel="noopener noreferrer" style={{ color: "#2346C8" }}>
                  here
                </a>.
              </p>

            </motion.div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
