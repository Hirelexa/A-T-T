import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function NewYorkArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="New York, USA"
      heroImage="https://images.unsplash.com/photo-1490644658840-3f2e3f8c5625?w=1400&q=80"
      heroTitle="THE ARCHITECTURE OF NEW YORK & CHICAGO"
      description={<>
        <P>The architecture of New York is the <B>icon of the 20th century</B> and a must-visit for anyone who's interested in architecture. Chicago emerged from the economic depression and has become a <B>model city in the U.S.</B></P>
        <P>Impressive public spaces and magnificent buildings await its visitors. Enjoy its richness accompanied by our architect guide, who will reveal the layers of urban history embedded in every block, from the <B>cast-iron buildings of SoHo</B> to the soaring glass towers of Midtown.</P>
        <P>In <B>Chicago</B>, the birthplace of the skyscraper, we trace the evolution of modern architecture through the works of Louis Sullivan, Mies van der Rohe, and the bold experiments of the <B>Chicago School</B>. The city's lakefront parks and riverfront architecture offer a stunning counterpoint to its dense urban core.</P>
        <P>The trip combines both cities to give a comprehensive overview of <B>American architectural innovation</B> — from the Grid of Manhattan to the Prairie Style of the Midwest — accompanied by visits to key museums and buildings that defined the modern world.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1490644658840-3f2e3f8c5625?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private transport for inter-city transfers.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets to museums and buildings.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Empire State Building & Rockefeller Center (New York).",
        "Guggenheim Museum, Frank Lloyd Wright (New York).",
        "Seagram Building, Mies van der Rohe (New York).",
        "High Line — adaptive reuse urban park (New York).",
        "Chicago Architecture Center & river cruise.",
        "Crown Hall, IIT campus — Mies van der Rohe (Chicago).",
        "Tribune Tower & Wrigley Building (Chicago).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 7 DAYS IN NEW YORK & CHICAGO"
      itineraryOverview={[
        "DAY 1 – NEW YORK (Flight)",
        "DAY 2 – NEW YORK: Manhattan Architecture",
        "DAY 3 – NEW YORK: Midtown & Museums",
        "DAY 4 – NEW YORK: Brooklyn & High Line",
        "DAY 5 – CHICAGO (Flight)",
        "DAY 6 – CHICAGO: The Chicago School",
        "DAY 7 – CHICAGO (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – NEW YORK (FLIGHT)", text: "Arrival at JFK or Newark. Transfer to hotel in Midtown Manhattan.\n\nEvening introduction walk along Fifth Avenue. First views of the skyscraper skyline that defined modern urbanism.\n\nNight in New York." },
        { day: "DAY 2 – NEW YORK: MANHATTAN ARCHITECTURE", text: "Breakfast. Morning visit to Lower Manhattan: the Woolworth Building by Cass Gilbert, the Flatiron Building, and the cast-iron architecture of SoHo.\n\nAfternoon: the Seagram Building by Mies van der Rohe — a landmark of International Style glass-and-steel architecture. Park Avenue corridor walking tour.\n\nEvening: views from the Top of the Rock at Rockefeller Center. Night in New York." },
        { day: "DAY 3 – NEW YORK: MIDTOWN & MUSEUMS", text: "Breakfast. Morning at the Guggenheim Museum — Frank Lloyd Wright's only major New York building (1959), with its iconic spiral ramp.\n\nAfternoon: the Museum of Modern Art (MoMA), with its unparalleled collection of 20th-century architecture and design. Walking tour of Central Park and its relationship to the city grid.\n\nNight in New York." },
        { day: "DAY 4 – NEW YORK: BROOKLYN & HIGH LINE", text: "Breakfast. Morning visit to the High Line — the celebrated adaptive reuse of an elevated freight railway into a linear urban park, designed by Diller Scofidio + Renfro.\n\nAfternoon: cross the Brooklyn Bridge on foot. Explore DUMBO and the Brooklyn waterfront, with panoramic views of lower Manhattan.\n\nEvening: the new One World Trade Center and the 9/11 Memorial pools by Michael Arad. Night in New York." },
        { day: "DAY 5 – CHICAGO (FLIGHT)", text: "Breakfast. Morning flight to Chicago O'Hare. Transfer to hotel in the Loop.\n\nAfternoon: first impressions of the Chicago skyline on foot along the Riverwalk. The city where the skyscraper was born.\n\nEvening: Chicago Architecture Center orientation. Night in Chicago." },
        { day: "DAY 6 – CHICAGO: THE CHICAGO SCHOOL", text: "Breakfast. Morning Chicago Architecture Center river cruise — the most comprehensive overview of the city's architectural legacy.\n\nAfternoon: IIT campus — Crown Hall by Mies van der Rohe, considered one of the greatest buildings of the 20th century. Visit to the Inland Steel Building and the Rookery Building by Burnham & Root.\n\nEvening: Millennium Park and Cloud Gate sculpture, with the skyline as backdrop. Night in Chicago." },
        { day: "DAY 7 – CHICAGO (RETURN FLIGHT)", text: "Breakfast. Morning free for final explorations — the Tribune Tower, the Wrigley Building, or the Art Institute of Chicago's Architecture and Design galleries.\n\nTransfer to O'Hare airport. Return flight." },
      ]}
    />
  )
}
