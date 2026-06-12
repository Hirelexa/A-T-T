import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function BaselArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Basel, Switzerland"
      heroImage="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1400&q=80"
      heroTitle="BASEL ARCHITECTURE: VISIT RONCHAMP THROUGH LE CORBUSIER"
      description={<>
        <P>In Basel we find truly masterful works of contemporary architectural art, created by internationally recognized architects like <B>Mario Botta, Richard Meier and Herzog & de Meuron</B>. We will see the Basel architecture and experience the preparation of new urban neighborhoods and how they combine the <B>traditional and modern</B> in together in harmony.</P>
        <P>The <B>Vitra Campus</B> in Weil am Rhein — just across the German border — is one of the most remarkable concentrations of architectural talent in the world, with buildings by Frank Gehry, Zaha Hadid, Tadao Ando, Herzog & de Meuron, Álvaro Siza, and SANAA.</P>
        <P>A day trip to <B>Ronchamp</B> is the highlight of this trip: the Notre Dame du Haut chapel by Le Corbusier, completed in 1955, is considered one of the most significant works of 20th-century architecture and a UNESCO World Heritage Site.</P>
        <P>Basel itself is a remarkable architectural city: the <B>Beyeler Foundation</B> by Renzo Piano, the Museum of Art by Christ & Gantenbein, and the new district of <B>Klybeck</B> being developed with ambitious sustainable urban design.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=600&q=80"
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
        "Notre Dame du Haut, Le Corbusier (Ronchamp).",
        "Vitra Campus: Gehry, Hadid, Ando, Herzog & de Meuron (Weil am Rhein).",
        "Beyeler Foundation, Renzo Piano (Riehen).",
        "Basel Museum of Art, Christ & Gantenbein.",
        "Mario Botta works in Basel and Ticino.",
        "Richard Meier buildings, Basel.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 4 DAYS IN BASEL"
      itineraryOverview={[
        "DAY 1 – BASEL (Flight)",
        "DAY 2 – VITRA CAMPUS: Weil am Rhein",
        "DAY 3 – RONCHAMP: Notre Dame du Haut",
        "DAY 4 – BASEL (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – BASEL (FLIGHT)", text: "Meet at airport. Flight to Basel-Mulhouse-Freiburg airport. Transfer to hotel and check in.\n\nAfternoon walking tour of central Basel: the medieval old town, the Rhine waterfront, and Herzog & de Meuron's Schaulager. Free evening.\n\nNight in Basel." },
        { day: "DAY 2 – VITRA CAMPUS: WEIL AM RHEIN", text: "Breakfast. Private bus to Weil am Rhein (20 minutes).\n\nFull morning guided visit to the Vitra Campus: Vitra Design Museum by Frank Gehry (1989), Fire Station by Zaha Hadid (1993), Conference Pavilion by Tadao Ando (1993), Factory by Herzog & de Meuron, Gas Station by Jean Prouvé, Vitrahaus by Herzog & de Meuron (2010), and the Schaudepot by Herzog & de Meuron (2016).\n\nAfternoon: Beyeler Foundation by Renzo Piano in Riehen. Night in Basel." },
        { day: "DAY 3 – RONCHAMP: NOTRE DAME DU HAUT", text: "Breakfast. Bus to Ronchamp (approx. 1.5 hours).\n\nVisit the Notre Dame du Haut chapel (1955) by Le Corbusier — a UNESCO World Heritage Site and one of the defining works of 20th-century architecture. Guided interior visit. Also visit the Porterie building and Monks' Cells by Renzo Piano (2011).\n\nReturn to Basel. Afternoon free to explore the Museum of Art (Christ & Gantenbein). Night in Basel." },
        { day: "DAY 4 – BASEL (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nMorning visit to the Messe Basel expansion by Herzog & de Meuron. Transfer to airport.\n\nReturn flight." },
      ]}
    />
  )
}
