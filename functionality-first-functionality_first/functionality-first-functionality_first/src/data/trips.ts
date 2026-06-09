import desert from "@/assets/trip-desert.jpg";
import bali from "@/assets/trip-bali.jpg";
import patagonia from "@/assets/trip-patagonia.jpg";
import greece from "@/assets/trip-greece.jpg";

export type ItineraryDay = {
  day: number;
  title: string;
  description: string;
};

export type Trip = {
  id: string;
  img: string;
  location: string;
  title: string;
  dates: string;
  startDate: string;
  price: number;
  rating: number;
  host: string;
  tag: string;
  description: string;
  itinerary: ItineraryDay[];
};

export const trips: Trip[] = [
  {
    id: "rice-terrace",
    img: bali,
    location: "Ubud, Bali",
    title: "Rice Terrace Yoga Retreat",
    dates: "Mar 14 — Mar 21",
    startDate: "Mar 14",
    price: 1840,
    rating: 4.95,
    host: "Ananda Studio",
    tag: "Wellness",
    description:
      "Experience the beauty of Bali through daily yoga sessions, cultural excursions, and unforgettable wellness experiences amongst Ubud's iconic emerald rice terraces.",
    itinerary: [
      { day: 1, title: "Arrival and Welcome Dinner", description: "Settle into your villa, meet your fellow travelers, and enjoy a candlelit Balinese feast under the stars." },
      { day: 2, title: "Morning Yoga and Rice Terrace Tour", description: "Begin with sunrise vinyasa, then walk the legendary Tegallalang rice terraces with a local guide." },
      { day: 3, title: "Cultural Immersion Experience", description: "Visit a working temple, learn Balinese offerings, and share a traditional family-style lunch." },
      { day: 4, title: "Waterfall Hike and Sound Healing", description: "Trek to a hidden jungle waterfall and unwind with a Tibetan bowl sound healing session." },
      { day: 5, title: "Free Day and Spa Ritual", description: "Take the day at your own pace with an included two-hour traditional Balinese spa ritual." },
      { day: 6, title: "Volcano Sunrise and Hot Springs", description: "Pre-dawn ascent of Mt. Batur followed by a soak in natural hot springs." },
      { day: 7, title: "Closing Ceremony and Farewell", description: "Closing circle, intention setting, and farewell beach dinner in Seminyak." },
    ],
  },
  {
    id: "patagonia-glacier",
    img: patagonia,
    location: "Torres del Paine, Chile",
    title: "Patagonia Glacier Expedition",
    dates: "Apr 02 — Apr 12",
    startDate: "Apr 02",
    price: 3290,
    rating: 4.92,
    host: "Wildline Co.",
    tag: "Adventure",
    description:
      "An epic 10-day expedition through the granite spires and turquoise lakes of Torres del Paine, with expert guides, comfortable lodges, and once-in-a-lifetime glacier crossings.",
    itinerary: [
      { day: 1, title: "Arrive in Punta Arenas", description: "Group transfer to Puerto Natales and gear check." },
      { day: 2, title: "Enter the Park", description: "Scenic drive into Torres del Paine and warm-up hike to Laguna Azul." },
      { day: 3, title: "Base of the Towers", description: "Iconic full-day trek to the granite Torres viewpoint." },
      { day: 4, title: "French Valley", description: "Hike into the hanging French Valley with panoramic glacier views." },
      { day: 5, title: "Grey Glacier Crossing", description: "Catamaran across Lago Grey and walk on the glacier with crampons." },
      { day: 6, title: "Rest Day in Lodge", description: "Optional horseback ride and Patagonian asado dinner." },
      { day: 7, title: "Return to Puerto Natales and Farewell", description: "Celebratory dinner with the team." },
    ],
  },
  {
    id: "sailing-greece",
    img: greece,
    location: "Cyclades, Greece",
    title: "Private Sailing Odyssey",
    dates: "Jun 10 — Jun 18",
    startDate: "Jun 10",
    price: 4150,
    rating: 4.98,
    host: "Aegean Sail",
    tag: "Luxury",
    description:
      "Board a private crewed yacht and chart your own course through the Cyclades — secret coves, whitewashed villages, sun-soaked decks, and a private chef onboard.",
    itinerary: [
      { day: 1, title: "Board in Athens", description: "Welcome aboard, safety briefing, and sunset sail toward Kea." },
      { day: 2, title: "Kythnos Hot Springs", description: "Anchor at Kolona beach and swim into natural thermal springs." },
      { day: 3, title: "Mykonos by Night", description: "Dock in Mykonos for boutique shopping and a long dinner in Little Venice." },
      { day: 4, title: "Delos and Rhenia", description: "Tour the ancient sanctuary of Delos, swim off uninhabited Rhenia." },
      { day: 5, title: "Paros and Antiparos", description: "Wander Naoussa's harbor, lunch at a beach taverna." },
      { day: 6, title: "Santorini Caldera", description: "Sail into the caldera, sunset from Oia." },
      { day: 7, title: "Sail back to Athens", description: "A final long day on the water and farewell dinner ashore." },
    ],
  },
  {
    id: "sahara-stargazer",
    img: desert,
    location: "Merzouga, Morocco",
    title: "Sahara Stargazer Camp",
    dates: "Oct 22 — Oct 28",
    startDate: "Oct 22",
    price: 1620,
    rating: 4.89,
    host: "Atlas Nomads",
    tag: "Culture",
    description:
      "Cross the Atlas mountains to a luxury Berber camp deep in the Erg Chebbi dunes, with camel treks, fireside music, and some of the clearest night skies on earth.",
    itinerary: [
      { day: 1, title: "Arrive in Marrakech", description: "Riad check-in and rooftop welcome dinner in the medina." },
      { day: 2, title: "Atlas Mountain Crossing", description: "Drive over the Tizi n'Tichka pass with stops in Berber villages." },
      { day: 3, title: "Ait Benhaddou and Dades", description: "Explore the UNESCO ksar and overnight in the Dades gorge." },
      { day: 4, title: "Into the Dunes", description: "Camel trek into Erg Chebbi to your private luxury camp." },
      { day: 5, title: "Stargazing and Sandboarding", description: "Sunrise on the dunes, daytime rest, astronomer-led night sky tour." },
      { day: 6, title: "Nomad Family Visit", description: "Tea with a nomadic family and traditional Gnawa music around the fire." },
      { day: 7, title: "Return to Marrakech", description: "Scenic drive back and farewell hammam." },
    ],
  },
];

export function getTripById(id: string): Trip | undefined {
  return trips.find((t) => t.id === id);
}