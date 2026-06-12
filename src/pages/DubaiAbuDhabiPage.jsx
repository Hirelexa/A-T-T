import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function DubaiAbuDhabiPage() {
  return (
    <TripPageTemplate
      mapQuery="Dubai, UAE"
      heroImage="https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1400&q=80"
      heroTitle="DUBAI AND ABU DHABI ARCHITECTURE"
      description={<>
        <P><B>Doha</B> is the capital of <B>Qatar</B>, one of the richest countries in the world. Petroleum has converted this former military fortress into a <B>modern city</B> in constant growth. Among the main attractions are the museums; one of the most popular is the <B>Museum of Islamic Art</B>.</P>
        <P><B>Dubai</B> has transformed itself in a single generation from a pearl-fishing village into one of the world's most audacious architectural laboratories. The Burj Khalifa — the tallest building on earth at 828 metres — defines a skyline that concentrates more supertall towers per square kilometre than anywhere else on the planet.</P>
        <P><B>Abu Dhabi</B>, the UAE capital, has pursued a more culturally ambitious architectural programme. The <B>Louvre Abu Dhabi</B> by Jean Nouvel — its extraordinary perforated dome creating a 'rain of light' — and the Sheikh Zayed Grand Mosque represent the two poles of contemporary architectural ambition in the Gulf: the universal museum and the monumental sacred space.</P>
        <P>The trip explores how these cities are using <B>world-class architecture</B> as an instrument of nation-building, cultural diplomacy and urban identity — commissioning the world's leading architects to create buildings that project their ambitions on a global stage.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1518684079-3c830dcef090?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private transport for all inter-city transfers.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets to museums and buildings.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Burj Khalifa & Downtown Dubai — SOM (Dubai).",
        "Dubai Frame & Museum of the Future (Dubai).",
        "Burj Al Arab, Tom Wright / WS Atkins (Dubai).",
        "Louvre Abu Dhabi, Jean Nouvel (Abu Dhabi).",
        "Sheikh Zayed Grand Mosque (Abu Dhabi).",
        "Saadiyat Island Cultural District — Zaha Hadid, Frank Gehry (Abu Dhabi).",
        "Museum of Islamic Art, I.M. Pei (Doha, Qatar).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 6 DAYS IN THE GULF"
      itineraryOverview={[
        "DAY 1 – DUBAI (Flight)",
        "DAY 2 – DUBAI: Supertall Architecture",
        "DAY 3 – DUBAI: Heritage & Innovation",
        "DAY 4 – ABU DHABI: Louvre & Cultural District",
        "DAY 5 – ABU DHABI: Grand Mosque & Doha",
        "DAY 6 – DOHA (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – DUBAI (FLIGHT)", text: "Arrival at Dubai International Airport. Transfer to hotel in Downtown Dubai or the Marina district.\n\nEvening walk along the Dubai Fountain and the base of the Burj Khalifa. First views of the Downtown Dubai skyline. Introduction to Gulf urbanism and the architecture of rapid development by our architect guide.\n\nNight in Dubai." },
        { day: "DAY 2 – DUBAI: SUPERTALL ARCHITECTURE", text: "Breakfast. Morning: the Burj Khalifa (828m, 2010) by SOM — observation deck on the 124th floor, with panoramic views across the entire Gulf coast. Guided analysis of the tower's buttressed core structural system and its abstraction of Islamic geometric patterns.\n\nAfternoon: the Museum of the Future (2022) by Killa Design — a torus-shaped building clad in stainless steel panels laser-cut with Arabic calligraphy, described as 'the most beautiful building on earth' by the UAE Prime Minister. The Dubai Frame by Fernando Donis — a 150-metre picture frame straddling the old and new city.\n\nEvening: the Dubai Marina waterfront — a canyon of residential towers and the world's largest man-made marina. Night in Dubai." },
        { day: "DAY 3 – DUBAI: HERITAGE & INNOVATION", text: "Breakfast. Morning: Al Fahidi Historical Neighbourhood (Bastakiya) — the best-preserved example of traditional Gulf architecture in Dubai. Wind towers (barjeel) — the original passive cooling system of the Gulf — rise above courtyard houses of coral and gypsum. The Dubai Museum in the Al Fahidi Fort.\n\nAfternoon: the Burj Al Arab by Tom Wright/WS Atkins (1999) — shaped like a billowing sail on its own artificial island, it remains the most recognizable building in the Middle East. The Palm Jumeirah — the world's largest artificial archipelago, viewed from above at the Atlantis observation point.\n\nNight in Dubai." },
        { day: "DAY 4 – ABU DHABI: LOUVRE & CULTURAL DISTRICT", text: "Breakfast. Private bus to Abu Dhabi (1.5 hours).\n\nAfternoon: Saadiyat Island Cultural District — the most ambitious concentration of signature architecture in the world. The Louvre Abu Dhabi by Jean Nouvel (2017): a shallow dome 180 metres in diameter, perforated with a geometric arabesque pattern that filters sunlight into a 'rain of light' over the galleries and water below. One of the great spatial experiences of 21st-century architecture.\n\nThe surrounding cultural district includes future buildings by Frank Gehry (Guggenheim Abu Dhabi), Zaha Hadid Architects (Zayed National Museum), and Tadao Ando. Evening in Abu Dhabi.\n\nNight in Abu Dhabi." },
        { day: "DAY 5 – ABU DHABI: GRAND MOSQUE & DOHA", text: "Breakfast. Morning: Sheikh Zayed Grand Mosque (2007) — the largest mosque in the UAE, with capacity for 41,000 worshippers. White Macedonian marble, 82 domes, 4 minarets and the world's largest hand-knotted carpet (5,627 m²). A monumental synthesis of Mughal, Moorish and Mamluk traditions.\n\nAfternoon flight or bus to Doha, Qatar. Evening: the Corniche waterfront and the Museum of Islamic Art by I.M. Pei (2008) — his last great public building, a pure geometric composition in white limestone set on its own island in Doha Bay. The collection spans 1,400 years of Islamic art across three continents.\n\nNight in Doha." },
        { day: "DAY 6 – DOHA (RETURN FLIGHT)", text: "Breakfast. Morning in Doha: the National Museum of Qatar by Jean Nouvel (2019) — a building composed of interlocking discs inspired by the desert rose crystal formation, clad in 76,000 fibreglass panels. Msheireb Downtown Doha — a major urban regeneration project that combines sustainable contemporary architecture with traditional Qatari spatial typologies.\n\nTransfer to Hamad International Airport. Return flight." },
      ]}
    />
  )
}
