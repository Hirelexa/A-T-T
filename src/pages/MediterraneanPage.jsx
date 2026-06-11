import DestinationPageTemplate from "../components/DestinationPageTemplate"

const destinations = [
  { name: "Spanish Architecture", image: "https://images.unsplash.com/photo-1583422409516-2895a77efded?w=600&q=80" },
  { name: "Cultural Activities in Spain", image: "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=600&q=80" },
  { name: "Portugal: Alvaro Siza", image: "https://images.unsplash.com/photo-1513735492246-483525079686?w=600&q=80" },
  { name: "Italian Architecture", image: "https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?w=600&q=80" },
  { name: "Greek Architecture", image: "https://images.unsplash.com/photo-1555993539-1732b0258235?w=600&q=80" },
]

export default function MediterraneanPage() {
  return (
    <DestinationPageTemplate
      heroImage="https://images.unsplash.com/photo-1541370976299-4d24be63a86e?w=1400&q=80"
      heroTitle="MEDITERRANEAN AND EUROPEAN ARCHITECTURE"
      tagline="Enjoy the Mediterranean architecture with our architects specialized in each destination"
      description="The architecture of South European civilisations blends history and tradition with contemporary vision. From the rationalist works of Alvaro Siza in Portugal to the bold expressionism of contemporary Spanish architecture, the Mediterranean basin offers an unparalleled richness of built culture. Our trips explore ancient foundations alongside groundbreaking modern interventions, guided by architects who understand both the context and the craft."
      destinations={destinations}
    />
  )
}
