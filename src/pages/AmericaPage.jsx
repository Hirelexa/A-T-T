import DestinationPageTemplate from "../components/DestinationPageTemplate"

const destinations = [
  { name: "New York Architecture", image: "https://images.unsplash.com/photo-1490644658840-3f2e3f8c5625?w=600&q=80" },
  { name: "Brazil: Oscar Niemeyer", image: "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?w=600&q=80" },
  { name: "Chicago Architecture", image: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=600&q=80" },
  { name: "Chile: Landscape Architecture", image: "https://images.unsplash.com/photo-1508193638397-1c4234db14d8?w=600&q=80" },
  { name: "Architecture of Peru", image: "https://images.unsplash.com/photo-1526392060635-9d6019884377?w=600&q=80" },
  { name: "Mexico: Luis Barragan", image: "https://images.unsplash.com/photo-1518638150340-f706e86654de?w=600&q=80" },
]

export default function AmericaPage() {
  return (
    <DestinationPageTemplate
      heroImage="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1400&q=80"
      heroTitle="TRIPS THROUGH THE AMERICAN ARCHITECTURE"
      tagline="Your travel itinerary specialized in architecture at the American continent"
      description="The American continent is home to some of the world's most daring and diverse architectural expressions. From the soaring skyscrapers of New York and Chicago to the lyrical concrete forms of Oscar Niemeyer in Brazil, and the spiritual colour fields of Luis Barragán in Mexico, our trips trace the arc of modernism across an entire hemisphere — with expert architects as your guides at every step."
      destinations={destinations}
    />
  )
}
