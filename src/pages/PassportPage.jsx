import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import { Plane, Check } from "lucide-react"

const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  border: "1.5px solid #E2E5F0",
  background: "#fff",
  fontFamily: "inherit",
  fontSize: "0.85rem",
  color: "#000",
  outline: "none",
  borderRadius: "2px",
  letterSpacing: "0.04em",
  boxSizing: "border-box",
}

const labelStyle = {
  display: "block",
  fontSize: "0.75rem",
  fontWeight: 700,
  letterSpacing: "0.12em",
  color: "#000",
  fontFamily: "inherit",
  marginBottom: "5px",
  textTransform: "uppercase",
}

const bodyText = {
  fontSize: "0.65rem",
  color: "#444",
  lineHeight: 1.85,
  fontFamily: "inherit",
  marginBottom: "8px",
}

const sectionHead = {
  fontSize: "0.7rem",
  fontWeight: 700,
  color: "#111",
  fontFamily: "inherit",
  marginBottom: "6px",
  marginTop: "20px",
}

const B = ({ children }) => <strong>{children}</strong>

export default function PassportPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", country: "", phone: "", interested: "" })
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => { e.preventDefault(); setSent(true) }

  const Field = ({ label, fkey, type = "text" }) => (
    <div>
      <label style={labelStyle}>{label} <span style={{ color: "#2563EB" }}>*</span></label>
      <input
        type={type}
        required
        value={form[fkey]}
        onChange={e => setForm(f => ({ ...f, [fkey]: e.target.value }))}
        style={inputStyle}
      />
    </div>
  )

  return (
    <PageLayout activeTab="TRIPS" onTabChange={(tab) => {
      if (tab === "TRIPS") navigate("/trips")
      if (tab === "CSR") navigate("/csr/unicef-pymes-amigas")
      if (tab === "CONTACT") navigate("/contact")
      if (tab === "TRAVEL SERVICES") navigate("/travel-services")
    }}>
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* Hero */}
        <div style={{ position: "relative", flexShrink: 0 }}>
          <motion.img
            src="https://artchitectourstravel.com/wp-content/uploads/2025/05/Cover-passport-ENG2.png"
            alt="Passport Artchitectours"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}
            style={{ width: "100%", display: "block" }}
          />

          {/* Title bar */}
          <div style={{
            background: "#000", padding: "14px 24px",
            textAlign: "center",
          }}>
            <span style={{
              color: "#fff", fontWeight: 700,
              fontSize: "clamp(1rem, 2vw, 1.4rem)",
              letterSpacing: "0.1em", fontFamily: "inherit",
            }}>
              PASSPORT ARTCHITECTOURS
            </span>
          </div>
        </div>

        {/* Tagline */}
        <div style={{ padding: "40px 48px 0", textAlign: "center" }}>
          <motion.p
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.5 }}
            style={{
              fontSize: "0.8rem", color: "#444", fontStyle: "italic",
              fontFamily: "inherit", letterSpacing: "0.02em",
            }}
          >
            Artchitectours wants to reward your loyalty, thank you for trusting us.
          </motion.p>
        </div>

        {/* Passport card image */}
        <div style={{ display: "flex", justifyContent: "center", padding: "32px 48px" }}>
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.5 }}
            style={{
              width: "280px",
              border: "2px solid #111",
              borderRadius: "16px",
              overflow: "hidden",
              boxShadow: "0 4px 24px rgba(0,0,0,0.12)",
              background: "#F8F8F8",
              padding: "32px 24px 24px",
              textAlign: "center",
            }}
          >
            {/* Logo */}
            <div style={{
              width: "80px", height: "80px", borderRadius: "50%",
              border: "2.5px solid #111", margin: "0 auto 16px",
              display: "flex", alignItems: "center", justifyContent: "center",
              overflow: "hidden", background: "#fff",
            }}>
              <img src="/logo.png" alt="Artchitectours" style={{ width: "70px", objectFit: "contain" }} />
            </div>
            <div style={{ fontWeight: 900, fontSize: "1.3rem", letterSpacing: "0.15em", fontFamily: "inherit", color: "#111", borderBottom: "2px solid #111", paddingBottom: "6px", marginBottom: "6px" }}>
              PASSPORT
            </div>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.2em", color: "#444", fontFamily: "inherit", marginBottom: "20px" }}>
              TRIPS &amp; TOURS
            </div>
            <div style={{
              display: "flex", alignItems: "center", gap: "10px",
              border: "1.5px solid #111", borderRadius: "4px",
              padding: "6px 10px", justifyContent: "flex-start",
            }}>
              <img src="/logo.png" alt="Artchitectours" style={{ height: "28px", objectFit: "contain" }} />
            </div>
          </motion.div>
        </div>

        {/* Passport info section — passport page style */}
        <div style={{ position: "relative", background: "#ede8cf", overflow: "hidden", border: "1px solid #c8be9f" }}>

          {/* Stamp: Blue triangle IMMIGRATION (top center) */}
          <div style={{ position: "absolute", top: "3%", left: "27%", width: "210px", opacity: 0.22, pointerEvents: "none" }}>
            <svg viewBox="0 0 230 210" width="100%" height="100%">
              <polygon points="115,6 6,198 224,198" stroke="#5a8ab5" strokeWidth="3.5" fill="none" strokeDasharray="9,4"/>
              <polygon points="115,24 24,185 206,185" stroke="#5a8ab5" strokeWidth="1.5" fill="none"/>
              <text x="115" y="180" textAnchor="middle" fontSize="15" fill="#5a8ab5" fontFamily="serif" letterSpacing="5" fontWeight="bold">IMMIGRATION</text>
              <Plane x={91} y={86} size={48} color="#5a8ab5" strokeWidth={1.5} />
            </svg>
          </div>

          {/* Stamp: Blue circle ARRIVAL (top right) */}
          <div style={{ position: "absolute", top: "2%", right: "4%", width: "195px", opacity: 0.2, pointerEvents: "none" }}>
            <svg viewBox="0 0 200 200" width="100%" height="100%">
              <circle cx="100" cy="100" r="92" stroke="#5a8ab5" strokeWidth="3" fill="none" strokeDasharray="6,3"/>
              <circle cx="100" cy="100" r="80" stroke="#5a8ab5" strokeWidth="1.2" fill="none"/>
              <text x="100" y="44" textAnchor="middle" fontSize="16" fill="#5a8ab5" fontFamily="serif" fontWeight="bold" letterSpacing="7">ARRIVAL</text>
              <Plane x={73} y={77} size={54} color="#5a8ab5" strokeWidth={1.5} />
            </svg>
          </div>

          {/* Stamp: Red DEPARTURE diagonal (middle left) */}
          <div style={{ position: "absolute", top: "42%", left: "5%", opacity: 0.3, transform: "rotate(-28deg)", pointerEvents: "none" }}>
            <div style={{ border: "4px solid #c03030", padding: "4px 18px", display: "inline-block" }}>
              <div style={{ fontSize: "2.2rem", fontWeight: 900, color: "#c03030", fontFamily: "Georgia, serif", letterSpacing: "0.12em", lineHeight: 1 }}>
                DEPARTURE
              </div>
            </div>
          </div>

          {/* Stamp: Blue small circle (bottom center-left) */}
          <div style={{ position: "absolute", bottom: "7%", left: "35%", width: "135px", opacity: 0.2, pointerEvents: "none" }}>
            <svg viewBox="0 0 200 200" width="100%" height="100%">
              <circle cx="100" cy="100" r="92" stroke="#5a8ab5" strokeWidth="3" fill="none" strokeDasharray="6,3"/>
              <circle cx="100" cy="100" r="80" stroke="#5a8ab5" strokeWidth="1.2" fill="none"/>
              <Plane x={72} y={72} size={56} color="#5a8ab5" strokeWidth={1.5} />
            </svg>
          </div>

          {/* Stamp: Pink VISA APPROVED rect (bottom right) */}
          <div style={{ position: "absolute", bottom: "7%", right: "4%", opacity: 0.32, transform: "rotate(-4deg)", pointerEvents: "none" }}>
            <div style={{ border: "4px solid #d05080", borderRadius: "6px", padding: "8px 22px", display: "inline-block" }}>
              <div style={{ fontSize: "3rem", fontWeight: 900, color: "#d05080", fontFamily: "Georgia, serif", letterSpacing: "0.08em", lineHeight: 1.1, textAlign: "center" }}>
                VISA<br/>APPROVED
              </div>
            </div>
          </div>

          {/* Stamp: Green VISA APPROVED rect (bottom left, partially cut) */}
          <div style={{ position: "absolute", bottom: "-2%", left: "-2%", opacity: 0.28, transform: "rotate(6deg)", pointerEvents: "none" }}>
            <div style={{ border: "4px solid #359960", borderRadius: "6px", padding: "8px 22px", display: "inline-block" }}>
              <div style={{ fontSize: "2.4rem", fontWeight: 900, color: "#359960", fontFamily: "Georgia, serif", letterSpacing: "0.08em", lineHeight: 1.1, textAlign: "center" }}>
                VISA<br/>APPROVED
              </div>
            </div>
          </div>

          {/* Stamp: Pink triangle IMMIGRATION (bottom center-right) */}
          <div style={{ position: "absolute", bottom: "-2%", left: "54%", width: "165px", opacity: 0.22, pointerEvents: "none" }}>
            <svg viewBox="0 0 230 210" width="100%" height="100%">
              <polygon points="115,6 6,198 224,198" stroke="#d05880" strokeWidth="3.5" fill="none" strokeDasharray="9,4"/>
              <polygon points="115,24 24,185 206,185" stroke="#d05880" strokeWidth="1.5" fill="none"/>
              <text x="115" y="180" textAnchor="middle" fontSize="15" fill="#d05880" fontFamily="serif" letterSpacing="5" fontWeight="bold">IMMIGRATION</text>
              <Plane x={91} y={86} size={48} color="#d05880" strokeWidth={1.5} />
            </svg>
          </div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.5 }}
            style={{ position: "relative", zIndex: 1, padding: "40px 48px", maxWidth: "900px" }}
          >
            <p style={{ ...sectionHead, fontFamily: "Georgia,'Times New Roman',serif" }}><strong>What is it?</strong></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>
              The Artchitectours Passport is a subscription that allows you to <B>collect visas and receive discounts</B> and benefits on future trips and tours.
            </p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>
              The Artchitectours Passport is provided in PDF format and digital "visas" can be added.
            </p>

            <p style={{ ...sectionHead, fontFamily: "Georgia,'Times New Roman',serif" }}><strong>How does it work?</strong></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>
              When <B>traveling</B> with Artchitectours, a visa is issued for each registered participant.
            </p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>
              By accumulating visas, you gain <B>access to better discounts and benefits.</B>
            </p>

            <p style={{ ...sectionHead, marginTop: "24px", fontFamily: "Georgia,'Times New Roman',serif" }}><strong>Trips</strong></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 2 trips – <B>5% discount</B></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 3 to 4 trips – <B>10% discount</B></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 5 to 6 trips – <B>15% discount</B></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 7 to 8 trips – <B>20% discount</B></p>

            <p style={{ ...bodyText, marginTop: "16px", fontFamily: "Georgia,'Times New Roman',serif" }}>
              For <B>guided tours by hours (4 or 8 hours)</B>, one visa is granted per tour contracted for a person plus companion.
            </p>

            <p style={{ ...sectionHead, marginTop: "24px", fontFamily: "Georgia,'Times New Roman',serif" }}><strong>Tours</strong></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 2 guided visits – <B>10% discount</B></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 3 to 4 guided visits – <B>20% discount</B></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 5 to 6 guided visits – <B>25% discount</B></p>
            <p style={{ ...bodyText, fontFamily: "Georgia,'Times New Roman',serif" }}>From 7 to 8 guided visits – <B>Free tour</B></p>

            <p style={{ ...bodyText, marginTop: "16px", fontFamily: "Georgia,'Times New Roman',serif" }}>
              Artchitectours will update each client's passport and email it after every trip or tour booked with us.
            </p>
            <p style={{ ...bodyText, fontStyle: "italic", color: "#666", fontFamily: "Georgia,'Times New Roman',serif" }}>
              * This offer cannot be combined with other promotions.
            </p>
          </motion.div>
        </div>

        <div style={{ borderTop: "1.5px solid #E2E5F0" }} />

        {/* Registration form */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.5 }}
          style={{ padding: "40px 48px 64px" }}
        >
          <p style={{
            fontSize: "0.72rem", fontWeight: 700, color: "#111",
            fontFamily: "inherit", marginBottom: "28px", letterSpacing: "0.04em",
          }}>
            Register for the Artchitectours Passport program now!
          </p>

          {sent ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{
                textAlign: "center", padding: "40px 0",
                color: "#000", fontFamily: "inherit",
                fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em",
              }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: "12px" }}><Check size={32} /></div>
              MESSAGE SENT!
              <div style={{ fontSize: "0.62rem", color: "#888", marginTop: "8px", fontWeight: 400 }}>
                We'll be in touch shortly.
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Row 1 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px", marginBottom: "20px" }}>
                <Field label="First name" fkey="firstName" />
                <Field label="Last name" fkey="lastName" />
                <Field label="Email" fkey="email" type="email" />
              </div>
              {/* Row 2 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px", marginBottom: "28px" }}>
                <Field label="Country" fkey="country" />
                <Field label="Phone number" fkey="phone" type="tel" />
                <Field label="I'm interested in" fkey="interested" />
              </div>
              <button type="submit" style={{
                padding: "10px 32px",
                background: "#fff",
                color: "#111",
                border: "1.5px solid #111",
                fontFamily: "inherit",
                fontSize: "0.65rem",
                fontWeight: 700,
                letterSpacing: "0.08em",
                cursor: "pointer",
                borderRadius: "2px",
              }}>
                Send
              </button>
            </form>
          )}
        </motion.div>

      </div>
    </PageLayout>
  )
}
