import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function BrazilOscarNiemeyerPage() {
  return (
    <TripPageTemplate
      mapQuery="Brasilia, Brazil"
      heroImage="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=80"
      heroTitle="BRAZILIAN ARCHITECTURE: BRASILIA, SÃO PAULO AND RIO DE JANEIRO"
      description={<>
        <P>This trip is designed for architects, students of architecture or anyone who wants to discover the <B>Brazilian architecture</B>. The trip is organized around 3 major Brazilian cities, <B>Brasilia, São Paulo and Rio de Janeiro</B>, where you can appreciate the diversity of Brazilian architecture.</P>
        <P>From the arid capital, <B>Brasilia</B>, a <B>city planned from scratch</B> to São Paulo, one of the most important <B>megalopolis</B> of the contemporary world, passing through the extraordinary urban landscape of Rio de Janeiro — three radically different cities, three radically different architectural expressions.</P>
        <P><B>Oscar Niemeyer</B>, the great master of Brazilian modernism, left his mark on all three cities. His fluid concrete forms — inspired by the curves of the Brazilian landscape and the female body — represent one of the most distinctive architectural visions of the 20th century.</P>
        <P>The trip also explores the work of <B>Lúcio Costa</B>, the urban planner of Brasilia, and the contemporary generation of Brazilian architects who continue to push the boundaries of tropical modernism in the 21st century.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1516306580123-e6e52b1b7b5f?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Domestic flights between Brasilia, São Paulo and Rio de Janeiro.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "National Congress, Supreme Court & Presidential Palace — Niemeyer (Brasilia).",
        "Brasilia Cathedral, Oscar Niemeyer (Brasilia).",
        "Museum of the Republic & JK Memorial (Brasilia).",
        "MASP — Museu de Arte de São Paulo, Lina Bo Bardi (São Paulo).",
        "Ibirapuera Park Pavilions, Oscar Niemeyer (São Paulo).",
        "Niterói Contemporary Art Museum, Oscar Niemeyer (Rio de Janeiro).",
        "ABI Building & Ministry of Education and Health (Rio de Janeiro).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 8 DAYS IN BRAZIL"
      itineraryOverview={[
        "DAY 1 – BRASILIA (Flight)",
        "DAY 2 – BRASILIA: The Monumental Axis",
        "DAY 3 – BRASILIA: Cathedral & Superquadras",
        "DAY 4 – SÃO PAULO (Flight)",
        "DAY 5 – SÃO PAULO: Lina Bo Bardi & Niemeyer",
        "DAY 6 – RIO DE JANEIRO (Flight)",
        "DAY 7 – RIO DE JANEIRO: Niemeyer & the City",
        "DAY 8 – RIO DE JANEIRO (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – BRASILIA (FLIGHT)", text: "Arrival at Brasilia International Airport. Transfer to hotel in the Asa Sul sector.\n\nEvening walk along the Esplanada dos Ministérios. First views of Niemeyer's great civic buildings at dusk. Night in Brasilia." },
        { day: "DAY 2 – BRASILIA: THE MONUMENTAL AXIS", text: "Breakfast. Full day on the Monumental Axis — the spine of Lúcio Costa's Plano Piloto.\n\nNational Congress with its twin towers and inverted dome bowls. The Palácio do Planalto (Presidential Palace). The Supreme Federal Tribunal. The Foreign Ministry (Itamaraty Palace), perhaps Niemeyer's most elegant building, with its arched colonnade reflected in a still pool.\n\nEvening: panoramic views of the city from the TV Tower. Night in Brasilia." },
        { day: "DAY 3 – BRASILIA: CATHEDRAL & SUPERQUADRAS", text: "Breakfast. Morning: Brasilia Cathedral — Niemeyer's hyperboloid concrete crown, with its breathtaking interior of blue stained glass.\n\nAfternoon: walking tour of the Superquadras — Costa's residential blocks that form the 'wings' of the Pilot Plan, a pioneering example of humanistic urban planning. Museum of the Republic and the JK Memorial.\n\nNight in Brasilia." },
        { day: "DAY 4 – SÃO PAULO (FLIGHT)", text: "Breakfast. Morning flight to São Paulo Guarulhos.\n\nAfternoon: first impressions of Latin America's largest metropolis. Walking tour of the historic Paulista Avenue corridor.\n\nNight in São Paulo." },
        { day: "DAY 5 – SÃO PAULO: LINA BO BARDI & NIEMEYER", text: "Breakfast. Morning: MASP — the Museu de Arte de São Paulo by Lina Bo Bardi (1968). Its two massive concrete beams suspend the museum 8 metres above the ground, creating a civic void beneath — one of the boldest structural gestures in modern architecture.\n\nAfternoon: Ibirapuera Park — Niemeyer's great São Paulo project: the Pavilion of the Nations, the Auditorium, the Pavilion Lucas Nogueira Garcez (Oca). Evening: Pinacoteca and the old city centre. Night in São Paulo." },
        { day: "DAY 6 – RIO DE JANEIRO (FLIGHT)", text: "Breakfast. Morning flight to Rio de Janeiro Santos Dumont.\n\nAfternoon: introduction to Rio's spectacular natural setting — the relationship between mountain, sea and city. Copacabana promenade and the Roberto Burle Marx wave-pattern mosaic pavement.\n\nNight in Rio de Janeiro." },
        { day: "DAY 7 – RIO DE JANEIRO: NIEMEYER & THE CITY", text: "Breakfast. Morning ferry to Niterói: the Museu de Arte Contemporânea de Niterói by Oscar Niemeyer (1996) — a flying saucer cantilevered over the bay, one of his last great masterpieces.\n\nAfternoon: the Ministry of Education and Health Building — the first major modernist building in Brazil (1943), a collaborative project involving Niemeyer, Lúcio Costa, and Le Corbusier. ABI Building. Evening: Sugarloaf Mountain cable car for panoramic city views. Night in Rio." },
        { day: "DAY 8 – RIO DE JANEIRO (RETURN FLIGHT)", text: "Breakfast. Free morning in Rio. Visit the Museum of Tomorrow by Santiago Calatrava at Porto Maravilha, or the Santa Teresa neighbourhood for its belle époque architecture.\n\nTransfer to Galeão International Airport. Return flight." },
      ]}
    />
  )
}
