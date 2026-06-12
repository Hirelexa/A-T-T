import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function ChinaBeijingShanghaiPage() {
  return (
    <TripPageTemplate
      mapQuery="Beijing, China"
      heroImage="https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=1400&q=80"
      heroTitle="CHINESE ARCHITECTURE: BEIJING AND SHANGHAI"
      description={<>
        <P>China is not only the strongest emerging world power on the planet but also a country that has undergone a <B>transformation in recent years</B>. It has made its mark in architecture; its economic growth is reflected in the rise in construction. In this trip you will discover the Chinese architecture through <B>different styles and eras</B> in different places around the country.</P>
        <P><B>Beijing</B> is the historical capital: the Forbidden City, the Temple of Heaven and the Summer Palace represent the apogee of imperial Chinese architecture — buildings of supreme symbolic complexity organized on strict cosmological principles. The 2008 Olympics brought a new generation of landmark buildings to the city.</P>
        <P><B>Shanghai</B> is the face of contemporary China: a metropolis undergoing the fastest urban transformation in history, where Art Deco Bund buildings face the spectacular skyline of Pudong across the Huangpu River. The Shanghai Tower, the Jin Mao Tower and the World Financial Center form the most dramatic trio of supertall buildings in the world.</P>
        <P>The trip also explores the historic water towns near Shanghai — <B>Suzhou and Tongji</B> — where traditional Chinese garden architecture reaches its highest refinement, offering a profound counterpoint to the spectacle of the modern city.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1474181487882-5abf3f0ba6c2?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "High-speed train Beijing–Shanghai.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Forbidden City (Palace Museum) — imperial architecture (Beijing).",
        "Temple of Heaven & Summer Palace (Beijing).",
        "Bird's Nest Stadium & Water Cube — 2008 Olympics (Beijing).",
        "CCTV Headquarters, Rem Koolhaas/OMA (Beijing).",
        "The Bund & Pudong skyline (Shanghai).",
        "Shanghai Tower, Jin Mao Tower, World Financial Center.",
        "Yu Garden & classical garden architecture (Shanghai).",
        "Suzhou classical gardens — UNESCO World Heritage.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 8 DAYS IN CHINA"
      itineraryOverview={[
        "DAY 1 – BEIJING (Flight)",
        "DAY 2 – BEIJING: Imperial Architecture",
        "DAY 3 – BEIJING: Contemporary Landmarks",
        "DAY 4 – BEIJING: Hutong & Historic Fabric",
        "DAY 5 – SHANGHAI (High-speed train)",
        "DAY 6 – SHANGHAI: The Bund & Pudong",
        "DAY 7 – SUZHOU: Classical Gardens",
        "DAY 8 – SHANGHAI (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – BEIJING (FLIGHT)", text: "Arrival at Beijing Capital International Airport. Transfer to hotel in the Dongcheng district, near the historic centre.\n\nEvening walk along Chang'an Avenue and Tiananmen Square — the largest public square in the world. First views of the Gate of Heavenly Peace. Introduction to Chinese architectural history and cosmological planning principles by our architect guide.\n\nNight in Beijing." },
        { day: "DAY 2 – BEIJING: IMPERIAL ARCHITECTURE", text: "Breakfast. Full day in the imperial core. Morning: the Forbidden City (Palace Museum) — the world's largest palace complex, built between 1406 and 1420. 980 buildings organized on a strict north-south axis according to feng shui principles. Guided analysis of the Hall of Supreme Harmony, the ceremonial sequence of gates and courtyards, and the colour symbolism of yellow glazed roof tiles.\n\nAfternoon: the Temple of Heaven (1420) — the supreme example of Chinese ritual architecture, where the Emperor performed annual ceremonies to ensure good harvests. The circular geometry of the Hall of Prayer for Good Harvests is a cosmological diagram built in timber and stone.\n\nNight in Beijing." },
        { day: "DAY 3 – BEIJING: CONTEMPORARY LANDMARKS", text: "Breakfast. Morning: the Olympic Green — the 2008 Beijing Olympics transformed the north of the city. The National Stadium (Bird's Nest) by Herzog & de Meuron — a masterpiece of structural expressionism. The National Aquatics Center (Water Cube) by PTW Architects — its ETFE bubble façade inspired by the geometry of soap bubbles.\n\nAfternoon: the CCTV Headquarters by Rem Koolhaas/OMA (2012) — a continuous loop of two leaning towers connected by a suspended bridge, one of the most formally radical large buildings of the 21st century. The National Grand Theatre by Paul Andreu — the titanium and glass 'giant egg' beside the Great Hall of the People.\n\nNight in Beijing." },
        { day: "DAY 4 – BEIJING: HUTONG & HISTORIC FABRIC", text: "Breakfast. Morning: hutong walking tour — the traditional courtyard house neighbourhoods of central Beijing, many now under pressure from redevelopment. The siheyuan (four-sided courtyard house) is the fundamental unit of traditional Chinese urbanism.\n\nAfternoon: the Summer Palace — the imperial garden retreat northwest of Beijing. The Long Corridor (painted covered walkway), Kunming Lake, and the Marble Boat. The relationship between architecture and landscape in the Chinese garden tradition.\n\nEvening: the 798 Art District — a former Bauhaus-influenced military electronics factory converted into Beijing's premier contemporary art hub. Night in Beijing." },
        { day: "DAY 5 – SHANGHAI (HIGH-SPEED TRAIN)", text: "Breakfast. Morning high-speed train Beijing to Shanghai (4.5 hours, 1,318 km — a journey that illustrates the scale of China's infrastructure transformation).\n\nAfternoon arrival in Shanghai. First impressions of the Bund — the 1930s Art Deco and neoclassical banking facades facing the Huangpu River. The view across to Pudong — perhaps the most dramatic urban skyline in the world.\n\nEvening: the Bund waterfront promenade. Night in Shanghai." },
        { day: "DAY 6 – SHANGHAI: THE BUND & PUDONG", text: "Breakfast. Morning: detailed walking tour of the Bund — the Cathay Hotel (now Fairmont Peace Hotel), the HSBC Building, the Customs House. A catalogue of Western architecture transplanted to the Chinese coast in the early 20th century.\n\nAfternoon: ferry across the Huangpu to Pudong. The Shanghai Tower (632m, 2015) — the world's second tallest building, with its twisted double-skin façade. The Jin Mao Tower by SOM and the Shanghai World Financial Center by KPF — three supertall buildings of three radically different architectural visions.\n\nEvening: the Lujiazui skyline from the Bund waterfront at night. Night in Shanghai." },
        { day: "DAY 7 – SUZHOU: CLASSICAL GARDENS", text: "Breakfast. Day trip to Suzhou (30 minutes by high-speed train) — the city of classical Chinese gardens, of which nine are UNESCO World Heritage Sites.\n\nThe Humble Administrator's Garden (1509) — the largest and most celebrated classical garden in China. The Master of Nets Garden — a more intimate example where the relationship between architecture and landscape is compressed to extraordinary density. The Lion Grove Garden — with its extraordinary labyrinthine rock formations.\n\nAfternoon: the Suzhou Museum by I.M. Pei (2006) — the Chinese-American master's final major building, a brilliant synthesis of classical garden spatial principles and contemporary geometry in white and grey stone.\n\nReturn to Shanghai. Night in Shanghai." },
        { day: "DAY 8 – SHANGHAI (RETURN FLIGHT)", text: "Breakfast. Free morning in Shanghai — the French Concession neighbourhood with its plane-tree lined streets and art deco villas; or the contemporary art institutions of the West Bund cultural corridor.\n\nTransfer to Shanghai Pudong International Airport. Return flight." },
      ]}
    />
  )
}
