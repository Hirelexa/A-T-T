import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function FranceSwitzerlandLeCorbusierPage() {
  return (
    <TripPageTemplate
      mapQuery="Ronchamp, France"
      heroImage="https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=1400&q=80"
      heroTitle="ARCHITECTURE OF FRANCE AND SWITZERLAND THROUGH LE CORBUSIER"
      description={<>
        <P>Our coach will take you to roman aqueducts, medieval castles, master works by <B>Le Corbusier</B>; his last contemporary architecture <B>projects in France and Switzerland</B>.</P>
        <P>On our trip to these neighboring countries, nearby yet unknown, we will see the work every architect should know. We cover the full trajectory of Le Corbusier, from his early Purist villas in <B>Paris and Geneva</B> to his late brutalist masterpieces.</P>
        <P>Switzerland was the birthplace of Charles-Édouard Jeanneret — who became <B>Le Corbusier</B>. In La Chaux-de-Fonds we find his earliest commissions. On the shore of Lake Geneva stands the <B>Villa Le Lac</B>, built for his parents, and the <B>Immeuble Clarté</B> in Geneva — a revolutionary all-glass residential building of 1932.</P>
        <P>In France, we experience the full range: the <B>Villa Savoye</B>, the Unité d'Habitation in Marseille, and the Chapel at <B>Ronchamp</B> — all UNESCO World Heritage Sites — alongside the complex at Firminy and the monastery of La Tourette.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1596609548086-85bbf8ddb6b9?w=600&q=80"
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
        "Villa Le Lac, Le Corbusier (Corseaux, Switzerland).",
        "Immeuble Clarté, Le Corbusier (Geneva).",
        "Villa Savoye, Le Corbusier (Poissy, France).",
        "Couvent de la Tourette, Le Corbusier (Éveux, France).",
        "Notre Dame du Haut, Le Corbusier (Ronchamp, France).",
        "Unité d'Habitation & Firminy complex, Le Corbusier.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 8 DAYS THROUGH LE CORBUSIER"
      itineraryOverview={[
        "DAY 1 – PARIS (Flight)",
        "DAY 2 – PARIS: Early Le Corbusier",
        "DAY 3 – POISSY: Villa Savoye",
        "DAY 4 – GENEVA: Swiss Le Corbusier",
        "DAY 5 – LA CHAUX-DE-FONDS & CORSEAUX",
        "DAY 6 – FIRMINY & RONCHAMP",
        "DAY 7 – MARSEILLE: Unité d'Habitation",
        "DAY 8 – PARIS (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – PARIS (FLIGHT)", text: "Meet at airport. Flight to Paris. Transfer to hotel.\n\nEvening walk along the Left Bank and around the Fondation Le Corbusier neighbourhood. Night in Paris." },
        { day: "DAY 2 – PARIS: EARLY LE CORBUSIER", text: "Breakfast. Morning: Fondation Le Corbusier — Villa La Roche and Villa Jeanneret (1923–25). Le Corbusier's apartment and studio at 24 rue Nungesser et Coli.\n\nAfternoon: the Swiss Pavilion at the Cité Universitaire (1932) and the Brazilian Pavilion (with Lucio Costa). Evening free.\n\nNight in Paris." },
        { day: "DAY 3 – POISSY: VILLA SAVOYE", text: "Breakfast. Bus to Poissy (40 minutes). Guided interior visit of the Villa Savoye (1929–31) — Le Corbusier's definitive statement of the Five Points of Architecture, UNESCO World Heritage.\n\nReturn to Paris. Afternoon free. Night in Paris." },
        { day: "DAY 4 – GENEVA: SWISS LE CORBUSIER", text: "Breakfast. Check out. Bus to Geneva (approx. 5 hours).\n\nArrive Geneva. Visit the Immeuble Clarté (1932) — the first all-glass residential building. Afternoon free in Geneva. Night in Geneva." },
        { day: "DAY 5 – LA CHAUX-DE-FONDS & CORSEAUX", text: "Breakfast. Morning bus to La Chaux-de-Fonds — Le Corbusier's birthplace. Visit the Villa Turque, Villa Schwob, and Maison Blanche, his early Art Nouveau–influenced works.\n\nAfternoon drive along Lake Geneva to Corseaux. Visit the Villa Le Lac, built for Le Corbusier's parents. Return to Geneva. Night in Geneva." },
        { day: "DAY 6 – FIRMINY & RONCHAMP", text: "Breakfast. Bus to Firminy (approx. 3 hours). Full visit to the Firminy complex: Unité d'Habitation, Maison de la Culture, Stade Nautique, and Church of Saint-Pierre.\n\nContinue to Ronchamp. Visit Notre Dame du Haut (1955) — a UNESCO World Heritage Site and one of the defining works of world architecture. Night in Ronchamp or Belfort area." },
        { day: "DAY 7 – MARSEILLE: UNITÉ D'HABITATION", text: "Breakfast. Bus to Marseille (approx. 3.5 hours).\n\nVisit the Unité d'Habitation (Cité Radieuse, 1952) — Le Corbusier's experiment in collective urban living, UNESCO World Heritage. Interior visit to a typical apartment and the rooftop.\n\nStop en route at the Couvent de la Tourette (1960) near Éveux — a Dominican monastery and Le Corbusier's final institutional building. Night in Lyon or Marseille." },
        { day: "DAY 8 – PARIS (RETURN FLIGHT)", text: "Breakfast. Check out. Transfer to Lyon-Saint Exupéry or Marseille airport.\n\nReturn flight." },
      ]}
    />
  )
}
