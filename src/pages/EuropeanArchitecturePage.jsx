import DestinationPageTemplate from "../components/DestinationPageTemplate"

const destinations = [
  { name: "Finland: Alvar Aalto", image: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&q=80" },
  { name: "Dutch Architecture", image: "https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=600&q=80" },
  { name: "French Architecture", image: "https://images.unsplash.com/photo-1499856871958-5b9357976b82?w=600&q=80" },
  { name: "London at the Olympics", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&q=80" },
  { name: "Basel Architecture", image: "https://images.unsplash.com/photo-1558981285-6f0c7af29d82?w=600&q=80" },
  { name: "Danish / Swedish Architecture", image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?w=600&q=80" },
  { name: "Le Corbusier: France & Switzerland", image: "https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=600&q=80" },
  { name: "Switzerland: Peter Zumthor", image: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=600&q=80" },
  { name: "German Architecture: The Bauhaus", image: "https://images.unsplash.com/photo-1566404791232-af9fe0ae8f8b?w=600&q=80" },
  { name: "Glasgow & Edinburgh: Mackintosh", image: "https://images.unsplash.com/photo-1506377585622-bedcbb027afc?w=600&q=80" },
]

export default function EuropeanArchitecturePage() {
  return (
    <DestinationPageTemplate
      heroImage="https://images.unsplash.com/photo-1519999482648-25049ddd37b1?w=1400&q=80"
      heroTitle="EUROPEAN ARCHITECTURE"
      tagline="Enjoy the European architecture with our specialized architects in each destination"
      description="From Scandinavian modernism to Bauhaus Germany, our curated European architecture trips explore the continent's most significant built works. Each journey is led by practicing architects who provide unique insight into the cultural, historical, and technical context of the buildings we visit — from Alvar Aalto's organic forms in Finland to Le Corbusier's revolutionary purism in France and Switzerland."
      destinations={destinations}
    />
  )
}
