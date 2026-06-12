import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function PortugalAlvaroSizaPage() {
  return (
    <TripPageTemplate
      mapQuery="Porto, Portugal"
      heroImage="https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1400&q=80"
      heroTitle="PORTUGUESE ARCHITECTURE: ALVARO SIZA AND THE ARCHITECTURE OF LIGHT"
      description={<>
        <P>Discover the portuguese architecture, the other face of the iberian architecture. We will travel along the Atlantic in search of light and land, key elements in the style of 2 great Portuguese architects, <B>Álvaro Siza Vieira y Eduardo Souto de Moura</B>. Order, <B>elegance and light</B> unite with the sea creating an almost magical result.</P>
        <P><B>Porto</B>, UNESCO World Heritage City, is the home of Álvaro Siza. Here we find his early masterworks: the <B>Leça Swimming Pools</B>, where architecture dissolves into the Atlantic coastline, and the <B>Serralves Museum of Contemporary Art</B> — a building of extraordinary restraint and luminosity set in a remarkable park.</P>
        <P>The trip also visits works by <B>Eduardo Souto de Moura</B>, the Pritzker Prize laureate who was Siza's pupil: the Braga Stadium (built into a quarry), the Paula Rego Museum in Cascais, and the extraordinary <B>Casa das Histórias</B>.</P>
        <P>In <B>Lisbon</B> we discover the MAAT — Museum of Art, Architecture and Technology by Amanda Levete, which opened in 2016 on the banks of the Tagus. The Expo '98 district offers works by Álvaro Siza, Carrilho da Graça, and Manuel Salgado alongside the iconic <B>Oriente Station</B> by Santiago Calatrava.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1585208798174-6cedd86e019a?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for entire trip.",
        "Lodging in 3* hotel in double room.",
        "Breakfast.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Leça Swimming Pools, Álvaro Siza Vieira (Matosinhos).",
        "Serralves Museum of Contemporary Art, Álvaro Siza (Porto).",
        "Braga Municipal Stadium, Eduardo Souto de Moura.",
        "MAAT Museum, Amanda Levete (Lisbon).",
        "Oriente Station, Santiago Calatrava (Lisbon).",
        "Casa das Histórias Paula Rego, Souto de Moura (Cascais).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 5 DAYS THROUGH PORTUGUESE ARCHITECTURE"
      itineraryOverview={[
        "DAY 1 – PORTO (Flight)",
        "DAY 2 – PORTO: Álvaro Siza",
        "DAY 3 – BRAGA & GUIMARÃES",
        "DAY 4 – LISBON: MAAT & Expo District",
        "DAY 5 – LISBON (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – PORTO (FLIGHT)", text: "Meet at airport. Flight to Porto Francisco Sá Carneiro. Transfer to hotel in the historic centre.\n\nEvening walk through the Ribeira waterfront — UNESCO World Heritage. Introduction to Portuguese architecture and the Porto School by our architect guide.\n\nNight in Porto." },
        { day: "DAY 2 – PORTO: ÁLVARO SIZA", text: "Breakfast. Morning: Leça Swimming Pools by Álvaro Siza (1966) in Matosinhos — a masterwork of site-specific architecture where changing rooms, pools, and sun decks integrate seamlessly with the rocky Atlantic coastline. One of the great buildings of the 20th century.\n\nAfternoon: Serralves Museum of Contemporary Art (1999) by Álvaro Siza Vieira. Interior guided visit followed by a walk through the Serralves Park. Souto de Moura's Boa Nova Restaurant nearby.\n\nNight in Porto." },
        { day: "DAY 3 – BRAGA & GUIMARÃES", text: "Breakfast. Bus to Braga (approx. 1 hour). Visit the Braga Municipal Stadium (2003) by Eduardo Souto de Moura — built into a granite quarry, with one grandstand carved from the rock face. A UNESCO-cited work.\n\nContinue to Guimarães — UNESCO World Heritage historic centre. Afternoon free to explore this remarkably preserved medieval city. Return to Porto. Night in Porto." },
        { day: "DAY 4 – LISBON: MAAT & EXPO DISTRICT", text: "Breakfast. Check out. Train or bus to Lisbon (approx. 3 hours).\n\nArrive Lisbon. Afternoon: MAAT (Museum of Art, Architecture and Technology) by Amanda Levete on the Tagus riverfront. Continue east to the Parque das Nações (Expo '98 district): Oriente Station by Santiago Calatrava, Portuguese Pavilion by Álvaro Siza, and the urban masterplan by Carrilho da Graça.\n\nNight in Lisbon." },
        { day: "DAY 5 – LISBON (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nMorning: Casa das Histórias Paula Rego by Eduardo Souto de Moura in Cascais (approx. 30 minutes from Lisbon). Transfer to Lisbon Humberto Delgado airport.\n\nReturn flight." },
      ]}
    />
  )
}
