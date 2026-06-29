import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"
import ContactSidebarForm from "../components/ContactSidebarForm"

const B = ({ children }) => <strong>{children}</strong>

const sectionHead = { fontSize: "1rem", fontWeight: 700, color: "#111", fontFamily: "inherit", marginBottom: "10px", marginTop: "28px", display: "block" }
const bodyText = { fontSize: "0.95rem", color: "#333", lineHeight: 1.9, fontFamily: "inherit", marginBottom: "10px" }

export default function BookingConditionsPage() {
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
        <div style={{ position: "relative", height: "280px", overflow: "hidden", background: "#0d1b2a" }}>
          <img
            src="/heroes/hero-booking.jpg"
            alt="General Booking Conditions"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", opacity: 0.72 }}
          />
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to top, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.1) 100%)",
          }} />
          <div style={{ position: "absolute", bottom: "36px", left: 0, right: 0, textAlign: "center" }}>
            <span style={{
              color: "#fff", fontSize: "2rem", fontWeight: 900,
              letterSpacing: "0.1em", fontFamily: "inherit", textTransform: "uppercase",
              textShadow: "0 2px 12px rgba(0,0,0,0.5)",
            }}>GENERAL BOOKING CONDITIONS</span>
          </div>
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
                Our <B>tours, events and travel programs</B> are intended mainly to the updating of the <B>professional competences</B> of the professionals, and in companies and organizations; as well as for university study trips.
              </p>
              <p style={bodyText}>
                Arquitectura Lúdica S.L. acts as organizer of the full trip, guided tour or event; being a legal travel agency with license GC-002939. And being able in turn to subcontract to other travel agencies, tour operators, receptive, and other suppliers, all necessary services (flights, hotels, buses, restaurants, etc …).
              </p>
              <p style={bodyText}>
                Visits include a <B>complete professional program tailored specifically for architects</B>, allowing you to deduct the trip travel expense. Visits and trips only takes place with a minimum number of participants stipulated in each case.
              </p>
              <p style={bodyText}>The terms and conditions of payment, cancellations and changes are described below.</p>

              {/* Travel Services */}
              <span style={sectionHead}>Travel services:</span>

              <p style={bodyText}>1) The client approves in writing, via registration form or e-mail, the offer issued by Arquitectura Lúdica S.L. communicated via web page or PDF. The approval of the offer is binding for the client.</p>
              <p style={bodyText}>2) The customer will have to pay the price of the entire circuit that the client has reserved to Arquitectura Lúdica S.L after it confirms the availability. Upon receipt of this payment, the order is binding for the Tour Operator.</p>
              <p style={bodyText}>3) If there is not the minimum number of participants required for the trip at the time specified on each trip, it will be canceled and the payment of the reservation made to Lodic Architecture SL will be refunded.</p>
              <p style={bodyText}>4) If the client does not make the payments of the offer issued by the Tour Operator, after approval of the offer, the tour operator has the right to cancel the agreement. In such case, Arquitectura Lúdica S.L has the right to charge a fee corresponding to a cancellation fee.</p>
              <p style={bodyText}>5) The customer has the right to cancel the order. The cancellation must be in writing and is effective upon receipt by Arquitectura Lúdica S.L. The client must pay a cancellation fee to Arquitectura Lúdica S.L for the ground services. The amount will be determined by the prior time before the start of the program when the cancellation is made.</p>

              <ul style={{ paddingLeft: "24px", margin: "8px 0 16px" }}>
                {[
                  "More than 90 days – 15% of the price",
                  "65 to 90 days – 25% of the price",
                  "32 to 64 days – 75% of the price",
                  "15 to 31 days – 85% of the price",
                  "7 to 14 days – 95% of the price",
                  "Less than 7 days – 100% of the price",
                ].map((item, i) => (
                  <li key={i} style={{ ...bodyText, marginBottom: "4px" }}>{item}</li>
                ))}
              </ul>
              <p style={bodyText}>Once air tickets are issued, they will generate 100% of the expenses, unless the rate permits changes or full or partial refunds.</p>

              <p style={bodyText}>6) The tour operator reserves the right to change the schedule and schedule according to the availability of requested services, and weather conditions.</p>
              <p style={bodyText}>7) Prices quoted are per person for a group of a certain minimum size.</p>
              <p style={bodyText}>8) At prices do not add VAT.</p>
              <p style={bodyText}>9) Arquitectura Lúdica S.L reserves the right to change prices according to unforeseen changes in the subcontractors charged to Arquitectura Lúdica S.L.</p>
              <p style={bodyText}>10) Arquitectura Lúdica S.L has the right to modify the travel date without liability for compensation to the client for any circumstance of force majeure that prevents the trip organized at the agreed time.</p>
              <p style={bodyText}>11) Price: It will be paid at the latest for the approval of the combined travel offer or the delivery of the documentation in the loose service. In the combined trip, the prices can be revised, both upwards and downwards, according to variation of exchange rates, transport tariffs, fuel costs, taxes and subsequent taxes, before 20 days of departure date.</p>

              <p style={bodyText}><B>Exclusions:</B> Visas, airport taxes and / or entrance and exit taxes, vaccination certificates, parking expenses, extras such as coffees, wines, spirits, mineral waters not included, special dietary regimes – even in the cases of Full board or half board, laundry and ironing, optional hotel services.</p>
              <p style={bodyText}><B>Alterations:</B> In case of alterations, the client will be informed that he will give up or accept the alterations of the services with the corresponding price variation.</p>
              <p style={bodyText}>The consumer is obliged to communicate any breach of contract execution immediately.</p>
              <p style={bodyText}>All users, without exception (children included), must keep in order their personal, family (paternal permits), visas and corresponding sanitary documents, whether the passport or ID, according to the laws of the country or countries visited. The Agency declines all responsibility for acts of this nature, being on account of the consumer any expense that originates.</p>

              {/* Guided Tours */}
              <span style={sectionHead}>Guided Tours and Getaways:</span>

              <p style={bodyText}>1) The client must approve in writing (via e-mail or contract) the offer issued by Artchitectours. Approval of the offer is binding for the client.</p>
              <p style={bodyText}>2) The customer must pay 50% of the price of the entire circuit contracted in writing as a deposit before the tour, after the tour confirms the availability. Upon receipt of this payment, the order is binding for Artchitectours.</p>
              <p style={bodyText}>3) The second payment of the contracted services must be made no later than 10 days before the date of completion of the tour. Tours on Sundays and on holidays have a surcharge of 20%.</p>
              <p style={bodyText}>4) If the client does not make the payments of the offer issued by Artchitectours, prior approval of the offer, Artchitectours has the right to cancel the agreement.</p>
              <p style={bodyText}>5) Cancellation fees for Guided Tours:</p>

              <ul style={{ paddingLeft: "24px", margin: "8px 0 16px" }}>
                {[
                  "More than 30 days – No charge",
                  "15 to 30 days – 50% of the price",
                  "8 to 14 days – 75% of the price",
                  "2 to 7 days – 90% of the price",
                  "Less than 2 days – 100% of the price",
                ].map((item, i) => (
                  <li key={i} style={{ ...bodyText, marginBottom: "4px" }}>{item}</li>
                ))}
              </ul>

              <p style={bodyText}>Any dispute shall be resolved at the <B>Barcelona Court of Justice</B> in Spain.</p>
              <p style={bodyText}>The itineraries are not the tourist packages within the meaning of the Combined Travel Law and therefore the general terms and conditions for package travel do not apply.</p>
              <p style={bodyText}>We recommend that the client <B>purchase travel insurance</B> that covers the cancellation fee for that purpose.</p>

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
