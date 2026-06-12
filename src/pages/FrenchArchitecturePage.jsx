import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function FrenchArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Paris, France"
      heroImage="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=80"
      heroTitle="FRENCH ARCHITECTURE THROUGH LE CORBUSIER, JEAN NOUVEL AND FIRMINY"
      description={<>
        <P>We know Paris for its symbols like the <B>Eiffel Tower</B>, but it is also very interesting to get to know the city through the work of a great architect like <B>Le Corbusier</B>. Especially for those who've already visited Paris, this trip is a great way to see the city from an <B>urban development point of view</B>.</P>
        <P>We will discover the works of <B>Jean Nouvel</B>: the Institut du Monde Arabe and the Musée du Quai Branly, as well as the iconic <B>Centre Pompidou</B> by Piano and Rogers — a landmark of high-tech architecture.</P>
        <P>We visit <B>Firminy</B>, the French city that holds the largest concentration of Le Corbusier buildings outside Chandigarh: the Unité d'Habitation, the Stade Nautique, the Maison de la Culture, and the Church of Saint-Pierre.</P>
        <P>The trip also covers the <B>Villa Savoye</B> in Poissy — one of the most celebrated examples of modern architecture in the world — and the <B>Cité Radieuse</B> in Marseille, a UNESCO World Heritage Site.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1431274172761-fca41d930114?w=600&q=80"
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
        "Villa Savoye, Le Corbusier (Poissy).",
        "Centre Pompidou, Piano & Rogers (Paris).",
        "Institut du Monde Arabe, Jean Nouvel (Paris).",
        "Musée du Quai Branly, Jean Nouvel (Paris).",
        "Unité d'Habitation & Church of Saint-Pierre, Le Corbusier (Firminy).",
        "Cité Radieuse, Le Corbusier (Marseille).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 7 DAYS THROUGH FRENCH ARCHITECTURE"
      itineraryOverview={[
        "DAY 1 – PARIS (Flight)",
        "DAY 2 – PARIS: Le Corbusier & Jean Nouvel",
        "DAY 3 – POISSY: Villa Savoye",
        "DAY 4 – FIRMINY: Le Corbusier Complex",
        "DAY 5 – LYON: Architecture Tour",
        "DAY 6 – MARSEILLE: Cité Radieuse",
        "DAY 7 – PARIS (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – PARIS (FLIGHT)", text: "Meet participants at airport. Flight to Paris Charles de Gaulle. Transfer by private bus to hotel and check in.\n\nEvening walk along the Seine. Introduction to the trip by our architect guide.\n\nNight in Paris." },
        { day: "DAY 2 – PARIS: LE CORBUSIER & JEAN NOUVEL", text: "Breakfast in hotel. Morning tour of Paris contemporary architecture.\n\nVisit the Institut du Monde Arabe and the Musée du Quai Branly, both by Jean Nouvel. Continue to the Centre Pompidou by Renzo Piano and Richard Rogers.\n\nAfternoon: Fondation Le Corbusier at the Villa La Roche–Jeanneret. Free evening.\n\nNight in Paris." },
        { day: "DAY 3 – POISSY: VILLA SAVOYE", text: "Breakfast. Private bus to Poissy (approx. 40 minutes).\n\nVisit the Villa Savoye — Le Corbusier's manifesto of the Five Points of Architecture, now a UNESCO World Heritage Site. Guided interior visit.\n\nReturn to Paris. Afternoon free to explore. Night in Paris." },
        { day: "DAY 4 – FIRMINY: LE CORBUSIER COMPLEX", text: "Breakfast. Early bus to Firminy (approx. 4.5 hours).\n\nFirminy holds the largest ensemble of Le Corbusier buildings in Europe: Unité d'Habitation, Maison de la Culture, Stade Nautique, and the Church of Saint-Pierre (completed posthumously in 2006). Full guided visit.\n\nContinue to Lyon. Check in hotel. Night in Lyon." },
        { day: "DAY 5 – LYON: ARCHITECTURE TOUR", text: "Breakfast. Guided tour of Lyon's contemporary districts: Confluence urban regeneration project by Coop Himmelblau and others. Visit the Musée des Confluences by Coop Himmelblau.\n\nAfternoon free in Lyon's historic centre (UNESCO World Heritage). Night in Lyon." },
        { day: "DAY 6 – MARSEILLE: CITÉ RADIEUSE", text: "Breakfast. Bus to Marseille (approx. 3 hours).\n\nVisit the Unité d'Habitation (Cité Radieuse) — Le Corbusier's radical experiment in collective living, now a UNESCO World Heritage Site. Interior visit to a typical apartment and the rooftop.\n\nAfternoon tour of the Vieux-Port and MuCEM by Rudy Ricciotti. Return and night in Marseille." },
        { day: "DAY 7 – PARIS (RETURN FLIGHT)", text: "Breakfast. Check out. Transfer to Marseille-Provence airport or train to Paris CDG.\n\nReturn flight." },
      ]}
    />
  )
}
