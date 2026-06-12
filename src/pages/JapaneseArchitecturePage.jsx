import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function JapaneseArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Tokyo, Japan"
      heroImage="https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=1400&q=80"
      heroTitle="JAPANESE ARCHITECTURE"
      description={<>
        <P>The trip is designed to give you an up close look at the <B>different visions</B> of the Japanese cultural universe, the <B>more traditional</B> aspects as well <B>as the contemporary</B>, with a clear emphasis on the disciplines of space: architecture, urbanism, and landscape.</P>
        <P>Japan is the country where tradition and modernity coexist most intensely. The <B>ancient wooden temples</B> of Kyoto and Nara — rebuilt on exact original geometries every 20 years — embody a philosophy of renewal through continuity. The tea house and the Zen garden express a spatial intelligence of extraordinary refinement.</P>
        <P>Contemporary Japan is the birthplace of some of the most important architects of our time: <B>Tadao Ando, Toyo Ito, Kengo Kuma, SANAA (Sejima and Nishizawa)</B> and many others. Their work responds to traditional Japanese spatial concepts — the interplay of light and shadow, the relationship between interior and exterior, the material honesty — while operating at the highest level of international discourse.</P>
        <P><B>Tokyo</B> is one of the world's great urban phenomena — a megacity of 38 million people that has developed without a master plan, producing a layered density of extraordinary spatial richness. Its architecture ranges from the Imperial Palace moat to the latest works of Pritzker Prize laureates.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Shinkansen (bullet train) tickets Tokyo–Kyoto.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Ise Grand Shrine — sacred wooden architecture (rebuilt 2013).",
        "Kinkaku-ji (Golden Pavilion) & Ryoan-ji Zen Garden (Kyoto).",
        "Fushimi Inari Taisha — torii gate landscape (Kyoto).",
        "21st Century Museum of Contemporary Art, SANAA (Kanazawa).",
        "Naoshima Island — Tadao Ando art museums.",
        "Tokyo Metropolitan Government Building, Tange (Tokyo).",
        "Prada Aoyama, Herzog & de Meuron (Tokyo).",
        "Kengo Kuma buildings — National Stadium & V&A Dundee.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 9 DAYS IN JAPAN"
      itineraryOverview={[
        "DAY 1 – TOKYO (Flight)",
        "DAY 2 – TOKYO: Contemporary Architecture",
        "DAY 3 – TOKYO: Metabolism & Urban Form",
        "DAY 4 – KYOTO (Shinkansen)",
        "DAY 5 – KYOTO: Traditional Architecture",
        "DAY 6 – NARA & OSAKA",
        "DAY 7 – NAOSHIMA ISLAND",
        "DAY 8 – KANAZAWA: SANAA",
        "DAY 9 – TOKYO (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – TOKYO (FLIGHT)", text: "Arrival at Tokyo Narita or Haneda Airport. Transfer by express train to hotel in Shinjuku or Shibuya.\n\nEvening walk through Shinjuku — the most intense urban environment on earth. Introduction to Japanese spatial culture: ma (negative space), wabi-sabi (impermanence), and the concept of engawa (threshold space) by our architect guide.\n\nNight in Tokyo." },
        { day: "DAY 2 – TOKYO: CONTEMPORARY ARCHITECTURE", text: "Breakfast. Morning in Omotesando — Tokyo's most architecturally curated street. Prada Aoyama by Herzog & de Meuron (2003), the Omotesando Hills shopping complex by Tadao Ando (2006), the Tod's Omotesando by Toyo Ito.\n\nAfternoon: Kengo Kuma's Japan National Stadium (2019) — the main venue of the Tokyo 2020 Olympics, built with timber and stone in dialogue with the surrounding Meiji landscape. The Nezu Museum garden by Kengo Kuma.\n\nEvening: Roppongi Hills complex — Mori Tower, the 21_21 Design Sight by Tadao Ando. Night in Tokyo." },
        { day: "DAY 3 – TOKYO: METABOLISM & URBAN FORM", text: "Breakfast. Morning: the Metabolist legacy — the Nakagin Capsule Tower (1972) by Kisho Kurokawa, the last surviving example of Japanese Metabolism. The Tokyo Metropolitan Government Building by Kenzo Tange.\n\nAfternoon: Asakusa — traditional Tokyo. The Senso-ji temple complex. The Asahi Beer Hall by Philippe Starck. A contrast between vernacular urban fabric and 20th-century corporate spectacle.\n\nEvening: Tokyo Skytree — the world's tallest tower (634m), with views across the entire metropolis. Night in Tokyo." },
        { day: "DAY 4 – KYOTO (SHINKANSEN)", text: "Breakfast. Morning Shinkansen to Kyoto (2 hours 15 minutes) — the bullet train itself a masterpiece of Japanese engineering culture.\n\nAfternoon arrival in Kyoto. Walk through Gion — the best-preserved district of traditional machiya townhouses. The Kamo River corridor. Introduction to Kyoto's spatial logic: a city on a grid inherited from the Tang dynasty capital Chang'an.\n\nNight in Kyoto." },
        { day: "DAY 5 – KYOTO: TRADITIONAL ARCHITECTURE", text: "Breakfast. Morning: Kinkaku-ji (Golden Pavilion, 1397) — the archetypal image of Japanese architecture, perfectly reflected in the mirror pond. Ryoan-ji — the most celebrated Zen rock garden in Japan: 15 stones in raked gravel, a composition of pure abstraction.\n\nAfternoon: Fushimi Inari Taisha — 10,000 vermilion torii gates ascending the sacred mountain, creating a tunnel of architectural repetition of extraordinary spatial effect. Nijo Castle — the shogun's Kyoto residence, with its nightingale floors designed to betray the footsteps of assassins.\n\nNight in Kyoto." },
        { day: "DAY 6 – NARA & OSAKA", text: "Breakfast. Morning in Nara (45 minutes by train): Todai-ji — the largest wooden building in the world, housing a 15-metre bronze Buddha. The Horyu-ji — the oldest surviving wooden structure in the world (607 AD).\n\nAfternoon: Osaka. The Umeda Sky Building by Hiroshi Hara (1993). The National Museum of Art by César Pelli. Evening in Dotonbori — the neon-saturated entertainment district that inspired Ridley Scott's Blade Runner.\n\nNight in Osaka." },
        { day: "DAY 7 – NAOSHIMA ISLAND", text: "Breakfast. Ferry to Naoshima — the art island transformed by Tadao Ando and the Benesse Corporation into one of the world's most extraordinary concentrations of contemporary art and architecture.\n\nThe Chichu Art Museum (2004) — entirely underground, lit only by natural light through skylights designed to illuminate specific artworks at specific times. The Benesse House Museum. The Art House Project — contemporary artists installed in restored traditional buildings throughout the village.\n\nNight on Naoshima or return to Osaka." },
        { day: "DAY 8 – KANAZAWA: SANAA", text: "Breakfast. Train to Kanazawa (2.5 hours by Shinkansen).\n\nThe 21st Century Museum of Contemporary Art by SANAA (Sejima + Nishizawa, 2004) — a perfectly circular, single-storey glass building with no façade hierarchy and no single entrance. One of the most discussed museum buildings of the 21st century.\n\nKenroku-en — one of Japan's three great landscape gardens. The historic Higashi Chaya geisha district — a perfectly preserved Edo-period townscape. Return train to Tokyo.\n\nNight in Tokyo." },
        { day: "DAY 9 – TOKYO (RETURN FLIGHT)", text: "Breakfast. Free morning in Tokyo for final visits — the teamLab digital art complex in Toyosu, the Mori Art Museum, or a final walk through Yanaka, Tokyo's most traditional surviving neighbourhood.\n\nTransfer to Narita or Haneda airport. Return flight." },
      ]}
    />
  )
}
