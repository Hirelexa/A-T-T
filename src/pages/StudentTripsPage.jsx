import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function StudentTripsPage() {
  return (
    <TripPageTemplate
      heroImage="https://images.unsplash.com/photo-1543429776-2782fc8e0e1f?w=1400&q=80"
      heroTitle="STUDENT TRIPS FOR GROUPS"
      description={<>
        <P><B>Educational trips designed for students</B> in collaboration with the most prestigious universities of architecture.</P>
        <P>Travel and end-of-course activities, <B>inter-university collaboration</B>, end-of-course trips for Technical Architecture, Architecture and Design degrees — these are some of the programmes we organise for university groups.</P>
        <P>We work directly with <B>faculty coordinators</B> to design itineraries that align with academic curricula, giving students direct contact with the buildings, urban spaces, and architects they study in the classroom. Each trip is guided by practising architects and includes visits to studios, construction sites, and cultural institutions not open to the general public.</P>
        <P>Group sizes range from <B>10 to 60 students</B>. Bespoke programmes available for any destination in our catalogue. We handle all logistics — flights, accommodation, ground transport, entrance tickets, and academic documentation — so faculty coordinators can focus entirely on the educational programme.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1543429776-2782fc8e0e1f?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=600&q=80"
      includesTitle="WHAT WE OFFER FOR STUDENT GROUPS"
      includesList={[
        "Custom itinerary designed with faculty to match course syllabus.",
        "On-site guided visits by practising architects.",
        "Access to architecture studios and ateliers.",
        "Visits to construction sites and technical infrastructure.",
        "Meetings with local architects and academics.",
        "All logistics: flights, accommodation, transport, tickets.",
        "Academic trip report and photographic documentation.",
        "Group travel insurance.",
      ]}
      mainVisits={[
        "Any destination in our European, Mediterranean, American, Asian or Middle Eastern catalogue.",
        "Architecture schools and universities.",
        "Architecture studios and design offices.",
        "Active construction sites (with prior arrangement).",
        "Biennales, fairs and architecture exhibitions.",
        "Museums and cultural institutions.",
      ]}
      itineraryTitle="HOW IT WORKS"
      itineraryOverview={[
        "STEP 1 – Initial consultation with faculty coordinator.",
        "STEP 2 – Tailored itinerary proposal.",
        "STEP 3 – Budget confirmation and booking.",
        "STEP 4 – Pre-trip academic briefing.",
        "STEP 5 – The trip, guided by our architect.",
        "STEP 6 – Post-trip documentation and report.",
      ]}
      itineraryDetail={[
        { day: "STEP 1 – INITIAL CONSULTATION", text: "We begin with a meeting (in person or online) with the faculty coordinator and, where appropriate, the student group representatives.\n\nWe discuss the academic objectives of the trip, the course themes, the level and profile of the students, the desired destination, the available budget, and the dates. We review our existing itineraries and discuss any bespoke requirements.\n\nThis consultation is free of charge and without obligation." },
        { day: "STEP 2 – TAILORED ITINERARY PROPOSAL", text: "Based on the consultation, we prepare a detailed trip proposal: day-by-day itinerary, list of buildings and sites to visit, names of architect guides, accommodation options, and full budget breakdown.\n\nThe itinerary is designed to map directly onto the academic themes of the course. We include a balance of canonical masterworks and lesser-known buildings, historical and contemporary architecture, and moments of structured discussion alongside free exploration.\n\nWe revise the proposal until the faculty coordinator is completely satisfied." },
        { day: "STEP 3 – BUDGET CONFIRMATION AND BOOKING", text: "Once the proposal is approved, we issue a formal booking contract and begin the logistics process.\n\nWe block accommodation, arrange group flights or ground transport, confirm all site visits and private access, and issue individual payment instructions to students (or invoice the faculty department directly, depending on the institution's preference).\n\nWe keep the faculty coordinator updated throughout the booking process." },
        { day: "STEP 4 – PRE-TRIP ACADEMIC BRIEFING", text: "Before departure, we send each student a trip pack: detailed itinerary, reading list, maps, architectural notes on each building to be visited, and contact information for the architect guide.\n\nWe offer an optional online pre-trip lecture (45 minutes) by the architect guide, introducing the destination and the architectural themes of the trip. This is particularly valued by students who want to arrive prepared." },
        { day: "STEP 5 – THE TRIP", text: "The trip is led throughout by our expert architect guide, who provides on-site analysis, facilitates group discussion, and connects the buildings visited to the academic themes agreed with the faculty coordinator.\n\nWe include unstructured time for sketching, photography, and individual exploration — essential for students developing their own architectural sensibility. Evening sessions for group reflection are built into the programme on request.\n\nOur local team handles all logistics on the ground, so the academic team can focus entirely on the learning experience." },
        { day: "STEP 6 – POST-TRIP DOCUMENTATION", text: "After the trip we provide a complete photographic archive of all sites visited, a written trip report summarising the architectural themes explored, and individual certificates of participation for each student.\n\nWe welcome feedback from both faculty and students, and use it to continuously improve our programmes. Many of our student trip groups return year after year with new cohorts." },
      ]}
    />
  )
}
