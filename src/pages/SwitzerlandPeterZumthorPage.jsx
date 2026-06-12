import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function SwitzerlandPeterZumthorPage() {
  return (
    <TripPageTemplate
      mapQuery="Vals, Switzerland"
      heroImage="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1400&q=80"
      heroTitle="SWISS ARCHITECTURE THROUGH PETER ZUMTHOR"
      description={<>
        <P>The main objective of this trip is to visit the work of the swiss architecture through <B>Peter Zumthor, one of the masters of 20th century</B> architecture, and, without a doubt, the most important architect in Switzerland.</P>
        <P>His extensive work is scattered throughout the country, although the majority is in the small town of <B>Canton Graubünden</B> in the eastern Alps. Zumthor's buildings are famous for their extraordinary sensory quality — the smell of wood, the sound of water, the texture of stone.</P>
        <P>The <B>Therme Vals</B> (1996) is considered one of the great buildings of the late 20th century: a thermal bath carved into the mountainside using local Valser quartzite, where the experience of water, stone, light, and shadow becomes architecture at its most elemental.</P>
        <P>We also visit the <B>Bruder Klaus Field Chapel</B> in Germany (a day trip), the <B>Kolumba Museum</B> in Cologne, and the <B>Kunsthaus Bregenz</B> — all defining works in Zumthor's remarkable body of work.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1555109307-f7d9da25c244?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for entire trip.",
        "Lodging in 3* hotel in double room.",
        "Breakfast.",
        "Transport to/from airports.",
        "Entrance to Therme Vals thermal baths.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Therme Vals, Peter Zumthor (Vals, Graubünden).",
        "Kunsthaus Bregenz, Peter Zumthor (Bregenz).",
        "Atelier Zumthor, Peter Zumthor (Haldenstein).",
        "Sound Box at Expo 2000, Peter Zumthor.",
        "Bruder Klaus Field Chapel, Peter Zumthor (Mechernich, Germany).",
        "Kolumba Museum, Peter Zumthor (Cologne, Germany).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS THROUGH PETER ZUMTHOR"
      itineraryOverview={[
        "DAY 1 – ZÜRICH (Flight)",
        "DAY 2 – VALS: Therme Vals",
        "DAY 3 – HALDENSTEIN & BREGENZ",
        "DAY 4 – COLOGNE: Kolumba Museum",
        "DAY 5 – MECHERNICH: Bruder Klaus Chapel",
        "DAY 6 – ZÜRICH (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – ZÜRICH (FLIGHT)", text: "Meet at airport. Flight to Zürich. Transfer to hotel.\n\nEvening walk through Zürich, including the Freitag Tower by Spillmann Echsle and the ETH campus. Introduction to Peter Zumthor and Swiss architecture by our architect guide.\n\nNight in Zürich." },
        { day: "DAY 2 – VALS: THERME VALS", text: "Breakfast. Early bus into the Alps to Vals, Canton Graubünden (approx. 2.5 hours).\n\nFull day at the Therme Vals (1996) by Peter Zumthor. Guided architectural tour followed by time to experience the thermal baths. The building is carved into the mountainside, clad entirely in local Valser quartzite, and creates a profound dialogue between architecture and the alpine landscape.\n\nNight in Vals or Ilanz." },
        { day: "DAY 3 – HALDENSTEIN & BREGENZ", text: "Breakfast. Visit to Haldenstein — the village where Zumthor has his atelier and several early works including a studio building and residential projects.\n\nBus to Bregenz (approx. 1.5 hours). Visit the Kunsthaus Bregenz (1997) — a crystalline concrete and glass pavilion on the shores of Lake Constance. One of the finest museum buildings in Europe.\n\nNight in Bregenz or Feldkirch." },
        { day: "DAY 4 – COLOGNE: KOLUMBA MUSEUM", text: "Breakfast. Bus or train to Cologne, Germany (approx. 4 hours).\n\nVisit the Kolumba Museum (2007) — the art museum of the Roman Catholic Archdiocese of Cologne. Built over the ruins of a bombed Gothic church, Zumthor's building incorporates the ruins, medieval fragments, and contemporary galleries in a building of extraordinary tranquility.\n\nEvening in Cologne. Night in Cologne." },
        { day: "DAY 5 – MECHERNICH: BRUDER KLAUS FIELD CHAPEL", text: "Breakfast. Bus to Mechernich (approx. 1 hour).\n\nVisit the Bruder Klaus Field Chapel (2007) by Peter Zumthor — a small private chapel built by local farmers in the fields of Eifel. The interior is formed by burning 112 tree trunks and is one of the most moving spaces in contemporary architecture.\n\nReturn to Cologne or continue to Zürich. Night in Zürich." },
        { day: "DAY 6 – ZÜRICH (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nMorning visit to the Zürich University extensions or the Löwenbräu art complex. Transfer to Zürich airport.\n\nReturn flight." },
      ]}
    />
  )
}
