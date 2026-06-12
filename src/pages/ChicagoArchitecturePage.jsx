import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function ChicagoArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Chicago, USA"
      heroImage="https://images.unsplash.com/photo-1494522855154-9297ac14b55f?w=1400&q=80"
      heroTitle="THE ARCHITECTURE OF CHICAGO THROUGH F. LL. WRIGHT AND MIES VAN DER ROHE"
      description={<>
        <P>Frank Lloyd Wright coined the term <B>organic architecture</B>. The central idea is that a building should be the stem from the natural environment — that architecture should grow from and harmonize with its surroundings rather than impose upon them.</P>
        <P>Another of his fundamental contributions to modern architecture of Chicago was his knowledge of <B>plant life</B>, which informed his ornamental systems and the horizontal Prairie Style that redefined domestic architecture in the early 20th century. His Robie House remains one of the most influential private residences ever built.</P>
        <P><B>Mies van der Rohe</B>, who arrived in Chicago in 1938, brought a radically different vision: the pure, universal space of steel and glass. His IIT campus and the Farnsworth House represent the apex of <B>International Style</B> architecture — architecture reduced to its essential structural logic.</P>
        <P>Together, Wright and Mies define the two poles of Chicago's architectural identity — organic complexity and structural purity — and their buildings remain <B>living laboratories</B> for anyone serious about understanding modern architecture.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1494522855154-9297ac14b55f?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1541746972996-4e0b0f43e02a?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for day trips to Oak Park and the Farnsworth House.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets to all buildings.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Robie House, Frank Lloyd Wright (Chicago).",
        "Unity Temple, Frank Lloyd Wright (Oak Park).",
        "Frank Lloyd Wright Home & Studio (Oak Park).",
        "Crown Hall, IIT campus — Mies van der Rohe.",
        "Farnsworth House, Mies van der Rohe (Plano, IL).",
        "Chicago Architecture Center river cruise.",
        "860–880 Lake Shore Drive Apartments, Mies van der Rohe.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 5 DAYS IN CHICAGO"
      itineraryOverview={[
        "DAY 1 – CHICAGO (Flight)",
        "DAY 2 – CHICAGO: The Chicago School & River Cruise",
        "DAY 3 – OAK PARK: Frank Lloyd Wright",
        "DAY 4 – MIES VAN DER ROHE'S CHICAGO",
        "DAY 5 – FARNSWORTH HOUSE & Return flight",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – CHICAGO (FLIGHT)", text: "Arrival at O'Hare International Airport. Transfer to hotel in the Chicago Loop.\n\nEvening walk along the Riverwalk. First views of the Chicago skyline — the city that invented the skyscraper. Introduction by our architect guide to the Chicago School and the structural innovations of Jenney, Burnham, and Sullivan.\n\nNight in Chicago." },
        { day: "DAY 2 – CHICAGO: THE CHICAGO SCHOOL & RIVER CRUISE", text: "Breakfast. Morning: Chicago Architecture Center river cruise — a 90-minute boat tour offering the best overview of the city's architectural history, from the Rookery and the Monadnock Building to the Willis Tower and the Aqua Tower.\n\nAfternoon: the Rookery Building by Burnham & Root (1888), with its spectacular light court redesigned by Frank Lloyd Wright in 1905. The Auditorium Theatre by Louis Sullivan — the building that launched modernist architecture in America.\n\nEvening: Millennium Park, the BP Bridge by Frank Gehry, and Crown Fountain by Jaume Plensa. Night in Chicago." },
        { day: "DAY 3 – OAK PARK: FRANK LLOYD WRIGHT", text: "Breakfast. Private bus to Oak Park (20 minutes west of Chicago) — the suburb where Frank Lloyd Wright developed his Prairie Style.\n\nFrank Lloyd Wright Home and Studio — a self-designed laboratory for his ideas over a 20-year period. Guided walking tour of the Oak Park Historic District with 25 Wright-designed buildings.\n\nAfternoon highlight: Unity Temple (1908) — Wright's first public building in reinforced concrete, and one of his acknowledged masterpieces. Return to Chicago. Night in Chicago." },
        { day: "DAY 4 – MIES VAN DER ROHE'S CHICAGO", text: "Breakfast. Morning: IIT campus — designed entirely by Mies van der Rohe as a unified architectural vision. Crown Hall (1956), the School of Architecture building, is considered one of the finest buildings of the 20th century: a single, column-free space enclosed in steel and glass.\n\nAfternoon: the 860–880 Lake Shore Drive Apartments (1951) — Mies's twin glass towers that defined the modern residential high-rise. The Federal Center plaza. The Illinois Institute of Technology Chapel.\n\nEvening: the Chicago Cultural Center — one of the great Beaux-Arts interiors in America, with its Tiffany glass dome. Night in Chicago." },
        { day: "DAY 5 – FARNSWORTH HOUSE & RETURN FLIGHT", text: "Breakfast early. Private bus to Plano, Illinois (1.5 hours) to visit the Farnsworth House (1951) — Mies's iconic single-room glass pavilion set on the banks of the Fox River. A building of extraordinary purity and one of the most important houses of the 20th century.\n\nReturn to Chicago O'Hare. Return flight." },
      ]}
    />
  )
}
