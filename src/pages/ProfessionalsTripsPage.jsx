import TripPageTemplate from "../components/TripPageTemplate"

const B = ({ children }) => <strong>{children}</strong>
const P = ({ children }) => <p style={{ fontSize: "0.65rem", color: "#444", lineHeight: 1.85, fontFamily: "inherit", marginBottom: "10px" }}>{children}</p>

export default function ProfessionalsTripsPage() {
  return (
    <TripPageTemplate
      heroImage="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1400&q=80"
      heroTitle="ARCHITECTURE TRIPS FOR PROFESSIONALS"
      description={<>
        <P>We organise your architecture trip, tour, activities, <B>seminars and events</B> for professionals and construction sector or <B>art and design related organisations</B>.</P>
        <P>Artchitectours designs and executes architectural travel programmes for <B>professional associations, architecture studios, engineering firms, real estate companies</B>, cultural institutions, and art and design organisations.</P>
        <P>Our professional trips go beyond the standard tourist visit. We arrange <B>private access</B> to landmark buildings, meetings with local architects and urban planners, technical seminars on-site, and structured group discussions. Whether you are organising a <B>team-building retreat</B>, a study mission, or a professional congress with a cultural component, we build the programme around your goals.</P>
        <P>All trips are coordinated by a dedicated project manager and led on the ground by an <B>expert architect guide</B>. We handle every detail so your organisation can focus on what matters: professional exchange, inspiration, and knowledge.</P>
      </>}
      photo1="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80"
      photo2="https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80"
      includesTitle="WHAT WE OFFER FOR PROFESSIONALS"
      includesList={[
        "Custom itinerary built around your professional objectives.",
        "Private access to landmark and restricted-access buildings.",
        "Meetings with local architects, urban planners and developers.",
        "On-site technical seminars and structured group discussions.",
        "All logistics: flights, accommodation, ground transport, tickets.",
        "Dedicated project manager throughout the planning process.",
        "Expert architect guide on the ground for the full trip.",
        "Group professional travel insurance.",
      ]}
      mainVisits={[
        "Any destination in our European, Mediterranean, American, Asian or Middle Eastern catalogue.",
        "Architecture studios and design offices (by prior arrangement).",
        "Construction sites and engineering infrastructure.",
        "Real estate developments and urban regeneration projects.",
        "Professional architecture congresses and biennales.",
        "Cultural institutions and private collections.",
      ]}
      itineraryTitle="TYPES OF PROFESSIONAL PROGRAMME"
      itineraryOverview={[
        "OPTION A – Study Mission (3–5 days).",
        "OPTION B – Professional Congress with Cultural Component.",
        "OPTION C – Team Building & Inspiration Retreat.",
        "OPTION D – Tailor-Made Corporate Programme.",
        "OPTION E – Annual Professional Association Trip.",
        "OPTION F – Real Estate & Development Study Tour.",
      ]}
      itineraryDetail={[
        { day: "OPTION A – STUDY MISSION (3–5 DAYS)", text: "A focused, high-intensity programme designed for a group of professionals with a shared area of interest: sustainable architecture, housing typologies, public space design, urban regeneration, tall buildings, or any other theme.\n\nThe itinerary concentrates visits, seminars and meetings around the chosen theme, giving participants an in-depth comparative analysis across multiple buildings and projects in a single city or region.\n\nIdeal for architecture studios, engineering firms, and professional associations seeking structured professional development." },
        { day: "OPTION B – PROFESSIONAL CONGRESS WITH CULTURAL COMPONENT", text: "If your organisation is hosting a congress, symposium or professional event, we design and manage the architectural and cultural component: pre-congress tours, post-congress excursions, conference visits, and social programme.\n\nWe work with congress organisers to ensure the architectural visits complement the conference themes, giving delegates a deeper engagement with the host city and its built environment.\n\nWe have experience coordinating cultural programmes for congresses of 20 to 500 delegates." },
        { day: "OPTION C – TEAM BUILDING & INSPIRATION RETREAT", text: "Architecture is one of the most powerful tools for professional inspiration. A shared experience of great buildings — guided by an expert architect who can reveal what makes them extraordinary — stimulates fresh thinking, strengthens team relationships, and reconnects professionals with the deeper motivations of their work.\n\nOur team-building trips balance structured visits with informal meals, evening discussions, and free exploration time. We select destinations where the architecture, the food, and the urban culture combine to create a memorable shared experience.\n\nGroup sizes: 8 to 30 participants." },
        { day: "OPTION D – TAILOR-MADE CORPORATE PROGRAMME", text: "For organisations with very specific requirements, we build a completely bespoke programme from scratch: destination, duration, intensity, balance of group and individual time, level of formality, specific buildings or professionals you want to meet.\n\nWe have access to a global network of architects, developers, academics, and cultural institutions who welcome professional delegations. We can arrange meetings that would be difficult or impossible to organise independently.\n\nContact us to discuss your requirements. There is no obligation and no charge for the initial consultation." },
        { day: "OPTION E – ANNUAL PROFESSIONAL ASSOCIATION TRIP", text: "Many professional associations organise an annual study trip for their members. Artchitectours is the ideal partner: we take care of all the complexity of group travel logistics while you focus on the member experience and professional programme.\n\nWe work with architects' associations, engineers' associations, urban planning institutes, and real estate professional bodies across Europe and beyond. We offer continuity across multiple years, building a catalogue of trips that gives association members the incentive to participate year after year.\n\nAsk us about our association partnership programme." },
        { day: "OPTION F – REAL ESTATE & DEVELOPMENT STUDY TOUR", text: "Purpose-built for real estate developers, investors, and housing professionals. We design study tours focused on housing typologies, mixed-use development, urban regeneration, waterfront development, or any other area of the real estate sector.\n\nParticipants gain direct, on-site insight into how cities in other countries are addressing the housing crisis, the climate emergency, and the transformation of post-industrial urban areas — with practical lessons that can be applied directly to their own projects.\n\nPrevious clients include residential developers, housing associations, and local authority planning departments." },
      ]}
    />
  )
}
