import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const B = ({ children }) => <strong>{children}</strong>

const h1Style = { fontSize: "2rem", fontWeight: 700, letterSpacing: "0.04em", color: "#111", fontFamily: "inherit", marginTop: 0, marginBottom: "10px" }
const sectionHead = { fontSize: "1.1rem", fontWeight: 700, color: "#111", letterSpacing: "0.02em", fontFamily: "inherit", marginBottom: "14px", borderBottom: "2px solid #E8554A", paddingBottom: "8px", marginTop: "40px", display: "block" }
const clauseLabel = { fontSize: "0.9rem", fontWeight: 700, color: "#111", fontFamily: "inherit", marginBottom: "6px", marginTop: "20px", display: "block" }
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "12px" }

const SUB_NAV = [
  { label: "Contact us",                  path: "/contact" },
  { label: "Company",                     path: "/contact/company" },
  { label: "Clients",                     path: "/contact/clients" },
  { label: "Booking conditions",          path: "/contact/booking-conditions" },
  { label: "Subscribe to our Newsletter", path: "/contact/newsletter" },
]

const Table = ({ rows }) => (
  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem", fontFamily: "inherit", marginBottom: "16px", marginTop: "10px" }}>
    <thead>
      <tr style={{ background: "#F0F2FA" }}>
        <th style={{ padding: "10px 16px", border: "1.5px solid #D0D0D0", textAlign: "left", fontWeight: 700, letterSpacing: "0.05em" }}>Timeframe</th>
        <th style={{ padding: "10px 16px", border: "1.5px solid #D0D0D0", textAlign: "left", fontWeight: 700, letterSpacing: "0.05em" }}>Fee</th>
      </tr>
    </thead>
    <tbody>
      {rows.map(([t, f], i) => (
        <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#FAFAFA" }}>
          <td style={{ padding: "10px 16px", border: "1.5px solid #D0D0D0", color: "#333" }}>{t}</td>
          <td style={{ padding: "10px 16px", border: "1.5px solid #D0D0D0", color: "#333" }}>{f}</td>
        </tr>
      ))}
    </tbody>
  </table>
)

