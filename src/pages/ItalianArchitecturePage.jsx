import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function ItalianArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Rome, Italy"
      heroImage="https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1400&q=80"
      heroTitle="ITALIAN ARCHITECTURE: VISIT MILAN, VENICE, FLORENCE AND ROME"
      description={<>
        <P>Italy is a must-visit for anyone interested in architecture. Historically, it has been a pilgrimage site for <B>artists from all over the world</B> who did not consider their education complete until they had spent time in the eternal city. Multiple trips are necessary to really get to know Italy, the country that never disappoints and always impresses architecture enthusiasts.</P>
        <P><B>Rome</B> is an incomparable lesson in architectural history spanning 2,500 years: the Pantheon, the Colosseum, Michelangelo's Campidoglio, Borromini's Sant'Ivo alla Sapienza, and contemporary works like the <B>MAXXI Museum</B> by Zaha Hadid and the <B>Auditorium Parco della Musica</B> by Renzo Piano.</P>
        <P><B>Milan</B> is Italy's contemporary architecture capital. The <B>Porta Nuova</B> district by César Pelli and Stefano Boeri's <B>Bosco Verticale</B> (Vertical Forest) define the 21st-century skyline. The Fondazione Prada by OMA, the new CityLife towers by Zaha Hadid, Daniel Libeskind, and Arata Isozaki complete an extraordinary architectural panorama.</P>
        <P><B>Venice</B> and <B>Florence</B> offer the richest concentrations of Renaissance architecture in the world. In Venice, contemporary interventions by Carlo Scarpa, Tadao Ando (Punta della Dogana), and Le Corbusier's unbuilt hospital project make it a unique case study in historic city and modern architecture.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1529260830199-42c24126f198?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1534430480872-3498386e7856?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for entire trip.",
        "Lodging in 3* hotel in double room.",
        "Breakfast.",
        "Transport to/from airports and between cities.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "MAXXI Museum, Zaha Hadid (Rome).",
        "Auditorium Parco della Musica, Renzo Piano (Rome).",
        "Bosco Verticale & Porta Nuova, Boeri & Pelli (Milan).",
        "Fondazione Prada, OMA (Milan).",
        "Punta della Dogana, Tadao Ando (Venice).",
        "Uffizi Gallery & Santa Maria del Fiore (Florence).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 8 DAYS THROUGH ITALIAN ARCHITECTURE"
      itineraryOverview={[
        "DAY 1 – ROME (Flight)",
        "DAY 2 – ROME: Ancient & Renaissance",
        "DAY 3 – ROME: Contemporary Architecture",
        "DAY 4 – FLORENCE: Renaissance Masterpieces",
        "DAY 5 – VENICE: Water City Architecture",
        "DAY 6 – MILAN: Contemporary Capital",
        "DAY 7 – MILAN: Porta Nuova & Fondazione Prada",
        "DAY 8 – MILAN (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – ROME (FLIGHT)", text: "Meet at airport. Flight to Rome Fiumicino. Transfer to hotel in the historic centre.\n\nEvening walk: the Pantheon, Piazza Navona, Campo de' Fiori. Introduction to Roman architecture by our architect guide.\n\nNight in Rome." },
        { day: "DAY 2 – ROME: ANCIENT & RENAISSANCE", text: "Breakfast. Morning: the Roman Forum, Colosseum, and Palatine Hill — the archaeology of the city. Afternoon: Michelangelo's Campidoglio, St. Peter's Square by Bernini, the Vatican Museums and Sistine Chapel.\n\nEvening: Borromini's Sant'Ivo alla Sapienza and the baroque churches of the centre. Night in Rome." },
        { day: "DAY 3 – ROME: CONTEMPORARY ARCHITECTURE", text: "Breakfast. Morning: MAXXI Museum by Zaha Hadid (2010) — her first completed cultural building, a dynamic interlocking of concrete volumes. Guided interior visit.\n\nAfternoon: Auditorium Parco della Musica by Renzo Piano (2002) — three concert halls shaped like giant beetles, clustered around an outdoor amphitheatre. EUR district: Palazzo della Civiltà Italiana (the 'Square Colosseum').\n\nNight in Rome." },
        { day: "DAY 4 – FLORENCE: RENAISSANCE MASTERPIECES", text: "Breakfast. Train to Florence (approx. 1.5 hours).\n\nFull day guided tour: Santa Maria del Fiore Cathedral with Brunelleschi's Dome, the Baptistery, the Uffizi Gallery, Santa Croce, and the Piazza della Signoria. Michelangelo's David at the Accademia.\n\nEvening walk over the Ponte Vecchio and Oltrarno. Night in Florence." },
        { day: "DAY 5 – VENICE: WATER CITY ARCHITECTURE", text: "Breakfast. Train to Venice (approx. 2 hours).\n\nMorning: St. Mark's Basilica, the Doge's Palace, and the waterfront architecture of the Venetian Republic. Afternoon: Punta della Dogana by Tadao Ando — the conversion of a 17th-century customs house into a contemporary art gallery; a masterclass in respectful intervention. Carlo Scarpa's Olivetti Showroom in St. Mark's Square.\n\nNight in Venice." },
        { day: "DAY 6 – MILAN: CONTEMPORARY CAPITAL", text: "Breakfast. Train to Milan (approx. 2.5 hours).\n\nAfternoon: Bosco Verticale (Vertical Forest) by Stefano Boeri and the Porta Nuova district — Milan's 21st-century transformation. The Unicredit Tower by César Pelli. CityLife district: towers by Zaha Hadid, Daniel Libeskind, and Arata Isozaki.\n\nNight in Milan." },
        { day: "DAY 7 – MILAN: PORTA NUOVA & FONDAZIONE PRADA", text: "Breakfast. Morning: Fondazione Prada by OMA / Rem Koolhaas (2015) — the conversion of a gin distillery into one of Europe's most inventive cultural complexes. Torre by Rem Koolhaas.\n\nAfternoon: Pirelli Tower by Gio Ponti (1958) and the Galleria Vittorio Emanuele II. Milan Centrale station and the new Santa Giulia development by Norman Foster. Evening free.\n\nNight in Milan." },
        { day: "DAY 8 – MILAN (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nFree morning. Transfer to Milan Malpensa or Linate airport.\n\nReturn flight." },
      ]}
    />
  )
}
