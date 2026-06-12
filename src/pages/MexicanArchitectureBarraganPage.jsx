import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function MexicanArchitectureBarraganPage() {
  return (
    <TripPageTemplate
      mapQuery="Mexico City, Mexico"
      heroImage="https://images.unsplash.com/photo-1518638150340-f706e86654de?w=1400&q=80"
      heroTitle="MEXICAN ARCHITECTURE: LUIS BARRAGAN"
      description={<>
        <P>The main objective of this trip is to visit Mexican architecture through the work of <B>Mexican architects</B>, without forgetting the traces of the <B>Aztecs</B>. We will focus on new buildings by <B>contemporary architects</B>.</P>
        <P><B>Luis Barragán</B> (1902–1988), winner of the Pritzker Prize in 1980, is the central figure of Mexican architecture. His work synthesizes the traditions of Mexican vernacular architecture with the lessons of European modernism — walls of intense colour, water, light and silence are the instruments of an architecture of emotional depth and spiritual resonance.</P>
        <P>The trip visits his most important works in Mexico City and the surrounding area: his <B>Casa Barragán</B> (now a UNESCO World Heritage Site), the Satellite City Towers, the Chapel of the Capuchinas Sacramentarias, and the extraordinary equestrian suburb of <B>Las Arboledas</B>.</P>
        <P>The ancient city of <B>Teotihuacan</B> provides the pre-Columbian counterpoint: the Pyramid of the Sun and the Pyramid of the Moon remain among the most impressive architectural achievements in the history of humanity, demonstrating that Mexico's architectural genius is truly ancient.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1518638150340-f706e86654de?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1512813195386-6cf811ad3542?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for day trips to Teotihuacan and Las Arboledas.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets including Casa Barragán.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Casa Barragán (UNESCO World Heritage Site), Mexico City.",
        "Satellite City Towers, Barragán & Mathias Goeritz.",
        "Chapel of the Capuchinas Sacramentarias, Luis Barragán.",
        "Las Arboledas equestrian suburb, Luis Barragán.",
        "Teotihuacan — Pyramid of the Sun and Pyramid of the Moon.",
        "National Autonomous University of Mexico (UNAM) campus.",
        "Museo Soumaya, Fernando Romero (Mexico City).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS IN MEXICO CITY"
      itineraryOverview={[
        "DAY 1 – MEXICO CITY (Flight)",
        "DAY 2 – MEXICO CITY: Historic Centre & UNAM",
        "DAY 3 – LUIS BARRAGÁN: Casa & Chapel",
        "DAY 4 – TEOTIHUACAN",
        "DAY 5 – BARRAGÁN'S URBAN WORKS",
        "DAY 6 – MEXICO CITY (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – MEXICO CITY (FLIGHT)", text: "Arrival at Mexico City International Airport. Transfer to hotel in the Polanco or Roma Norte district.\n\nEvening introduction walk in the Condesa and Roma neighbourhoods — Mexico City's architectural belle époque, with its art nouveau and art deco apartment buildings and tree-lined boulevards.\n\nNight in Mexico City." },
        { day: "DAY 2 – MEXICO CITY: HISTORIC CENTRE & UNAM", text: "Breakfast. Morning in the Historic Centre (Centro Histórico): the Zócalo — one of the world's largest urban plazas. The Metropolitan Cathedral (1573–1813). The Templo Mayor — the twin-pyramid heart of the Aztec capital Tenochtitlan, excavated beneath the colonial city in 1978.\n\nAfternoon: UNAM campus — Ciudad Universitaria, the largest modernist campus in Latin America, designed in 1952 by a team of architects including Mario Pani and Enrique del Moral. The library tower by Juan O'Gorman, entirely covered in mosaic murals, is one of the great icons of Mexican architecture.\n\nNight in Mexico City." },
        { day: "DAY 3 – LUIS BARRAGÁN: CASA & CHAPEL", text: "Breakfast. Morning: Casa Barragán in Tacubaya — Barragán's own house and studio (1947–1948), now a UNESCO World Heritage Site. The sequence of spaces — from the library to the garden to the rooftop terrace — is a masterclass in the use of light, colour, water and silence as architectural material.\n\nAfternoon: the Chapel of the Capuchinas Sacramentarias in Tlalpan — a small convent chapel where a single stained glass screen washes the entire interior in golden light. Then the Chapel Lomas de Cuernavaca — another intimate sacred space of extraordinary spatial quality.\n\nNight in Mexico City." },
        { day: "DAY 4 – TEOTIHUACAN", text: "Breakfast. Private bus to the ancient city of Teotihuacan (1 hour north of Mexico City).\n\nFull day at the site: the Avenue of the Dead, the Pyramid of the Sun (65m high — the third largest pyramid in the world), the Pyramid of the Moon, and the Temple of the Feathered Serpent. Guided analysis of the city's urban planning and cosmological geometry — the entire city is oriented to astronomical alignments.\n\nReturn to Mexico City. Night in Mexico City." },
        { day: "DAY 5 – BARRAGÁN'S URBAN WORKS", text: "Breakfast. Morning: Las Arboledas — Barragán's masterpiece of landscape urbanism. The Fuente del Bebedero (trough fountain) and the tree-lined equestrian track create a sequence of spatial experiences of extraordinary poetic quality.\n\nAfternoon: the Satellite City Towers (Torres de Satélite, 1957) — five concrete prisms of different heights and colours, co-designed with sculptor Mathias Goeritz, creating a landmark at the northern entrance to Mexico City. Visit to the Museo Soumaya by Fernando Romero — a contemporary counterpoint with its undulating aluminium façade.\n\nEvening: Museo Tamayo Arte Contemporáneo — architecture by Teodoro González de León and Abraham Zabludovsky. Night in Mexico City." },
        { day: "DAY 6 – MEXICO CITY (RETURN FLIGHT)", text: "Breakfast. Free morning in Mexico City — the Museo Nacional de Antropología, with its extraordinary collection of pre-Columbian art housed under a single spectacular cantilevered canopy; or the Mercado de Artesanías for contemporary Mexican craft and design.\n\nTransfer to Mexico City airport. Return flight." },
      ]}
    />
  )
}