export default function BookingConditionsPage() {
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
            const active = item.path === "/contact/booking-conditions"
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

        <div style={{ padding: "40px 56px", maxWidth: "960px" }}>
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

            <h1 style={h1Style}>General Booking Conditions</h1>
            <div style={{ width: "48px", height: "3px", background: "#E8554A", marginBottom: "32px" }} />

            <p style={bodyText}>Our <B>tours, events and travel programs</B> are intended mainly to the updating of the <B>professional competences</B> of the professionals, and in companies and organizations; as well as for university study trips.</p>
            <p style={bodyText}>Arquitectura Lúdica S.L. acts as organizer of the full trip, guided tour or event; being a legal travel agency with license GC-002939.</p>
            <p style={bodyText}>Visits include a <B>complete professional program tailored specifically for architects</B>, allowing you to deduct the trip travel expense.</p>

            {/* ── Travel Services ── */}
            <span style={sectionHead}>Travel Services</span>

            <span style={clauseLabel}>1) Offer Approval</span>
            <p style={bodyText}>The client approves in writing, via registration form or e-mail, the offer issued by Arquitectura Lúdica S.L.</p>

            <span style={clauseLabel}>2) Payment Terms</span>
            <p style={bodyText}>The customer will have to pay the price of the entire circuit that the client has reserved to Arquitectura Lúdica S.L after it confirms the availability.</p>

            <span style={clauseLabel}>3) Minimum Participants</span>
            <p style={bodyText}>If there is not the minimum number of participants required for the trip at the time specified on each trip, it will be canceled and the payment of the reservation made to Lodic Architecture SL will be refunded.</p>

            <span style={clauseLabel}>4) Non-Payment Consequences</span>
            <p style={bodyText}>If the client does not make the payments of the offer issued by the Tour Operator, after approval of the offer, the tour operator has the right to cancel the agreement.</p>

            <span style={clauseLabel}>5) Cancellation Fees</span>
            <Table rows={[
              ["More than 90 days", "15% of price"],
              ["65 to 90 days",     "25% of price"],
              ["32 to 64 days",     "75% of price"],
              ["15 to 31 days",     "85% of price"],
              ["7 to 14 days",      "95% of price"],
              ["Less than 7 days",  "100% of price"],
            ]} />
            <p style={bodyText}>Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full or partial refunds.</p>

            <span style={clauseLabel}>6) Schedule Modifications</span>
            <p style={bodyText}>The tour operator reserves the right to change the schedule and schedule according to the availability of requested services, and weather conditions.</p>

            <span style={clauseLabel}>7) Group Pricing</span>
            <p style={bodyText}>Prices quoted are per person for a group of a certain minimum size.</p>

            <span style={clauseLabel}>8) VAT Exclusion</span>
            <p style={bodyText}>At prices do not add VAT.</p>

            <span style={clauseLabel}>9) Price Adjustments</span>
            <p style={bodyText}>Arquitectura Lúdica S.L reserves the right to change prices according to unforeseen changes in the subcontractors charged to Arquitectura Lúdica S.L.</p>

            <span style={clauseLabel}>10) Force Majeure</span>
            <p style={bodyText}>Arquitectura Lúdica S.L has the right to modify the travel date without liability for compensation to the client for any circumstance of force majeure that prevents the trip organized at the agreed time.</p>

            <span style={clauseLabel}>11) Payment Deadline &amp; Price Revisions</span>
            <p style={bodyText}>Price: It will be paid at the latest for the approval of the combined travel offer or the delivery of the documentation in the loose service.</p>
            <p style={bodyText}>In the combined trip, the prices can be revised, both upwards and downwards, according to variation of exchange rates, transport tariffs, fuel costs, taxes and subsequent taxes, before 20 days of departure date.</p>
            <p style={bodyText}><B>Exclusions:</B> Visas, airport taxes and / or entrance and exit taxes, vaccination certificates, parking expenses, extras such as coffees, wines, spirits, mineral waters not included, special dietary regimes – even in the cases of Full board or half board, laundry and ironing, optional hotel services.</p>
            <p style={bodyText}><B>Documentation Requirements:</B> All users, without exception (children included), must keep in order their personal, family (paternal permits), visas and corresponding sanitary documents, whether the passport or ID, according to the laws of the country or countries visited.</p>

            {/* ── Guided Tours ── */}
            <span style={sectionHead}>Guided Tours and Getaways</span>

            <span style={clauseLabel}>1) Offer Approval</span>
            <p style={bodyText}>The client must approve in writing (via e-mail or contract) the offer issued by Artchitectours.</p>

            <span style={clauseLabel}>2) Deposit Payment</span>
            <p style={bodyText}>The customer must pay 50% of the price of the entire circuit contracted in writing as a deposit before the tour, after the tour confirms the availability.</p>

            <span style={clauseLabel}>3) Final Payment</span>
            <p style={bodyText}>The second payment of the contracted services must be made no later than 10 days before the date of completion of the tour.</p>
            <p style={bodyText}>Tours on Sundays and on holidays have a surcharge of 20%.</p>

            <span style={clauseLabel}>4) Non-Payment Rights</span>
            <p style={bodyText}>If the client does not make the payments of the offer issued by Artchitectours, prior approval of the offer, Artchitectours has the right to cancel the agreement.</p>

            <span style={clauseLabel}>5) Guided Tour Cancellation Fees</span>
            <Table rows={[
              ["More than 30 days", "No charge"],
              ["15 to 30 days",     "50% of price"],
              ["8 to 14 days",      "75% of price"],
              ["2 to 7 days",       "90% of price"],
              ["Less than 2 days",  "100% of price"],
            ]} />

            <p style={bodyText}>Any dispute shall be resolved at the <B>Barcelona Court of Justice</B> in Spain.</p>
            <p style={bodyText}>The itineraries are not the tourist packages within the meaning of the Combined Travel Law and therefore the general terms and conditions for package travel do not apply.</p>
            <p style={bodyText}>We recommend that the client <B>purchase travel insurance</B> that covers the cancellation fee for that purpose.</p>

          </motion.div>
        </div>
      </div>
    </PageLayout>
  )
}
