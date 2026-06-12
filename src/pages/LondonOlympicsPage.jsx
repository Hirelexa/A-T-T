import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function LondonOlympicsPage() {
  return (
    <TripPageTemplate
      mapQuery="London, UK"
      heroImage="https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=1400&q=80"
      heroTitle="THE CONTEMPORARY ARCHITECTURE OF LONDON AT THE OLYMPICS"
      description={<>
        <P>The contemporary architecture of London continues to be fascinating; no matter how many times you visit. The city has a perfect equilibrium of <B>tradition and modernity</B>, which makes it unique and always surprising. There is always something new to discover.</P>
        <P>The <B>2012 Olympic Park</B> in Stratford was one of the most ambitious urban regeneration projects in British history, transforming a post-industrial site into a world-class sporting and architectural destination. Buildings by <B>Zaha Hadid</B>, Hopkins Architects, and Populous define the park.</P>
        <P>Beyond the Olympic Park, London offers an extraordinary range of contemporary architecture: the <B>Tate Modern</B> by Herzog & de Meuron, the <B>30 St Mary Axe</B> (Gherkin) by Foster + Partners, City Hall by Foster, and the Millennium Bridge by Foster and Arup.</P>
        <P>We will also visit the <B>Barbican Estate</B> — one of the finest examples of British Brutalism — and the South Bank, one of the most architecturally diverse riverside walks in Europe.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1520637836862-4a3d9f7b1b5b?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Lodging in 3* hotel in double room.",
        "Breakfast.",
        "Transfer to/from airport.",
        "Public transport pass (Oyster Card).",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Olympic Aquatics Centre, Zaha Hadid.",
        "Velodrome, Hopkins Architects.",
        "Tate Modern, Herzog & de Meuron.",
        "30 St Mary Axe (Gherkin), Foster + Partners.",
        "City Hall, Foster + Partners.",
        "Barbican Estate, Chamberlin Powell & Bon.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 5 DAYS IN LONDON"
      itineraryOverview={[
        "DAY 1 – LONDON (Flight)",
        "DAY 2 – OLYMPIC PARK: Stratford",
        "DAY 3 – CITY OF LONDON & SOUTH BANK",
        "DAY 4 – BARBICAN & EAST LONDON",
        "DAY 5 – LONDON (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – LONDON (FLIGHT)", text: "Meet at airport. Flight to London Heathrow or Gatwick. Transfer by public transport or private bus to hotel.\n\nEvening introduction walk along the South Bank. Night in London." },
        { day: "DAY 2 – OLYMPIC PARK: STRATFORD", text: "Breakfast. Private bus to Stratford Olympic Park.\n\nVisit the Aquatics Centre by Zaha Hadid, the Velodrome by Hopkins Architects, and the Olympic Stadium by Populous. Walk through the park master plan by LDA Design.\n\nVisit the ArcelorMittal Orbit by Anish Kapoor and Cecil Balmond. Return to hotel. Night in London." },
        { day: "DAY 3 – CITY OF LONDON & SOUTH BANK", text: "Breakfast. Walking tour of the City of London: 30 St Mary Axe (Gherkin) by Foster + Partners, Lloyds of London by Richard Rogers, Leadenhall Building by Rogers Stirk Harbour.\n\nAfternoon on the South Bank: Tate Modern by Herzog & de Meuron, City Hall by Foster + Partners, Millennium Bridge by Foster and Arup. Shakespeare's Globe and the National Theatre by Lasdun.\n\nNight in London." },
        { day: "DAY 4 – BARBICAN & EAST LONDON", text: "Breakfast. Morning visit to the Barbican Estate — the largest single housing development in the City of London and a masterpiece of British Brutalism by Chamberlin, Powell and Bon.\n\nAfternoon in Shoreditch and Hackney: tour of converted industrial buildings, street art, and contemporary residential projects. Visit the Neave Brown housing estates in Camden.\n\nNight in London." },
        { day: "DAY 5 – LONDON (RETURN FLIGHT)", text: "Breakfast. Check out of hotel.\n\nFree morning to explore. Transfer to airport.\n\nReturn flight." },
      ]}
    />
  )
}
