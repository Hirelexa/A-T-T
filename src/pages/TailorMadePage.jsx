import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const bodyText = { fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }
const boldText = { ...bodyText, fontWeight: 700, color: "#222" }
const redHead = { fontSize: "0.78rem", fontWeight: 700, color: "#c0392b", fontFamily: "inherit", marginBottom: "8px", marginTop: "28px" }
const sectionHead = { fontSize: "0.7rem", fontWeight: 700, color: "#111", letterSpacing: "0.08em", fontFamily: "inherit", textTransform: "uppercase", marginBottom: "14px", borderBottom: "2px solid #E8554A", paddingBottom: "6px" }
const B = ({ children }) => <strong>{children}</strong>

export default function TailorMadePage() {
  const navigate = useNavigate()

  return (
    <PageLayout activeTab="TRIPS" showNavRail={false} onTabChange={(tab) => {
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
    }}>
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* Hero */}
        <div style={{ position: "relative", height: "42vh", minHeight: "260px", flexShrink: 0 }}>
          <img
            src="https://images.unsplash.com/photo-1580619305218-8423a7ef79b4?w=1400&q=80"
            alt="Tailor Made Travels"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.58) 100%)",
            display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: "36px",
          }}>
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
              style={{
                color: "#fff", fontWeight: 700,
                fontSize: "clamp(1.4rem, 3.2vw, 2.6rem)",
                letterSpacing: "0.06em", textShadow: "0 2px 14px rgba(0,0,0,0.5)",
                fontFamily: "inherit", textAlign: "center", padding: "0 24px",
              }}
            >
              TAILOR MADE TRAVELS
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }}
          style={{ padding: "48px 40px 64px", maxWidth: "820px" }}
        >
          <p style={bodyText}>
            In Artchitectours we have a wide experience in organizing <B>tailor made trips and activities</B> for groups and individuals; always focused on architecture and art.
          </p>
          <p style={bodyText}>
            We provide a wide variety of services. Always taking care of the <B>quality at a reasonable cost</B>.
          </p>
          <p style={bodyText}>
            Among our clients we can find <B>schools, universities, associations and individuals</B>.
          </p>

          <div style={redHead}>We take care of:</div>

          <p style={bodyText}>– Advice on the <B>best itinerary</B> according to the purpose of the trip or guided tour.</p>
          <p style={bodyText}>– <B>Research and documentation</B> of the sites and cities to visit.</p>
          <p style={bodyText}>– Reservation of rooms and <B>organization of presentations and seminars</B>.</p>
          <p style={bodyText}>– Contacts at destination with <B>renowned architects and designers</B>.</p>
          <p style={bodyText}>– Integral management of the <B>logistics of the trip</B> (Transportation, accommodation, support, visas, etc …)</p>
          <p style={bodyText}>– Purchase <B>tickets at museums, concerts and exhibitions</B>.</p>

          <p style={{ ...boldText, marginTop: "32px" }}>
            We organize tailor made trips and travels for three different types of collectives:
          </p>

          <div style={redHead}>Groups of students</div>
          <p style={bodyText}>
            Trips, activities, seminars and events for Technical Architecture Schools, Universities, and Postgraduate Courses.
          </p>
          <p style={{ fontSize: "0.65rem", color: "#c0392b", fontFamily: "inherit", marginBottom: "20px", cursor: "pointer" }}
            onClick={() => navigate("/services/student-trips")}>
            Read more +
          </p>

          <div style={redHead}>Professional Groups</div>
          <p style={bodyText}>
            Travel, activities, seminars and events aimed at professionals, schools and companies in the construction sector or related to art and design.
          </p>
          <p style={{ fontSize: "0.65rem", color: "#c0392b", fontFamily: "inherit", marginBottom: "20px", cursor: "pointer" }}
            onClick={() => navigate("/services/professionals")}>
            Read more +
          </p>

          <div style={redHead}>Individuals</div>
          <p style={bodyText}>
            Travel, activities, seminars and monothematic events for professionals or lovers of architecture, art and design.
          </p>
          <p style={{ fontSize: "0.65rem", color: "#c0392b", fontFamily: "inherit", marginBottom: "32px", cursor: "pointer" }}>
            Read more +
          </p>

          <div style={{ borderTop: "1.5px solid #D0D0D0", paddingTop: "28px" }}>
            <p style={{ ...boldText, textAlign: "center" }}>
              Make the first step,{" "}
              <span
                style={{ color: "#c0392b", cursor: "pointer", textDecoration: "underline" }}
                onClick={() => navigate("/contact")}
              >
                contact us
              </span>
              {" "}and ask us for your quotation!
            </p>
          </div>
        </motion.div>

      </div>
    </PageLayout>
  )
}
