import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function PeruArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Lima, Peru"
      heroImage="https://images.unsplash.com/photo-1526392060635-9d6019884377?w=1400&q=80"
      heroTitle="THE ARCHITECTURE OF PERU"
      description={<>
        <P>Peru offers one of the most extraordinary architectural journeys in the world — a country where the most sophisticated pre-Columbian civilizations left an indelible mark on the landscape. <B>Lima, Machu Picchu and Cuzco</B> offer three radically different architectural experiences within a single country.</P>
        <P><B>Machu Picchu</B> is the masterpiece of Inca architecture: a city built at 2,430 metres above sea level, carved directly from the granite of the Andes, with a precision of stone-cutting that has never been surpassed. Every building is oriented according to astronomical alignments.</P>
        <P><B>Cuzco</B>, the ancient capital of the Inca Empire, presents one of the world's most remarkable examples of architectural superimposition — Spanish colonial baroque churches built on top of, and incorporating, Inca stone foundations. The contrast of colonial Baroque and pre-Columbian stonework creates an architectural experience unique in the world.</P>
        <P><B>Lima</B> balances this ancient heritage with a vibrant contemporary scene: the Miraflores and Barranco districts offer some of the best contemporary architecture in South America, set against the dramatic backdrop of the Pacific cliffs.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1526392060635-9d6019884377?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1580619305218-8423a7ef79b4?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Domestic flights Lima–Cuzco–Lima.",
        "Train tickets Cuzco–Aguas Calientes (Machu Picchu).",
        "Lodging in 3* hotel in double room.",
        "Breakfast daily.",
        "Transport to/from airports.",
        "Organized entrance tickets including Machu Picchu.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Machu Picchu — Inca citadel (Aguas Calientes).",
        "Cuzco: Plaza de Armas, Cathedral & Santo Domingo Church.",
        "Sacsayhuamán — Inca fortress above Cuzco.",
        "Qorikancha — Temple of the Sun (Cuzco).",
        "Museo Larco — pre-Columbian art collection (Lima).",
        "Huaca Pucllana — adobe pyramid (Miraflores, Lima).",
        "Barranco district — contemporary architecture (Lima).",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 8 DAYS IN PERU"
      itineraryOverview={[
        "DAY 1 – LIMA (Flight)",
        "DAY 2 – LIMA: Colonial & Contemporary",
        "DAY 3 – CUZCO (Flight) — Acclimatization",
        "DAY 4 – CUZCO: Inca & Colonial Architecture",
        "DAY 5 – SACRED VALLEY",
        "DAY 6 – MACHU PICCHU",
        "DAY 7 – CUZCO to LIMA (Flight)",
        "DAY 8 – LIMA (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – LIMA (FLIGHT)", text: "Arrival at Lima Jorge Chávez International Airport. Transfer to hotel in Miraflores.\n\nEvening walk along the Miraflores malecón — the clifftop promenade above the Pacific Ocean. Introduction to Peruvian architectural history by our architect guide.\n\nNight in Lima." },
        { day: "DAY 2 – LIMA: COLONIAL & CONTEMPORARY", text: "Breakfast. Morning in the Historic Centre of Lima (UNESCO World Heritage): the Plaza Mayor, the Cathedral, the Palacio de Gobierno, the Monastery of San Francisco with its catacombs.\n\nAfternoon: Museo Larco in the Pueblo Libre district — a 18th-century baroque building housing the finest collection of pre-Columbian art in Peru. Huaca Pucllana — a massive adobe pyramid built by the Lima culture around 400 AD, dramatically situated in the middle of the Miraflores suburb.\n\nEvening: Barranco district — the bohemian neighbourhood with its belle époque houses and contemporary art galleries. Night in Lima." },
        { day: "DAY 3 – CUZCO (FLIGHT) — ACCLIMATIZATION", text: "Breakfast. Morning flight to Cuzco (3,400 m). Acclimatization afternoon — rest, coca tea, and gentle walks.\n\nEvening: introductory walk around the Plaza de Armas — the heart of the former Inca Empire and now the centre of colonial Cuzco. The Cathedral (1654) and the Church of La Compañía de Jesús.\n\nNight in Cuzco." },
        { day: "DAY 4 – CUZCO: INCA & COLONIAL ARCHITECTURE", text: "Breakfast. Morning: Qorikancha — the Inca Temple of the Sun, the most important temple in the Inca Empire. The Spanish built the Convent of Santo Domingo directly on its foundations, preserving the extraordinary Inca stonework in the lower walls — one of the world's most powerful architectural palimpsests.\n\nAfternoon: Sacsayhuamán — the massive Inca ceremonial complex above Cuzco. The cyclopean limestone blocks, some weighing over 100 tonnes, are fitted together without mortar with astonishing precision. The architectural and engineering feat remains one of the great mysteries of pre-Columbian civilization.\n\nNight in Cuzco." },
        { day: "DAY 5 – SACRED VALLEY", text: "Breakfast. Full day in the Sacred Valley of the Incas: Pisac with its market and Inca terraces cascading down the hillside; Ollantaytambo — an extraordinary Inca town still inhabited today on its original plan, with a dramatic hilltop fortress.\n\nAfternoon: train from Ollantaytambo to Aguas Calientes.\n\nNight in Aguas Calientes." },
        { day: "DAY 6 – MACHU PICCHU", text: "Breakfast early. Bus up to Machu Picchu (25 minutes). Full day at the Inca citadel.\n\nGuided architectural analysis: the Intihuatana (astronomical hitching post), the Temple of the Sun, the Room of the Three Windows, the agricultural terraces and their hydraulic engineering. The integration of architecture and landscape — every building orientated to capture specific solar events — reveals a civilization with a profound understanding of the relationship between built form and the natural world.\n\nReturn to Aguas Calientes by bus. Night in Aguas Calientes." },
        { day: "DAY 7 – CUZCO TO LIMA (FLIGHT)", text: "Breakfast. Train back to Cuzco. Free time in Cuzco for final visits.\n\nAfternoon flight Lima. Evening in Miraflores. Night in Lima." },
        { day: "DAY 8 – LIMA (RETURN FLIGHT)", text: "Breakfast. Free morning in Lima — the MATE museum (Mario Testino), the contemporary architecture of San Isidro, or the Larcomár shopping mall cantilevered over the Pacific cliffs.\n\nTransfer to Lima airport. Return flight." },
      ]}
    />
  )
}
