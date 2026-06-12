import TripPageTemplate from "../components/TripPageTemplate"
import { useNavigate } from "react-router-dom"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children, style }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px", ...style }}>{children}</p>

const underlineHead = {
  fontSize: "0.78rem",
  fontWeight: 700,
  color: "#111",
  fontFamily: "inherit",
  textDecoration: "underline",
  marginBottom: "6px",
  marginTop: "20px",
  display: "block",
}

export default function TravelServicesPage() {
  const navigate = useNavigate()

  return (
    <TripPageTemplate
      heroImage="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1400&q=80"
      heroTitle="ARCHITECTURE TRAVEL SERVICES"
      description={<>
        <P><B>Artchitectours</B> provides a wide range of services related to architecture tourism. We always focus on customer satisfaction whether we are organizing a tour, a trip, an event or producing a publication. Learn more about our services below.</P>

        <P><B>We take care of:</B></P>
        <P>– Advice on the <B>best itinerary</B> according to the purpose of the trip or guided tour.</P>
        <P>– Reservation of rooms and <B>organization of presentations and seminars</B>.</P>
        <P>– Contacts at destination with <B>renowned architects and designers</B>.</P>
        <P>– <B>Research and documentation</B> of the sites and cities to visit.</P>
        <P>– Integral management of the <B>logistics of the trip</B> (Transportation, accommodation, support, visas, etc …)</P>
        <P>– Purchase <B>tickets at museums and exhibitions</B>.</P>

        <P style={{ marginTop: "24px" }}><B>For three different types of objectives:</B></P>

        <span style={underlineHead}>Educational</span>
        <P>Trips, activities, seminars and events for Technical Architecture Schools, Universities, and Postgraduate Courses.</P>
        <p
          style={{ fontSize: "0.65rem", color: "#c0392b", fontFamily: "inherit", marginBottom: "16px", cursor: "pointer" }}
          onClick={() => navigate("/services/student-trips")}
        >
          Read more+
        </p>

        <span style={underlineHead}>Professional</span>
        <P>Travel, activities, seminars and events for professionals and companies in the construction sector or related to art and design.</P>
        <p
          style={{ fontSize: "0.65rem", color: "#c0392b", fontFamily: "inherit", marginBottom: "16px", cursor: "pointer" }}
          onClick={() => navigate("/services/professionals")}
        >
          Read more+
        </p>

        <span style={underlineHead}>Thematic</span>
        <P>Trips, activities, seminars and monothematic events intended for professionals or lovers of a particular theme, related to culture, architecture, art or design.</P>
        <p
          style={{ fontSize: "0.65rem", color: "#c0392b", fontFamily: "inherit", marginBottom: "8px", cursor: "pointer" }}
          onClick={() => navigate("/services/tailor-made")}
        >
          Read more+
        </p>
      </>}
      photo1={null}
      photo2={null}
      includesList={[]}
      mainVisits={[]}
      itineraryOverview={[]}
      itineraryDetail={[]}
    />
  )
}
