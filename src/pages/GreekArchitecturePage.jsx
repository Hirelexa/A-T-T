import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function GreekArchitecturePage() {
  return (
    <TripPageTemplate
      mapQuery="Athens, Greece"
      heroImage="https://images.unsplash.com/photo-1555993539-1732b0258235?w=1400&q=80"
      heroTitle="THE GREEK ARCHITECTURE: VISIT ATHENS, THE TEMPLE OF POSEIDON, HYDRA, POROS AND AEGINA"
      description={<>
        <P>The greek architecture has <B>influenced</B> all architectural movements in the world throughout the centuries, for example, the <B>Renaissance movement and neoclassical style</B>. Many of the master architectural works in the world are influenced by Greek architecture, utilizing some elements of the ancient <B>Doric, Ionic, and Corinthian styles</B>.</P>
        <P>In <B>Athens</B> we find the most important concentration of ancient Greek architecture: the <B>Acropolis</B> with the Parthenon, the Erechtheion, the Temple of Athena Nike, and the Propylaea — all built in the 5th century BC. The <B>Acropolis Museum</B> by Bernard Tschumi (2009) provides the perfect contemporary counterpoint.</P>
        <P>The trip includes a visit to <B>Cape Sounion</B> and the Temple of Poseidon — one of the most dramatically sited ancient buildings in the world, standing on a promontory above the Aegean Sea. The views at sunset are unforgettable.</P>
        <P>A day trip by boat visits the nearby islands of <B>Hydra, Poros, and Aegina</B>. Aegina is home to the Temple of Aphaia, one of the best-preserved Doric temples in Greece, and gives a vivid picture of island architecture in the Cycladic tradition.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1555993539-1732b0258235?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1503152394-c571994fd383?w=600&q=80"
      includesTitle="INCLUDED IN THIS TRIP"
      includesList={[
        "Preparation of itinerary and tours guided by an architect throughout the trip.",
        "Private bus for mainland transfers.",
        "Ferry tickets for island day trip.",
        "Lodging in 3* hotel in double room.",
        "Breakfast.",
        "Transport to/from airports.",
        "Organized entrance tickets.",
        "Basic travel insurance.",
      ]}
      mainVisits={[
        "Acropolis: Parthenon, Erechtheion, Propylaea (Athens).",
        "Acropolis Museum, Bernard Tschumi (Athens).",
        "Temple of Poseidon, Cape Sounion.",
        "Temple of Aphaia, Aegina island.",
        "National Archaeological Museum (Athens).",
        "Hydra & Poros — Cycladic island architecture.",
      ]}
      itineraryTitle="SUGGESTED ITINERARY — 5 DAYS IN GREECE"
      itineraryOverview={[
        "DAY 1 – ATHENS (Flight)",
        "DAY 2 – ATHENS: Acropolis & Acropolis Museum",
        "DAY 3 – CAPE SOUNION: Temple of Poseidon",
        "DAY 4 – ISLAND TRIP: Hydra, Poros & Aegina",
        "DAY 5 – ATHENS (Return flight)",
      ]}
      itineraryDetail={[
        { day: "DAY 1 – ATHENS (FLIGHT)", text: "Meet at airport. Flight to Athens Eleftherios Venizelos. Transfer to hotel in the historic Plaka district, at the foot of the Acropolis.\n\nEvening walk through Monastiraki and the ancient Agora. Introduction to Greek architecture and its global influence by our architect guide.\n\nNight in Athens." },
        { day: "DAY 2 – ATHENS: ACROPOLIS & ACROPOLIS MUSEUM", text: "Breakfast. Early morning visit to the Acropolis — the Parthenon (447–432 BC), the Erechtheion with the Caryatid Porch, the Temple of Athena Nike, and the Propylaea. Guided architectural analysis of the Doric and Ionic orders in situ.\n\nAfternoon: the Acropolis Museum by Bernard Tschumi (2009) — a building designed to align with and honour the ancient monuments above. Extraordinary collection of original sculptures and architectural fragments.\n\nEvening: the ancient Agora of Athens, the Stoa of Attalos, and the Temple of Hephaestus — the best-preserved ancient Greek temple. Night in Athens." },
        { day: "DAY 3 – CAPE SOUNION: TEMPLE OF POSEIDON", text: "Breakfast. Private bus along the Attic coast to Cape Sounion (approx. 1.5 hours).\n\nVisit the Temple of Poseidon (444–440 BC) — one of the most dramatically located ancient buildings in the world, standing 60 metres above the Aegean Sea. Lord Byron carved his name in one of the columns. Guided analysis of Doric order proportions.\n\nReturn along the east Attic coast, stopping at the ancient site of Thorikos (open-air theatre). Afternoon free in Athens. Night in Athens." },
        { day: "DAY 4 – ISLAND TRIP: HYDRA, POROS & AEGINA", text: "Breakfast. Early departure from Piraeus port by hydrofoil.\n\nFirst stop: Hydra — a car-free island where donkeys are the only transport. The whitewashed architecture, stone mansions, and harbour create a uniquely preserved Mediterranean townscape. Second stop: Poros — a charming island with views across the narrow strait to the Peloponnese.\n\nFinal stop: Aegina. Visit the Temple of Aphaia (480 BC) — one of the best-preserved Doric temples in Greece, triangular site on a pine-covered hill. Return to Piraeus. Night in Athens." },
        { day: "DAY 5 – ATHENS (RETURN FLIGHT)", text: "Breakfast. Check out.\n\nFree morning. Visit the National Archaeological Museum — the greatest collection of ancient Greek art and artefacts in the world.\n\nTransfer to Athens airport. Return flight." },
      ]}
    />
  )
}
