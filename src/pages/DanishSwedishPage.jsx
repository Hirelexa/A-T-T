import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function DanishSwedishPage() {
  return (
    <TripPageTemplate
      mapQuery="Copenhagen, Denmark"
      heroImage="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?w=1400&q=80"
      heroTitle="DANISH ARCHITECTURE / SWEDISH ARCHITECTURE"
      description={<>
        <P><B>Copenhagen</B>, the Danish capital, has spent the last 500 years in continual architectural renovation. Today, it is an eclectic mosaic of buildings that stand out for their mix of unconventional styles.</P>
        <P>The <B>8 House</B> and <B>VM Houses</B> by Bjarke Ingels Group (BIG) are icons of 21st-century residential architecture. The Copenhagen Opera House by Henning Larsen and the new Harbour Bath by JDS Architects have transformed the city's waterfront.</P>
        <P><B>Malmö</B>, Sweden, is connected to Copenhagen by the Øresund Bridge — itself an engineering masterpiece — and home to the <B>Turning Torso</B> by Santiago Calatrava, Sweden's most recognizable contemporary building.</P>
        <P>In <B>Stockholm</B>, we discover a rich tradition of Swedish modernism: the City Hall by Ragnar Östberg, the Woodland Cemetery by Asplund and Lewerentz (UNESCO World Heritage), and contemporary works by Wingårdh Arkitektkontor.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1548625149-720247b88a16?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for entire trip.",
        "Lodging in 3* hotel in double room.",
        "Breakfast.",
        "Transport to/from airports.",
        "Public transport cards.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "8 House & VM Houses, BIG (Copenhagen).",
        "Copenhagen Opera House, Henning Larsen.",
        "Øresund Bridge, Dissing+Weitling / Arup.",
        "Turning Torso, Santiago Calatrava (Malmö).",
        "Stockholm City Hall, Ragnar Östberg.",
        "Woodland Cemetery, Asplund & Lewerentz (UNESCO).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS DANISH & SWEDISH ARCHITECTURE"
      itineraryOverview={[
        "DAY 1 – COPENHAGEN (Flight)",
        "DAY 2 – COPENHAGEN: Harbour & BIG buildings",
        "DAY 3 – MALMÖ: Turning Torso & Øresund",
        "DAY 4 – STOCKHOLM (Train)",
        "DAY 5 – STOCKHOLM: City Hall & Woodland Cemetery",
        "DAY 6 – STOCKHOLM (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – COPENHAGEN (FLIGHT)", text: "Meet at airport. Flight to Copenhagen. Transfer by Metro to hotel.\n\nEvening introduction walk: the Strøget, Nyhavn harbour, and the Black Diamond extension of the Royal Library by Schmidt Hammer Lassen.\n\nNight in Copenhagen." },
        { day: "DAY 2 – COPENHAGEN: HARBOUR & BIG BUILDINGS", text: "Breakfast. Morning bus tour: the 8 House, VM Houses, and Mountain Dwellings by Bjarke Ingels Group.\n\nAfternoon: Copenhagen Opera House by Henning Larsen, Harbour Bath by JDS Architects. Walk along the new waterfront of Islands Brygge. Danish Architecture Centre (DAC) in the BLOX building by OMA.\n\nNight in Copenhagen." },
        { day: "DAY 3 – MALMÖ: TURNING TORSO & ØRESUND BRIDGE", text: "Breakfast. Private bus to Malmö via the Øresund Bridge (approx. 35 minutes, crossing the bridge is part of the experience).\n\nVisit the Turning Torso by Santiago Calatrava. Tour of the Western Harbour (Västra Hamnen) regeneration district: Bo01 area with buildings by various Scandinavian architects. Afternoon free in Malmö old town.\n\nReturn to Copenhagen. Night in Copenhagen." },
        { day: "DAY 4 – STOCKHOLM (TRAIN)", text: "Breakfast. Check out. High-speed train to Stockholm (approx. 5 hours).\n\nArrive Stockholm. Check in hotel. Evening walk along Södermalm and the waterfront.\n\nNight in Stockholm." },
        { day: "DAY 5 – STOCKHOLM: CITY HALL & WOODLAND CEMETERY", text: "Breakfast. Morning visit to Stockholm City Hall by Ragnar Östberg — venue of the Nobel Prize banquet and a masterpiece of National Romantic architecture.\n\nAfternoon: Woodland Cemetery (Skogskyrkogården) by Gunnar Asplund and Sigurd Lewerentz, a UNESCO World Heritage Site. Evening: Kulturhuset by Peter Celsing on Sergels Torg.\n\nNight in Stockholm." },
        { day: "DAY 6 – STOCKHOLM (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nMorning visit to the Moderna Museet by Rafael Moneo on Djurgården island. Transfer to Stockholm Arlanda airport.\n\nReturn flight." },
      ]}
    />
  )
}
