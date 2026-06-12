import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function SpanishArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Barcelona, Spain"
      heroImage="https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=1400&q=80"
      heroTitle="SPANISH ARCHITECTURE"
      description={<>
        <P><B>Madrid</B> has, among other attractions, great <B>museums</B>. Not only the <B>collections are among the best in the world</B>, but also the buildings that house them have great architectural interest. Besides being historic buildings, they have all been recently upgraded or expanded by <B>famous contemporary architects</B>.</P>
        <P>The <B>Prado Museum</B> was extended by Rafael Moneo, the <B>Reina Sofía</B> by Jean Nouvel, and the <B>Thyssen-Bornemisza</B> sits within the Villahermosa Palace. Madrid's contemporary architecture also includes the towers of the <B>Cuatro Torres</B> business district and the transformed <B>Madrid Río</B> urban park.</P>
        <P><B>Barcelona</B> is one of the most architecturally extraordinary cities in the world. The city of <B>Gaudí</B> — Sagrada Família, Casa Batlló, Casa Milà, Park Güell — is also the city of the <B>Barcelona Pavilion</B> by Mies van der Rohe, and of contemporary masters like <B>RCR Arquitectes</B>, Enric Miralles, and Carme Pinós.</P>
        <P>In <B>Bilbao</B>, the <B>Guggenheim Museum</B> by Frank Gehry transformed a declining industrial city into one of the world's most visited architectural destinations — the so-called "Bilbao Effect." The Euskalduna Conference Centre by Soriano & Palacios and the <B>Zubizuri Bridge</B> by Santiago Calatrava complete an extraordinary architectural ensemble.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1543783207-ec64e4d95325?w=600&q=80"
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
        "Prado Museum extension, Rafael Moneo (Madrid).",
        "Reina Sofía extension, Jean Nouvel (Madrid).",
        "Guggenheim Museum Bilbao, Frank Gehry.",
        "Zubizuri Bridge, Santiago Calatrava (Bilbao).",
        "Sagrada Família & Casa Batlló, Antoni Gaudí (Barcelona).",
        "Barcelona Pavilion, Mies van der Rohe.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS THROUGH SPANISH ARCHITECTURE"
      itineraryOverview={[
        "DAY 1 – MADRID (Flight)",
        "DAY 2 – MADRID: Museums & Contemporary",
        "DAY 3 – BILBAO: Guggenheim & Calatrava",
        "DAY 4 – BARCELONA: Gaudí & Modernisme",
        "DAY 5 – BARCELONA: Contemporary Architecture",
        "DAY 6 – BARCELONA (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – MADRID (FLIGHT)", text: "Meet at airport. Flight to Madrid Barajas. Transfer to hotel.\n\nEvening walk through Paseo del Prado: overview of the museum triangle (Prado, Reina Sofía, Thyssen). Introduction to Spanish architecture by our architect guide.\n\nNight in Madrid." },
        { day: "DAY 2 – MADRID: MUSEUMS & CONTEMPORARY", text: "Breakfast. Morning: visit the Prado Museum (Moneo extension) and the Reina Sofía (Jean Nouvel extension). Architectural focus on the contrast between historic fabric and contemporary intervention.\n\nAfternoon: tour of the Cuatro Torres business district — the four towers by Norman Foster, César Pelli, Carlos Rubio, and Fenwick Iribarren. Madrid Río park by Burgos & Garrido.\n\nNight in Madrid." },
        { day: "DAY 3 – BILBAO: GUGGENHEIM & CALATRAVA", text: "Breakfast. Early bus to Bilbao (approx. 4 hours).\n\nFull visit to the Guggenheim Museum Bilbao (1997) by Frank Gehry — one of the most important buildings of the 20th century. Walk along the Nervión river: the Zubizuri Bridge and Isozaki Atea towers by Arata Isozaki. Euskalduna Conference Centre by Soriano & Palacios.\n\nNight in Bilbao." },
        { day: "DAY 4 – BARCELONA: GAUDÍ & MODERNISME", text: "Breakfast. Bus to Barcelona (approx. 6 hours) or train (approx. 2.5 hours).\n\nAfternoon: Eixample district. The Barcelona Pavilion by Mies van der Rohe (reconstructed 1986). Guided exterior tour of Gaudí buildings: Casa Batlló, Casa Milà (La Pedrera), and the Palau de la Música Catalana by Domènech i Montaner.\n\nNight in Barcelona." },
        { day: "DAY 5 – BARCELONA: CONTEMPORARY ARCHITECTURE", text: "Breakfast. Morning: Sagrada Família by Antoni Gaudí — guided interior visit. Park Güell.\n\nAfternoon: the 22@ Innovation District in Poblenou — Barcelona's urban transformation from industrial to knowledge economy, featuring works by Enric Miralles (Mercado Santa Caterina), EMBT, and Herzog & de Meuron. Diagonal Mar.\n\nNight in Barcelona." },
        { day: "DAY 6 – BARCELONA (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nFree morning to explore El Born or the Gothic Quarter. Transfer to El Prat airport.\n\nReturn flight." },
      ]}
    />
  )
}
