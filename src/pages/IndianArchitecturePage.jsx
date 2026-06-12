import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function IndianArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="New Delhi, India"
      heroImage="https://images.unsplash.com/photo-1564507592333-c60657eea523?w=1400&q=80"
      heroTitle="INDIAN ARCHITECTURE"
      description={<>
        <P><B>India</B> is undoubtedly one of the countries that will set the destiny of the world in the 21st century. A surprising country due to the richness of its past, the <B>contrasts</B> of the present and its aspiration to become one of the future world powers.</P>
        <P>From the <B>Taj Mahal</B> — the supreme achievement of Mughal architecture — to the Pink City of Jaipur, the cave temples of Ajanta and Ellora, and the contemporary masterworks of Le Corbusier in Chandigarh, India offers one of the most diverse and overwhelming architectural experiences on the planet.</P>
        <P>The work of <B>Charles Correa</B>, India's greatest 20th-century architect, shows how a modern Indian architecture can be rooted in climate, tradition, and place without being nostalgic. His Jawahar Kala Kendra in Jaipur and the Bharat Bhavan in Bhopal represent a unique synthesis of modernity and Indian spatial tradition.</P>
        <P>The <B>Golden Triangle</B> — Delhi, Agra and Jaipur — concentrates the greatest density of architectural monuments in Asia, spanning Hindu, Mughal, Rajput, and colonial British traditions across a remarkable landscape of forts, palaces, mosques and temples.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Domestic flights Delhi–Jaipur–Agra.",
        "Private bus for all ground transfers.",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Taj Mahal & Agra Fort — Mughal architecture (Agra).",
        "Fatehpur Sikri — abandoned Mughal capital.",
        "Red Fort & Jama Masjid (Delhi).",
        "Humayun's Tomb — precursor to the Taj Mahal (Delhi).",
        "Qutb Minar complex — earliest Islamic architecture in India (Delhi).",
        "Jantar Mantar — astronomical observatory, Jai Singh II (Jaipur).",
        "Hawa Mahal & City Palace (Jaipur).",
        "Chandigarh — Capitol Complex, Le Corbusier.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 8 DAYS IN INDIA"
      itineraryOverview={[
        "DAY 1 – DELHI (Flight)",
        "DAY 2 – DELHI: Mughal & Islamic Architecture",
        "DAY 3 – DELHI: Colonial & Contemporary",
        "DAY 4 – JAIPUR: The Pink City",
        "DAY 5 – JAIPUR & FATEHPUR SIKRI",
        "DAY 6 – AGRA: The Taj Mahal",
        "DAY 7 – CHANDIGARH: Le Corbusier",
        "DAY 8 – DELHI (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – DELHI (FLIGHT)", text: "Arrival at Indira Gandhi International Airport. Transfer to hotel in Connaught Place or the Old Delhi area.\n\nEvening walk through Connaught Place — Edwin Lutyens's circular colonial commercial hub — and first views of the imperial New Delhi axis. Introduction to Indian architectural history by our architect guide.\n\nNight in Delhi." },
        { day: "DAY 2 – DELHI: MUGHAL & ISLAMIC ARCHITECTURE", text: "Breakfast. Morning: Qutb Minar complex — the oldest surviving example of Islamic architecture in India (1193). The minaret, the Quwwat-ul-Islam mosque built on the foundations of 27 Hindu temples, and the mysterious Iron Pillar that has stood rust-free for 1,600 years.\n\nAfternoon: Humayun's Tomb (1570) — a UNESCO World Heritage Site and the model that inspired the Taj Mahal. Its double dome, red sandstone and white marble inlay established the grammar of Mughal architecture. The Lodhi Garden — a landscape of 15th-century Sultanate tombs in a public park.\n\nNight in Delhi." },
        { day: "DAY 3 – DELHI: COLONIAL & CONTEMPORARY", text: "Breakfast. Morning: New Delhi — Lutyens's imperial capital. The Rashtrapati Bhavan (1929), the Secretariat Buildings, and the great ceremonial axis of Rajpath (now Kartavya Path). A masterpiece of Beaux-Arts planning that synthesizes Western classicism with Mughal and Hindu motifs.\n\nAfternoon: the Red Fort (Lal Qila) — Shah Jahan's great walled palace-city on the Yamuna River. The Jama Masjid — India's largest mosque, built in red sandstone and white marble.\n\nEvening: India Gate — Lutyens's war memorial on the central axis. Night in Delhi." },
        { day: "DAY 4 – JAIPUR: THE PINK CITY", text: "Breakfast. Private bus to Jaipur (5 hours) or morning flight.\n\nAfternoon: Jaipur — founded in 1727 by Maharaja Jai Singh II, the first planned city in India. The entire old city was painted terracotta pink in 1876 for the visit of the Prince of Wales. Walking tour of the walled city: the City Palace, the Hawa Mahal (Palace of the Winds, 1799), and the Jantar Mantar — a monumental astronomical observatory with instruments of remarkable architectural presence.\n\nNight in Jaipur." },
        { day: "DAY 5 – JAIPUR & FATEHPUR SIKRI", text: "Breakfast. Morning: Amber Fort — the great Rajput hill fortress above Jaipur, with its extraordinary sequence of courtyards, halls and mirrored interiors.\n\nAfternoon: private bus to Fatehpur Sikri (2.5 hours) — the abandoned Mughal capital built entirely in red sandstone by Akbar between 1571 and 1585. Occupied for only 14 years, it remains the best-preserved example of Mughal urban planning. The Buland Darwaza — the Gate of Magnificence — is the largest gateway in the world.\n\nNight en route to Agra." },
        { day: "DAY 6 – AGRA: THE TAJ MAHAL", text: "Breakfast. Early morning visit to the Taj Mahal at sunrise — the greatest single building of the Mughal Empire, built by Shah Jahan as a mausoleum for his wife Mumtaz Mahal (1631–1648). Guided architectural analysis of its perfect symmetry, the optical corrections in the minarets, and the extraordinary inlay work of 28 varieties of semi-precious stone.\n\nAfternoon: Agra Fort — the great red sandstone fort on the Yamuna, begun by Akbar and completed by Shah Jahan. The Musamman Burj tower from which Shah Jahan, imprisoned by his son, could see the Taj across the river.\n\nNight in Agra." },
        { day: "DAY 7 – CHANDIGARH: LE CORBUSIER", text: "Breakfast. Private bus or train to Chandigarh (5 hours north).\n\nLe Corbusier's Capitol Complex (1952–1965) — the only complete urban design by the Swiss-French master: the Secretariat, the High Court, and the Assembly (Parliament), three monumental concrete buildings arranged across a vast esplanade. The Open Hand Monument. Visits to Le Corbusier's personal bungalow and studio in Sector 1.\n\nThe Museum and Art Gallery by Le Corbusier. Night in Chandigarh." },
        { day: "DAY 8 – DELHI (RETURN FLIGHT)", text: "Breakfast. Return to Delhi by private bus.\n\nFree time in Delhi for any remaining visits — the National Museum, the Crafts Museum, or a walk through the bazaars of Old Delhi's Chandni Chowk.\n\nTransfer to Indira Gandhi International Airport. Return flight." },
      ]}
    />
  )
}
