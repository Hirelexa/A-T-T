import DestinationPageTemplate from "../components/DestinationPageTemplate"

const destinations = [
  { name: "Indian Architecture", image: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=600&q=80" },
  { name: "Japanese Architecture", image: "https://images.unsplash.com/photo-1480796927426-f609979314bd?w=600&q=80" },
  { name: "China: Beijing & Shanghai", image: "https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=600&q=80" },
]

export default function AsiaOceaniaPage() {
  return (
    <DestinationPageTemplate
      heroImage="https://images.unsplash.com/photo-1490806843957-31f4c9a91c65?w=1400&q=80"
      heroTitle="ARCHITECTURE IN ASIA & OCEANIA"
      tagline="Discover the extraordinary architectural heritage and innovation of Asia and Oceania"
      description="Asia and Oceania encompass some of the world's oldest architectural traditions alongside its most forward-looking contemporary experiments. From the temples and palaces of India's ancient cities to the minimalist precision of Japanese architecture and the breathtaking skylines of Beijing and Shanghai, these destinations reveal architecture as a profound expression of civilisation, philosophy, and identity."
      destinations={destinations}
    />
  )
}
