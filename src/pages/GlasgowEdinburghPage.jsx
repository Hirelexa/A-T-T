import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function GlasgowEdinburghPage() {
  return (
    <TripPageTemplate
      mapQuery="Glasgow, Scotland"
      heroImage="https://images.unsplash.com/photo-1559329007-40df8a9345d8?w=1400&q=80"
      heroTitle="GLASGOW AND EDINBURGH: MACKINTOSH'S MODERNISM"
      description={<>
        <P>The Scottish city of Glasgow is an <B>architectural paradise</B>. The red and yellow sandstone of the <B>Victorians</B>, the <B>Italian-style</B> towers and the <B>medieval</B> steeples live in harmony with the <B>neo-gothic</B> towers, the sensuality of modernism by <B>Mackintosh</B> and the titanium, glass, and steel structures of the contemporary city.</P>
        <P>You will be able to see some of the works of the master modernist architect <B>Charles Rennie Mackintosh</B> in the cities of Glasgow and Edinburgh — the Hill House in Helensburgh, the Willow Tea Rooms, and the iconic <B>Glasgow School of Art</B>, one of the defining buildings of the Art Nouveau movement in Britain.</P>
        <P>Edinburgh offers a different architectural experience: the <B>Scottish Parliament Building</B> by the late Enric Miralles is one of the most controversial and admired buildings of the 21st century. The <B>National Museum of Scotland</B> extension by Benson + Forsyth and the dynamic contemporary skyline contrast with the Old Town's medieval tenements.</P>
        <P>The trip also covers Glasgow's <B>River Clyde</B> regeneration: the Riverside Museum by Zaha Hadid, the SSE Hydro by Foster + Partners, and the BBC Scotland headquarters — a remarkable story of industrial post-city reinvention.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1519681393784-d120267933ba?w=600&q=80"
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
        "Glasgow School of Art, Charles Rennie Mackintosh.",
        "Willow Tea Rooms, Charles Rennie Mackintosh (Glasgow).",
        "Hill House, Charles Rennie Mackintosh (Helensburgh).",
        "Scottish Parliament Building, Enric Miralles (Edinburgh).",
        "Riverside Museum, Zaha Hadid (Glasgow).",
        "SSE Hydro, Foster + Partners (Glasgow).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 5 DAYS IN SCOTLAND"
      itineraryOverview={[
        "DAY 1 – GLASGOW (Flight)",
        "DAY 2 – GLASGOW: Mackintosh & Riverside",
        "DAY 3 – HELENSBURGH: Hill House",
        "DAY 4 – EDINBURGH: Parliament & Old Town",
        "DAY 5 – EDINBURGH (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – GLASGOW (FLIGHT)", text: "Meet at airport. Flight to Glasgow International. Transfer to hotel in the city centre.\n\nEvening introduction walk through Merchant City and the Victorian centre. Introduction to Charles Rennie Mackintosh and the Glasgow Style by our architect guide.\n\nNight in Glasgow." },
        { day: "DAY 2 – GLASGOW: MACKINTOSH & RIVERSIDE", text: "Breakfast. Morning: the Willow Tea Rooms (1903) by Mackintosh on Sauchiehall Street. The Glasgow School of Art (1909) on Renfrew Street — Mackintosh's masterpiece and one of the defining buildings of European Art Nouveau.\n\nAfternoon: River Clyde waterfront. Riverside Museum by Zaha Hadid (2011) — her first major completed building in the UK. SSE Hydro by Foster + Partners (2013) and the BBC Scotland headquarters on Pacific Quay.\n\nNight in Glasgow." },
        { day: "DAY 3 – HELENSBURGH: HILL HOUSE", text: "Breakfast. Train to Helensburgh (approx. 40 minutes).\n\nVisit the Hill House (1904) by Charles Rennie Mackintosh — considered his greatest domestic work. The house is currently protected inside a steel enclosure by Carmody Groarke while restoration work takes place, adding another layer of architectural interest.\n\nReturn to Glasgow. Afternoon visit to the Hunterian Art Gallery, which holds the reconstructed Mackintosh House interiors.\n\nNight in Glasgow." },
        { day: "DAY 4 – EDINBURGH: PARLIAMENT & OLD TOWN", text: "Breakfast. Bus to Edinburgh (approx. 1 hour).\n\nMorning: Scottish Parliament Building by Enric Miralles (completed 2004) — one of the most discussed buildings of the 21st century, with its extraordinary organic forms derived from boats, leaves, and the Scottish landscape. Guided interior visit.\n\nAfternoon: the Palace of Holyroodhouse, the Royal Mile, and the Old Town's medieval tenements and closes. National Museum of Scotland extension by Benson + Forsyth. Evening on the Royal Mile.\n\nNight in Edinburgh." },
        { day: "DAY 5 – EDINBURGH (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nMorning walk to the Scottish National Gallery and the New Town's Georgian architecture. Transfer to Edinburgh airport.\n\nReturn flight." },
      ]}
    />
  )
}
