import DestinationPageTemplate from "../components/DestinationPageTemplate"

export default function StudentTripsPage() {
  return (
    <DestinationPageTemplate
      heroImage="https://images.unsplash.com/photo-1520531158340-44015069e78e?w=1400&q=80"
      heroTitle="STUDENT TRIPS FOR GROUPS"
      tagline="Educational trips designed for students in collaboration with the most prestigious universities of architecture."
      description={`Travel and end-of-course activities, inter-university collaboration, end-of-course trips for Technical Architecture, Architecture and Design degrees — these are just some of the programmes we organise for university groups.

We work directly with faculty coordinators to design itineraries that align with academic curricula, giving students direct contact with the buildings, urban spaces, and architects they study in the classroom. Each trip is guided by practicing architects and includes visits to studios, construction sites, and cultural institutions not open to the general public.

Group sizes range from 10 to 60 students. Bespoke programmes available for any destination in our catalogue.`}
    />
  )
}
