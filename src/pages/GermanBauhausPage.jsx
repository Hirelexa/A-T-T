import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function GermanBauhausPage() {
  return (
    <TripPageTemplate
      mapQuery="Dessau, Germany"
      heroImage="https://images.unsplash.com/photo-1560969184-10fe8719e047?w=1400&q=80"
      heroTitle="GERMAN ARCHITECTURE, TRIP THROUGH THE BAUHAUS"
      description={<>
        <P><B>Berlin is an indispensable model</B> in Germany, Europe and the world with its German architecture. Its <B>influence</B> stands out in the fields of technology, commerce, and politics. Welcoming, quirky and exquisitely human, it is a city to explore and lose yourself in its infinite charms.</P>
        <P>The <B>Bauhaus</B>, founded by Walter Gropius in Weimar in 1919 and later moved to Dessau, was one of the most influential art and design schools in history. Its legacy transformed architecture, design, and visual arts worldwide. In Dessau we visit the <B>Bauhaus building</B> by Gropius — a UNESCO World Heritage Site — and the Masters' Houses.</P>
        <P>Berlin offers an unparalleled concentration of architectural treasures: the <B>Jewish Museum</B> by Daniel Libeskind, the <B>New National Gallery</B> by Mies van der Rohe, the <B>Philharmonie</B> by Hans Scharoun, and the entire <B>Potsdamer Platz</B> development by Renzo Piano, Richard Rogers, and Hans Kollhoff.</P>
        <P>In Weimar, the original birthplace of the Bauhaus, we visit the <B>Bauhaus Museum</B> by Heike Hanada, the Gropius House, and the works of Henry van de Velde who preceded Gropius at the school.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1549144511-f099e773c147?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1587974928442-77dc3e0dba72?w=600&q=80"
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
        "Bauhaus Building & Masters' Houses, Gropius (Dessau — UNESCO).",
        "Bauhaus Museum, Heike Hanada (Weimar).",
        "Jewish Museum, Daniel Libeskind (Berlin).",
        "New National Gallery, Mies van der Rohe (Berlin).",
        "Philharmonie, Hans Scharoun (Berlin).",
        "Potsdamer Platz: Piano, Rogers, Kollhoff (Berlin).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS THROUGH THE BAUHAUS"
      itineraryOverview={[
        "DAY 1 – BERLIN (Flight)",
        "DAY 2 – BERLIN: Contemporary Architecture",
        "DAY 3 – BERLIN: Modernism & Jewish Museum",
        "DAY 4 – DESSAU: Bauhaus UNESCO Site",
        "DAY 5 – WEIMAR: Bauhaus Birthplace",
        "DAY 6 – BERLIN (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – BERLIN (FLIGHT)", text: "Meet at airport. Flight to Berlin Brandenburg airport. Transfer to hotel.\n\nEvening walk through Mitte: the Reichstag dome by Foster + Partners, the Holocaust Memorial by Peter Eisenman, and the Brandenburg Gate.\n\nNight in Berlin." },
        { day: "DAY 2 – BERLIN: CONTEMPORARY ARCHITECTURE", text: "Breakfast. Morning tour of Potsdamer Platz: the master plan by Renzo Piano, buildings by Richard Rogers, Hans Kollhoff, Rafael Moneo, and Arata Isozaki. The Sony Center by Helmut Jahn.\n\nAfternoon: the Berlin Philharmonie by Hans Scharoun (1963) and the New National Gallery by Mies van der Rohe (1968) — two cornerstones of modern German architecture.\n\nNight in Berlin." },
        { day: "DAY 3 – BERLIN: MODERNISM & JEWISH MUSEUM", text: "Breakfast. Morning: Jewish Museum Berlin by Daniel Libeskind — a deconstructivist masterpiece whose architecture expresses the history of German Jews. The building cannot be understood without walking through it.\n\nAfternoon: the IBA housing estates of the 1980s in Kreuzberg (works by Álvaro Siza, Peter Eisenman, and Rem Koolhaas), and the Unité d'Habitation by Le Corbusier (Berlin branch, 1957).\n\nNight in Berlin." },
        { day: "DAY 4 – DESSAU: BAUHAUS UNESCO SITE", text: "Breakfast. Bus to Dessau (approx. 2 hours).\n\nFull day at the Dessau Bauhaus sites (UNESCO World Heritage): the Bauhaus building by Walter Gropius (1926) — the most important design school building in history — and the Masters' Houses (Gropius, Moholy-Nagy, Klee, Kandinsky, Schlemmer). Interior guided visits.\n\nReturn to Berlin. Night in Berlin." },
        { day: "DAY 5 – WEIMAR: BAUHAUS BIRTHPLACE", text: "Breakfast. Bus to Weimar (approx. 2.5 hours).\n\nVisit the Bauhaus Museum Weimar by Heike Hanada (2019). The former Bauhaus school buildings now part of the Bauhaus-Universität. Henry van de Velde buildings. Gropius's early works in the city.\n\nReturn to Berlin. Night in Berlin." },
        { day: "DAY 6 – BERLIN (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nFinal morning at leisure to revisit favourite sites or explore the East Side Gallery. Transfer to Berlin Brandenburg airport.\n\nReturn flight." },
      ]}
    />
  )
}
