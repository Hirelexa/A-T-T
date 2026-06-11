import DestinationPageTemplate from "../components/DestinationPageTemplate"

const destinations = [
  { name: "Dubai & Abu Dhabi Architecture", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=80" },
]

export default function AfricaMiddleEastPage() {
  return (
    <DestinationPageTemplate
      heroImage="https://images.unsplash.com/photo-1466442929976-97f336a657be?w=1400&q=80"
      heroTitle="ARCHITECTURE IN AFRICA & MIDDLE EAST"
      tagline="Explore the bold and visionary architecture of Africa and the Middle East"
      description="The Middle East has become one of the world's most ambitious architectural laboratories. Dubai and Abu Dhabi push the boundaries of engineering and design with iconic towers, cultural institutions, and urban master plans conceived by the world's leading architects. Our trips offer behind-the-scenes access to these extraordinary projects, providing both critical analysis and an unforgettable experience of architecture at a grand scale."
      destinations={destinations}
    />
  )
}
