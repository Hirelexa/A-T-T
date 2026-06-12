import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function CulturalActivitiesSpainPage() {
  return (
    <TripPageTemplate
      showMap={false}
      heroImage="https://images.unsplash.com/photo-1555993539-1732b0258235?w=1400&q=80"
      heroTitle="CULTURAL ACTIVITIES"
      description={<>
        <P>In <B>Artchitectours</B> we offer a great variety of cultural activities in European capitals and other smaller but also important European cities. Artchitectours also offer getaways to <B>Spanish wineries</B> with interesting architecture or getaways related to new materials, among other topics, always related to the world of architecture and art.</P>
        <P>Our cultural activities include <B>guided visits</B> to iconic buildings and contemporary architecture, <B>seminars and workshops</B> led by practicing architects, talks and presentations at cultural institutions, and <B>architecture walks</B> through historic and contemporary urban districts.</P>
        <P>We organise <B>winery visits</B> that combine architecture and landscape: the Marqués de Riscal winery hotel by Frank Gehry in La Rioja, the Ysios Winery by Santiago Calatrava in Álava, and the Bodega Baigorri by Iñaki Aspiazu — extraordinary examples of how architecture has transformed the wine landscape of northern Spain.</P>
        <P>We also offer thematic activities related to <B>new materials, sustainable construction</B>, and innovative building techniques — tailored for professional groups, students, and architecture enthusiasts who want to go deeper into the discipline beyond the standard tourist itinerary.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1516483638261-f4dbaf036963?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1504279577054-acfeccf8fc52?w=600&q=80"
      includesTitle="ACTIVITIES ON OFFER"
      includesList={[
        "Guided architectural visits to iconic buildings.",
        "Seminars and workshops led by practicing architects.",
        "Architecture walks through historic and contemporary districts.",
        "Winery visits combining architecture and landscape.",
        "Talks at cultural institutions and architecture centres.",
        "Thematic tours on new materials and sustainable construction.",
        "Customised programmes for groups, students, and professionals.",
      ]}
      mainVisits={[
        "Marqués de Riscal Winery Hotel, Frank Gehry (La Rioja).",
        "Ysios Winery, Santiago Calatrava (Álava).",
        "Bodega Baigorri, Iñaki Aspiazu.",
        "Architecture Centre visits in Madrid and Barcelona.",
        "Contemporary housing estates and urban regeneration areas.",
        "Art and design museum behind-the-scenes access.",
      ]}
      itineraryTitle="SAMPLE CULTURAL PROGRAMME — 3 DAYS"
      itineraryOverview={[
        "DAY 1 – ARRIVAL & CITY ORIENTATION",
        "DAY 2 – WINERY ARCHITECTURE TOUR",
        "DAY 3 – WORKSHOPS & DEPARTURE",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – ARRIVAL & CITY ORIENTATION", text: "Arrival and transfer to hotel. Afternoon orientation walk with architect guide through selected urban district.\n\nEvening seminar: introduction to Spanish architecture, from Gaudí's organic modernism to the contemporary work of RCR Arquitectes and Enric Miralles. Night at hotel." },
        { day: "DAY 2 – WINERY ARCHITECTURE TOUR", text: "Breakfast. Private bus to La Rioja (approx. 2–3 hours depending on starting city).\n\nVisit the Marqués de Riscal Winery Hotel by Frank Gehry — a cascade of titanium ribbons over the 19th-century winery, one of the most photographed buildings in Spain. Continue to the Ysios Winery by Santiago Calatrava — its undulating aluminium roof mirrors the sierra behind.\n\nWine tasting lunch. Return. Night at hotel." },
        { day: "DAY 3 – WORKSHOPS & DEPARTURE", text: "Breakfast. Morning workshop: new materials in contemporary construction, or sustainable architecture strategies, or parametric design — programme chosen by group in advance.\n\nAfternoon: closing architectural walk or free time. Transfer to airport for return flight." },
      ]}
    />
  )
}
