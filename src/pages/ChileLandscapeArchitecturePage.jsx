import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function ChileLandscapeArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Santiago, Chile"
      heroImage="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1400&q=80"
      heroTitle="CHILE: THE LANDSCAPE ARCHITECTURE"
      description={<>
        <P><B>Chile</B> is a country of extreme contrasts with an immense variety of geographical landmarks. This is a trip to appreciate the strength of a modern society through an architecture that stands out amid the spectacular <B>landscape architecture</B> in Chile.</P>
        <P>From the cosmopolitan capital <B>Santiago</B> — a city undergoing remarkable architectural transformation — to the dramatic clifftop houses of Valparaíso, and the volcanic landscapes of the Lake District, Chilean architecture is always in dialogue with one of the most extraordinary natural environments on earth.</P>
        <P>The work of <B>Alejandro Aravena</B> and his studio ELEMENTAL has placed Chilean architecture at the forefront of global debate. His half-a-good-house strategy for social housing — winner of the Pritzker Prize in 2016 — demonstrates that architecture can be a tool for social equity rather than mere aesthetic exercise.</P>
        <P>The trip also explores the <B>wine architecture</B> of the Casablanca and Maipo valleys, where world-class wineries have commissioned remarkable contemporary buildings that respond to the landscape with exceptional sensitivity.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1508193638397-1c4234db14d8?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for transfers to Valparaíso and wine region.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "ELEMENTAL housing projects, Alejandro Aravena (Santiago & Iquique).",
        "Telefónica Tower & Costanera Center (Santiago skyline).",
        "Cerro Alegre & Cerro Concepción heritage architecture (Valparaíso).",
        "Vinedos Emiliana and Viña Ventisquero — wine architecture.",
        "Museum of Memory and Human Rights, Estudio América (Santiago).",
        "GAM Cultural Center, Cristián Fernández Arquitectos (Santiago).",
        "Quinta Vergara Amphitheatre (Viña del Mar).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS IN CHILE"
      itineraryOverview={[
        "DAY 1 – SANTIAGO (Flight)",
        "DAY 2 – SANTIAGO: Contemporary Architecture",
        "DAY 3 – VALPARAÍSO: Port City Architecture",
        "DAY 4 – WINE REGION: Landscape & Architecture",
        "DAY 5 – SANTIAGO: Social Housing & Museums",
        "DAY 6 – SANTIAGO (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – SANTIAGO (FLIGHT)", text: "Arrival at Santiago Arturo Merino Benítez International Airport. Transfer to hotel in the Providencia or Las Condes district.\n\nEvening walk along the Alameda, Santiago's great central boulevard. Introduction to Chilean contemporary architecture and its relationship with the Andes, visible at the end of every east-west street.\n\nNight in Santiago." },
        { day: "DAY 2 – SANTIAGO: CONTEMPORARY ARCHITECTURE", text: "Breakfast. Morning: Costanera Center — the tallest building in Latin America, with views across Santiago to the Andes.\n\nAfternoon: GAM (Centro Cultural Gabriela Mistral) — a major cultural complex rebuilt by Cristián Fernández after a fire, integrating industrial heritage with a new public programme. Museum of Memory and Human Rights.\n\nEvening: Barrio Italia and Barrio Lastarria — Santiago's creative neighbourhoods with their recycled industrial architecture and street culture. Night in Santiago." },
        { day: "DAY 3 – VALPARAÍSO: PORT CITY ARCHITECTURE", text: "Breakfast. Private bus to Valparaíso (1.5 hours).\n\nA UNESCO World Heritage city built on 45 hills above the Pacific. The characteristic funicular elevators (ascensores) connecting the port to the residential cerros. Guided walking tour of Cerro Alegre and Cerro Concepción — the best-preserved historic residential neighbourhoods, with their corrugated iron facades painted in vivid colours.\n\nPablo Neruda's house La Sebastiana — the poet's collection of found objects transformed into an extraordinary personal architecture. Return to Santiago. Night in Santiago." },
        { day: "DAY 4 – WINE REGION: LANDSCAPE & ARCHITECTURE", text: "Breakfast. Private bus to the Casablanca Valley (45 minutes) — one of Chile's premier cool-climate wine regions.\n\nVisit to contemporary winery architecture: buildings designed to integrate with the rolling vineyard landscape, using local materials and passive climate control strategies.\n\nAfternoon: Maipo Valley, the historical heart of Chilean wine. Visit to Viña Concha y Toro — the largest winery in Latin America, with its colonial hacienda and contemporary barrel cellar. Return to Santiago. Night in Santiago." },
        { day: "DAY 5 – SANTIAGO: SOCIAL HOUSING & MUSEUMS", text: "Breakfast. Morning visit to the ELEMENTAL social housing project at Quinta Monroy, Iquique — visited via photographic documentation and lecture — and the Villa San José project in Santiago, which demonstrates Aravena's half-a-good-house strategy in the capital.\n\nAfternoon: the National Museum of Fine Arts — a Beaux-Arts building with a spectacular central skylit hall. Palacio de la Moneda and its adjacent Cultural Centre, with its subterranean exhibition spaces.\n\nNight in Santiago." },
        { day: "DAY 6 – SANTIAGO (RETURN FLIGHT)", text: "Breakfast. Free morning for final explorations — the San Cristóbal Hill funicular and panoramic views of the city against the Andes; or the Mercado Central with its extraordinary cast-iron structure.\n\nTransfer to Santiago airport. Return flight." },
      ]}
    />
  )
}
